import { readJson, writeJson } from './session.js';

const KEY = 'saarthi_gov_settings';
export const GAP_LEVELS = [15, 20, 25, 30];
export const readGovSettings = () => {
  const gapAlert = readJson(KEY)?.gapAlert;
  return { gapAlert: GAP_LEVELS.includes(gapAlert) ? gapAlert : 25 };
};
export const saveGovSettings = settings => writeJson(KEY, settings);
