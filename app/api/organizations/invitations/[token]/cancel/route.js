import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { cancelInvitation } from '@/services/invitationService';
import { logOrganizationEvent, extractRequestInfo } from '@/services/auditService';
import { getTenantContext } from '@/lib/tenantContext';

/**
 * POST /api/organizations/invitations/[token]/cancel
 * Cancel an invitation
 */
export async function POST(request, { params }) {
  try {
    const authResult = await verifyAuth(request);
    const authError = createAuthResponse(authResult);
    if (authError) return authError;

    const userId = authResult.user.id;
    const { token } = params;

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Invalid invitation token' },
        { status: 400 }
      );
    }

    // Find invitation by token to get invitation ID
    const { getInvitationByToken } = await import('@/services/invitationService');
    const invitation = await getInvitationByToken(token);
    
    if (!invitation) {
      return NextResponse.json(
        { success: false, error: 'Invitation not found' },
        { status: 404 }
      );
    }

    const cancelledInvitation = await cancelInvitation(invitation._id, userId);

    // Log activity
    const requestInfo = extractRequestInfo(request);
    const { tenantId, organizationId } = getTenantContext(request);
    
    if (tenantId && organizationId) {
      await logOrganizationEvent(
        userId,
        tenantId,
        'invite_canceled',
        organizationId,
        {
          inviteeEmail: invitation.email,
          role: invitation.role,
          invitationId: invitation._id,
          operation: 'cancel_invitation'
        },
        requestInfo
      );
    }

    return NextResponse.json({
      success: true,
      data: cancelledInvitation,
      message: 'Invitation cancelled successfully'
    });

  } catch (error) {
    console.error('[API /api/organizations/invitations/[token]/cancel] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to cancel invitation' },
      { status: 500 }
    );
  }
}
