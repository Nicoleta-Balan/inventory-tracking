import { vi } from 'vitest';

/** The functions that itemsApi.js gives to axios interceptors, kept here so a test can run them */
export const interceptors = {};

/**
 * A fake axios client for the component tests, so they never send real requests.
 * In a test file: vi.mock('axios', async () => (await import('../test/mockAxios')).axiosModule);
 */
export const client = {
  interceptors: {
    request: {
      use: (onRequest) => {
        interceptors.onRequest = onRequest;
      },
    },
    response: {
      use: (onSuccess, onError) => {
        if (onError) interceptors.onError = onError;
      },
    },
  },
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
};

export const axiosModule = { default: { create: () => client } };

/** An error with the same shape as the one axios throws for a 4xx or 5xx answer */
export const httpError = (status, data) =>
  Object.assign(new Error(`Request failed with status ${status}`), { response: { status, data } });
