export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import User from '@/models/User';
import { dbConnect } from '@/lib/mongodb';

/**
 * GET /api/user/profile
 * Get user profile (available to pending users)
 */
export async function GET(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    await dbConnect();

    const user = await User.findById(authResult.user.id)
      .select('-password -__v');

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        company: user.company,
        jobTitle: user.jobTitle,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        tenantId: user.tenantId,
        organizationRole: user.organizationRole,
        status: user.status,
        createdAt: user.createdAt,
        subscriptionStatus: user.subscriptionStatus
      }
    });

  } catch (error) {
    console.error('[API /api/user/profile GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get user profile' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/user/profile
 * Update user profile (available to pending users)
 */
export async function PUT(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const body = await request.json();
    const { firstName, lastName, company, jobTitle, phone } = body;

    await dbConnect();

    // Update user profile (only allow certain fields)
    const updateData = {};
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (company !== undefined) updateData.company = company;
    if (jobTitle !== undefined) updateData.jobTitle = jobTitle;
    if (phone !== undefined) updateData.phone = phone;

    const user = await User.findByIdAndUpdate(
      authResult.user.id,
      updateData,
      { new: true, select: '-password -__v' }
    );

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        company: user.company,
        jobTitle: user.jobTitle,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        tenantId: user.tenantId,
        organizationRole: user.organizationRole,
        status: user.status,
        createdAt: user.createdAt,
        subscriptionStatus: user.subscriptionStatus
      }
    });

  } catch (error) {
    console.error('[API /api/user/profile PUT] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update user profile' },
      { status: 500 }
    );
  }
}
