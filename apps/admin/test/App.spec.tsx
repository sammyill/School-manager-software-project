import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IdentityApiError,
  type IdentityApiClient,
  type PlatformSessionResponse,
} from '@school-manager/api-client';
import { I18nProvider } from '@school-manager/i18n';
import { App } from '../src/App';

afterEach(() => {
  cleanup();
});

function createMockAdminApi(): IdentityApiClient {
  return {
    auth: {
      login: vi.fn(),
      register: vi.fn(),
      adminLogin: vi.fn(),
      logout: vi.fn(async () => undefined),
    },
    publicInstitutions: { list: vi.fn(async () => []) },
    me: {} as IdentityApiClient['me'],
    institutionAdmin: {} as IdentityApiClient['institutionAdmin'],
    platform: {
      getSession: vi.fn(async () => {
        throw new IdentityApiError(401, 'UNAUTHENTICATED', 'Unauthenticated');
      }),
      listInstitutions: vi.fn(async () => [
        {
          id: 'inst-smart',
          slug: 'its-smart-academy',
          name: 'ITS Smart Academy',
          status: 'ACTIVE' as const,
          createdAt: '2026-12-11T10:00:00.000Z',
          updatedAt: '2026-12-11T10:00:00.000Z',
        },
      ]),
      createInstitution: vi.fn(),
      updateInstitution: vi.fn(),
      listAccounts: vi.fn(async () => [
        {
          id: 'acc-sysadmin',
          email: 'sysadmin@dev.schoolmanager.local',
          displayName: 'System Administrator (Dev)',
          status: 'ACTIVE' as const,
          platformRoles: ['system_admin' as const],
          createdAt: '2026-12-11T10:00:00.000Z',
          updatedAt: '2026-12-11T10:00:00.000Z',
        },
      ]),
      createAccount: vi.fn(),
      updateAccount: vi.fn(),
      grantSystemAdmin: vi.fn(),
      revokeSystemAdmin: vi.fn(async () => {
        throw new IdentityApiError(
          409,
          'LAST_SYSTEM_ADMIN_GUARD',
          'Cannot revoke last active system_admin',
        );
      }),
      listInstitutionAdmins: vi.fn(async () => []),
      appointInstitutionAdmin: vi.fn(),
      revokeInstitutionAdmin: vi.fn(),
      listMembershipRequests: vi.fn(async () => []),
      approveMembershipRequest: vi.fn(),
      rejectMembershipRequest: vi.fn(),
      listAuditLogs: vi.fn(async () => []),
    },
  };
}

describe('apps/admin', () => {
  it('shows localized PLATFORM_ROLE_REQUIRED error when a non-superadmin tries to sign in', async () => {
    const api = createMockAdminApi();
    vi.mocked(api.auth.adminLogin).mockRejectedValueOnce(
      new IdentityApiError(403, 'PLATFORM_ROLE_REQUIRED', 'Platform role required'),
    );

    render(
      <I18nProvider initialLocale="it">
        <App api={api} />
      </I18nProvider>,
    );

    await screen.findByText('Accesso Amministrazione Piattaforma');
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'student.smart@dev.schoolmanager.local' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'school-dev-2026!' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Accedi come Amministratore di sistema' }),
    );

    await screen.findByText(
      'È richiesto il ruolo di Amministratore di sistema per accedere a questo portale.',
    );
  });

  it('renders institutions and displays localized LAST_SYSTEM_ADMIN_GUARD on accounts tab', async () => {
    const session: PlatformSessionResponse = {
      session: {
        id: 'sess-admin',
        audience: 'platform_admin',
        expiresAt: '2026-12-16T00:00:00.000Z',
      },
      account: {
        id: 'acc-sysadmin',
        email: 'sysadmin@dev.schoolmanager.local',
        displayName: 'System Administrator (Dev)',
        status: 'ACTIVE',
      },
      platform: {
        roles: ['system_admin'],
        permissions: ['platform.admin.access'],
      },
    };

    const api = createMockAdminApi();
    vi.mocked(api.platform.getSession).mockResolvedValue(session);

    render(
      <I18nProvider initialLocale="en">
        <App api={api} />
      </I18nProvider>,
    );

    await screen.findByText('ITS Smart Academy');

    fireEvent.click(screen.getByRole('button', { name: 'Accounts' }));
    await screen.findByText('System Administrator (Dev)');

    fireEvent.click(screen.getByRole('button', { name: 'Revoke System Admin' }));
    await screen.findByText(
      'Cannot suspend or demote the last active System Administrator.',
    );
  });
});
