import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import { logUserManagementEvent } from '@/services/auditService';

/**
 * GET /api/user/accept-invitation/[token]
 * Get invitation details by token
 */
export async function GET(request, { params }) {
  try {
    const { token } = await params;
    
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Invitation token is required' },
        { status: 400 }
      );
    }

    await dbConnect();

    const user = await User.findOne({
      invitationToken: token,
      status: 'pending'
    }).select('-password -__v');

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired invitation' },
        { status: 404 }
      );
    }

    // Check if invitation has expired
    if (user.invitationExpires && new Date() > user.invitationExpires) {
      return NextResponse.json(
        { success: false, error: 'Invitation has expired' },
        { status: 410 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        jobTitle: user.jobTitle,
        department: user.department,
        organizationRole: user.organizationRole,
        invitedAt: user.invitedAt,
        invitationExpires: user.invitationExpires
      }
    });

  } catch (error) {
    console.error('[API /api/user/accept-invitation/[token] GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to validate invitation' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/user/accept-invitation/[token]
 * Accept invitation and activate user account
 */
export async function POST(request, { params }) {
  try {
    const { token } = await params;
    const body = await request.json();
    const { password } = body;
    
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Invitation token is required' },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters long' },
        { status: 400 }
      );
    }

    await dbConnect();

    const user = await User.findOne({
      invitationToken: token,
      status: 'pending'
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired invitation' },
        { status: 404 }
      );
    }

    // Check if invitation has expired
    if (user.invitationExpires && new Date() > user.invitationExpires) {
      return NextResponse.json(
        { success: false, error: 'Invitation has expired' },
        { status: 410 }
      );
    }

    // Hash password and activate user
    const bcrypt = await import('bcryptjs');
    const hashedPassword = await bcrypt.hash(password, 12);
    
    user.password = hashedPassword;
    user.status = 'active';
    user.activatedAt = new Date();
    user.invitationToken = undefined;
    user.invitationExpires = undefined;
    user.lastLoginAt = new Date();

    await user.save();

    // Log audit event
    const requestInfo = {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    };

    await logUserManagementEvent(
      user.invitedBy,
      user.tenantId,
      'user_activated',
      user._id,
      {
        userEmail: user.email,
        organizationRole: user.organizationRole,
        operation: 'user_accepted_invitation'
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      message: 'Account activated successfully',
      data: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        organizationRole: user.organizationRole,
        status: user.status
      }
    });

  } catch (error) {
    console.error('[API /api/user/accept-invitation/[token] POST] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to activate account' },
      { status: 500 }
    );
  }
}
