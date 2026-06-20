import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchConversations, setActiveChat, addMessage, setTyping, clearTyping, updateReactions, updateConversationLastMessage } from '../redux/slices/chatSlice';
import useSocket from '../hooks/useSocket';
import ConversationList from '../components/chat/ConversationList';
import ChatWindow from '../components/chat/ChatWindow';
import { HiOutlineChatAlt2 } from 'react-icons/hi';

const Chat = () => {
  const dispatch = useDispatch();
  const socket = useSocket();
  const { activeChat } = useSelector((state) => state.chat);
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(fetchConversations());
  }, [dispatch]);

  useEffect(() => {
    if (!socket) return;

    const handleReceived = (message) => {
      const senderId = message.sender?._id || message.sender;
      if (activeChat && senderId === activeChat.userId) {
        dispatch(addMessage(message));
      }
      dispatch(updateConversationLastMessage(message));
    };

    const handleSent = (message) => {
      dispatch(addMessage(message));
      dispatch(updateConversationLastMessage(message));
    };

    socket.on('message:received', handleReceived);
    socket.on('message:sent', handleSent);
    socket.on('typing:start', (data) => dispatch(setTyping(data)));
    socket.on('typing:stop', (data) => dispatch(clearTyping(data)));
    socket.on('message:reacted', (data) => dispatch(updateReactions(data)));

    return () => {
      socket.off('message:received', handleReceived);
      socket.off('message:sent', handleSent);
      socket.off('typing:start');
      socket.off('typing:stop');
      socket.off('message:reacted');
    };
  }, [socket, activeChat, dispatch]);

  return (
    <div className="flex h-[calc(100vh-3.5rem-52px)] sm:h-[calc(100vh-3.5rem)]">
      {/* Sidebar */}
      <div className={`w-full sm:w-80 border-r border-gray-800 bg-gray-900 flex-shrink-0 ${activeChat ? 'hidden sm:block' : ''}`}>
        <ConversationList />
      </div>

      {/* Chat area */}
      <div className={`flex-1 ${!activeChat ? 'hidden sm:flex' : 'flex'}`}>
        {activeChat ? (
          <ChatWindow currentUser={user} />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-gray-500">
              <HiOutlineChatAlt2 className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p className="text-lg">Select a conversation</p>
              <p className="text-sm mt-1">Choose from your existing conversations or start a new one</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
