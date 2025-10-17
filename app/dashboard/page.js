import { auth } from '../../auth';
import { redirect } from 'next/navigation';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import TenantInfo from '../components/TenantInfo';
import OnboardingChecklist from '../components/OnboardingChecklist';
import DashboardClient from '../components/DashboardClient';

async function getUser() {
  const session = await auth();
  if (!session || !session.user || !(session.user.id || session.user.sub)) {
    redirect("/");
  }
  
  await dbConnect();
  const userId = session.user.id || session.user.sub;
  const user = await User.findById(userId).select('-password').lean();
  
  if (!user) {
    redirect("/");
  }
  
  return user;
}

export default async function Dashboard() {
  const user = await getUser();
  
  // Fetch familles data server-side if needed
  let initialFamilles = [];
  if (user.role !== 'superadmin' || user.tenantId) {
    try {
      const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/familles-achat`, {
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
        initialFamilles = await response.json();
      }
    } catch (error) {
      console.error('Failed to fetch familles:', error);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
        {/* Header Section */}
        <div className="mb-16">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h1 className="text-[--text-display] font-semibold text-[--color-ink]">
                Procurement Categories
              </h1>
              <p className="mt-4 text-lg text-slate-600 max-w-3xl">
                Explore procurement categories to access domain-specific intelligence
              </p>
            </div>
          </div>
          
          {/* Tenant Info */}
          <div className="mt-6">
            <TenantInfo />
          </div>
          
          {/* Onboarding Checklist */}
          <OnboardingChecklist />
          
          <div className="h-px bg-[--color-border] my-6" />
        </div>

        {/* Client Component for Interactive Features */}
        <DashboardClient 
          user={user ? { ...user, _id: String(user._id) } : null} 
          tenantInfo={{ user: user ? { ...user, _id: String(user._id) } : null, tenantId: user?.tenantId }} 
          initialFamilles={initialFamilles}
        />
      </div>
    </div>
  );
}