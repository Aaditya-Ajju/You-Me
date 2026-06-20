import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchRoom, clearCurrentRoom, setCurrentRoom, addAudienceUser, removeUser, updateMute } from '../redux/slices/roomSlice';
import { getSocket } from '../socket/socket';
import useWebRTC from '../hooks/useWebRTC';
import Avatar from '../components/common/Avatar';
import InviteModal from '../components/room/InviteModal';
import Loader from '../components/common/Loader';
import toast from 'react-hot-toast';
import {
  HiOutlineMicrophone, HiOutlineLogout, HiOutlineVolumeOff,
  HiOutlineLockClosed, HiOutlineLockOpen, HiOutlineUserAdd,
  HiOutlineX, HiOutlineUsers, HiOutlineChatAlt2,
} from 'react-icons/hi';

const RoomView = () => {
  const { roomId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { currentRoom, isLoading } = useSelector((state) => state.room);
  const { user } = useSelector((state) => state.auth);
  const [showInvite, setShowInvite] = useState(false);
  const socket = getSocket();
  const room = currentRoom;

  const { setMuted, cleanup, peerStatus, announceReady } = useWebRTC(roomId, user?._id);

  const mySeat = room?.seats?.find((s) => s.user && (s.user._id || s.user) === user?._id);
  const isSeated = !!mySeat;
  const myMicOn = isSeated && !mySeat?.isMuted;

  // Sync audio track mute with server state
  useEffect(() => {
    if (mySeat) setMuted(mySeat.isMuted);
  }, [mySeat?.isMuted, setMuted]);

  // When seated, announce ready for voice
  useEffect(() => {
    if (isSeated) announceReady();
  }, [isSeated, announceReady]);

  // Keep screen on while in the room (prevents screen timeout killing voice)
  useEffect(() => {
    let wakeLock = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch {}
    };
    requestWakeLock();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') requestWakeLock();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      wakeLock?.release();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    dispatch(fetchRoom(roomId));
    if (socket) {
      socket.emit('voiceRoom:join', { roomId });
      socket.on('voiceRoom:roomUpdated', (data) => dispatch(setCurrentRoom(data)));
      socket.on('voiceRoom:userJoined', (data) => dispatch(addAudienceUser(data)));
      socket.on('voiceRoom:userLeft', (data) => dispatch(removeUser(data)));
      socket.on('voiceRoom:muteToggled', (data) => dispatch(updateMute(data)));
      socket.on('voiceRoom:removed', () => { toast.error('You have been removed'); cleanup(); navigate('/rooms'); });
      socket.on('voiceRoom:closed', () => { toast('Room closed', { icon: '🔒' }); cleanup(); navigate('/rooms'); });

      // On socket reconnect (after mobile background / network drop) — rejoin room + re-announce
      socket.on('reconnect', () => {
        socket.emit('voiceRoom:join', { roomId });
        dispatch(fetchRoom(roomId));
        announceReady();
      });
    }
    return () => {
      if (socket) {
        socket.emit('voiceRoom:leave', { roomId });
        ['voiceRoom:roomUpdated','voiceRoom:userJoined','voiceRoom:userLeft','voiceRoom:muteToggled','voiceRoom:removed','voiceRoom:closed','reconnect'].forEach(e => socket.off(e));
      }
      cleanup();
      dispatch(clearCurrentRoom());
    };
  }, [roomId]);

  if (isLoading || !room) return <Loader />;

  const isHost = room.host?._id === user?._id;

  const handleTakeSeat = (i) => socket?.emit('voiceRoom:takeSeat', { roomId, seatIndex: i });
  const handleLeaveSeat = () => { setMuted(true); socket?.emit('voiceRoom:leaveSeat', { roomId }); };
  const handleToggleMyMic = () => socket?.emit('voiceRoom:setMute', { roomId, targetUserId: user._id, muted: !mySeat.isMuted });
  const handleMuteUser = (uid, muted) => socket?.emit('voiceRoom:setMute', { roomId, targetUserId: uid, muted });
  const handleKick = (uid) => socket?.emit('voiceRoom:kickFromSeat', { roomId, targetUserId: uid });
  const handleLock = (i) => socket?.emit('voiceRoom:lockSeat', { roomId, seatIndex: i });
  const handleRemove = (uid) => socket?.emit('voiceRoom:removeUser', { roomId, targetUserId: uid });
  const handleLeave = () => { cleanup(); navigate('/rooms'); };
  const handleClose = () => { cleanup(); socket?.emit('voiceRoom:close', { roomId }); };

  const hostSeat = room.seats?.[0];
  const otherSeats = room.seats?.slice(1) || [];

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      {/* Header */}
      <div className="bg-gray-900 rounded-2xl border border-gray-800 p-4 sm:p-5 mb-4 sm:mb-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full font-semibold tracking-wide">LIVE</span>
              <span className="text-xs text-gray-500 capitalize">{room.category}</span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-white truncate">{room.name}</h1>
            {room.description && <p className="text-gray-500 text-xs sm:text-sm mt-1 line-clamp-1">{room.description}</p>}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 ml-2 shrink-0">
            <button onClick={() => setShowInvite(true)} className="p-1.5 sm:p-2 text-purple-400 hover:bg-gray-800 rounded-lg transition" title="Invite">
              <HiOutlineUserAdd size={18} />
            </button>
            <div className="flex items-center gap-1 text-gray-500 text-[10px] sm:text-xs bg-gray-800 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg">
              <HiOutlineUsers size={12} /> {room.totalUsers || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Host Seat */}
      <div className="flex justify-center mb-3 sm:mb-4">
        <SeatCard seat={hostSeat} seatIndex={0} isHost={isHost} currentUserId={user?._id}
          onTakeSeat={handleTakeSeat} onMute={handleMuteUser} onKick={handleKick} onLock={handleLock}
          peerStatus={peerStatus} isHostSeat />
      </div>

      {/* 4 Seats — 2 cols on mobile, 4 cols on desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-4 sm:mb-6">
        {otherSeats.map((seat) => (
          <SeatCard key={seat.position} seat={seat} seatIndex={seat.position} isHost={isHost}
            currentUserId={user?._id} onTakeSeat={handleTakeSeat} onMute={handleMuteUser}
            onKick={handleKick} onLock={handleLock} peerStatus={peerStatus} />
        ))}
      </div>

      {/* Audience */}
      <div className="bg-gray-900/50 rounded-2xl border border-gray-800 p-4 mb-6">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Audience ({room.audience?.length || 0})
        </h3>
        {room.audience?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {room.audience.map((u) => {
              const uid = u._id || u;
              return (
                <div key={uid} className="flex items-center gap-2 bg-gray-800/50 rounded-lg px-2.5 py-1.5 group">
                  <Avatar src={u.avatar?.url} alt={u.username} size="sm" />
                  <span className="text-xs text-gray-300">{u.username || 'User'}</span>
                  {isHost && uid !== user?._id && (
                    <button onClick={() => handleRemove(uid)} className="text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition">
                      <HiOutlineX size={12} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-gray-600 text-xs text-center">No audience yet</p>
        )}
      </div>

      {/* Room Chat - always visible */}
      <RoomChat roomId={roomId} user={user} socket={socket} />

      {/* Bottom Bar — sits above mobile tab bar */}
      <div className="fixed bottom-0 sm:bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur-sm border-t border-gray-800 px-3 sm:px-4 py-2.5 sm:py-3 z-40 mb-13 sm:mb-0">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            {isSeated ? (
              <>
                <button onClick={handleToggleMyMic}
                  className={`w-11 h-11 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all shadow-lg ${myMicOn ? 'bg-green-500 shadow-green-500/25' : 'bg-red-500 shadow-red-500/25'}`}>
                  {myMicOn ? <HiOutlineMicrophone className="w-5 h-5 sm:w-6 sm:h-6 text-white" /> : <HiOutlineVolumeOff className="w-5 h-5 sm:w-6 sm:h-6 text-white" />}
                </button>
                <div className="hidden sm:block">
                  <p className="text-white text-sm font-medium">{myMicOn ? 'Mic On' : 'Mic Off'}</p>
                  <p className="text-gray-500 text-xs">Seat {mySeat.position + 1}</p>
                </div>
                {!isHost && (
                  <button onClick={handleLeaveSeat} className="text-[11px] sm:text-xs text-gray-400 bg-gray-800 px-2.5 py-1.5 rounded-lg transition">Leave Seat</button>
                )}
              </>
            ) : (
              <p className="text-gray-500 text-xs sm:text-sm">Tap a seat to speak</p>
            )}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {isHost && <button onClick={handleClose} className="text-xs sm:text-sm text-red-400 bg-red-500/10 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg transition">End</button>}
            <button onClick={handleLeave} className="flex items-center gap-1 text-xs sm:text-sm text-gray-400 bg-gray-800 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg transition">
              <HiOutlineLogout size={14} /> Leave
            </button>
          </div>
        </div>
      </div>

      <div className="h-28 sm:h-24" />
      {showInvite && <InviteModal roomId={roomId} roomName={room.name} onClose={() => setShowInvite(false)} />}
    </div>
  );
};

/* ======================== ROOM CHAT ======================== */
const RoomChat = ({ roomId, user, socket }) => {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    setMessages([]);
  }, [roomId]);

  useEffect(() => {
    if (!socket) return;
    const handleMsg = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };
    socket.on('message:room:received', handleMsg);
    return () => socket.off('message:room:received', handleMsg);
  }, [socket]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = (e) => {
    e.preventDefault();
    if (!text.trim() || !socket) return;
    socket.emit('message:room', { roomId, content: text.trim() });
    setText('');
  };

  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-800 flex flex-col h-[40vh] sm:h-[50vh]">
      <div className="p-3 border-b border-gray-800 flex items-center gap-2">
        <HiOutlineChatAlt2 size={16} className="text-purple-400" />
        <h3 className="text-sm font-semibold text-white">Room Chat</h3>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {messages.length === 0 && (
          <p className="text-gray-600 text-xs text-center py-8">No messages yet. Say hi!</p>
        )}
        {messages.map((msg) => {
          const senderId = msg.sender?._id || msg.sender;
          const isOwn = senderId === user?._id;
          return (
            <div key={msg._id || Math.random()} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] ${isOwn ? '' : 'flex gap-1.5'}`}>
                {!isOwn && (
                  <Avatar src={msg.sender?.avatar?.url} alt="" size="sm" className="shrink-0 mt-1" />
                )}
                <div>
                  {!isOwn && <p className="text-[10px] text-purple-400 mb-0.5">{msg.sender?.username}</p>}
                  <div className={`px-3 py-1.5 rounded-xl text-sm ${isOwn ? 'bg-purple-600 text-white rounded-br-sm' : 'bg-gray-800 text-gray-200 rounded-bl-sm'}`}>
                    {msg.content}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="p-3 border-t border-gray-800">
        <div className="flex gap-2">
          <input
            type="text" value={text} onChange={(e) => setText(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
          <button type="submit" disabled={!text.trim()} className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-lg text-sm transition disabled:opacity-30">
            Send
          </button>
        </div>
      </form>
    </div>
  );
};

/* ======================== SEAT CARD ======================== */
const SeatCard = ({ seat, seatIndex, isHost, currentUserId, onTakeSeat, onMute, onKick, onLock, peerStatus, isHostSeat }) => {
  const occupied = seat?.user;
  const uid = occupied?._id || occupied;
  const isSelf = uid === currentUserId;
  const locked = seat?.isLocked;

  if (locked && !occupied) {
    return (
      <div className={`flex flex-col items-center justify-center bg-gray-900 rounded-2xl border border-gray-800 ${isHostSeat ? 'p-6 w-36' : 'p-4'} opacity-50`}>
        <div className={`${isHostSeat ? 'w-16 h-16' : 'w-12 h-12'} rounded-full bg-gray-800 flex items-center justify-center`}>
          <HiOutlineLockClosed className="text-gray-600" size={isHostSeat ? 22 : 18} />
        </div>
        <p className="text-gray-600 text-xs mt-2">Locked</p>
        {isHost && <button onClick={() => onLock(seatIndex)} className="text-[10px] text-purple-400 mt-1 hover:underline">Unlock</button>}
      </div>
    );
  }

  if (!occupied) {
    return (
      <button onClick={() => onTakeSeat(seatIndex)}
        className={`flex flex-col items-center justify-center bg-gray-900 rounded-2xl border border-dashed border-gray-700 hover:border-purple-500/50 ${isHostSeat ? 'p-6 w-36' : 'p-4'} transition group`}>
        <div className={`${isHostSeat ? 'w-16 h-16' : 'w-12 h-12'} rounded-full bg-gray-800 group-hover:bg-purple-500/20 flex items-center justify-center transition`}>
          <span className="text-gray-600 group-hover:text-purple-400 text-lg">+</span>
        </div>
        <p className="text-gray-600 text-xs mt-2 group-hover:text-purple-400">Seat {seatIndex + 1}</p>
        {isHost && seatIndex > 0 && (
          <span onClick={(e) => { e.stopPropagation(); onLock(seatIndex); }} className="text-[10px] text-gray-600 mt-1 hover:text-yellow-400 cursor-pointer">
            <HiOutlineLockOpen size={12} className="inline" />
          </span>
        )}
      </button>
    );
  }

  const status = !isSelf ? peerStatus[uid] : null;

  return (
    <div className={`flex flex-col items-center bg-gray-900 rounded-2xl border ${isHostSeat ? 'border-purple-500/30 p-6 w-36' : 'border-gray-800 p-4'} relative group`}>
      <div className="relative">
        <div className={`rounded-full ${!seat.isMuted ? 'ring-2 ring-green-400/60 animate-pulse' : ''} ${isHostSeat ? 'ring-3 ring-purple-500/50' : ''}`}>
          <Avatar src={occupied.avatar?.url} alt={occupied.username} size={isHostSeat ? 'lg' : 'md'} isOnline={occupied.isOnline} />
        </div>
        <span className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center ${seat.isMuted ? 'bg-red-500' : 'bg-green-500'}`}>
          {seat.isMuted ? <HiOutlineVolumeOff className="text-white" size={12} /> : <HiOutlineMicrophone className="text-white" size={12} />}
        </span>
      </div>
      <p className={`text-white font-medium truncate mt-2 max-w-full ${isHostSeat ? 'text-sm' : 'text-xs'}`}>{occupied.username}</p>
      {isHostSeat && <p className="text-purple-400 text-[10px] font-semibold uppercase">Host</p>}

      {/* Connection status dot */}
      {status && (
        <span className={`absolute top-1 left-1 w-2 h-2 rounded-full ${
          status === 'streaming' ? 'bg-green-400' : status === 'connected' ? 'bg-blue-400' : status === 'connecting' ? 'bg-yellow-400 animate-pulse' : 'bg-red-400'
        }`} title={`WebRTC: ${status}`} />
      )}

      {isHost && !isSelf && (
        <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition flex gap-1">
          <button onClick={() => onMute(uid, !seat.isMuted)} className="w-6 h-6 bg-gray-700 rounded-full flex items-center justify-center text-gray-300 hover:text-yellow-400" title={seat.isMuted ? 'Unmute' : 'Mute'}>
            {seat.isMuted ? <HiOutlineMicrophone size={11} /> : <HiOutlineVolumeOff size={11} />}
          </button>
          <button onClick={() => onKick(uid)} className="w-6 h-6 bg-gray-700 rounded-full flex items-center justify-center text-gray-300 hover:text-red-400" title="Kick">
            <HiOutlineX size={11} />
          </button>
        </div>
      )}
    </div>
  );
};

export default RoomView;
