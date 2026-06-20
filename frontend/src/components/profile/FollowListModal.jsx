import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import userService from '../../services/userService';
import Avatar from '../common/Avatar';
import { HiOutlineX } from 'react-icons/hi';

const FollowListModal = ({ userId, type, onClose }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const fetcher = type === 'followers' ? userService.getFollowers : userService.getFollowing;
        const { data } = await fetcher(userId);
        setUsers(data.data.users);
      } catch {
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId, type]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="bg-gray-900 rounded-2xl border border-gray-800 w-full max-w-sm max-h-[70vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="text-lg font-semibold text-white capitalize">{type}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <HiOutlineX size={22} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-4 space-y-3">
          {loading ? (
            <p className="text-gray-500 text-center py-8">Loading...</p>
          ) : users.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No {type} yet</p>
          ) : (
            users.map((user) => (
              <Link
                key={user._id}
                to={`/profile/${user.username}`}
                onClick={onClose}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-800 transition"
              >
                <Avatar src={user.avatar?.url} alt={user.username} size="sm" isOnline={user.isOnline} />
                <div>
                  <p className="text-white font-medium text-sm">{user.fullName}</p>
                  <p className="text-gray-500 text-xs">@{user.username}</p>
                </div>
                <span className="ml-auto text-xs text-gray-600">Lv. {user.level}</span>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default FollowListModal;
