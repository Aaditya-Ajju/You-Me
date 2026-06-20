import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDiscover, searchUsers, clearSearch } from '../redux/slices/userSlice';
import Avatar from '../components/common/Avatar';
import { HiOutlineSearch } from 'react-icons/hi';

const Discover = () => {
  const dispatch = useDispatch();
  const { discoverUsers, searchResults } = useSelector((state) => state.user);
  const [query, setQuery] = useState('');

  useEffect(() => {
    dispatch(fetchDiscover());
    return () => { dispatch(clearSearch()); };
  }, [dispatch]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      if (query.trim().length >= 2) {
        dispatch(searchUsers({ query: query.trim() }));
      } else {
        dispatch(clearSearch());
      }
    }, 300);
    return () => clearTimeout(debounce);
  }, [query, dispatch]);

  const usersToShow = query.trim().length >= 2 ? searchResults : discoverUsers;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 sm:py-8 pb-20 sm:pb-8">
      <h1 className="text-2xl font-bold text-white mb-6">Discover People</h1>

      {/* Search */}
      <div className="relative mb-6">
        <HiOutlineSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search users..."
          className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 transition"
        />
      </div>

      {/* User Grid */}
      {usersToShow.length === 0 ? (
        <p className="text-gray-500 text-center py-12">
          {query.trim().length >= 2 ? 'No users found' : 'No users to discover yet'}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {usersToShow.map((user) => (
            <Link
              key={user._id}
              to={`/profile/${user.username}`}
              className="bg-gray-900 rounded-xl border border-gray-800 p-4 hover:border-purple-500/50 transition flex items-center gap-4"
            >
              <Avatar src={user.avatar?.url} alt={user.username} size="md" isOnline={user.isOnline} />
              <div className="flex-1 min-w-0">
                <p className="text-white font-semibold truncate">{user.fullName}</p>
                <p className="text-gray-500 text-sm">@{user.username}</p>
                {user.bio && (
                  <p className="text-gray-400 text-xs mt-1 truncate">{user.bio}</p>
                )}
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-gray-500">Lv. {user.level}</p>
                <p className="text-xs text-gray-600">{user.followersCount} followers</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Discover;
