import axios from 'axios';
import { API_URL } from '../config';

/** Requests for accounts. Both return the session: { token, user }. */
const client = axios.create({ baseURL: `${API_URL}/api/auth` });

/** POST /api/auth/register */
export const registerRequest = async (credentials) => {
  const { data } = await client.post('/register', credentials);
  return { token: data.token, user: data.user };
};

/** POST /api/auth/login */
export const loginRequest = async (credentials) => {
  const { data } = await client.post('/login', credentials);
  return { token: data.token, user: data.user };
};
