import { auth } from '../../auth';
import { redirect } from 'next/navigation';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import FeedsClient from '../components/FeedsClient';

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

export default async function FeedsPage() {
  const user = await getUser();
  
  // Fetch feeds data server-side
  let initialFeeds = [];
  try {
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const apiUrl = baseUrl + '/api/feeds';
    
    const authData = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      organizationRole: user.organizationRole,
      tenantId: user.tenantId,
      timestamp: Date.now(),
      expiresAt: Date.now() + (24 * 60 * 60 * 1000)
    };
    
    const authToken = Buffer.from(JSON.stringify(authData)).toString('base64');
    
    const response = await fetch(apiUrl, {
      headers: {
        'Cookie': 'auth-token=' + authToken
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      initialFeeds = data.data || [];
    }
  } catch (error) {
    console.error('Failed to fetch feeds:', error);
  }

  return <FeedsClient initialFeeds={initialFeeds} />;
}