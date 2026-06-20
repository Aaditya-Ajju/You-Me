import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clearActiveChat } from '../../redux/slices/chatSlice';
import { getSocket } from '../../socket/socket';
import Avatar from '../common/Avatar';
import { HiOutlineArrowLeft, HiOutlineEmojiHappy, HiPaperAirplane } from 'react-icons/hi';

const EMOJI_LIST = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

const ChatWindow = ({ currentUser }) => {
  const dispatch = useDispatch();
  const { activeChat, messages, typingUsers } = useSelector((state) => state.chat);
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(null); // messageId or null
  const messagesEndRef = useRef(null);
  const typingTimeout = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim() || !activeChat) return;

    const socket = getSocket();
    if (!socket) return;

    socket.emit('message:private', {
      receiverId: activeChat.userId,
      content: text.trim(),
    });

    socket.emit('typing:stop', { receiverId: activeChat.userId });
    setText('');
  };

  const handleTyping = (e) => {
    setText(e.target.value);
    const socket = getSocket();
    if (!socket || !activeChat) return;

    socket.emit('typing:start', { receiverId: activeChat.userId });

    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit('typing:stop', { receiverId: activeChat.userId });
    }, 2000);
  };

  const handleReact = (messageId, emoji) => {
    const socket = getSocket();
    if (socket) {
      socket.emit('message:react', { messageId, emoji });
    }
    setShowEmoji(null);
  };

  const typingList = Object.values(typingUsers);

  return (
    <div className="flex flex-col flex-1 bg-gray-950">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-gray-800 bg-gray-900">
        <button
          onClick={() => dispatch(clearActiveChat())}
          className="sm:hidden text-gray-400 hover:text-white"
        >
          <HiOutlineArrowLeft size={22} />
        </button>
        <Avatar
          src={activeChat.avatar?.url}
          alt={activeChat.username}
          size="sm"
          isOnline={activeChat.isOnline}
        />
        <div>
          <p className="text-white font-medium text-sm">{activeChat.fullName}</p>
          <p className="text-xs text-gray-500">
            {activeChat.isOnline ? 'Online' : `@${activeChat.username}`}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg) => {
          const senderId = msg.sender?._id || msg.sender;
          const isOwn = senderId === currentUser?._id;

          return (
            <div key={msg._id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className="group relative max-w-[75%]">
                <div
                  className={`px-4 py-2.5 rounded-2xl text-sm ${
                    isOwn
                      ? 'bg-purple-600 text-white rounded-br-md'
                      : 'bg-gray-800 text-gray-200 rounded-bl-md'
                  }`}
                >
                  {msg.type === 'image' && msg.mediaUrl && (
                    <img src={msg.mediaUrl} alt="" className="rounded-lg mb-1 max-w-full" />
                  )}
                  <p>{msg.content}</p>
                </div>

                {/* Reactions display */}
                {msg.reactions?.length > 0 && (
                  <div className="flex gap-0.5 mt-1">
                    {msg.reactions.map((r, i) => (
                      <span key={i} className="text-xs bg-gray-800 rounded-full px-1.5 py-0.5">
                        {r.emoji}
                      </span>
                    ))}
                  </div>
                )}

                {/* Reaction button */}
                <button
                  onClick={() => setShowEmoji(showEmoji === msg._id ? null : msg._id)}
                  className={`absolute ${isOwn ? '-left-8' : '-right-8'} top-1 opacity-0 group-hover:opacity-100 transition text-gray-500 hover:text-yellow-400`}
                >
                  <HiOutlineEmojiHappy size={18} />
                </button>

                {/* Emoji picker */}
                {showEmoji === msg._id && (
                  <div className={`absolute ${isOwn ? 'right-0' : 'left-0'} -top-10 bg-gray-800 rounded-xl px-2 py-1.5 flex gap-1 border border-gray-700 shadow-lg z-10`}>
                    {EMOJI_LIST.map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => handleReact(msg._id, emoji)}
                        className="hover:scale-125 transition text-lg"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}

                <p className={`text-[10px] text-gray-600 mt-1 ${isOwn ? 'text-right' : 'text-left'}`}>
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {typingList.length > 0 && (
          <div className="flex items-center gap-2 text-gray-500 text-xs">
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            {typingList.join(', ')} typing...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="p-4 border-t border-gray-800 bg-gray-900">
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={text}
            onChange={handleTyping}
            placeholder="Type a message..."
            className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="p-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <HiPaperAirplane className="w-5 h-5 rotate-90" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatWindow;
