import { describe, expect, it } from 'vitest';
import {
  dictionaries,
  en,
  it as itDict,
  translateApiError,
  translateRole,
  translateStatus,
} from '../src/index';

const EXPECTED_API_ERROR_CODES = [
  'VALIDATION_ERROR',
  'INVALID_CREDENTIALS',
  'ACCOUNT_SUSPENDED',
  'FIXTURE_AUTH_DISABLED',
  'UNAUTHENTICATED',
  'SESSION_EXPIRED',
  'SESSION_AUDIENCE_MISMATCH',
  'PLATFORM_ROLE_REQUIRED',
  'INSTITUTION_ACCESS_DENIED',
  'INSTITUTION_SCOPE_REQUIRED',
  'MEMBERSHIP_SUSPENDED',
  'EMAIL_ALREADY_EXISTS',
  'INSTITUTION_SLUG_CONFLICT',
  'INSTITUTION_SUSPENDED',
  'ROLE_ALREADY_ASSIGNED',
  'DUPLICATE_PENDING_REQUEST',
  'REQUEST_NOT_PENDING',
  'LAST_SYSTEM_ADMIN_GUARD',
  'LAST_INSTITUTION_ADMIN_GUARD',
  'ACCOUNT_PROVISIONING_DETAILS_REQUIRED',
  'NOT_FOUND',
  'INTERNAL_SERVER_ERROR',
  'NETWORK_ERROR',
] as const;

describe('@school-manager/i18n', () => {
  it('keeps identical non-empty translation keys across Italian and English', () => {
    const enKeys = Object.keys(en).sort();
    const itKeys = Object.keys(itDict).sort();

    expect(itKeys).toEqual(enKeys);

    for (const locale of ['it', 'en'] as const) {
      for (const [key, value] of Object.entries(dictionaries[locale])) {
        expect(value.trim().length, `Empty value for ${locale}.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('maps every OpenAPI error code to localized Italian and English messages', () => {
    for (const code of EXPECTED_API_ERROR_CODES) {
      const itMsg = translateApiError('it', code);
      const enMsg = translateApiError('en', code);

      expect(itMsg.length).toBeGreaterThan(0);
      expect(enMsg.length).toBeGreaterThan(0);
      if (code !== 'INTERNAL_SERVER_ERROR') {
        expect(itMsg).not.toBe(dictionaries.it['error.INTERNAL_SERVER_ERROR']);
        expect(enMsg).not.toBe(dictionaries.en['error.INTERNAL_SERVER_ERROR']);
      }
    }
  });

  it('translates roles and statuses in both languages', () => {
    expect(translateRole('it', 'teacher')).toBe('Docente');
    expect(translateRole('en', 'teacher')).toBe('Teacher');
    expect(translateStatus('it', 'PENDING')).toBe('In attesa');
    expect(translateStatus('en', 'PENDING')).toBe('Pending');
  });
});
