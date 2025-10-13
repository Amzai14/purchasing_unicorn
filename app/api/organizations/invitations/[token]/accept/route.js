import { NextResponse } from 'next/server';
import { acceptInvitation, getInvitationByToken } from '@/services/invitationService';

/**
 * POST /api/organizations/invitations/[token]/accept
 * Accept an invitation
 */
export async function POST(request, { params }) {
  try {
    const { token } = params;

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Invalid invitation token' },
        { status: 400 }
      );
    }

    const result = await acceptInvitation(token);

    return NextResponse.json({
      success: true,
      data: {
        user: result.user,
        organization: result.organization,
        message: 'Invitation accepted successfully'
      }
    });

  } catch (error) {
    console.error('[API /api/organizations/invitations/[token]/accept] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to accept invitation' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/organizations/invitations/[token]/accept
 * Get invitation details for display
 */
export async function GET(request, { params }) {
  try {
    const { token } = params;

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Invalid invitation token' },
        { status: 400 }
      );
    }

    const invitation = await getInvitationByToken(token);

    if (!invitation) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired invitation' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: invitation
    });

  } catch (error) {
    console.error('[API /api/organizations/invitations/[token]/accept GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get invitation' },
      { status: 500 }
    );
  }
}
