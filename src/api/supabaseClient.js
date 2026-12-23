import { createClient } from '@supabase/supabase-js';

const readEnv = key =>
  (typeof import.meta !== 'undefined' && import.meta.env?.[key]) ||
  (typeof process !== 'undefined' && process.env?.[key]) || '';

const SUPABASE_URL = readEnv('VITE_SUPABASE_URL');
const SUPABASE_ANON_KEY = readEnv('VITE_SUPABASE_ANON_KEY');

/** False when no backend is configured; the demo personas still work without one. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const BACKEND_MISSING_MESSAGE =
  'Accounts are unavailable because no backend is configured. Use a demo persona, or set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.';

// Answers every request locally instead of letting the whole app crash or wait on a missing server
const unavailableFetch = async () => new Response(
  JSON.stringify({ message: BACKEND_MISSING_MESSAGE, msg: BACKEND_MISSING_MESSAGE, code: 'BACKEND_NOT_CONFIGURED' }),
  { status: 501, headers: { 'Content-Type': 'application/json' } }
);

if (!isSupabaseConfigured) {
  console.warn(`[Saarthi] ${BACKEND_MISSING_MESSAGE}`);
}

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : createClient('http://backend.invalid', 'not-configured', { global: { fetch: unavailableFetch } });

export default supabase;
