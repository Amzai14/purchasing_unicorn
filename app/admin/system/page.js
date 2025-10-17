'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Building2, 
  Users, 
  UserCheck, 
  Clock, 
  Activity,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  FileText,
  Plus
} from 'lucide-react';
import Link from 'next/link';

export default function SystemDashboard() {
  const [stats, setStats] = useState({
    totalOrganizations: 0,
    totalUsers: 0,
    pendingUsers: 0,
    activeUsers: 0,
    recentActivity: []
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchSystemStats();
  }, []);

  const fetchSystemStats = async () => {
    try {
      const [orgsResponse, usersResponse, auditResponse] = await Promise.all([
        fetch('/api/admin/organizations'),
        fetch('/api/admin/users'),
        fetch('/api/admin/audit-logs?limit=5')
      ]);

      if (orgsResponse.ok && usersResponse.ok) {
        const orgsData = await orgsResponse.json();
        const usersData = await usersResponse.json();
        const auditData = auditResponse.ok ? await auditResponse.json() : { data: [] };

        setStats({
          totalOrganizations: orgsData.data?.length || 0,
          totalUsers: usersData.stats?.total || usersData.data?.length || 0,
          pendingUsers: usersData.stats?.withoutOrganization || usersData.data?.filter(u => !u.tenantId)?.length || 0,
          activeUsers: usersData.stats?.withOrganization || usersData.data?.filter(u => u.tenantId)?.length || 0,
          recentActivity: auditData.data || []
        });
      }
    } catch (error) {
      console.error('Failed to fetch system stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">System Dashboard</h1>
          <p className="text-gray-600 mt-1">Overview of all organizations and users</p>
        </div>
        <div className="flex space-x-3">
          <Link href="/admin/system/organizations">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Organization
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Organizations</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalOrganizations}</div>
            <p className="text-xs text-muted-foreground">
              Active organizations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              All registered users
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeUsers}</div>
            <p className="text-xs text-muted-foreground">
              Users with organizations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Users</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.pendingUsers}</div>
            <p className="text-xs text-muted-foreground">
              Awaiting organization assignment
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Organization Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Manage organizations, view details, and handle member assignments.
            </p>
            <div className="flex space-x-2">
              <Link href="/admin/system/organizations">
                <Button variant="outline" size="sm">
                  View Organizations
                </Button>
              </Link>
              <Link href="/admin/system/organizations">
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Organization
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              User Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-600">
              Assign users to organizations and manage their roles and permissions.
            </p>
            <div className="flex space-x-2">
              <Link href="/admin/system/users">
                <Button variant="outline" size="sm">
                  View All Users
                </Button>
              </Link>
              {stats.pendingUsers > 0 && (
                <Link href="/admin/system/users?filter=pending">
                  <Button size="sm" className="bg-yellow-600 hover:bg-yellow-700">
                    <Clock className="h-4 w-4 mr-2" />
                    {stats.pendingUsers} Pending
                  </Button>
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent System Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {stats.recentActivity.length > 0 ? (
            <div className="space-y-3">
              {stats.recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                      {activity.action === 'create' && <Plus className="h-4 w-4 text-green-600" />}
                      {activity.action === 'update' && <TrendingUp className="h-4 w-4 text-blue-600" />}
                      {activity.action === 'delete' && <AlertTriangle className="h-4 w-4 text-red-600" />}
                      {!['create', 'update', 'delete'].includes(activity.action) && <Activity className="h-4 w-4 text-gray-600" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {activity.action} {activity.resourceType}
                      </p>
                      <p className="text-xs text-gray-500">
                        {activity.actorId} • {new Date(activity.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  {activity.tenantId && (
                    <Badge variant="outline" className="text-xs">
                      {activity.tenantId}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <Activity className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No recent activity</p>
            </div>
          )}
          <div className="mt-4 text-center">
            <Link href="/admin/system/audit-logs">
              <Button variant="outline" size="sm">
                <FileText className="h-4 w-4 mr-2" />
                View All Activity
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
