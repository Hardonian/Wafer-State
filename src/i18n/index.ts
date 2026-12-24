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
  missingByLocale: Record<LocaleId, string[]>;
} {
  const baseKeys = Object.keys(en) as TranslationKey[];
  const missingByLocale: Record<LocaleId, string[]> = { en: [], es: [], ja: [], zh: [] };
  let ok = true;
  for (const loc of ['en', 'es', 'ja', 'zh'] as LocaleId[]) {
    const dict = LOCALES[loc] as Record<string, string>;
    for (const k of baseKeys) {
      if (!dict[k] || dict[k].trim().length === 0) {
        missingByLocale[loc].push(k);
        ok = false;
      }
    }
  }
  return { ok, missingByLocale };
}
