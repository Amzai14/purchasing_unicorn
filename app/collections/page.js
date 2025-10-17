import { auth } from '../../auth';
import { redirect } from 'next/navigation';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import CollectionsClient from '../components/CollectionsClient';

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

export default async function CollectionsPage() {
  const user = await getUser();
  
  // Fetch collections data server-side
  let initialCollections = [];
  try {
    const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/collections`, {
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
      initialCollections = data.data || [];
    }
  } catch (error) {
    console.error('Failed to fetch collections:', error);
  }

  return <CollectionsClient initialCollections={initialCollections} />;
}