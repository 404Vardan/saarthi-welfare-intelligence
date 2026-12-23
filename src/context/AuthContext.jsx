import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../api/supabaseClient';
import { EligibilityEngine } from '../engine/eligibilityEngine';
import { ApplicationsAPI } from '../api/applicationsApi';
import { DocumentsAPI } from '../api/documentsApi';
import { STATUTORY_TEST_PERSONAS } from '../data/personas';
import { useSchemes } from './SchemeContext';
import { DEMO_REGISTRY_KEYS, DEMO_USER_KEY, isDemoId, readJson, writeJson } from '../utils/session';
import { fromProfileRow, mergeExtras, toHouseholdMember, toProfileRow } from '../utils/profileUtils';

export { STATUTORY_TEST_PERSONAS };

const AuthContext = createContext();

const DEMO_ROLE_KEY = 'saarthi_demo_role';
// Kept on sign-out: the language, and registry edits made with the demo operator
const KEPT_KEYS = ['saarthi_language', ...Object.values(DEMO_REGISTRY_KEYS)];
const SAVE_DELAY_MS = 700;

const demoKey = (kind, id) => `saarthi_demo_${kind}_${id}`;
const personaOf = id => Object.values(STATUTORY_TEST_PERSONAS).find(p => p.id === id);

const toUser = authUser => ({
  id: authUser.id,
  email: authUser.email,
  full_name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Citizen'
});

/** Roles come only from the database; the client never assumes one. */
async function resolveRole(userId) {
  const { data, error } = await supabase.from('user_roles').select('role').eq('user_id', userId);
  if (error) {
    console.error('[Saarthi Auth] Could not read user_roles:', error.message);
    return null;
  }
  const roles = (data || []).map(r => r.role);
  return ['admin', 'government', 'citizen'].find(r => roles.includes(r)) || null;
}

async function resolveProfile(user) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) throw new Error(`Your profile could not be loaded: ${error.message}`);
  if (data) return fromProfileRow(data);

  // No row yet, for example on a first OAuth sign-in
  const baseline = { id: user.id, full_name: user.full_name };
  const { data: inserted, error: insertError } = await supabase.from('profiles').upsert(baseline).select().single();
  if (insertError) console.warn('[Saarthi Auth] Profile could not be created:', insertError.message);
  return fromProfileRow(inserted) || baseline;
}

async function resolveHousehold(userId) {
  const { data, error } = await supabase.from('household_members').select('*').eq('profile_id', userId).order('created_at');
  if (error) throw new Error(`Your household could not be loaded: ${error.message}`);
  return data || [];
}

