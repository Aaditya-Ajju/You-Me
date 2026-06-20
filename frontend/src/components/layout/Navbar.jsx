import { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logoutUser } from '../../redux/slices/authSlice';
import { HiOutlineLogout, HiOutlineUser, HiOutlineUserGroup, HiOutlineChatAlt2, HiOutlineMicrophone, HiOutlineBell, HiOutlineHome } from 'react-icons/hi';
import { fetchUnreadCount } from '../../redux/slices/notificationSlice';
import toast from 'react-hot-toast';

const Navbar = () => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notification);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isAuthenticated) dispatch(fetchUnreadCount());
  }, [isAuthenticated, dispatch]);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Top Bar */}
      <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-linear-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">Y</span>
              </div>
              <span className="text-lg font-bold bg-linear-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                YOU&ME
              </span>
            </Link>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {/* Desktop nav icons */}
                <div className="hidden sm:flex items-center gap-1">
                  <Link to="/rooms" className={`p-2 rounded-lg transition ${isActive('/rooms') ? 'text-purple-400 bg-purple-500/10' : 'text-gray-400 hover:text-purple-400 hover:bg-gray-800'}`}>
                    <HiOutlineMicrophone className="w-5 h-5" />
                  </Link>
                  <Link to="/chat" className={`p-2 rounded-lg transition ${isActive('/chat') ? 'text-purple-400 bg-purple-500/10' : 'text-gray-400 hover:text-purple-400 hover:bg-gray-800'}`}>
                    <HiOutlineChatAlt2 className="w-5 h-5" />
                  </Link>
                  <Link to="/discover" className={`p-2 rounded-lg transition ${isActive('/discover') ? 'text-purple-400 bg-purple-500/10' : 'text-gray-400 hover:text-purple-400 hover:bg-gray-800'}`}>
                    <HiOutlineUserGroup className="w-5 h-5" />
                  </Link>
                  <Link to="/notifications" className={`relative p-2 rounded-lg transition ${isActive('/notifications') ? 'text-purple-400 bg-purple-500/10' : 'text-gray-400 hover:text-purple-400 hover:bg-gray-800'}`}>
                    <HiOutlineBell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </Link>
                </div>

                <Link to={`/profile/${user?.username}`} className="flex items-center gap-2 text-gray-300 hover:text-white transition ml-1">
                  {user?.avatar?.url ? (
                    <img src={user.avatar.url} alt="" className="w-8 h-8 rounded-full object-cover ring-2 ring-purple-500/50" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center">
                      <HiOutlineUser className="w-4 h-4" />
                    </div>
                  )}
                  <span className="hidden md:block text-sm font-medium">{user?.username}</span>
                </Link>

                <button onClick={handleLogout} className="p-2 text-gray-400 hover:text-red-400 transition rounded-lg hover:bg-gray-800" title="Logout">
                  <HiOutlineLogout className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="text-sm text-gray-300 hover:text-white transition">Login</Link>
                <Link to="/register" className="text-sm bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition">Sign Up</Link>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Tab Bar */}
      {isAuthenticated && (
        <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 z-50 safe-bottom">
          <div className="flex items-center justify-around py-2">
            <Link to="/" className={`flex flex-col items-center gap-0.5 px-3 py-1 ${isActive('/') ? 'text-purple-400' : 'text-gray-500'}`}>
              <HiOutlineHome className="w-5 h-5" />
              <span className="text-[10px]">Home</span>
            </Link>
            <Link to="/rooms" className={`flex flex-col items-center gap-0.5 px-3 py-1 ${isActive('/rooms') || location.pathname.startsWith('/room/') ? 'text-purple-400' : 'text-gray-500'}`}>
              <HiOutlineMicrophone className="w-5 h-5" />
              <span className="text-[10px]">Rooms</span>
            </Link>
            <Link to="/chat" className={`flex flex-col items-center gap-0.5 px-3 py-1 ${isActive('/chat') ? 'text-purple-400' : 'text-gray-500'}`}>
              <HiOutlineChatAlt2 className="w-5 h-5" />
              <span className="text-[10px]">Chat</span>
            </Link>
            <Link to="/discover" className={`flex flex-col items-center gap-0.5 px-3 py-1 ${isActive('/discover') ? 'text-purple-400' : 'text-gray-500'}`}>
              <HiOutlineUserGroup className="w-5 h-5" />
              <span className="text-[10px]">Discover</span>
            </Link>
            <Link to="/notifications" className={`relative flex flex-col items-center gap-0.5 px-3 py-1 ${isActive('/notifications') ? 'text-purple-400' : 'text-gray-500'}`}>
              <HiOutlineBell className="w-5 h-5" />
              <span className="text-[10px]">Alerts</span>
              {unreadCount > 0 && (
                <span className="absolute top-0 right-1 w-4 h-4 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
