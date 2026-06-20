import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchNotifications, markAllRead } from '../redux/slices/notificationSlice';
import Avatar from '../components/common/Avatar';
import { HiOutlineBell, HiOutlineCheck } from 'react-icons/hi';

const typeIcons = {
  follow: '👤',
  room_invite: '🎙',
  room_join: '🚪',
  message: '💬',
  mention: '@',
};

const Notifications = () => {
  const dispatch = useDispatch();
  const { notifications, unreadCount, isLoading } = useSelector((state) => state.notification);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const handleMarkAllRead = () => {
    dispatch(markAllRead());
  };

  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 sm:py-8 pb-20 sm:pb-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Notifications</h1>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 text-sm text-purple-400 hover:text-purple-300 transition"
          >
            <HiOutlineCheck size={16} />
            Mark all read
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="text-gray-500 text-center py-12">Loading...</p>
      ) : notifications.length === 0 ? (
        <div className="text-center py-16">
          <HiOutlineBell className="w-16 h-16 mx-auto text-gray-700 mb-4" />
          <p className="text-gray-500 text-lg">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((notif) => (
            <div
              key={notif._id}
              className={`flex items-start gap-4 p-4 rounded-xl transition ${
                notif.isRead ? 'bg-gray-900/50' : 'bg-gray-900 border border-gray-800'
              }`}
            >
              <div className="relative">
                <Avatar src={notif.sender?.avatar?.url} alt={notif.sender?.username} size="md" />
                <span className="absolute -bottom-1 -right-1 text-sm bg-gray-800 rounded-full w-6 h-6 flex items-center justify-center">
                  {typeIcons[notif.type] || '🔔'}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-gray-200 text-sm">{notif.content}</p>
                <p className="text-gray-600 text-xs mt-1">{timeAgo(notif.createdAt)}</p>
              </div>

              {!notif.isRead && (
                <span className="w-2.5 h-2.5 bg-purple-500 rounded-full shrink-0 mt-2" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
