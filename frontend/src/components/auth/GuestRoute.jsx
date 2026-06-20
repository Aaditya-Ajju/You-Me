import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Loader from '../common/Loader';

const GuestRoute = () => {
  const { isAuthenticated, isLoading, isInitialized } = useSelector(
    (state) => state.auth
  );

  if (!isInitialized || isLoading) {
    return <Loader />;
  }

  return isAuthenticated ? <Navigate to="/" replace /> : <Outlet />;
};

export default GuestRoute;
