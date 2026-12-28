import { createContext } from 'react';

/** Who is logged in, shared with every component: { user, notice, login, register, logout } */
export const AuthContext = createContext(null);
