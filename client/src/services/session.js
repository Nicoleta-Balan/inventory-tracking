/**
 * The session is what the server sends after login: { token, user: { id, email } }.
 * It is kept in localStorage, so the user stays logged in after a refresh. The price is that any script
 * running in the page could read the token, which is why the server lets it expire.
 */
export const SESSION_KEY = 'inventory.session';

/** Returns the saved session, or null when nobody is logged in */
export const loadSession = () => {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY));
    return session?.token && session.user ? session : null;
  } catch {
    return null; // the saved text was damaged
  }
};

export const saveSession = (session) => localStorage.setItem(SESSION_KEY, JSON.stringify(session));

export const clearSession = () => localStorage.removeItem(SESSION_KEY);
