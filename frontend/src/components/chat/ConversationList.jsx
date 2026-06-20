import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveChat, fetchMessages } from '../../redux/slices/chatSlice';
import userService from '../../services/userService';
import Avatar from '../common/Avatar';
import { HiOutlineSearch } from 'react-icons/hi';

const ConversationList = () => {
  const dispatch = useDispatch();
  const { conversations, activeChat } = useSelector((state) => state.chat);
  const { user } = useSelector((state) => state.auth);
  const [following, setFollowing] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!user?._id) return;
    const loadFollowing = async () => {
      try {
        const { data } = await userService.getFollowing(user._id);
        setFollowing(data.data.users || []);
      } catch {
        setFollowing([]);
      }
    };
    loadFollowing();
  }, [user?._id]);

  const handleSelect = (u) => {
    dispatch(setActiveChat({
      userId: u._id,
      username: u.username,
      fullName: u.fullName,
      avatar: u.avatar,
      isOnline: u.isOnline,
    }));
    dispatch(fetchMessages({ userId: u._id }));
  };

  const formatTime = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const now = new Date();
    const diff = now - d;
    if (diff < 86400000) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diff < 604800000) return d.toLocaleDateString([], { weekday: 'short' });
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  // Merge: conversations first, then followed users not already in conversations
  const conversationUserIds = new Set(conversations.map((c) => c.user?._id));
  const extraFollowing = following.filter((f) => !conversationUserIds.has(f._id));

  // Filter by search
  const q = search.trim().toLowerCase();
  const filteredConvos = q
    ? conversations.filter((c) => c.user?.fullName?.toLowerCase().includes(q) || c.user?.username?.toLowerCase().includes(q))
    : conversations;
  const filteredFollowing = q
    ? extraFollowing.filter((f) => f.fullName?.toLowerCase().includes(q) || f.username?.toLowerCase().includes(q))
    : extraFollowing;

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-white mb-3">Messages</h2>
        <div className="relative">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Active conversations */}
        {filteredConvos.map((conv) => (
          <button
            key={conv.conversationId}
            onClick={() => handleSelect(conv.user)}
            className={`w-full flex items-center gap-3 p-3.5 hover:bg-gray-800 transition text-left ${
              activeChat?.userId === conv.user?._id ? 'bg-gray-800' : ''
            }`}
          >
            <Avatar src={conv.user?.avatar?.url} alt={conv.user?.username} size="md" isOnline={conv.user?.isOnline} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-white font-medium text-sm truncate">{conv.user?.fullName}</p>
                <span className="text-[10px] text-gray-500 shrink-0 ml-2">{formatTime(conv.lastMessage?.createdAt)}</span>
              </div>
              <p className="text-gray-500 text-xs truncate mt-0.5">{conv.lastMessage?.content}</p>
            </div>
          </button>
        ))}

        {/* Following - not yet chatted */}
        {filteredFollowing.length > 0 && (
          <>
            <div className="px-4 pt-4 pb-2">
              <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Following</p>
            </div>
            {filteredFollowing.map((f) => (
              <button
                key={f._id}
                onClick={() => handleSelect(f)}
                className={`w-full flex items-center gap-3 p-3.5 hover:bg-gray-800 transition text-left ${
                  activeChat?.userId === f._id ? 'bg-gray-800' : ''
                }`}
              >
                <Avatar src={f.avatar?.url} alt={f.username} size="md" isOnline={f.isOnline} />
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium text-sm truncate">{f.fullName}</p>
                  <p className="text-gray-500 text-xs">@{f.username}</p>
                </div>
              </button>
            ))}
          </>
        )}

        {filteredConvos.length === 0 && filteredFollowing.length === 0 && (
          <p className="text-gray-500 text-center py-12 text-sm">
            {q ? 'No results' : 'Follow users to start chatting'}
          </p>
        )}
      </div>
    </div>
  );
};

export default ConversationList;
