import { useEffect, useState } from 'react';
import { loginRequest, registerRequest } from '../services/authApi';
import { UNAUTHORIZED_EVENT } from '../services/itemsApi';
import { clearSession, loadSession, saveSession } from '../services/session';
import { AuthContext } from './AuthContext';

/** Keeps the session in state and in localStorage, and gives it to the whole app. */
const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(loadSession); // null when nobody is logged in
  const [notice, setNotice] = useState(null); // shown on the login page when the server ended the session

  const startSession = (newSession) => {
    saveSession(newSession);
    setSession(newSession);
    setNotice(null);
  };

  const login = async (credentials) => startSession(await loginRequest(credentials));
  const register = async (credentials) => startSession(await registerRequest(credentials));

  const logout = () => {
    clearSession();
    setSession(null);
  };

  useEffect(() => {
    // The server answered 401, for example because the token expired
    const onUnauthorized = () => {
      clearSession();
      setSession(null);
      setNotice('Your session has ended. Log in again.');
    };
    // Someone logged in or out in another tab of the same browser
    const onStorage = () => setSession(loadSession());

    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, notice, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
