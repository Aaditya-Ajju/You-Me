import { HiOutlineUser } from 'react-icons/hi';

const sizeMap = {
  sm: 'w-8 h-8 text-sm',
  md: 'w-12 h-12 text-lg',
  lg: 'w-20 h-20 text-2xl',
  xl: 'w-28 h-28 text-4xl',
};

const Avatar = ({ src, alt, size = 'md', isOnline, className = '' }) => {
  const sizeClass = sizeMap[size] || sizeMap.md;

  return (
    <div className={`relative inline-block ${className}`}>
      {src ? (
        <img
          src={src}
          alt={alt}
          className={`${sizeClass} rounded-full object-cover ring-2 ring-gray-700`}
        />
      ) : (
        <div
          className={`${sizeClass} rounded-full bg-gray-700 flex items-center justify-center ring-2 ring-gray-700`}
        >
          <HiOutlineUser className="text-gray-400" />
        </div>
      )}
      {isOnline !== undefined && (
        <span
          className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-gray-900 ${
            isOnline ? 'bg-green-500' : 'bg-gray-500'
          }`}
        />
      )}
    </div>
  );
};

export default Avatar;
