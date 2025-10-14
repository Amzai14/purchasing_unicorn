export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import Organization from '@/models/Organization';
import Feed from '@/models/Feed';
import Collection from '@/models/Collection';

/**
 * GET /api/admin/analytics
 * Get platform analytics and metrics for superadmins
 */
export async function GET(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    // Only superadmins can access analytics
    if (authResult.user.role !== 'superadmin') {
      return NextResponse.json(
        { success: false, error: 'Superadmin permission required' },
        { status: 403 }
      );
    }

    await dbConnect();

    // Get current date and previous period dates
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    // Organizations metrics
    const totalOrganizations = await Organization.countDocuments();
    const activeOrganizations = await Organization.countDocuments({ status: 'active' });
    const organizations30DaysAgo = await Organization.countDocuments({ 
      createdAt: { $lt: thirtyDaysAgo } 
    });

    // Users metrics
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: 'active' });
    const users30DaysAgo = await User.countDocuments({ 
      createdAt: { $lt: thirtyDaysAgo } 
    });

    // Subscription metrics
    const subscriptionBreakdown = await Organization.aggregate([
      {
        $group: {
          _id: '$subscriptionPlan',
          count: { $sum: 1 }
        }
      }
    ]);

    const subscriptionsByPlan = {
      free: 0,
      pro: 0,
      business: 0
    };

    subscriptionBreakdown.forEach(item => {
      subscriptionsByPlan[item._id || 'free'] = item.count;
    });

    // Revenue metrics - only show real data, no estimates
    const paidOrganizations = totalOrganizations - subscriptionsByPlan.free;
    // Note: Real MRR/ARR would require Stripe integration and actual subscription data
    // For now, we'll show 0 until real Stripe data is available
    const estimatedMRR = 0;
    const estimatedARR = 0;

    // Growth metrics
    const newOrganizations30d = await Organization.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    const newUsers30d = await User.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    // Calculate average team size
    const organizationsWithUsers = await Organization.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'tenantId',
          foreignField: 'tenantId',
          as: 'users'
        }
      },
      {
        $project: {
          userCount: { $size: '$users' }
        }
      },
      {
        $group: {
          _id: null,
          avgTeamSize: { $avg: '$userCount' }
        }
      }
    ]);

    const avgTeamSize = organizationsWithUsers.length > 0 
      ? Math.round(organizationsWithUsers[0].avgTeamSize * 10) / 10 
      : 0;

    // Content metrics
    const totalFeeds = await Feed.countDocuments();
    const totalCollections = await Collection.countDocuments();

    // Recent activity - get real data from audit logs or recent database activity
    // For now, show empty array until we have real audit log data
    const recentActivity = [];

    // Calculate conversion rate - only real data
    const conversionRate = totalOrganizations > 0 
      ? Math.round((paidOrganizations / totalOrganizations) * 100 * 10) / 10 
      : 0;

    // Churn rate - would need historical data to calculate accurately
    // For now, show 0 until we have real churn data
    const churnRate = 0;

    const analytics = {
      organizations: {
        total: totalOrganizations,
        active: activeOrganizations,
        previous: organizations30DaysAgo
      },
      users: {
        total: totalUsers,
        active: activeUsers,
        previous: users30DaysAgo
      },
      revenue: {
        mrr: estimatedMRR,
        arr: estimatedARR,
        previousMrr: 0 // No previous data available
      },
      conversion: {
        freeToPaid: conversionRate,
        previousFreeToPaid: 0 // No previous data available
      },
      subscriptions: {
        byPlan: subscriptionsByPlan
      },
      growth: {
        newOrganizations30d,
        newUsers30d,
        churnRate,
        avgTeamSize
      },
      content: {
        totalFeeds,
        totalCollections
      },
      recentActivity
    };

    return NextResponse.json({
      success: true,
      data: analytics
    });

  } catch (error) {
    console.error('[API /api/admin/analytics] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch analytics' },
      { status: 500 }
    );
  }
}
