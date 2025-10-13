'use client';

import { cn } from '@/lib/utils';

/**
 * UserAvatar component - displays user initials or profile picture
 * Color coded by role with online/offline indicator
 */
export default function UserAvatar({ 
  user, 
  size = 'md', 
  showOnlineStatus = false,
  className = '' 
}) {
  const getInitials = (firstName, lastName) => {
    const first = firstName?.charAt(0)?.toUpperCase() || '';
    const last = lastName?.charAt(0)?.toUpperCase() || '';
    return first + last;
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'owner':
        return 'bg-purple-500 text-white';
      case 'admin':
        return 'bg-blue-500 text-white';
      case 'member':
        return 'bg-green-500 text-white';
      case 'viewer':
        return 'bg-gray-500 text-white';
      default:
        return 'bg-gray-400 text-white';
    }
  };

  const getSizeClasses = (size) => {
    switch (size) {
      case 'sm':
        return 'h-6 w-6 text-xs';
      case 'md':
        return 'h-8 w-8 text-sm';
      case 'lg':
        return 'h-10 w-10 text-base';
      case 'xl':
        return 'h-12 w-12 text-lg';
      default:
        return 'h-8 w-8 text-sm';
    }
  };

  const getOnlineStatusColor = (isOnline) => {
    return isOnline ? 'bg-green-400' : 'bg-gray-300';
  };

  const getOnlineStatusSize = (size) => {
    switch (size) {
      case 'sm':
        return 'h-2 w-2';
      case 'md':
        return 'h-2.5 w-2.5';
      case 'lg':
        return 'h-3 w-3';
      case 'xl':
        return 'h-3.5 w-3.5';
      default:
        return 'h-2.5 w-2.5';
    }
  };

  const initials = getInitials(user?.firstName, user?.lastName);
  const roleColor = getRoleColor(user?.organizationRole);
  const sizeClasses = getSizeClasses(size);
  const onlineStatusColor = getOnlineStatusColor(user?.isOnline);
  const onlineStatusSize = getOnlineStatusSize(size);

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      {/* Avatar */}
      <div className={cn(
        'rounded-full flex items-center justify-center font-medium',
        roleColor,
        sizeClasses
      )}>
        {user?.avatar ? (
          <img
            src={user.avatar}
            alt={`${user.firstName} ${user.lastName}`}
            className="rounded-full w-full h-full object-cover"
          />
        ) : (
          initials || '?'
        )}
      </div>

      {/* Online Status Indicator */}
      {showOnlineStatus && (
        <div className={cn(
          'absolute bottom-0 right-0 rounded-full border-2 border-white',
          onlineStatusColor,
          onlineStatusSize
        )} />
      )}
    </div>
  );
}
