/**
 * Email Templates and Sending Functions
 * 
 * This module handles email templates and sending for various application events
 */

/**
 * Send invitation email
 */
export async function sendInvitationEmail({ email, organizationName, inviterName, role, acceptUrl }) {
  try {
    const subject = `You're invited to join ${organizationName} on AchatNews`;
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${subject}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #3B82F6; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: white; padding: 30px; border: 1px solid #E5E7EB; }
            .footer { background: #F9FAFB; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; font-size: 14px; color: #6B7280; }
            .button { display: inline-block; background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
            .button:hover { background: #2563EB; }
            .role-badge { background: #EFF6FF; color: #1D4ED8; padding: 4px 12px; border-radius: 20px; font-size: 14px; font-weight: 500; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 24px;">You're Invited!</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Join your team on AchatNews</p>
            </div>
            
            <div class="content">
              <h2 style="margin-top: 0;">Welcome to ${organizationName}</h2>
              
              <p><strong>${inviterName}</strong> has invited you to join <strong>${organizationName}</strong> on AchatNews.</p>
              
              <p>Your role: <span class="role-badge">${role}</span></p>
              
              <p>AchatNews helps procurement teams stay informed with curated news and insights. You'll be able to:</p>
              
              <ul>
                <li>Access curated procurement news and insights</li>
                <li>Create and share collections with your team</li>
                <li>Set up custom feeds for your areas of interest</li>
                <li>Collaborate with your team members</li>
              </ul>
              
              <div style="text-align: center;">
                <a href="${acceptUrl}" class="button">Accept Invitation</a>
              </div>
              
              <p style="font-size: 14px; color: #6B7280; margin-top: 30px;">
                This invitation will expire in 7 days. If you don't have an account yet, you'll be able to create one when you accept the invitation.
              </p>
            </div>
            
            <div class="footer">
              <p>If you can't click the button above, copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #3B82F6;">${acceptUrl}</p>
              
              <hr style="border: none; border-top: 1px solid #E5E7EB; margin: 20px 0;">
              
              <p>This email was sent by AchatNews. If you weren't expecting this invitation, you can safely ignore this email.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const text = `
      You're invited to join ${organizationName} on AchatNews
      
      ${inviterName} has invited you to join ${organizationName} on AchatNews.
      
      Your role: ${role}
      
      AchatNews helps procurement teams stay informed with curated news and insights.
      
      Accept your invitation: ${acceptUrl}
      
      This invitation will expire in 7 days.
      
      If you weren't expecting this invitation, you can safely ignore this email.
    `;

    // For now, we'll just log the email. In production, you'd integrate with an email service
    console.log('📧 Sending invitation email:', {
      to: email,
      subject,
      html: html.substring(0, 200) + '...',
      text: text.substring(0, 200) + '...'
    });

    // TODO: Integrate with email service (Resend, SendGrid, etc.)
    // await sendEmail({ to: email, subject, html, text });

    return { success: true };
  } catch (error) {
    console.error('[emailTemplates.sendInvitationEmail] Error:', error);
    throw new Error(`Failed to send invitation email: ${error.message}`);
  }
}

/**
 * Send welcome email after signup
 */
export async function sendWelcomeEmail({ email, firstName, organizationName }) {
  try {
    const subject = `Welcome to AchatNews, ${firstName}!`;
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${subject}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #3B82F6; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: white; padding: 30px; border: 1px solid #E5E7EB; }
            .footer { background: #F9FAFB; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; font-size: 14px; color: #6B7280; }
            .button { display: inline-block; background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
            .button:hover { background: #2563EB; }
            .step { background: #F9FAFB; padding: 20px; border-radius: 8px; margin: 15px 0; }
            .step-number { background: #3B82F6; color: white; width: 24px; height: 24px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-weight: bold; margin-right: 10px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 24px;">Welcome to AchatNews!</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Your procurement intelligence platform</p>
            </div>
            
            <div class="content">
              <h2 style="margin-top: 0;">Hi ${firstName}! 👋</h2>
              
              <p>Welcome to AchatNews! You've successfully created your organization <strong>${organizationName}</strong> and you're ready to start staying informed with the latest procurement news and insights.</p>
              
              <h3>Get started in 3 easy steps:</h3>
              
              <div class="step">
                <span class="step-number">1</span>
                <strong>Explore Categories</strong><br>
                Browse our curated procurement categories to find news relevant to your industry.
              </div>
              
              <div class="step">
                <span class="step-number">2</span>
                <strong>Create Your First Collection</strong><br>
                Save articles and organize them into collections for easy reference.
              </div>
              
              <div class="step">
                <span class="step-number">3</span>
                <strong>Invite Your Team</strong><br>
                Share the platform with your colleagues to collaborate on procurement intelligence.
              </div>
              
              <div style="text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_BASE_URL}/dashboard" class="button">Go to Dashboard</a>
              </div>
              
              <h3>Need Help?</h3>
              <p>Check out our <a href="${process.env.NEXT_PUBLIC_BASE_URL}/help">help center</a> or reply to this email if you have any questions.</p>
            </div>
            
            <div class="footer">
              <p>Thanks for choosing AchatNews!</p>
              <p>The AchatNews Team</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const text = `
      Welcome to AchatNews, ${firstName}!
      
      You've successfully created your organization ${organizationName} and you're ready to start staying informed with the latest procurement news and insights.
      
      Get started in 3 easy steps:
      
      1. Explore Categories
         Browse our curated procurement categories to find news relevant to your industry.
      
      2. Create Your First Collection
         Save articles and organize them into collections for easy reference.
      
      3. Invite Your Team
         Share the platform with your colleagues to collaborate on procurement intelligence.
      
      Go to your dashboard: ${process.env.NEXT_PUBLIC_BASE_URL}/dashboard
      
      Need help? Check out our help center or reply to this email.
      
      Thanks for choosing AchatNews!
      The AchatNews Team
    `;

    // For now, we'll just log the email. In production, you'd integrate with an email service
    console.log('📧 Sending welcome email:', {
      to: email,
      subject,
      html: html.substring(0, 200) + '...',
      text: text.substring(0, 200) + '...'
    });

    // TODO: Integrate with email service (Resend, SendGrid, etc.)
    // await sendEmail({ to: email, subject, html, text });

    return { success: true };
  } catch (error) {
    console.error('[emailTemplates.sendWelcomeEmail] Error:', error);
    throw new Error(`Failed to send welcome email: ${error.message}`);
  }
}

/**
 * Send quota warning email
 */
export async function sendQuotaWarningEmail({ email, organizationName, resource, currentUsage, limit, percentage }) {
  try {
    const subject = `⚠️ You're approaching your ${resource} limit`;
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${subject}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #F59E0B; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: white; padding: 30px; border: 1px solid #E5E7EB; }
            .footer { background: #F9FAFB; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; font-size: 14px; color: #6B7280; }
            .button { display: inline-block; background: #3B82F6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
            .button:hover { background: #2563EB; }
            .warning-box { background: #FEF3C7; border: 1px solid #F59E0B; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .progress-bar { background: #E5E7EB; height: 8px; border-radius: 4px; overflow: hidden; margin: 10px 0; }
            .progress-fill { background: #F59E0B; height: 100%; transition: width 0.3s ease; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 24px;">⚠️ Quota Warning</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">You're approaching your plan limit</p>
            </div>
            
            <div class="content">
              <h2 style="margin-top: 0;">Hi there!</h2>
              
              <p>Your organization <strong>${organizationName}</strong> is approaching its limit for <strong>${resource}</strong>.</p>
              
              <div class="warning-box">
                <h3 style="margin-top: 0;">Current Usage</h3>
                <p><strong>${currentUsage}</strong> of <strong>${limit}</strong> ${resource} used</p>
                <div class="progress-bar">
                  <div class="progress-fill" style="width: ${percentage}%"></div>
                </div>
                <p style="margin-bottom: 0;"><strong>${percentage}%</strong> of your limit reached</p>
              </div>
              
              <p>To avoid any service interruptions, consider upgrading your plan to get higher limits and additional features.</p>
              
              <div style="text-align: center;">
                <a href="${process.env.NEXT_PUBLIC_BASE_URL}/pricing" class="button">Upgrade Plan</a>
              </div>
              
              <p style="font-size: 14px; color: #6B7280;">
                Questions? Reply to this email and we'll be happy to help!
              </p>
            </div>
            
            <div class="footer">
              <p>The AchatNews Team</p>
            </div>
          </div>
        </body>
      </html>
    `;

    // For now, we'll just log the email. In production, you'd integrate with an email service
    console.log('📧 Sending quota warning email:', {
      to: email,
      subject,
      resource,
      currentUsage,
      limit,
      percentage
    });

    // TODO: Integrate with email service (Resend, SendGrid, etc.)
    // await sendEmail({ to: email, subject, html, text });

    return { success: true };
  } catch (error) {
    console.error('[emailTemplates.sendQuotaWarningEmail] Error:', error);
    throw new Error(`Failed to send quota warning email: ${error.message}`);
  }
}

/**
 * Generic email sending function (placeholder for email service integration)
 */
async function sendEmail({ to, subject, html, text }) {
  // This is a placeholder for email service integration
  // In production, you would integrate with:
  // - Resend (recommended for Next.js)
  // - SendGrid
  // - AWS SES
  // - Nodemailer with SMTP
  
  console.log('📧 Email would be sent:', { to, subject });
  
  // Example with Resend:
  // const resend = new Resend(process.env.RESEND_API_KEY);
  // return await resend.emails.send({
  //   from: process.env.EMAIL_FROM,
  //   to,
  //   subject,
  //   html,
  //   text
  // });
}
