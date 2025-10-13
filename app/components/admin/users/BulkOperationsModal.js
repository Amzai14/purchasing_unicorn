'use client';

import { useState } from 'react';
import { X, Users, Download, Upload, Settings, Trash2, UserCheck, UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function BulkOperationsModal({ 
  isOpen, 
  onClose, 
  selectedUsers = [], 
  onOperationComplete,
  className = '' 
}) {
  const [activeOperation, setActiveOperation] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [operationData, setOperationData] = useState({});

  const departments = [
    'Purchasing',
    'IT & Telecom', 
    'Logistics & Transport',
    'Marketing & Communication',
    'HR & Training',
    'General Services',
    'Finance',
    'Legal',
    'Operations',
    'Executive',
    'Other'
  ];

  const roles = [
    { value: 'viewer', label: 'Viewer' },
    { value: 'member', label: 'Member' },
    { value: 'admin', label: 'Admin' }
  ];

  const operations = [
    {
      id: 'updateRole',
      label: 'Update Role',
      icon: Settings,
      description: 'Change organization role for selected users',
      color: 'blue'
    },
    {
      id: 'updateDepartment',
      label: 'Update Department',
      icon: Users,
      description: 'Change department for selected users',
      color: 'green'
    },
    {
      id: 'deactivate',
      label: 'Deactivate Users',
      icon: UserX,
      description: 'Deactivate selected users',
      color: 'red'
    },
    {
      id: 'reactivate',
      label: 'Reactivate Users',
      icon: UserCheck,
      description: 'Reactivate selected users',
      color: 'green'
    },
    {
      id: 'updatePermissions',
      label: 'Update Permissions',
      icon: Settings,
      description: 'Update permissions for selected users',
      color: 'purple'
    }
  ];

  const handleOperationSelect = (operationId) => {
    setActiveOperation(operationId);
    setOperationData({});
  };

  const handleDataChange = (field, value) => {
    setOperationData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePermissionChange = (field, checked) => {
    setOperationData(prev => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [field]: checked
      }
    }));
  };

  const handleExecuteOperation = async () => {
    if (!activeOperation) return;

    try {
      setIsLoading(true);
      
      const userIds = selectedUsers.map(user => user._id);
      
      const response = await fetch('/api/admin/organization/users/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          operation: activeOperation,
          userIds,
          data: operationData
        }),
      });

      if (response.ok) {
        const result = await response.json();
        toast.success(result.message);
        onOperationComplete();
        onClose();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to perform bulk operation');
      }
    } catch (error) {
      console.error('Error performing bulk operation:', error);
      toast.error('Error performing bulk operation');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      setIsLoading(true);
      
      const response = await fetch('/api/admin/organization/users/export');
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `users-export-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        toast.success('Users exported successfully');
        onClose();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to export users');
      }
    } catch (error) {
      console.error('Error exporting users:', error);
      toast.error('Error exporting users');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setActiveOperation(null);
    setOperationData({});
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className={cn("bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto", className)}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Bulk Operations</h2>
            <p className="text-sm text-gray-600 mt-1">
              {selectedUsers.length} user{selectedUsers.length !== 1 ? 's' : ''} selected
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={handleClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6">
          {!activeOperation ? (
            <div className="space-y-4">
              {/* Export All Users */}
              <div className="border rounded-lg p-4">
                <div className="flex items-center gap-3 mb-2">
                  <Download className="h-5 w-5 text-blue-600" />
                  <h3 className="font-medium text-gray-900">Export All Users</h3>
                </div>
                <p className="text-sm text-gray-600 mb-3">
                  Export all users in your organization to CSV
                </p>
                <Button onClick={handleExport} disabled={isLoading}>
                  <Download className="h-4 w-4 mr-2" />
                  Export to CSV
                </Button>
              </div>

              {/* Bulk Operations */}
              <div>
                <h3 className="font-medium text-gray-900 mb-3">Bulk Operations on Selected Users</h3>
                <div className="grid grid-cols-1 gap-3">
                  {operations.map((operation) => {
                    const Icon = operation.icon;
                    return (
                      <button
                        key={operation.id}
                        onClick={() => handleOperationSelect(operation.id)}
                        className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 text-left"
                      >
                        <Icon className={cn("h-5 w-5", {
                          'text-blue-600': operation.color === 'blue',
                          'text-green-600': operation.color === 'green',
                          'text-red-600': operation.color === 'red',
                          'text-purple-600': operation.color === 'purple'
                        })} />
                        <div>
                          <div className="font-medium text-gray-900">{operation.label}</div>
                          <div className="text-sm text-gray-600">{operation.description}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Operation Header */}
              <div className="flex items-center gap-3">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setActiveOperation(null)}
                >
                  ← Back
                </Button>
                <div>
                  <h3 className="font-medium text-gray-900">
                    {operations.find(op => op.id === activeOperation)?.label}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {operations.find(op => op.id === activeOperation)?.description}
                  </p>
                </div>
              </div>

              {/* Selected Users */}
              <div>
                <Label className="text-sm font-medium text-gray-700">Selected Users</Label>
                <div className="mt-2 space-y-2 max-h-32 overflow-y-auto">
                  {selectedUsers.map((user) => (
                    <div key={user._id} className="flex items-center gap-2 text-sm">
                      <Badge variant="outline" className="text-xs">
                        {user.organizationRole}
                      </Badge>
                      <span className="text-gray-900">
                        {user.firstName} {user.lastName}
                      </span>
                      <span className="text-gray-500">({user.email})</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Operation Form */}
              <div className="space-y-4">
                {activeOperation === 'updateRole' && (
                  <div>
                    <Label htmlFor="organizationRole">New Role</Label>
                    <Select 
                      value={operationData.organizationRole || ''} 
                      onValueChange={(value) => handleDataChange('organizationRole', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select new role" />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map((role) => (
                          <SelectItem key={role.value} value={role.value}>
                            {role.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {activeOperation === 'updateDepartment' && (
                  <div>
                    <Label htmlFor="department">New Department</Label>
                    <Select 
                      value={operationData.department || ''} 
                      onValueChange={(value) => handleDataChange('department', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select new department" />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map((dept) => (
                          <SelectItem key={dept} value={dept}>
                            {dept}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {activeOperation === 'updatePermissions' && (
                  <div className="space-y-3">
                    <Label>Permissions</Label>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="canCreateCollections"
                          checked={operationData.permissions?.canCreateCollections || false}
                          onCheckedChange={(checked) => handlePermissionChange('canCreateCollections', checked)}
                        />
                        <Label htmlFor="canCreateCollections" className="text-sm">
                          Create Collections
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="canShareCollections"
                          checked={operationData.permissions?.canShareCollections || false}
                          onCheckedChange={(checked) => handlePermissionChange('canShareCollections', checked)}
                        />
                        <Label htmlFor="canShareCollections" className="text-sm">
                          Share Collections
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="canInviteUsers"
                          checked={operationData.permissions?.canInviteUsers || false}
                          onCheckedChange={(checked) => handlePermissionChange('canInviteUsers', checked)}
                        />
                        <Label htmlFor="canInviteUsers" className="text-sm">
                          Invite Users
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="canManageFeeds"
                          checked={operationData.permissions?.canManageFeeds || false}
                          onCheckedChange={(checked) => handlePermissionChange('canManageFeeds', checked)}
                        />
                        <Label htmlFor="canManageFeeds" className="text-sm">
                          Manage Feeds
                        </Label>
                      </div>
                    </div>
                  </div>
                )}

                {(activeOperation === 'deactivate' || activeOperation === 'reactivate') && (
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-center gap-2 text-yellow-800">
                      <Trash2 className="h-4 w-4" />
                      <span className="font-medium">Warning</span>
                    </div>
                    <p className="text-sm text-yellow-700 mt-1">
                      {activeOperation === 'deactivate' 
                        ? 'This will deactivate the selected users. They will not be able to log in until reactivated.'
                        : 'This will reactivate the selected users. They will be able to log in again.'
                      }
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-4 border-t">
                <Button 
                  variant="outline" 
                  onClick={() => setActiveOperation(null)}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleExecuteOperation}
                  disabled={isLoading || (activeOperation === 'updateRole' && !operationData.organizationRole) || (activeOperation === 'updateDepartment' && !operationData.department)}
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      {activeOperation === 'deactivate' && <UserX className="h-4 w-4 mr-2" />}
                      {activeOperation === 'reactivate' && <UserCheck className="h-4 w-4 mr-2" />}
                      {(activeOperation === 'updateRole' || activeOperation === 'updateDepartment' || activeOperation === 'updatePermissions') && <Settings className="h-4 w-4 mr-2" />}
                      Execute Operation
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
