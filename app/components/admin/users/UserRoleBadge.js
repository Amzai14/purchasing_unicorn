'use client';

import { cn } from '@/lib/utils';

/**
 * UserRoleBadge component - displays user role with color coding
 * Owner (purple), Admin (blue), Member (green), Viewer (gray)
 */
export default function UserRoleBadge({ 
  role, 
  size = 'sm',
  showIcon = true,
  className = '' 
}) {
  const getRoleConfig = (role) => {
    switch (role) {
      case 'owner':
        return {
          label: 'Owner',
          className: 'bg-purple-100 text-purple-800 border-purple-200',
          icon: '👑',
          description: 'Full organization control'
        };
      case 'admin':
        return {
          label: 'Admin',
          className: 'bg-blue-100 text-blue-800 border-blue-200',
          icon: '⚙️',
          description: 'Manage users and settings'
        };
      case 'member':
        return {
          label: 'Member',
          className: 'bg-green-100 text-green-800 border-green-200',
          icon: '👤',
          description: 'Create and share content'
        };
      case 'viewer':
        return {
          label: 'Viewer',
          className: 'bg-gray-100 text-gray-800 border-gray-200',
          icon: '👁️',
          description: 'View and comment only'
        };
      default:
        return {
          label: 'Unknown',
          className: 'bg-gray-100 text-gray-800 border-gray-200',
          icon: '?',
          description: 'Unknown role'
        };
    }
  };

  const getSizeClasses = (size) => {
    switch (size) {
      case 'xs':
        return 'px-1.5 py-0.5 text-xs';
      case 'sm':
        return 'px-2 py-1 text-xs';
      case 'md':
        return 'px-2.5 py-1.5 text-sm';
      case 'lg':
        return 'px-3 py-2 text-base';
      default:
        return 'px-2 py-1 text-xs';
    }
  };

  const roleConfig = getRoleConfig(role);
  const sizeClasses = getSizeClasses(size);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border font-medium',
        roleConfig.className,
        sizeClasses,
        className
      )}
      title={roleConfig.description}
    >
      {showIcon && (
        <span className="text-xs">
          {roleConfig.icon}
        </span>
      )}
      {roleConfig.label}
    </span>
  );
}
