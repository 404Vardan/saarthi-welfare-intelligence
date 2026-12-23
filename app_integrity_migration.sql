-- ============================================================
-- SAARTHI APP INTEGRITY MIGRATION
-- ============================================================
-- Run LAST, after migration.sql, registry_migration.sql, rbac_migration.sql,
-- security_integrity_migration.sql and passport_attributes_migration.sql.
-- Safe to run more than once. Keeps all existing rows.
-- ============================================================

-- 1. SCHEME REFERENCES
-- The app identifies schemes by catalogue id ('pm-kisan-001'), which a UUID column rejects.
ALTER TABLE public.saved_schemes DROP CONSTRAINT IF EXISTS saved_schemes_scheme_id_fkey;
ALTER TABLE public.applications  DROP CONSTRAINT IF EXISTS applications_scheme_id_fkey;
ALTER TABLE public.saved_schemes ALTER COLUMN scheme_id TYPE TEXT USING scheme_id::text;
ALTER TABLE public.applications  ALTER COLUMN scheme_id TYPE TEXT USING scheme_id::text;

-- 2. COLUMNS THE APP AND THE PRIVILEGE TRIGGERS RELY ON
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS scheme_name TEXT,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS disbursed_at TIMESTAMPTZ;

UPDATE public.applications a SET scheme_name = s.name
FROM public.schemes s WHERE a.scheme_name IS NULL AND s.id::text = a.scheme_id;

ALTER TABLE public.applications DROP CONSTRAINT IF EXISTS applications_status_check;
ALTER TABLE public.applications ADD CONSTRAINT applications_status_check CHECK (status IN (
  'submitted', 'under_review', 'documents_requested', 'approved', 'rejected', 'disbursed', 'withdrawn'
));

ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS verified_by UUID;

-- 3. UNKNOWN MEANS UNKNOWN
-- These defaults recorded answers nobody gave (income 0, no disability, has a bank account).
-- Rows already stored are left alone: a default cannot be told apart from a real answer.
ALTER TABLE public.profiles
  ALTER COLUMN income_annual DROP DEFAULT,
  ALTER COLUMN disability DROP DEFAULT,
  ALTER COLUMN household_size DROP DEFAULT,
  ALTER COLUMN is_student DROP DEFAULT,
  ALTER COLUMN is_farmer DROP DEFAULT,
  ALTER COLUMN is_senior DROP DEFAULT,
  ALTER COLUMN is_woman_head DROP DEFAULT,
  ALTER COLUMN bpl_card DROP DEFAULT,
  ALTER COLUMN ration_card_type DROP DEFAULT,
  ALTER COLUMN bank_account DROP DEFAULT,
  ADD COLUMN IF NOT EXISTS passport_metadata JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS existing_benefits TEXT[] DEFAULT '{}';
ALTER TABLE public.household_members
  ALTER COLUMN income_annual DROP DEFAULT,
  ALTER COLUMN disability DROP DEFAULT;

-- 4. REGISTRY COLUMNS (complete rule trees published from the operations portal)
ALTER TABLE public.schemes
  ADD COLUMN IF NOT EXISTS scheme_code TEXT,
  ADD COLUMN IF NOT EXISTS official_name TEXT,
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS government_level TEXT,
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS scheme_type TEXT,
  ADD COLUMN IF NOT EXISTS ast_rules JSONB,
  ADD COLUMN IF NOT EXISTS exclusions TEXT[],
  ADD COLUMN IF NOT EXISTS official_url TEXT,
  ADD COLUMN IF NOT EXISTS rule_completeness TEXT,
  ADD COLUMN IF NOT EXISTS rule_version TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_schemes_scheme_code ON public.schemes (scheme_code);

DROP POLICY IF EXISTS "admins_manage_schemes" ON public.schemes;
CREATE POLICY "admins_manage_schemes" ON public.schemes
  FOR ALL TO authenticated USING (private.is_admin()) WITH CHECK (private.is_admin());

-- 5. FEEDBACK
CREATE TABLE IF NOT EXISTS public.feedbacks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  context_type TEXT,
  context_id TEXT,
  context_title TEXT,
  sentiment TEXT,
  reason TEXT,
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "citizens_insert_own_feedback" ON public.feedbacks;
CREATE POLICY "citizens_insert_own_feedback" ON public.feedbacks
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "read_own_feedback_or_admin" ON public.feedbacks;
CREATE POLICY "read_own_feedback_or_admin" ON public.feedbacks
  FOR SELECT TO authenticated USING (auth.uid() = user_id OR private.is_admin());

-- 6. USER ADMINISTRATION
-- Emails live in auth.users, which clients cannot read, so admins go through these functions.
CREATE OR REPLACE FUNCTION public.list_platform_users()
RETURNS TABLE (id UUID, email TEXT, full_name TEXT, district TEXT, state TEXT, role TEXT, created_at TIMESTAMPTZ, last_sign_in_at TIMESTAMPTZ)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' STABLE AS $$
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: administrators only.';
  END IF;
  RETURN QUERY
    SELECT u.id, u.email::text, p.full_name, p.district, p.state,
      (SELECT r.role FROM public.user_roles r WHERE r.user_id = u.id
        ORDER BY array_position(ARRAY['admin', 'government', 'citizen'], r.role) LIMIT 1),
      u.created_at, u.last_sign_in_at
    FROM auth.users u LEFT JOIN public.profiles p ON p.id = u.id
    ORDER BY u.created_at DESC;
END;
$$;

-- Replaces the user's role. NULL removes every role, which locks the account out of all portals.
CREATE OR REPLACE FUNCTION public.set_user_role(p_user_id UUID, p_role TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_previous TEXT[];
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: administrators only.';
  END IF;
  IF p_user_id = (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'You cannot change your own role.';
  END IF;
  SELECT array_agg(role) INTO v_previous FROM public.user_roles WHERE user_id = p_user_id;
  DELETE FROM public.user_roles WHERE user_id = p_user_id;
  IF p_role IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role, assigned_by) VALUES (p_user_id, p_role, (SELECT auth.uid()));
  END IF;
  INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
  VALUES ((SELECT auth.uid()), CASE WHEN p_role IS NULL THEN 'SUSPEND_USER' ELSE 'CHANGE_USER_ROLE' END,
    'user_roles', p_user_id::text, jsonb_build_object('previousRoles', v_previous, 'newRole', p_role));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.list_platform_users() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.set_user_role(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_platform_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_user_role(UUID, TEXT) TO authenticated;

-- 7. OPERATIONS ANALYTICS (totals only, no personal data)
CREATE OR REPLACE FUNCTION public.platform_stats()
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' STABLE AS $$
BEGIN
  IF NOT private.is_government() THEN
    RAISE EXCEPTION 'Unauthorized: officials only.';
  END IF;
  RETURN jsonb_build_object(
    'accounts', (SELECT COUNT(*) FROM auth.users),
    'completedProfiles', (SELECT COUNT(*) FROM public.profiles
      WHERE age IS NOT NULL AND gender IS NOT NULL AND state IS NOT NULL AND occupation IS NOT NULL AND income_annual IS NOT NULL),
    'withDocuments', (SELECT COUNT(DISTINCT profile_id) FROM public.documents),
    'withApplications', (SELECT COUNT(DISTINCT profile_id) FROM public.applications),
    'applications', (SELECT COUNT(*) FROM public.applications),
    'feedbackPositive', (SELECT COUNT(*) FROM public.feedbacks WHERE sentiment = 'positive'),
    'feedbackTotal', (SELECT COUNT(*) FROM public.feedbacks)
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.platform_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.platform_stats() TO authenticated;
