// Copies the eligibility engine into the edge function bundle so server and client never diverge.
import { copyFileSync, mkdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
mkdirSync(new URL('supabase/functions/_shared/', root), { recursive: true });
for (const file of ['eligibilityEngine.js', 'schemeConditions.js']) {
  copyFileSync(new URL(`src/engine/${file}`, root), new URL(`supabase/functions/_shared/${file}`, root));
}
console.log('Engine synced to supabase/functions/_shared/');
