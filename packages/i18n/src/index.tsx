import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { en, type TranslationDictionary, type TranslationKey } from './locales/en';
import { it } from './locales/it';

export type SupportedLocale = 'it' | 'en';

export const LOCALE_STORAGE_KEY = 'school_manager_locale';

export const dictionaries: Readonly<Record<SupportedLocale, TranslationDictionary>> = {
  it,
  en,
};

export function translate(locale: SupportedLocale, key: TranslationKey): string {
  return dictionaries[locale][key];
}

export function translateApiError(
  locale: SupportedLocale,
  errorCode: string | undefined,
): string {
  if (errorCode) {
    const key = `error.${errorCode}` as TranslationKey;
    if (key in dictionaries[locale]) {
      return dictionaries[locale][key];
    }
  }
  return dictionaries[locale]['error.INTERNAL_SERVER_ERROR'];
}

export function translateRole(locale: SupportedLocale, roleKey: string): string {
  const key = `role.${roleKey}` as TranslationKey;
  if (key in dictionaries[locale]) {
    return dictionaries[locale][key];
  }
  return roleKey;
}

export function translateStatus(locale: SupportedLocale, status: string): string {
  const key = `status.${status}` as TranslationKey;
  if (key in dictionaries[locale]) {
    return dictionaries[locale][key];
  }
  return status;
}

function detectInitialLocale(defaultLocale?: SupportedLocale): SupportedLocale {
  if (defaultLocale) {
    return defaultLocale;
  }
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (stored === 'it' || stored === 'en') {
        return stored;
      }
    } catch {
      // Ignore storage access errors
    }
    const browserLang = window.navigator.language?.toLowerCase() ?? '';
    if (browserLang.startsWith('en')) {
      return 'en';
    }
  }
  return 'it';
}

export interface I18nContextValue {
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
  t: (key: TranslationKey) => string;
  tError: (errorCode: string | undefined) => string;
  tRole: (roleKey: string) => string;
  tStatus: (status: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  children,
  initialLocale,
}: {
  children: ReactNode;
  initialLocale?: SupportedLocale;
}) {
  const [locale, setLocaleState] = useState<SupportedLocale>(() =>
    detectInitialLocale(initialLocale),
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setLocale = useCallback((next: SupportedLocale) => {
    setLocaleState(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key) => translate(locale, key),
      tError: (code) => translateApiError(locale, code),
      tRole: (roleKey) => translateRole(locale, roleKey),
      tStatus: (status) => translateStatus(locale, status),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider.');
  }
  return ctx;
}

export { en, it, type TranslationDictionary, type TranslationKey };
