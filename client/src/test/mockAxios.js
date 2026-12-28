import { vi } from 'vitest';

/**
 * A fake axios client for the component tests, so they never send real requests.
 * In a test file: vi.mock('axios', async () => (await import('../test/mockAxios')).axiosModule);
 */
export const client = { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() };

export const axiosModule = { default: { create: () => client } };

/** An error with the same shape as the one axios throws for a 4xx or 5xx answer */
export const httpError = (status, data) =>
  Object.assign(new Error(`Request failed with status ${status}`), { response: { status, data } });
