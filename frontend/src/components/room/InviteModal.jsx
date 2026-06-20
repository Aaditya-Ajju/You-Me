import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import roomService from '../../services/roomService';
import Avatar from '../common/Avatar';
import toast from 'react-hot-toast';
import { HiOutlineX, HiOutlineCheck } from 'react-icons/hi';

const InviteModal = ({ roomId, roomName, onClose }) => {
  const { user } = useSelector((state) => state.auth);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [invited, setInvited] = useState(new Set());

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await roomService.getFollowing(user._id);
        setFriends(data.data.users);
      } catch {
        setFriends([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user._id]);

  const handleInvite = async (friendId) => {
    try {
      await roomService.inviteToRoom(roomId, friendId);
      setInvited((prev) => new Set(prev).add(friendId));
      toast.success('Invitation sent!');
    } catch {
      toast.error('Failed to send invite');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="bg-gray-900 rounded-2xl border border-gray-800 w-full max-w-sm max-h-[70vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <div>
            <h2 className="text-lg font-semibold text-white">Invite Friends</h2>
            <p className="text-xs text-gray-500">to "{roomName}"</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <HiOutlineX size={22} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-4 space-y-2">
          {loading ? (
            <p className="text-gray-500 text-center py-8">Loading...</p>
          ) : friends.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No friends to invite. Follow some users first!</p>
          ) : (
            friends.map((friend) => {
              const fid = friend._id;
              const alreadyInvited = invited.has(fid);
              return (
                <div key={fid} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-800 transition">
                  <Avatar src={friend.avatar?.url} alt={friend.username} size="sm" isOnline={friend.isOnline} />
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium text-sm truncate">{friend.fullName}</p>
                    <p className="text-gray-500 text-xs">@{friend.username}</p>
                  </div>
                  <button
                    onClick={() => handleInvite(fid)}
                    disabled={alreadyInvited}
                    className={`text-xs px-3 py-1.5 rounded-lg font-medium transition ${
                      alreadyInvited
                        ? 'bg-green-500/10 text-green-400'
                        : 'bg-purple-600 hover:bg-purple-700 text-white'
                    }`}
                  >
                    {alreadyInvited ? (
                      <span className="flex items-center gap-1"><HiOutlineCheck size={12} /> Sent</span>
                    ) : (
                      'Invite'
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default InviteModal;
