import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast, { Toaster } from 'react-hot-toast';
import { loadUser } from './redux/slices/authSlice';
import { addNotification } from './redux/slices/notificationSlice';
import { connectSocket, disconnectSocket, getSocket } from './socket/socket';

import Navbar from './components/layout/Navbar';
import ProtectedRoute from './components/auth/ProtectedRoute';
import GuestRoute from './components/auth/GuestRoute';
import Loader from './components/common/Loader';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Discover from './pages/Discover';
import Chat from './pages/Chat';
import Rooms from './pages/Rooms';
import RoomView from './pages/RoomView';
import Notifications from './pages/Notifications';

const App = () => {
  const dispatch = useDispatch();
  const { isInitialized, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      dispatch(loadUser());
    } else {
      dispatch({ type: 'auth/loadUser/rejected' });
    }
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated) {
      const token = localStorage.getItem('accessToken');
      if (token) {
        const socket = connectSocket(token);
        socket.on('notification:new', (notification) => {
          dispatch(addNotification(notification));
          toast(notification.content, { icon: '🔔' });
        });
      }
    } else {
      disconnectSocket();
    }

    return () => {
      const socket = getSocket();
      if (socket) socket.off('notification:new');
    };
  }, [isAuthenticated, dispatch]);

  if (!isInitialized) {
    return <Loader />;
  }

  return (
    <BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1f2937',
            color: '#f3f4f6',
            border: '1px solid #374151',
          },
        }}
      />
      <Navbar />
      <Routes>
        {/* Guest only routes */}
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Home />} />
          <Route path="/profile/:username" element={<Profile />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/room/:roomId" element={<RoomView />} />
          <Route path="/notifications" element={<Notifications />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
