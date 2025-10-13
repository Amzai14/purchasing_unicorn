import { NextResponse } from 'next/server';
import { verifyAuth, createAuthResponse } from '@/lib/auth';
import { resendInvitation } from '@/services/invitationService';
import { logOrganizationEvent, extractRequestInfo } from '@/services/auditService';
import { getTenantContext } from '@/lib/tenantContext';

/**
 * POST /api/organizations/invitations/[token]/resend
 * Resend an invitation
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

    const updatedInvitation = await resendInvitation(invitation._id, userId);

    // Log activity
    const requestInfo = extractRequestInfo(request);
    const { tenantId, organizationId } = getTenantContext(request);
    
    if (tenantId && organizationId) {
      await logOrganizationEvent(
        userId,
        tenantId,
        'invite_resent',
        organizationId,
        {
          inviteeEmail: invitation.email,
          role: invitation.role,
          invitationId: invitation._id,
          operation: 'resend_invitation'
        },
        requestInfo
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedInvitation,
      message: 'Invitation resent successfully'
    });

  } catch (error) {
    console.error('[API /api/organizations/invitations/[token]/resend] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to resend invitation' },
      { status: 500 }
    );
  }
}
