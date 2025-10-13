'use client';

import { cn } from '@/lib/utils';

/**
 * UserStatusBadge component - displays user status with color coding
 * Active (green), Pending (yellow), Inactive (gray)
 */
export default function UserStatusBadge({ 
  status, 
  size = 'sm',
  showIcon = true,
  className = '' 
}) {
  const getStatusConfig = (status) => {
    switch (status) {
      case 'active':
        return {
          label: 'Active',
          className: 'bg-green-100 text-green-800 border-green-200',
          icon: '●',
          iconColor: 'text-green-500'
        };
      case 'pending':
        return {
          label: 'Pending',
          className: 'bg-yellow-100 text-yellow-800 border-yellow-200',
          icon: '⏳',
          iconColor: 'text-yellow-500'
        };
      case 'inactive':
        return {
          label: 'Inactive',
          className: 'bg-gray-100 text-gray-800 border-gray-200',
          icon: '●',
          iconColor: 'text-gray-400'
        };
      case 'deactivated':
        return {
          label: 'Deactivated',
          className: 'bg-red-100 text-red-800 border-red-200',
          icon: '●',
          iconColor: 'text-red-500'
        };
      default:
        return {
          label: 'Unknown',
          className: 'bg-gray-100 text-gray-800 border-gray-200',
          icon: '?',
          iconColor: 'text-gray-400'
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

  const statusConfig = getStatusConfig(status);
  const sizeClasses = getSizeClasses(size);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border font-medium',
        statusConfig.className,
        sizeClasses,
        className
      )}
      title={`User status: ${statusConfig.label}`}
    >
      {showIcon && (
        <span className={cn('text-xs', statusConfig.iconColor)}>
          {statusConfig.icon}
        </span>
      )}
      {statusConfig.label}
    </span>
  );
}
