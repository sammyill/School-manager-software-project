import { createIdentityApiClient } from '@school-manager/api-client';

const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4300/api/v1';

export const webApi = createIdentityApiClient({
  baseUrl: apiBaseUrl,
  portal: 'user_portal',
});
