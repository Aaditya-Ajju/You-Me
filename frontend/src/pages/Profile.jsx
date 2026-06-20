import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProfile, toggleFollow, clearProfile } from '../redux/slices/userSlice';
import { setActiveChat, fetchMessages } from '../redux/slices/chatSlice';
import Avatar from '../components/common/Avatar';
import EditProfileModal from '../components/profile/EditProfileModal';
import FollowListModal from '../components/profile/FollowListModal';
import Loader from '../components/common/Loader';
import toast from 'react-hot-toast';
import { HiOutlinePencil, HiOutlineStar, HiOutlineChatAlt2 } from 'react-icons/hi';

const Profile = () => {
  const { username } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { profile, isFollowing, isLoading } = useSelector((state) => state.user);
  const { user: currentUser } = useSelector((state) => state.auth);
  const [showEdit, setShowEdit] = useState(false);
  const [followModal, setFollowModal] = useState(null);

  const isOwnProfile = currentUser?.username === username;

  useEffect(() => {
    dispatch(fetchProfile(username));
    return () => { dispatch(clearProfile()); };
  }, [dispatch, username]);

  const handleFollow = async () => {
    if (!profile) return;
    const result = await dispatch(toggleFollow(profile._id));
    if (toggleFollow.fulfilled.match(result)) {
      toast.success(result.payload.followed ? 'Followed!' : 'Unfollowed');
    }
  };

  if (isLoading || !profile) return <Loader />;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 sm:py-8 pb-20 sm:pb-8">
      {/* Profile Header */}
      <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden">
        {/* Banner */}
        <div className="h-32 bg-linear-to-r from-purple-600 to-pink-600" />

        <div className="px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12">
            <Avatar src={profile.avatar?.url} alt={profile.username} size="xl" isOnline={profile.isOnline} />

            <div className="flex-1 sm:pb-1">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-white">{profile.fullName}</h1>
                {profile.isVerified && (
                  <span className="text-purple-400" title="Verified">&#10003;</span>
                )}
              </div>
              <p className="text-gray-400">@{profile.username}</p>
            </div>

            <div className="sm:pb-1 flex gap-2">
              {isOwnProfile ? (
                <button
                  onClick={() => setShowEdit(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl border border-gray-700 transition"
                >
                  <HiOutlinePencil /> Edit Profile
                </button>
              ) : (
                <>
                  <button
                    onClick={handleFollow}
                    className={`px-5 py-2 rounded-xl font-medium transition ${
                      isFollowing
                        ? 'bg-gray-800 text-gray-300 hover:bg-red-500/20 hover:text-red-400 border border-gray-700'
                        : 'bg-purple-600 text-white hover:bg-purple-700'
                    }`}
                  >
                    {isFollowing ? 'Unfollow' : 'Follow'}
                  </button>
                  <button
                    onClick={() => {
                      dispatch(setActiveChat({
                        userId: profile._id,
                        username: profile.username,
                        fullName: profile.fullName,
                        avatar: profile.avatar,
                        isOnline: profile.isOnline,
                      }));
                      dispatch(fetchMessages({ userId: profile._id }));
                      navigate('/chat');
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl border border-gray-700 transition"
                  >
                    <HiOutlineChatAlt2 size={16} /> Message
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Bio */}
          {profile.bio && (
            <p className="text-gray-300 mt-4">{profile.bio}</p>
          )}

          {/* Stats */}
          <div className="flex items-center gap-6 mt-5">
            <button
              onClick={() => setFollowModal('followers')}
              className="text-center hover:text-purple-400 transition"
            >
              <span className="block text-xl font-bold text-white">{profile.followersCount}</span>
              <span className="text-sm text-gray-400">Followers</span>
            </button>
            <button
              onClick={() => setFollowModal('following')}
              className="text-center hover:text-purple-400 transition"
            >
              <span className="block text-xl font-bold text-white">{profile.followingCount}</span>
              <span className="text-sm text-gray-400">Following</span>
            </button>
            <div className="flex items-center gap-1.5 text-yellow-400">
              <HiOutlineStar className="w-5 h-5" />
              <span className="font-semibold">Level {profile.level}</span>
              <span className="text-gray-500 text-sm ml-1">({profile.xp} XP)</span>
            </div>
          </div>

          {/* Badges */}
          {profile.badges?.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {profile.badges.map((badge, i) => (
                <span
                  key={i}
                  className="px-3 py-1 bg-gray-800 rounded-full text-sm text-gray-300 border border-gray-700"
                  title={badge.name}
                >
                  {badge.icon} {badge.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showEdit && (
        <EditProfileModal profile={profile} onClose={() => setShowEdit(false)} />
      )}
      {followModal && (
        <FollowListModal
          userId={profile._id}
          type={followModal}
          onClose={() => setFollowModal(null)}
        />
      )}
    </div>
  );
};

export default Profile;
