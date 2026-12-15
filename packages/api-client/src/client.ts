import type {
  AccountStatus,
  AuditLogView,
  AuditScope,
  InstitutionMemberView,
  InstitutionMembershipRequestView,
  InstitutionRoleKey,
  InstitutionStatus,
  InstitutionSummary,
  MembershipRequestStatus,
  MembershipStatus,
  MembershipView,
  MeProfileResponse,
  PlatformAccountView,
  PlatformAdminRequestView,
  PlatformInstitutionAdminView,
  PlatformInstitutionView,
  PlatformSessionResponse,
  UserMembershipRequestView,
} from './types';

export class IdentityApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'IdentityApiError';
  }
}

export interface IdentityApiClientOptions {
  baseUrl: string;
  portal: 'user_portal' | 'platform_admin';
  fetchImpl?: typeof fetch;
}

export function createIdentityApiClient(options: IdentityApiClientOptions) {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  const fetchFn = options.fetchImpl ?? fetch;

  async function requestJson<T>(
    path: string,
    init: { method?: string; body?: unknown } = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      'x-session-portal': options.portal,
    };
    if (init.body !== undefined) {
      headers['content-type'] = 'application/json';
    }

    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        method: init.method ?? 'GET',
        credentials: 'include',
        headers,
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      });
    } catch (error) {
      throw new IdentityApiError(
        0,
        'NETWORK_ERROR',
        error instanceof Error ? error.message : 'Network error',
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const errorObj =
        payload &&
        typeof payload === 'object' &&
        'error' in payload &&
        payload.error &&
        typeof payload.error === 'object'
          ? (payload.error as {
              code?: string;
              message?: string;
              details?: Record<string, unknown>;
            })
          : null;

      throw new IdentityApiError(
        response.status,
        errorObj?.code ?? 'INTERNAL_SERVER_ERROR',
        errorObj?.message ?? `HTTP ${response.status}`,
        errorObj?.details,
      );
    }

    return payload as T;
  }

  return {
    auth: {
      login(body: { email: string; password: string }) {
        return requestJson<MeProfileResponse>('/auth/login', {
          method: 'POST',
          body: { ...body, clientType: 'web' },
        });
      },
      register(body: { email: string; password: string; displayName: string }) {
        return requestJson<MeProfileResponse>('/auth/register', {
          method: 'POST',
          body: { ...body, clientType: 'web' },
        });
      },
      adminLogin(body: { email: string; password: string }) {
        return requestJson<MeProfileResponse>('/auth/admin/login', {
          method: 'POST',
          body,
        });
      },
      logout() {
        return requestJson<void>('/auth/logout', { method: 'POST' });
      },
    },

    publicInstitutions: {
      async list(): Promise<InstitutionSummary[]> {
        const res = await requestJson<{ institutions: InstitutionSummary[] }>(
          '/institutions/public',
        );
        return res.institutions;
      },
    },

    me: {
      getProfile() {
        return requestJson<MeProfileResponse>('/me');
      },
      getMembership(institutionId: string) {
        return requestJson<MembershipView>(
          `/me/memberships/${encodeURIComponent(institutionId)}`,
        );
      },
      async listRequests(): Promise<UserMembershipRequestView[]> {
        const res = await requestJson<{ requests: UserMembershipRequestView[] }>(
          '/me/membership-requests',
        );
        return res.requests;
      },
      createRequest(body: {
        institutionId: string;
        requestedRoleKey: InstitutionRoleKey;
        localAlias?: string | null;
        note?: string | null;
      }) {
        return requestJson<UserMembershipRequestView>(
          '/me/membership-requests',
          { method: 'POST', body },
        );
      },
      cancelRequest(requestId: string) {
        return requestJson<void>(
          `/me/membership-requests/${encodeURIComponent(requestId)}`,
          { method: 'DELETE' },
        );
      },
    },

    institutionAdmin: {
      async listMembers(institutionId: string): Promise<InstitutionMemberView[]> {
        const res = await requestJson<{ members: InstitutionMemberView[] }>(
          `/institutions/${encodeURIComponent(institutionId)}/members`,
        );
        return res.members;
      },
      addMember(
        institutionId: string,
        body: {
          email: string;
          roles: InstitutionRoleKey[];
          localAlias?: string | null;
          displayName?: string;
          initialPassword?: string;
        },
      ) {
        return requestJson<InstitutionMemberView>(
          `/institutions/${encodeURIComponent(institutionId)}/members`,
          { method: 'POST', body },
        );
      },
      updateMember(
        institutionId: string,
        membershipId: string,
        body: {
          localAlias?: string | null;
          status?: MembershipStatus;
          roles?: InstitutionRoleKey[];
        },
      ) {
        return requestJson<InstitutionMemberView>(
          `/institutions/${encodeURIComponent(institutionId)}/members/${encodeURIComponent(membershipId)}`,
          { method: 'PATCH', body },
        );
      },
      async listRequests(
        institutionId: string,
        status?: MembershipRequestStatus,
      ): Promise<InstitutionMembershipRequestView[]> {
        const qs = status ? `?status=${encodeURIComponent(status)}` : '';
        const res = await requestJson<{
          requests: InstitutionMembershipRequestView[];
        }>(
          `/institutions/${encodeURIComponent(institutionId)}/membership-requests${qs}`,
        );
        return res.requests;
      },
      approveRequest(institutionId: string, requestId: string) {
        return requestJson<{
          requestId: string;
          membershipId: string;
          status: 'APPROVED';
        }>(
          `/institutions/${encodeURIComponent(institutionId)}/membership-requests/${encodeURIComponent(requestId)}/approve`,
          { method: 'POST' },
        );
      },
      rejectRequest(
        institutionId: string,
        requestId: string,
        rejectionReason?: string | null,
      ) {
        return requestJson<{ requestId: string; status: 'REJECTED' }>(
          `/institutions/${encodeURIComponent(institutionId)}/membership-requests/${encodeURIComponent(requestId)}/reject`,
          {
            method: 'POST',
            body: { rejectionReason: rejectionReason ?? null },
          },
        );
      },
    },

    platform: {
      getSession() {
        return requestJson<PlatformSessionResponse>('/platform/session');
      },
      async listInstitutions(): Promise<PlatformInstitutionView[]> {
        const res = await requestJson<{
          institutions: PlatformInstitutionView[];
        }>('/platform/institutions');
        return res.institutions;
      },
      createInstitution(body: {
        slug: string;
        name: string;
        status?: InstitutionStatus;
      }) {
        return requestJson<PlatformInstitutionView>('/platform/institutions', {
          method: 'POST',
          body,
        });
      },
      updateInstitution(
        institutionId: string,
        body: { slug?: string; name?: string; status?: InstitutionStatus },
      ) {
        return requestJson<PlatformInstitutionView>(
          `/platform/institutions/${encodeURIComponent(institutionId)}`,
          { method: 'PATCH', body },
        );
      },
      async listAccounts(): Promise<PlatformAccountView[]> {
        const res = await requestJson<{ accounts: PlatformAccountView[] }>(
          '/platform/accounts',
        );
        return res.accounts;
      },
      createAccount(body: {
        email: string;
        displayName: string;
        password: string;
        grantSystemAdmin?: boolean;
      }) {
        return requestJson<PlatformAccountView>('/platform/accounts', {
          method: 'POST',
          body,
        });
      },
      updateAccount(
        accountId: string,
        body: { displayName?: string; status?: AccountStatus },
      ) {
        return requestJson<PlatformAccountView>(
          `/platform/accounts/${encodeURIComponent(accountId)}`,
          { method: 'PATCH', body },
        );
      },
      grantSystemAdmin(accountId: string) {
        return requestJson<PlatformAccountView>(
          `/platform/accounts/${encodeURIComponent(accountId)}/platform-roles/system_admin`,
          { method: 'PUT' },
        );
      },
      revokeSystemAdmin(accountId: string) {
        return requestJson<PlatformAccountView>(
          `/platform/accounts/${encodeURIComponent(accountId)}/platform-roles/system_admin`,
          { method: 'DELETE' },
        );
      },
      async listInstitutionAdmins(
        institutionId: string,
      ): Promise<PlatformInstitutionAdminView[]> {
        const res = await requestJson<{
          admins: PlatformInstitutionAdminView[];
        }>(`/platform/institutions/${encodeURIComponent(institutionId)}/admins`);
        return res.admins;
      },
      appointInstitutionAdmin(
        institutionId: string,
        body: { accountId?: string; email?: string; localAlias?: string | null },
      ) {
        return requestJson<PlatformInstitutionAdminView>(
          `/platform/institutions/${encodeURIComponent(institutionId)}/admins`,
          { method: 'POST', body },
        );
      },
      revokeInstitutionAdmin(institutionId: string, accountId: string) {
        return requestJson<void>(
          `/platform/institutions/${encodeURIComponent(institutionId)}/admins/${encodeURIComponent(accountId)}`,
          { method: 'DELETE' },
        );
      },
      async listMembershipRequests(params?: {
        status?: MembershipRequestStatus;
        institutionId?: string;
      }): Promise<PlatformAdminRequestView[]> {
        const query = new URLSearchParams();
        if (params?.status) query.set('status', params.status);
        if (params?.institutionId)
          query.set('institutionId', params.institutionId);
        const qs = query.toString() ? `?${query.toString()}` : '';
        const res = await requestJson<{
          requests: PlatformAdminRequestView[];
        }>(`/platform/membership-requests${qs}`);
        return res.requests;
      },
      approveMembershipRequest(requestId: string) {
        return requestJson<{
          requestId: string;
          membershipId: string;
          status: 'APPROVED';
        }>(
          `/platform/membership-requests/${encodeURIComponent(requestId)}/approve`,
          { method: 'POST' },
        );
      },
      rejectMembershipRequest(
        requestId: string,
        rejectionReason?: string | null,
      ) {
        return requestJson<{ requestId: string; status: 'REJECTED' }>(
          `/platform/membership-requests/${encodeURIComponent(requestId)}/reject`,
          {
            method: 'POST',
            body: { rejectionReason: rejectionReason ?? null },
          },
        );
      },
      async listAuditLogs(params?: {
        scope?: AuditScope;
        institutionId?: string;
        limit?: number;
      }): Promise<AuditLogView[]> {
        const query = new URLSearchParams();
        if (params?.scope) query.set('scope', params.scope);
        if (params?.institutionId)
          query.set('institutionId', params.institutionId);
        if (params?.limit) query.set('limit', String(params.limit));
        const qs = query.toString() ? `?${query.toString()}` : '';
        const res = await requestJson<{ logs: AuditLogView[] }>(
          `/platform/audit-logs${qs}`,
        );
        return res.logs;
      },
    },
  };
}

export type IdentityApiClient = ReturnType<typeof createIdentityApiClient>;
