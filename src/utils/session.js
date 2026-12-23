/** Demo sessions live entirely in this browser and must never read from or write to the backend. */
export const DEMO_USER_KEY = 'saarthi_demo_user';

export const isDemoId = id => typeof id === 'string' && id.startsWith('demo-');

export const readJson = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    // Storage can be full or blocked; the session keeps working from memory
    console.warn(`[Saarthi] Could not cache ${key}:`, err.message);
    return false;
  }
};

export const isDemoSession = () => isDemoId(readJson(DEMO_USER_KEY)?.id);

/** Demo operator work that survives signing out, so a citizen demo can show its effect. */
export const DEMO_REGISTRY_KEYS = {
  overrides: 'saarthi_registry_overrides',
  reviews: 'saarthi_registry_reviews',
  audit: 'saarthi_registry_audit'
};
