// Copies the eligibility engine into the edge function bundle so server and client never diverge.
import { copyFileSync, mkdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
mkdirSync(new URL('supabase/functions/_shared/', root), { recursive: true });
copyFileSync(new URL('src/engine/eligibilityEngine.js', root), new URL('supabase/functions/_shared/eligibilityEngine.js', root));
console.log('Engine synced to supabase/functions/_shared/eligibilityEngine.js');
