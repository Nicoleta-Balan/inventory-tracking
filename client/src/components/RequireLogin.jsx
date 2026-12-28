import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

/**
 * Shows the pages inside it only to a logged-in user; others go to the login page.
 * This is for convenience. The real protection is on the server, which refuses requests without a token.
 */
const RequireLogin = () => {
  const { user } = useAuth();
  // The key gives every user fresh pages, so nothing from a previous user stays on screen
  return user ? <Outlet key={user.id} /> : <Navigate to="/login" replace />;
};

export default RequireLogin;
