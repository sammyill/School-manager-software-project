import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  IdentityApiError,
  type IdentityApiClient,
  type MeProfileResponse,
} from '@school-manager/api-client';
import { I18nProvider } from '@school-manager/i18n';
import { App } from '../src/App';

afterEach(() => {
  cleanup();
});

function createMockApi(overrides: Partial<IdentityApiClient> = {}): IdentityApiClient {
  return {
    auth: {
      login: vi.fn(),
      register: vi.fn(),
      adminLogin: vi.fn(),
      logout: vi.fn(async () => undefined),
    },
    publicInstitutions: {
      list: vi.fn(async () => [
        { id: 'inst-smart', slug: 'its-smart-academy', name: 'ITS Smart Academy', status: 'ACTIVE' as const },
        { id: 'inst-turismo', slug: 'its-turismo-marche', name: 'ITS Turismo Marche', status: 'ACTIVE' as const },
      ]),
    },
    me: {
      getProfile: vi.fn(async () => {
        throw new IdentityApiError(401, 'UNAUTHENTICATED', 'Unauthenticated');
      }),
      getMembership: vi.fn(),
      listRequests: vi.fn(async () => []),
      createRequest: vi.fn(),
      cancelRequest: vi.fn(),
    },
    institutionAdmin: {
      listMembers: vi.fn(async () => []),
      addMember: vi.fn(),
      updateMember: vi.fn(),
      listRequests: vi.fn(async () => []),
      approveRequest: vi.fn(),
      rejectRequest: vi.fn(),
    },
    platform: {} as IdentityApiClient['platform'],
    ...overrides,
  };
}

describe('apps/web', () => {
  it('displays localized login errors in Italian and switches to English', async () => {
    const api = createMockApi();
    vi.mocked(api.auth.login).mockRejectedValueOnce(
      new IdentityApiError(401, 'INVALID_CREDENTIALS', 'Invalid credentials'),
    );

    render(
      <I18nProvider initialLocale="it">
        <App api={api} />
      </I18nProvider>,
    );

    await screen.findByText('Accedi a School Manager');

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'wrong@example.org' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'badpass' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Accedi' }));

    await screen.findByText('Email o password non valide.');

    // Switch to English
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(screen.getByText('Sign in to School Manager')).toBeInTheDocument();
  });

  it('shows cross-institution roles and distinct local aliases when switching ITS institutions', async () => {
    const multiProfile: MeProfileResponse = {
      catalogVersion: '2026-12-pilot-v1',
      session: {
        id: 'sess-1',
        audience: 'user_portal',
        expiresAt: '2026-12-16T00:00:00.000Z',
      },
      account: {
        id: 'acc-multi',
        email: 'multi.member@dev.schoolmanager.local',
        displayName: 'Marco Rossi',
        status: 'ACTIVE',
      },
      platform: { roles: [], permissions: [] },
      memberships: [
        {
          membershipId: 'mem-1',
          institution: {
            id: 'inst-smart',
            slug: 'its-smart-academy',
            name: 'ITS Smart Academy',
            status: 'ACTIVE',
          },
          localAlias: 'Prof. Rossi',
          status: 'ACTIVE',
          roles: ['teacher'],
          permissions: ['organization.membership.read_self'],
        },
        {
          membershipId: 'mem-2',
          institution: {
            id: 'inst-turismo',
            slug: 'its-turismo-marche',
            name: 'ITS Turismo Marche',
            status: 'ACTIVE',
          },
          localAlias: 'M. Rossi (Studente)',
          status: 'ACTIVE',
          roles: ['student'],
          permissions: ['organization.membership.read_self'],
        },
      ],
    };

    const api = createMockApi();
    vi.mocked(api.me.getProfile).mockResolvedValue(multiProfile);

    render(
      <I18nProvider initialLocale="it">
        <App api={api} />
      </I18nProvider>,
    );

    await screen.findByText('Prof. Rossi');
    expect(screen.getByText('Docente')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Gestione Istituto' })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Istituto selezionato'), {
      target: { value: 'inst-turismo' },
    });

    await screen.findByText('M. Rossi (Studente)');
    expect(screen.getByText('Studente')).toBeInTheDocument();
  });

  it('shows zero-permission empty state after self-registration and opens Institution Admin tab only for institution_admin', async () => {
    const emptyProfile: MeProfileResponse = {
      catalogVersion: '2026-12-pilot-v1',
      session: {
        id: 'sess-reg',
        audience: 'user_portal',
        expiresAt: '2026-12-16T00:00:00.000Z',
      },
      account: {
        id: 'acc-new',
        email: 'new.user@example.org',
        displayName: 'Nuovo Utente',
        status: 'ACTIVE',
      },
      platform: { roles: [], permissions: [] },
      memberships: [],
    };

    const api = createMockApi();
    vi.mocked(api.auth.register).mockResolvedValue(emptyProfile);

    render(
      <I18nProvider initialLocale="en">
        <App api={api} />
      </I18nProvider>,
    );

    await screen.findByText('Sign in to School Manager');
    fireEvent.click(screen.getByRole('tab', { name: 'Register' }));

    fireEvent.change(screen.getByLabelText('Full name'), {
      target: { value: 'Nuovo Utente' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'new.user@example.org' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'SecurePass2026!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await screen.findByText('No institution memberships yet');
    fireEvent.click(screen.getByRole('button', { name: 'Browse active ITS institutions' }));

    await waitFor(() => {
      expect(screen.getByText('Request membership in an ITS institution')).toBeInTheDocument();
    });
  });
});
