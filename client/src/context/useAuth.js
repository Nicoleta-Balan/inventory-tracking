import { useContext } from 'react';
import { AuthContext } from './AuthContext';

/** The way components read the login state. Works only inside <AuthProvider>. */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
};
