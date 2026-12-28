import axios from 'axios';
import { API_URL } from '../config';
import { loadSession } from './session';

/**
 * All requests about items are in this file, so the components never use axios directly.
 * Errors are not caught here: the page that made the request decides what to show.
 */
const client = axios.create({ baseURL: `${API_URL}/api/items` });

/** Sent to the page when the server no longer accepts the token. AuthProvider listens for it. */
export const UNAUTHORIZED_EVENT = 'inventory:unauthorized';

// Runs before every request: adds the token that proves who is logged in
client.interceptors.request.use((config) => {
  const session = loadSession();
  if (session) config.headers.Authorization = `Bearer ${session.token}`;
  return config;
});

// Runs after every answer: 401 means the login is over
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    return Promise.reject(error); // the page that made the request still gets the error
  }
);

/** GET /api/items - the items that match the filters, already sorted, plus their total value */
export const getItems = async (params, signal) => {
  const { data } = await client.get('', { params, signal });
  return { items: data.items, totalValue: data.totalValue };
};

/** GET /api/items/:id */
export const getItem = async (id, signal) => {
  const { data } = await client.get(`/${encodeURIComponent(id)}`, { signal });
  return data.item;
};

/** POST /api/items */
export const createItem = async (payload) => {
  const { data } = await client.post('', payload);
  return data.item;
};

/** PUT /api/items/:id */
export const updateItem = async (id, payload) => {
  const { data } = await client.put(`/${encodeURIComponent(id)}`, payload);
  return data.item;
};

/** DELETE /api/items/:id */
export const deleteItem = async (id) => {
  await client.delete(`/${encodeURIComponent(id)}`);
};

/** GET /api/items/export.csv - the file content, as a Blob */
export const getItemsCsv = async (params) => {
  const { data } = await client.get('/export.csv', { params, responseType: 'blob' });
  return data;
};

/** Turns an axios error into a sentence for the user. */
export const getErrorMessage = (error, fallback) => {
  if (!error.response) return 'The server cannot be reached. Check that it is running, then try again.';
  return error.response.data?.message ?? fallback;
};
