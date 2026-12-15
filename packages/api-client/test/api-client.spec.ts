import { describe, expect, it, vi } from 'vitest';
import { createIdentityApiClient, IdentityApiError } from '../src/index';

describe('@school-manager/api-client', () => {
  it('injects x-session-portal header and credentials: include', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ institutions: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const client = createIdentityApiClient({
      baseUrl: 'http://localhost:3000/api/v1/',
      portal: 'platform_admin',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const list = await client.publicInstitutions.list();
    expect(list).toEqual([]);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/institutions/public',
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
        headers: { 'x-session-portal': 'platform_admin' },
      }),
    );
  });

  it('parses structured IdentityApiError from error responses', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          error: {
            code: 'LAST_SYSTEM_ADMIN_GUARD',
            message: 'Cannot revoke last system admin',
          },
        }),
        { status: 409, headers: { 'content-type': 'application/json' } },
      ),
    );

    const client = createIdentityApiClient({
      baseUrl: 'http://localhost:3000/api/v1',
      portal: 'platform_admin',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    await expect(client.platform.revokeSystemAdmin('acc-1')).rejects.toMatchObject({
      name: 'IdentityApiError',
      status: 409,
      code: 'LAST_SYSTEM_ADMIN_GUARD',
    } satisfies Partial<IdentityApiError>);
  });

  it('handles 204 No Content and network failures cleanly', async () => {
    const ok204 = vi.fn(async () => new Response(null, { status: 204 }));
    const client = createIdentityApiClient({
      baseUrl: 'http://localhost:3000/api/v1',
      portal: 'user_portal',
      fetchImpl: ok204 as unknown as typeof fetch,
    });
    await expect(client.auth.logout()).resolves.toBeUndefined();

    const failNet = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    const brokenClient = createIdentityApiClient({
      baseUrl: 'http://localhost:3000/api/v1',
      portal: 'user_portal',
      fetchImpl: failNet as unknown as typeof fetch,
    });
    await expect(brokenClient.me.getProfile()).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      status: 0,
    });
  });
});
