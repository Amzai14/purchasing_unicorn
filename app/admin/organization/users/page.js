'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  UserPlus, 
  Building2,
  Download,
  Filter,
  AlertCircle,
  Upload,
  Settings
} from 'lucide-react';
import { useTenant } from '@/contexts/TenantContext';
import UserTable from '@/components/admin/users/UserTable';
import UserInviteModal from '@/components/admin/users/UserInviteModal';
import BulkOperationsModal from '@/components/admin/users/BulkOperationsModal';
import CSVImportModal from '@/components/admin/users/CSVImportModal';
import { toast } from 'sonner';

export default function OrganizationUsersPage() {
  const { tenantInfo } = useTenant();
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [showBulkOperationsModal, setShowBulkOperationsModal] = useState(false);
  const [showCSVImportModal, setShowCSVImportModal] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    pending: 0,
    inactive: 0
  });

  useEffect(() => {
    if (tenantInfo?.tenantId) {
      fetchUsers();
    }
  }, [tenantInfo]);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/admin/organization/users');
      if (response.ok) {
        const data = await response.json();
        setUsers(data.data || []);
        calculateStats(data.data || []);
      } else {
        console.error('Failed to fetch users:', response.statusText);
        toast.error('Failed to load users');
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
      toast.error('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  const calculateStats = (userList) => {
    const stats = {
      total: userList.length,
      active: 0,
      pending: 0,
      inactive: 0
    };

    userList.forEach(user => {
      if (user.deactivatedAt) {
        stats.inactive++;
      } else if (user.status === 'pending') {
        stats.pending++;
      } else {
        stats.active++;
      }
    });

    setStats(stats);
  };

  const handleAddUser = async (userData) => {
    try {
      setIsAddingUser(true);
      const response = await fetch('/api/admin/organization/users/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      console.log('[handleAddUser] Sending invitation with data:', userData);
      
      if (response.ok) {
        const result = await response.json();
        toast.success('User invitation sent successfully');
        setShowAddUserModal(false);
        fetchUsers(); // Refresh the list
      } else {
        const error = await response.json();
        console.error('[handleAddUser] Error response:', {
          status: response.status,
          error: error
        });
        toast.error(error.error || 'Failed to send invitation');
      }
    } catch (error) {
      console.error('Failed to send invitation:', error);
      toast.error('Failed to send invitation');
    } finally {
      setIsAddingUser(false);
    }
  };

  const handleEditUser = (user) => {
    router.push(`/admin/organization/users/${user._id}`);
  };

  const handleViewUser = (user) => {
    router.push(`/admin/organization/users/${user._id}`);
  };

  const handleDeactivateUser = async (user) => {
    if (!confirm(`Are you sure you want to deactivate ${user.firstName} ${user.lastName}?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/organization/users/${user._id}/deactivate`, {
        method: 'POST',
      });

      if (response.ok) {
        toast.success('User deactivated successfully');
        fetchUsers(); // Refresh the list
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to deactivate user');
      }
    } catch (error) {
      console.error('Failed to deactivate user:', error);
      toast.error('Failed to deactivate user');
    }
  };

  const handleResendInvitation = async (user) => {
    try {
      const response = await fetch(`/api/admin/organization/users/${user._id}/resend-invitation`, {
        method: 'POST',
      });

      if (response.ok) {
        toast.success('Invitation resent successfully');
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to resend invitation');
      }
    } catch (error) {
      console.error('Failed to resend invitation:', error);
      toast.error('Failed to resend invitation');
    }
  };

  const handleBulkAction = async (action, selectedUserIds) => {
    try {
      const response = await fetch('/api/admin/organization/users/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action,
          userIds: selectedUserIds
        }),
      });

      if (response.ok) {
        toast.success(`Bulk ${action} completed successfully`);
        fetchUsers(); // Refresh the list
      } else {
        const error = await response.json();
        toast.error(error.error || `Failed to ${action} users`);
      }
    } catch (error) {
      console.error(`Failed to ${action} users:`, error);
      toast.error(`Failed to ${action} users`);
    }
  };

  const handleExportUsers = async () => {
    try {
      const response = await fetch('/api/admin/organization/users/export');
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `users-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success('Users exported successfully');
      } else {
        toast.error('Failed to export users');
      }
    } catch (error) {
      console.error('Failed to export users:', error);
      toast.error('Failed to export users');
    }
  };

  const handleBulkOperationComplete = () => {
    fetchUsers(); // Refresh the user list
    setSelectedUsers([]); // Clear selection
  };

  const handleCSVImportComplete = () => {
    fetchUsers(); // Refresh the user list
  };

  const handleUserSelectionChange = (selectedUserIds) => {
    const selected = users.filter(user => selectedUserIds.includes(user._id));
    setSelectedUsers(selected);
  };

  if (!tenantInfo?.user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!tenantInfo.tenantId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You need to be assigned to an organization to manage users.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
        <div>
              <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-600 mt-1">
                Manage users in {tenantInfo.organization?.name || 'your organization'}
          </p>
        </div>
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                onClick={() => setShowCSVImportModal(true)}
              >
                <Upload className="h-4 w-4 mr-2" />
                Import CSV
              </Button>
              <Button 
                variant="outline" 
                onClick={handleExportUsers}
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
              {selectedUsers.length > 0 && (
                <Button 
                  variant="outline" 
                  onClick={() => setShowBulkOperationsModal(true)}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  Bulk Actions ({selectedUsers.length})
                </Button>
              )}
              <Button onClick={() => setShowAddUserModal(true)}>
                <UserPlus className="h-4 w-4 mr-2" />
                Add User
              </Button>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">
                All organization users
              </p>
        </CardContent>
      </Card>

      <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Users</CardTitle>
              <div className="h-4 w-4 bg-green-500 rounded-full" />
        </CardHeader>
        <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
              <p className="text-xs text-muted-foreground">
                Currently active
              </p>
        </CardContent>
      </Card>

      <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <div className="h-4 w-4 bg-yellow-500 rounded-full" />
        </CardHeader>
        <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
              <p className="text-xs text-muted-foreground">
                Awaiting activation
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Inactive</CardTitle>
              <div className="h-4 w-4 bg-gray-400 rounded-full" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-600">{stats.inactive}</div>
              <p className="text-xs text-muted-foreground">
                Deactivated users
              </p>
            </CardContent>
          </Card>
            </div>

        {/* User Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Organization Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
            ) : (
              <UserTable
                users={users}
                onEditUser={handleEditUser}
                onViewUser={handleViewUser}
                onDeactivateUser={handleDeactivateUser}
                onResendInvitation={handleResendInvitation}
                onBulkAction={handleBulkAction}
                onSelectionChange={handleUserSelectionChange}
              />
            )}
        </CardContent>
      </Card>

      {/* Add User Modal */}
        <UserInviteModal
          isOpen={showAddUserModal}
          onClose={() => setShowAddUserModal(false)}
          onSubmit={handleAddUser}
          isLoading={isAddingUser}
        />

        {/* Bulk Operations Modal */}
        <BulkOperationsModal
          isOpen={showBulkOperationsModal}
          onClose={() => setShowBulkOperationsModal(false)}
          selectedUsers={selectedUsers}
          onOperationComplete={handleBulkOperationComplete}
        />

        {/* CSV Import Modal */}
        <CSVImportModal
          isOpen={showCSVImportModal}
          onClose={() => setShowCSVImportModal(false)}
          onImportComplete={handleCSVImportComplete}
        />
      </div>
    </div>
  );
}