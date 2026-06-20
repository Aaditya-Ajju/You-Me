import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchActiveRooms } from '../redux/slices/roomSlice';
import CreateRoomModal from '../components/room/CreateRoomModal';
import Avatar from '../components/common/Avatar';
import { HiOutlinePlus, HiOutlineUsers, HiOutlineMicrophone } from 'react-icons/hi';

const CATEGORIES = ['all', 'general', 'music', 'gaming', 'education', 'sports', 'entertainment', 'technology', 'other'];

const Rooms = () => {
  const dispatch = useDispatch();
  const { rooms, isLoading } = useSelector((state) => state.room);
  const [showCreate, setShowCreate] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    dispatch(fetchActiveRooms({ category: activeCategory === 'all' ? undefined : activeCategory }));
  }, [dispatch, activeCategory]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 pb-20 sm:pb-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Voice Rooms</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2.5 rounded-xl transition text-sm font-medium"
        >
          <HiOutlinePlus size={18} />
          Create Room
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 overflow-x-auto pb-4 mb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition ${
              activeCategory === cat
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:text-white border border-gray-700'
            }`}
          >
            {cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>

      {/* Room Grid */}
      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Loading rooms...</div>
      ) : rooms.length === 0 ? (
        <div className="text-center py-16">
          <HiOutlineMicrophone className="w-16 h-16 mx-auto text-gray-700 mb-4" />
          <p className="text-gray-500 text-lg">No active rooms</p>
          <p className="text-gray-600 text-sm mt-1">Create one and start the party!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {rooms.map((room) => {
            const seatedUsers = room.seats?.filter((s) => s.user) || [];
            const emptySeats = 5 - seatedUsers.length;

            return (
              <Link
                key={room._id}
                to={`/room/${room._id}`}
                className="bg-gray-900 rounded-2xl border border-gray-800 p-5 hover:border-purple-500/50 transition group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full font-semibold">LIVE</span>
                      <h3 className="text-white font-semibold group-hover:text-purple-400 transition truncate">
                        {room.name}
                      </h3>
                    </div>
                    {room.description && (
                      <p className="text-gray-500 text-sm mt-1 line-clamp-1">{room.description}</p>
                    )}
                  </div>
                  <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-lg capitalize ml-2 shrink-0">
                    {room.category}
                  </span>
                </div>

                {/* Seats preview */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex -space-x-1.5">
                    {seatedUsers.map((s) => (
                      <Avatar
                        key={s.user?._id}
                        src={s.user?.avatar?.url}
                        alt={s.user?.username}
                        size="sm"
                        className="ring-2 ring-gray-900"
                      />
                    ))}
                  </div>
                  {emptySeats > 0 && (
                    <span className="text-xs text-gray-500">{emptySeats} seat{emptySeats > 1 ? 's' : ''} open</span>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <Avatar src={room.host?.avatar?.url} alt={room.host?.username} size="sm" />
                    <span className="text-gray-400 text-xs">{room.host?.username}</span>
                    <span className="text-[10px] text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded-full">Host</span>
                  </div>
                  <div className="flex items-center gap-1 text-gray-500 text-xs">
                    <HiOutlineUsers size={14} />
                    {room.totalUsers || 0}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {showCreate && <CreateRoomModal onClose={() => setShowCreate(false)} />}
    </div>
  );
};

export default Rooms;
