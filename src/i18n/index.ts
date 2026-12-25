import { ALL_SCENARIOS } from '../data/campaigns';
import { FABIPEDIA_ENTRIES } from '../data/fabipedia';
import en from './en.json';
import es from './es.json';
import ja from './ja.json';
import zh from './zh.json';

export type LocaleId = 'en' | 'es' | 'ja' | 'zh';
export type TranslationKey = keyof typeof en;

export const LOCALES: Record<LocaleId, Record<TranslationKey, string>> = {
  en,
  es,
  ja,
  zh,
};

export const LOCALE_LIST: { id: LocaleId; label: string }[] = [
  { id: 'en', label: 'EN' },
  { id: 'es', label: 'ES' },
  { id: 'ja', label: 'JA' },
  { id: 'zh', label: 'ZH' },
];

export function t(locale: LocaleId, key: TranslationKey): string {
  return LOCALES[locale]?.[key] ?? en[key] ?? key;
}

export function auditLocaleCompleteness(): {
  ok: boolean;
  keyCount: number;
  missingByLocale: Record<LocaleId, string[]>;
  missingContentKeys: string[];
} {
  const baseKeys = Object.keys(en) as TranslationKey[];
  const missingByLocale: Record<LocaleId, string[]> = { en: [], es: [], ja: [], zh: [] };
  const missingContentKeys: string[] = [];
  let ok = true;

  // Verify every Campaign Act, Challenge Scenario, and all 72 Fabipedia entries exist in en.json
  const enRecord = en as Record<string, string>;
  for (const sc of ALL_SCENARIOS) {
    const k = `campaign.${sc.id}.title`;
    if (!enRecord[k]) {
      missingContentKeys.push(k);
      ok = false;
    }
  }
  for (const entry of FABIPEDIA_ENTRIES) {
    const k = `fab.${entry.id}`;
    if (!enRecord[k]) {
      missingContentKeys.push(k);
      ok = false;
    }
  }

  for (const loc of ['en', 'es', 'ja', 'zh'] as LocaleId[]) {
    const dict = LOCALES[loc] as Record<string, string>;
    for (const k of baseKeys) {
      if (!dict[k] || dict[k].trim().length === 0) {
        missingByLocale[loc].push(k);
        ok = false;
      }
    }
  }
  return { ok, keyCount: baseKeys.length, missingByLocale, missingContentKeys };
}