export function AuthProvider({ children }) {
  const { schemes, refreshSchemes } = useSchemes();

  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null); // 'citizen' | 'government' | 'admin'
  const [loading, setLoading] = useState(true);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  const [profile, setProfile] = useState(null);
  const [household, setHousehold] = useState([]);
  const [applications, setApplications] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [savedSchemes, setSavedSchemes] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState(null);
  const [profileSave, setProfileSave] = useState({ status: 'idle', error: null });

  const activeId = useRef(null);
  const inFlight = useRef(null);
  const profileRef = useRef(null);
  const householdRef = useRef([]);
  const pendingSave = useRef({ updates: {}, timer: null, waiters: [] });

  const applyProfile = useCallback(next => {
    profileRef.current = next;
    setProfile(next);
  }, []);
  const applyHousehold = useCallback(next => {
    householdRef.current = next;
    setHousehold(next);
  }, []);

  // Eligibility is derived, so it can never lag behind the profile, household, vault or registry
  const evaluations = useMemo(
    () => (profile?.id ? EligibilityEngine.evaluateEligibility(profile, household, schemes, documents) : []),
    [profile, household, schemes, documents]
  );

  const clearSession = useCallback(() => {
    clearTimeout(pendingSave.current.timer);
    pendingSave.current = { updates: {}, timer: null, waiters: [] };
    activeId.current = null;
    setUser(null);
    setRole(null);
    applyProfile(null);
    applyHousehold([]);
    setApplications([]);
    setDocuments([]);
    setSavedSchemes([]);
    setFeedbackList([]);
    setDataError(null);
    setProfileSave({ status: 'idle', error: null });
  }, [applyProfile, applyHousehold]);

  // ── Session ──
  const openSession = useCallback(authUser => {
    if (inFlight.current?.id === authUser.id) return inFlight.current.promise;

    const promise = (async () => {
      const nextUser = toUser(authUser);
      const nextRole = await resolveRole(authUser.id);
      let error = null;
      const [nextProfile, nextHousehold] = await Promise.all([
        resolveProfile(nextUser).catch(err => { error = err.message; return { id: nextUser.id, full_name: nextUser.full_name }; }),
        resolveHousehold(authUser.id).catch(err => { error = error || err.message; return []; })
      ]);
      localStorage.removeItem(DEMO_USER_KEY); // a real account always wins over a demo session
      activeId.current = authUser.id;
      applyProfile(nextProfile);
      applyHousehold(nextHousehold);
      setRole(nextRole);
      setUser(nextUser);
      setDataError(error);
      setLoading(false);
      return { user: nextUser, role: nextRole, profile: nextProfile };
    })().finally(() => { inFlight.current = null; });

    inFlight.current = { id: authUser.id, promise };
    return promise;
  }, [applyProfile, applyHousehold]);

  const openDemoSession = useCallback((demoUser, demoRole) => {
    const persona = personaOf(demoUser.id);
    writeJson(DEMO_USER_KEY, demoUser);
    localStorage.setItem(DEMO_ROLE_KEY, demoRole);
    activeId.current = demoUser.id;
    applyProfile(persona ? readJson(demoKey('profile', demoUser.id)) || persona.profile : null);
    applyHousehold(persona ? readJson(demoKey('household', demoUser.id)) || persona.household : []);
    setApplications([]);
    setDocuments([]);
    setDataError(null);
    setRole(demoRole);
    setUser(demoUser);
    setLoading(false);
  }, [applyProfile, applyHousehold]);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession()
      .then(({ data }) => {
        if (!mounted) return;
        if (data?.session?.user) return openSession(data.session.user);
        const demoUser = readJson(DEMO_USER_KEY);
        if (isDemoId(demoUser?.id)) openDemoSession(demoUser, localStorage.getItem(DEMO_ROLE_KEY) || 'citizen');
        else setLoading(false);
      })
      .catch(err => {
        console.error('[Saarthi Auth] Session could not be restored:', err.message);
        if (mounted) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      // Supabase holds a lock while this callback runs, so calls back into it must be deferred
      setTimeout(() => {
        if (!mounted) return;
        if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
        if (event === 'SIGNED_OUT') {
          if (!isDemoId(activeId.current)) clearSession();
        } else if (session?.user && ['SIGNED_IN', 'PASSWORD_RECOVERY'].includes(event) && activeId.current !== session.user.id) {
          // SIGNED_IN also fires on tab focus; the id check avoids discarding unsaved edits
          openSession(session.user).catch(err => {
            console.error('[Saarthi Auth] Session could not be opened:', err.message);
            setLoading(false);
          });
        }
      }, 0);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [openSession, openDemoSession, clearSession]);

  // ── Data that belongs to the signed-in citizen ──
  const loadCitizenData = useCallback(async userId => {
    if (!userId) return;
    setDataLoading(true);
    const demo = isDemoId(userId);
    const loadSaved = async () => {
      if (demo) return readJson(demoKey('saved', userId), []);
      const { data, error } = await supabase.from('saved_schemes').select('scheme_id').eq('profile_id', userId);
      if (error) throw new Error(`Saved schemes could not be loaded: ${error.message}`);
      return (data || []).map(s => s.scheme_id);
    };

    const [apps, docs, saved] = await Promise.allSettled([
      ApplicationsAPI.fetchUserApplications(userId),
      DocumentsAPI.fetchUserDocuments(userId, personaOf(userId)?.documents),
      loadSaved()
    ]);
    if (activeId.current !== userId) return; // the user switched accounts meanwhile

    if (apps.status === 'fulfilled') setApplications(apps.value);
    if (docs.status === 'fulfilled') setDocuments(docs.value);
    if (saved.status === 'fulfilled') setSavedSchemes(saved.value);
    const failed = [apps, docs, saved].find(r => r.status === 'rejected');
    if (failed) {
      console.error('[Saarthi]', failed.reason?.message);
      setDataError(failed.reason?.message || 'Some of your data could not be loaded.');
    }
    setDataLoading(false);
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    refreshSchemes();
    loadCitizenData(user.id);
  }, [user?.id, refreshSchemes, loadCitizenData]);

  // ── Authentication actions ──
  const signIn = async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { success: false, error: error.message };
      const { role: nextRole } = await openSession(data.user);
      if (!nextRole) {
        return { success: false, error: 'Signed in, but no role is assigned to this account. Please contact an administrator.' };
      }
      return { success: true, role: nextRole };
    } catch (err) {
      return { success: false, error: err.message || 'Unable to reach the sign-in service. Please try again.' };
    }
  };

  const signInWithGoogle = async (redirectTo = '/citizen/dashboard') => {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${redirectTo}`,
          queryParams: { access_type: 'offline', prompt: 'consent' }
        }
      });
      if (error) return { success: false, error: error.message };
      return { success: true, data };
    } catch (err) {
      return { success: false, error: err.message || 'Google sign-in could not be started.' };
    }
  };

  const signUp = async (email, password, fullName) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/citizen/login` }
      });
      if (error) return { success: false, error: error.message };
      if (data?.user?.identities?.length === 0) {
        return { success: false, error: 'An account with this email already exists. Please sign in instead.' };
      }
      // Without a session the address still has to be confirmed; nobody is signed in yet
      if (!data?.session) return { success: true, needsEmailVerification: true };

      const { role: nextRole } = await openSession(data.user);
      if (!nextRole) return { success: false, error: 'Account created, but no role was assigned. Please contact an administrator.' };
      return { success: true, needsEmailVerification: false, role: nextRole };
    } catch (err) {
      return { success: false, error: err.message || 'Registration is unavailable. Please try again.' };
    }
  };

  const forgotPassword = async email => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/citizen/login` });
      return error ? { success: false, error: error.message } : { success: true };
    } catch (err) {
      return { success: false, error: err.message || 'The reset email could not be sent.' };
    }
  };

  const completePasswordReset = async password => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { success: false, error: error.message };
    setPasswordRecovery(false);
    return { success: true };
  };

  const activateDemoPersona = async personaKey => {
    const persona = STATUTORY_TEST_PERSONAS[personaKey];
    if (!persona) return { success: false, error: 'Persona not found' };
    openDemoSession({ id: persona.id, email: `${personaKey}@demo.saarthi.example`, full_name: persona.name, is_demo: true }, 'citizen');
    return { success: true, persona };
  };

  const activateDemoGovernment = async (title = 'collector') => {
    const isCollector = title === 'collector';
    const demoUser = {
      id: 'demo-gov-official-01',
      email: `${title}@demo.saarthi.example`,
      full_name: isCollector ? 'Dr. Neha Verma' : 'Rajeev Sharma',
      title: isCollector ? 'District Collector (demo)' : 'Joint Secretary, DBT (demo)',
      is_demo: true
    };
    openDemoSession(demoUser, 'government');
    return { success: true, user: demoUser };
  };

  const activateDemoAdmin = async () => {
    const demoUser = {
      id: 'demo-admin-ops-01',
      email: 'operator@demo.saarthi.example',
      full_name: 'Demo Operator',
      title: 'Registry Administrator (demo)',
      is_demo: true
    };
    openDemoSession(demoUser, 'admin');
    return { success: true, user: demoUser };
  };

  // ── Profile ──
  const flushProfile = useCallback(async () => {
    const { updates, waiters, timer } = pendingSave.current;
    clearTimeout(timer);
    pendingSave.current = { updates: {}, timer: null, waiters: [] };
    const current = profileRef.current;
    let result = { success: true };

    if (current?.id && Object.keys(updates).length > 0) {
      if (isDemoId(current.id)) {
        writeJson(demoKey('profile', current.id), current);
      } else {
        const { row, extras } = toProfileRow(updates);
        const metadata = mergeExtras(current.passport_metadata, extras);
        const payload = { full_name: current.full_name?.trim() || 'Citizen', ...row, id: current.id, updated_at: new Date().toISOString() };
        // Written only when needed, so databases without the extended columns keep working
        if (Object.keys(metadata.extras).length > 0 || current.passport_metadata) payload.passport_metadata = metadata;
        const { error } = await supabase.from('profiles').upsert(payload);
        if (error) result = { success: false, error: error.message };
        else if (payload.passport_metadata) applyProfile({ ...profileRef.current, passport_metadata: metadata });
      }
    }
    setProfileSave(result.success ? { status: 'saved', error: null } : { status: 'error', error: result.error });
    waiters.forEach(resolve => resolve(result));
    return result;
  }, [applyProfile]);

  /** Applies edits at once and saves them after a short pause. Resolves with { success, error }. */
  const updateProfile = useCallback((updates, { immediate = false } = {}) => {
    const next = { ...profileRef.current, ...updates, updated_at: new Date().toISOString() };
    applyProfile(next);
    const pending = pendingSave.current;
    pending.updates = { ...pending.updates, ...updates };
    clearTimeout(pending.timer);
    setProfileSave({ status: 'saving', error: null });
    return new Promise(resolve => {
      pending.waiters.push(resolve);
      if (immediate) flushProfile();
      else pending.timer = setTimeout(flushProfile, SAVE_DELAY_MS);
    });
  }, [applyProfile, flushProfile]);

  // ── Household: the list changes only when the save succeeded ──
  const storeHousehold = next => {
    applyHousehold(next);
    if (isDemoId(user?.id)) writeJson(demoKey('household', user.id), next);
  };

  const addHouseholdMember = async member => {
    if (!user?.id) throw new Error('Sign in to manage your household.');
    const record = toHouseholdMember(member, user.id);
    if (!record.name) throw new Error('Enter the name of the household member.');
    if (!isDemoId(user.id)) {
      const { error } = await supabase.from('household_members').insert(record);
      if (error) throw new Error(`The member could not be saved: ${error.message}`);
    }
    storeHousehold([...householdRef.current, record]);
    return record;
  };

  const removeHouseholdMember = async id => {
    if (!isDemoId(user?.id)) {
      const { error } = await supabase.from('household_members').delete().eq('id', id);
      if (error) throw new Error(`The member could not be removed: ${error.message}`);
    }
    storeHousehold(householdRef.current.filter(m => m.id !== id));
  };

  // ── Saved schemes ──
  const toggleSaveScheme = async schemeId => {
    if (!user?.id) throw new Error('Sign in to save schemes.');
    const wasSaved = savedSchemes.includes(schemeId);
    const next = wasSaved ? savedSchemes.filter(id => id !== schemeId) : [...savedSchemes, schemeId];
    setSavedSchemes(next);

    if (isDemoId(user.id)) {
      writeJson(demoKey('saved', user.id), next);
      return !wasSaved;
    }
    const table = supabase.from('saved_schemes');
    const { error } = wasSaved
      ? await table.delete().eq('profile_id', user.id).eq('scheme_id', schemeId)
      : await table.insert({ profile_id: user.id, scheme_id: schemeId });
    if (error) {
      setSavedSchemes(current => (wasSaved ? [...current, schemeId] : current.filter(id => id !== schemeId)));
      throw new Error(`Saved schemes could not be updated: ${error.message}`);
    }
    return !wasSaved;
  };

  // ── Applications, documents, feedback ──
  const applyForScheme = async (schemeId, schemeName, notes = '') => {
    if (!user?.id) throw new Error('Sign in to apply for schemes.');
    const application = await ApplicationsAPI.createApplication(user.id, schemeId, schemeName, notes);
    setApplications(prev => [application, ...prev.filter(a => a.schemeId !== schemeId)]);
    return application;
  };

  const uploadDocument = async (file, metadata = {}) => {
    const doc = await DocumentsAPI.uploadDocument(user?.id, file, metadata, personaOf(user?.id)?.documents);
    setDocuments(prev => [doc, ...prev.filter(d => d.id !== doc.id)]);
    return doc;
  };

  const submitFeedback = async feedback => {
    const record = { id: `fb-${Date.now()}`, userId: user?.id || null, ...feedback };
    if (user?.id && !isDemoId(user.id)) {
      const { error } = await supabase.from('feedbacks').insert({
        user_id: user.id,
        context_type: feedback.contextType,
        context_id: feedback.contextId,
        context_title: feedback.contextTitle,
        sentiment: feedback.sentiment,
        reason: feedback.reason,
        comment: feedback.comment
      });
      if (error) throw new Error(`Feedback could not be sent: ${error.message}`);
    }
    setFeedbackList(prev => [record, ...prev]);
    return record;
  };

  const signOut = async () => {
    if (!isDemoId(user?.id)) {
      await flushProfile();
      await supabase.auth.signOut({ scope: 'local' }).catch(err => console.error('[Saarthi] Sign out error:', err.message));
    }
    Object.keys(localStorage)
      .filter(k => k.startsWith('saarthi_') && !KEPT_KEYS.includes(k))
      .forEach(k => localStorage.removeItem(k));
    setPasswordRecovery(false);
    clearSession();
  };

  return (
    <AuthContext.Provider value={{
      user,
      role,
      loading,
      isDemo: isDemoId(user?.id),
      isAuthenticated: Boolean(user),
      isCitizen: role === 'citizen',
      isGovernment: role === 'government',
      isAdmin: role === 'admin',
      passwordRecovery,
      signIn,
      signInWithGoogle,
      signUp,
      signOut,
      forgotPassword,
      completePasswordReset,
      activateDemoPersona,
      activateDemoGovernment,
      activateDemoAdmin,
      STATUTORY_TEST_PERSONAS,
      profile,
      profileSave,
      household,
      schemes,
      savedSchemes,
      evaluations,
      applications,
      documents,
      feedbackList,
      dataLoading,
      dataError,
      reloadData: () => loadCitizenData(user?.id),
      updateProfile,
      addHouseholdMember,
      removeHouseholdMember,
      toggleSaveScheme,
      applyForScheme,
      uploadDocument,
      submitFeedback
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
