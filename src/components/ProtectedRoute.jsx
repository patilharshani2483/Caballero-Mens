import { Navigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

const ProtectedRoute = ({ children }) => {
  const { isAdminLoggedIn } = useStore();
  if (isAdminLoggedIn) return children;
  // After "Logout" the browser has already moved on (to the home page); the panel is only
  // still on screen for its exit animation, so don't bounce to the login page.
  if (!window.location.pathname.startsWith('/admin-portal')) return null;
  return <Navigate to="/admin-login" replace />;
};

export default ProtectedRoute;
