import { auth } from '../../auth';
import { redirect } from 'next/navigation';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import NotificationsClient from '../components/NotificationsClient';

async function getUser() {
  const session = await auth();
  if (!session) {
    redirect("/");
  }
  
  await dbConnect();
  const user = await User.findById(session.user.id).select('-password').lean();
  
  if (!user) {
    redirect("/");
  }
  
  return user;
}

export default async function NotificationsPage() {
  const user = await getUser();
  
  // Fetch notifications data server-side
  let initialNotifications = [];
  let initialUnreadCount = 0;
  
  try {
    const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/notifications`, {
      headers: {
        'Cookie': `auth-token=${Buffer.from(JSON.stringify({
          userId: user._id.toString(),
          email: user.email,
          role: user.role,
          organizationRole: user.organizationRole,
          tenantId: user.tenantId,
          timestamp: Date.now(),
          expiresAt: Date.now() + (24 * 60 * 60 * 1000)
        })).toString('base64')}`
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      initialNotifications = data.notifications || [];
      initialUnreadCount = data.unreadCount || 0;
    }
  } catch (error) {
    console.error('Failed to fetch notifications:', error);
  }

  return (
    <NotificationsClient 
      initialNotifications={initialNotifications} 
      initialUnreadCount={initialUnreadCount}
    />
  );
}