import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { createInvitation, getOrganizationInvitations } from '@/services/invitationService';
import { checkQuotaLimit } from '@/services/organizationService';
import { logOrganizationEvent, extractRequestInfo } from '@/services/auditService';

/**
 * GET /api/organizations/invitations
 * Get organization invitations
 */
export async function GET(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const userId = authResult.user.id;
    const tenantId = authResult.user.tenantId;

    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: 'User not in an organization' },
        { status: 400 }
      );
    }

    // Get organization ID from tenantId
    const { getOrganization } = await import('@/services/organizationService');
    const organization = await getOrganization(tenantId);
    
    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

    const invitations = await getOrganizationInvitations(organization._id, userId);

    return NextResponse.json({
      success: true,
      data: invitations
    });

  } catch (error) {
    console.error('[API /api/organizations/invitations GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get invitations' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/organizations/invitations
 * Create a new invitation
 */
export async function POST(request) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const userId = authResult.user.id;
    const tenantId = authResult.user.tenantId;
    const { email, role = 'member' } = await request.json();

    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: 'User not in an organization' },
        { status: 400 }
      );
    }

    if (!email) {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      );
    }

    // Validate role
    if (!['admin', 'member', 'viewer'].includes(role)) {
      return NextResponse.json(
        { success: false, error: 'Invalid role' },
        { status: 400 }
      );
    }

    // Check quota limit for users
    const quotaCheck = await checkQuotaLimit(tenantId, 'users', 1);
    if (quotaCheck.limitReached) {
      return NextResponse.json(
        { 
          success: false, 
          error: `You've reached your limit of ${quotaCheck.limit} ${quotaCheck.resource}. Please upgrade your plan to invite more team members.`,
          quotaLimit: quotaCheck
        },
        { status: 402 }
      );
    }

    // Get organization ID from tenantId
    const { getOrganization } = await import('@/services/organizationService');
    const organization = await getOrganization(tenantId);
    
    if (!organization) {
      return NextResponse.json(
        { success: false, error: 'Organization not found' },
        { status: 404 }
      );
    }

    const invitation = await createInvitation(email, role, organization._id, userId);

    // Log activity
    const requestInfo = extractRequestInfo(request);
    await logOrganizationEvent(
      userId,
      tenantId,
      'invite_sent',
      organization._id,
      {
        inviteeEmail: email,
        role: role,
        invitationId: invitation._id,
        operation: 'send_invitation'
      },
      requestInfo
    );

    return NextResponse.json({
      success: true,
      data: invitation
    }, { status: 201 });

  } catch (error) {
    console.error('[API /api/organizations/invitations POST] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create invitation' },
      { status: 500 }
    );
  }
}
