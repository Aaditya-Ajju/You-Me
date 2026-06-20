import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { fetchActiveRooms } from '../redux/slices/roomSlice';
import Avatar from '../components/common/Avatar';
import { HiOutlineMicrophone, HiOutlineChatAlt2, HiOutlineUserGroup, HiOutlineUsers, HiOutlinePlus } from 'react-icons/hi';

const Home = () => {
  const { user } = useSelector((state) => state.auth);
  const { rooms } = useSelector((state) => state.room);
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchActiveRooms({}));
  }, [dispatch]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 pb-20 sm:pb-8">
      {/* Welcome */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">
          Hey, <span className="bg-linear-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">{user?.fullName?.split(' ')[0]}</span>
        </h1>
        <p className="text-gray-500 mt-1">What do you want to do today?</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-8 sm:mb-10">
        <Link to="/rooms" className="bg-purple-500/10 border border-purple-500/20 rounded-2xl p-4 sm:p-5 text-center hover:bg-purple-500/20 transition group">
          <HiOutlineMicrophone className="w-7 h-7 sm:w-8 sm:h-8 text-purple-400 mx-auto mb-1.5 sm:mb-2 group-hover:scale-110 transition" />
          <p className="text-white font-medium text-xs sm:text-sm">Rooms</p>
        </Link>
        <Link to="/chat" className="bg-pink-500/10 border border-pink-500/20 rounded-2xl p-4 sm:p-5 text-center hover:bg-pink-500/20 transition group">
          <HiOutlineChatAlt2 className="w-7 h-7 sm:w-8 sm:h-8 text-pink-400 mx-auto mb-1.5 sm:mb-2 group-hover:scale-110 transition" />
          <p className="text-white font-medium text-xs sm:text-sm">Messages</p>
        </Link>
        <Link to="/discover" className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 sm:p-5 text-center hover:bg-blue-500/20 transition group">
          <HiOutlineUserGroup className="w-7 h-7 sm:w-8 sm:h-8 text-blue-400 mx-auto mb-1.5 sm:mb-2 group-hover:scale-110 transition" />
          <p className="text-white font-medium text-sm">Discover</p>
        </Link>
      </div>

      {/* Live Rooms */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white">Live Now</h2>
          <Link to="/rooms" className="text-sm text-purple-400 hover:text-purple-300">See all</Link>
        </div>

        {rooms.length === 0 ? (
          <div className="bg-gray-900 rounded-2xl border border-gray-800 p-8 text-center">
            <HiOutlineMicrophone className="w-12 h-12 text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500">No rooms live right now</p>
            <Link to="/rooms" className="inline-flex items-center gap-1.5 mt-3 text-sm text-purple-400 hover:text-purple-300">
              <HiOutlinePlus size={14} /> Create a room
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rooms.slice(0, 4).map((room) => {
              const seatedUsers = room.seats?.filter((s) => s.user) || [];
              return (
                <Link
                  key={room._id}
                  to={`/room/${room._id}`}
                  className="bg-gray-900 rounded-xl border border-gray-800 p-4 hover:border-purple-500/40 transition"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[9px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full font-bold">LIVE</span>
                    <h3 className="text-white font-medium text-sm truncate">{room.name}</h3>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex -space-x-1.5">
                      {seatedUsers.slice(0, 3).map((s) => (
                        <Avatar key={s.user?._id} src={s.user?.avatar?.url} alt="" size="sm" className="ring-2 ring-gray-900" />
                      ))}
                    </div>
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <HiOutlineUsers size={12} /> {room.totalUsers || 0}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* User Info Card */}
      <div className="bg-gray-900 rounded-2xl border border-gray-800 p-5">
        <div className="flex items-center gap-4">
          <Avatar src={user?.avatar?.url} alt={user?.username} size="lg" isOnline />
          <div>
            <p className="text-white font-semibold">{user?.fullName}</p>
            <p className="text-gray-500 text-sm">@{user?.username}</p>
            <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
              <span><b className="text-white">{user?.followersCount || 0}</b> followers</span>
              <span><b className="text-white">{user?.followingCount || 0}</b> following</span>
              <span className="text-yellow-400">Lv. {user?.level || 1}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
