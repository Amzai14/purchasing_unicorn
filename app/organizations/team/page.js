'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  PlusIcon, 
  EnvelopeIcon, 
  UserPlusIcon,
  XMarkIcon,
  ExclamationTriangleIcon,
  EllipsisVerticalIcon,
  TrashIcon,
  PencilIcon
} from '@heroicons/react/24/outline';
import UpgradePrompt from '@/components/UpgradePrompt';
import { useTenant } from '@/contexts/TenantContext';

export default function TeamPage() {
  const router = useRouter();
  const { tenantInfo } = useTenant();
  const currentUserId = tenantInfo?.user?._id;
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [upgradePrompt, setUpgradePrompt] = useState(null);
  
  // Invite form state
  const [inviteForm, setInviteForm] = useState({
    email: '',
    role: 'member'
  });
  const [inviteLoading, setInviteLoading] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (tenantInfo?.tenantId) {
      fetchTeamData();
    }
  }, [tenantInfo?.tenantId]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openDropdown && !event.target.closest('.dropdown-container')) {
        setOpenDropdown(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openDropdown]);

  const fetchTeamData = async () => {
    try {
      setLoading(true);
      
      // Check if we have tenantId
      if (!tenantInfo?.tenantId) {
        console.error('No tenantId available');
        setLoading(false);
        return;
      }
      
      // Fetch team members
      const membersResponse = await fetch(`/api/organizations/${tenantInfo.tenantId}/members`);
      const membersData = await membersResponse.json();
      
      if (membersData.success) {
        setMembers(membersData.data);
      }

      // Fetch pending invitations
      const invitationsResponse = await fetch('/api/organizations/invitations');
      const invitationsData = await invitationsResponse.json();
      
      if (invitationsData.success) {
        setInvitations(invitationsData.data);
      }
    } catch (error) {
      console.error('Error fetching team data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    setInviteLoading(true);
    
    try {
      const response = await fetch('/api/organizations/invitations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(inviteForm),
      });

      const data = await response.json();
      
      if (data.success) {
        setInviteModalOpen(false);
        setInviteForm({ email: '', role: 'member' });
        fetchTeamData(); // Refresh the list
      } else {
        if (data.quotaLimit) {
          setUpgradePrompt(data.quotaLimit);
        } else {
          alert(data.error || 'Failed to send invitation');
        }
      }
    } catch (error) {
      console.error('Error sending invitation:', error);
      alert('An error occurred. Please try again.');
    } finally {
      setInviteLoading(false);
    }
  };

  const handleResendInvitation = async (invitationId) => {
    try {
      const invitation = invitations.find(inv => inv._id === invitationId);
      if (!invitation) return;

      const response = await fetch(`/api/organizations/invitations/${invitation.token}/resend`, {
        method: 'POST',
      });

      const data = await response.json();
      
      if (data.success) {
        alert('Invitation resent successfully');
        fetchTeamData();
      } else {
        alert(data.error || 'Failed to resend invitation');
      }
    } catch (error) {
      console.error('Error resending invitation:', error);
      alert('An error occurred. Please try again.');
    }
  };

  const handleCancelInvitation = async (invitationId) => {
    if (!confirm('Are you sure you want to cancel this invitation?')) return;

    try {
      const invitation = invitations.find(inv => inv._id === invitationId);
      if (!invitation) return;

      const response = await fetch(`/api/organizations/invitations/${invitation.token}/cancel`, {
        method: 'POST',
      });

      const data = await response.json();
      
      if (data.success) {
        alert('Invitation cancelled successfully');
        fetchTeamData();
      } else {
        alert(data.error || 'Failed to cancel invitation');
      }
    } catch (error) {
      console.error('Error cancelling invitation:', error);
      alert('An error occurred. Please try again.');
    }
  };

  const handleDeleteMember = async (memberId, memberName) => {
    try {
      setActionLoading(true);
      const response = await fetch(`/api/organizations/members/${memberId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        setMembers(prev => prev.filter(member => member._id !== memberId));
        setDeleteConfirm(null);
        setOpenDropdown(null);
        // Refresh team data to get updated counts
        fetchTeamData();
      } else {
        console.error('Failed to delete member:', data.error);
        alert(data.error || 'Failed to delete member');
      }
    } catch (error) {
      console.error('Error deleting member:', error);
      alert('Error deleting member');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateMemberRole = async (memberId, newRole) => {
    try {
      setActionLoading(true);
      const response = await fetch(`/api/organizations/members/${memberId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: newRole }),
      });

      const data = await response.json();

      if (data.success) {
        setMembers(prev => prev.map(member => 
          member._id === memberId 
            ? { ...member, organizationRole: newRole }
            : member
        ));
        setOpenDropdown(null);
        // Refresh team data to get updated counts
        fetchTeamData();
      } else {
        console.error('Failed to update member role:', data.error);
        alert(data.error || 'Failed to update member role');
      }
    } catch (error) {
      console.error('Error updating member role:', error);
      alert('Error updating member role');
    } finally {
      setActionLoading(false);
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'owner': return 'bg-purple-100 text-purple-800';
      case 'admin': return 'bg-blue-100 text-blue-800';
      case 'member': return 'bg-green-100 text-green-800';
      case 'viewer': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading team members...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Team Members</h1>
              <p className="mt-2 text-gray-600">
                Manage your team members and invitations
              </p>
            </div>
            <button
              onClick={() => setInviteModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <UserPlusIcon className="h-4 w-4" />
              Invite Member
            </button>
          </div>
        </div>

        {/* Team Members */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Current Members</h2>
          </div>
          <div className="divide-y divide-gray-200">
            {members.length === 0 ? (
              <div className="px-6 py-8 text-center">
                <UserPlusIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No team members yet</h3>
                <p className="text-gray-600 mb-4">Invite your first team member to get started.</p>
                <button
                  onClick={() => setInviteModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  <UserPlusIcon className="h-4 w-4" />
                  Invite Member
                </button>
              </div>
            ) : (
              members.map((member) => (
                <div key={member._id} className="px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                      <span className="text-sm font-medium text-gray-700">
                        {member.firstName?.[0]}{member.lastName?.[0]}
                      </span>
                    </div>
                    <div className="ml-4">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-gray-900">
                          {member.firstName} {member.lastName}
                        </p>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleBadgeColor(member.organizationRole)}`}>
                          {member.organizationRole}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500">{member.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-sm text-gray-500">
                      {member.status === 'active' ? 'Active' : member.status}
                    </div>
                    {/* Dropdown Menu - Only show for other members, not current user */}
                    {member._id !== currentUserId && (
                      <div className="relative dropdown-container">
                        <button
                          onClick={() => setOpenDropdown(openDropdown === member._id ? null : member._id)}
                          className="p-1 rounded-full hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          disabled={actionLoading}
                        >
                          <EllipsisVerticalIcon className="h-5 w-5 text-gray-400" />
                        </button>
                        
                        {openDropdown === member._id && (
                          <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-10">
                            <div className="py-1">
                              {/* Change Role Options */}
                              {member.organizationRole !== 'owner' && (
                                <>
                                  <button
                                    onClick={() => handleUpdateMemberRole(member._id, 'owner')}
                                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    disabled={actionLoading}
                                  >
                                    <PencilIcon className="h-4 w-4 mr-2" />
                                    Make Owner
                                  </button>
                                  <button
                                    onClick={() => handleUpdateMemberRole(member._id, 'admin')}
                                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    disabled={actionLoading}
                                  >
                                    <PencilIcon className="h-4 w-4 mr-2" />
                                    Make Admin
                                  </button>
                                  <button
                                    onClick={() => handleUpdateMemberRole(member._id, 'member')}
                                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    disabled={actionLoading}
                                  >
                                    <PencilIcon className="h-4 w-4 mr-2" />
                                    Make Member
                                  </button>
                                  <button
                                    onClick={() => handleUpdateMemberRole(member._id, 'viewer')}
                                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                    disabled={actionLoading}
                                  >
                                    <PencilIcon className="h-4 w-4 mr-2" />
                                    Make Viewer
                                  </button>
                                  <div className="border-t border-gray-200"></div>
                                </>
                              )}
                              
                              {/* Delete Member */}
                              <button
                                onClick={() => setDeleteConfirm(member._id)}
                                className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                disabled={actionLoading}
                              >
                                <TrashIcon className="h-4 w-4 mr-2" />
                                Remove Member
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pending Invitations */}
        {invitations.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Pending Invitations</h2>
            </div>
            <div className="divide-y divide-gray-200">
              {invitations.map((invitation) => (
                <div key={invitation._id} className="px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center">
                    <EnvelopeIcon className="h-10 w-10 text-gray-400" />
                    <div className="ml-4">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-gray-900">{invitation.email}</p>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleBadgeColor(invitation.role)}`}>
                          {invitation.role}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500">
                        Invited {new Date(invitation.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleResendInvitation(invitation._id)}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      Resend
                    </button>
                    <button
                      onClick={() => handleCancelInvitation(invitation._id)}
                      className="text-sm text-red-600 hover:text-red-800"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Invite Modal */}
        {inviteModalOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
              <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setInviteModalOpen(false)}></div>
              
              <div className="relative transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6">
                <div className="absolute right-0 top-0 pr-4 pt-4">
                  <button
                    type="button"
                    className="rounded-md bg-white text-gray-400 hover:text-gray-500"
                    onClick={() => setInviteModalOpen(false)}
                  >
                    <span className="sr-only">Close</span>
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>
                
                <div className="sm:flex sm:items-start">
                  <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 sm:mx-0 sm:h-10 sm:w-10">
                    <UserPlusIcon className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
                    <h3 className="text-lg font-medium leading-6 text-gray-900">
                      Invite Team Member
                    </h3>
                    <div className="mt-2">
                      <p className="text-sm text-gray-500">
                        Send an invitation to join your organization.
                      </p>
                    </div>
                  </div>
                </div>
                
                <form onSubmit={handleInvite} className="mt-6">
                  <div className="mb-4">
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="email"
                      required
                      value={inviteForm.email}
                      onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="colleague@company.com"
                    />
                  </div>
                  
                  <div className="mb-6">
                    <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
                      Role
                    </label>
                    <select
                      id="role"
                      value={inviteForm.role}
                      onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    <p className="mt-1 text-xs text-gray-500">
                      Members can create and manage content. Admins can invite users and manage settings. Viewers have read-only access.
                    </p>
                  </div>
                  
                  <div className="flex flex-row-reverse gap-3">
                    <button
                      type="submit"
                      disabled={inviteLoading}
                      className="inline-flex w-full justify-center rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 sm:ml-3 sm:w-auto disabled:opacity-50"
                    >
                      {inviteLoading ? 'Sending...' : 'Send Invitation'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setInviteModalOpen(false)}
                      className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:mt-0 sm:w-auto"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Upgrade Prompt */}
        {upgradePrompt && (
          <UpgradePrompt
            isOpen={!!upgradePrompt}
            onClose={() => setUpgradePrompt(null)}
            currentUsage={upgradePrompt.current}
            limit={upgradePrompt.limit}
            resource={upgradePrompt.resource}
          />
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
              <div className="mt-3 text-center">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                  <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mt-4">Remove Team Member</h3>
                <div className="mt-2 px-7 py-3">
                  <p className="text-sm text-gray-500">
                    Are you sure you want to remove this team member? They will lose access to the organization and all its content.
                  </p>
                </div>
                <div className="flex justify-center gap-3 mt-4">
                  <button
                    onClick={() => {
                      const member = members.find(m => m._id === deleteConfirm);
                      if (member) {
                        handleDeleteMember(deleteConfirm, `${member.firstName} ${member.lastName}`);
                      }
                    }}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-red-600 text-white text-base font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                  >
                    {actionLoading ? 'Removing...' : 'Remove Member'}
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(null)}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-gray-300 text-gray-800 text-base font-medium rounded-md shadow-sm hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
