import mongoose from 'mongoose';
import { cookies } from 'next/headers';
import { auth } from '../../auth';
import { redirect } from 'next/navigation';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import Link from 'next/link';
import TenantInfo from '../components/TenantInfo';
import OnboardingChecklist from '../components/OnboardingChecklist';
import DashboardClient from '../components/DashboardClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Button } from '@/components/ui/button';

async function getUser() {
  let session = null;
  try {
    session = await auth();
  } catch (error) {
    console.error('[dashboard] auth() failed:', error);
  }
  
  if (!session || !session.user || !(session.user.id || session.user.sub)) {
    const cookieStore = cookies();
    [
      'next-auth.session-token',
      '__Secure-next-auth.session-token',
      'next-auth.pkce.code_verifier',
      'next-auth.callback-url'
    ].forEach((name) => {
      try {
        cookieStore.delete?.(name);
      } catch {
        // ignore
      }
    });
    redirect("/signin?error=sessionExpired");
  }
  
  await dbConnect();
  const userId = session.user.id || session.user.sub;

  let user = null;
  if (mongoose.Types.ObjectId.isValid(userId)) {
    user = await User.findById(userId).select('-password').lean();
  }

  if (!user && session.user.email) {
    user = await User.findOne({ email: session.user.email.toLowerCase() }).select('-password').lean();
  }

  if (!user) {
    redirect("/signin?error=sessionExpired");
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
    <div>
      {/* Header Section */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-4xl font-bold text-foreground mb-4">
            Procurement Categories
          </CardTitle>
          <p className="text-lg text-muted-foreground max-w-3xl leading-relaxed">
            Explore procurement categories to access domain-specific intelligence and streamline your procurement processes
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <AspectRatio ratio={16 / 9} className="rounded-3xl border border-border bg-card p-4 shadow-sm">
              <div className="flex h-full w-full flex-col">
                <TenantInfo className="h-full w-full border-none bg-transparent p-0 shadow-none" />
              </div>
            </AspectRatio>
            <AspectRatio ratio={16 / 9} className="rounded-3xl border border-border bg-card p-6 shadow-sm">
              <div className="flex h-full flex-col justify-between">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Quick Actions</h3>
                  <p className="mt-2 text-lg font-semibold text-foreground">
                    Accelerate your procurement intelligence workflow.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/feeds/create">Add Source</Link>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/collections">Share Briefing</Link>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/organizations/team">Invite Team</Link>
                  </Button>
                </div>
              </div>
            </AspectRatio>
            <AspectRatio ratio={16 / 9} className="hidden xl:flex rounded-3xl border border-border bg-card p-6 shadow-sm">
              <div className="flex h-full flex-col justify-between">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Signal Highlights</h3>
                  <p className="mt-2 text-lg font-semibold text-foreground">
                    Surface the most active intelligence streams for review.
                  </p>
                </div>
                <div className="space-y-2 text-xs text-muted-foreground">
                  <p>• Executive digest ready for export</p>
                  <p>• 3 collections trending in the last 48h</p>
                  <p>• Collaboration requests awaiting approval</p>
                </div>
              </div>
            </AspectRatio>
          </div>

          <AspectRatio ratio={32 / 15} className="rounded-3xl border border-border bg-card p-4 shadow-sm">
            <div className="flex h-full w-full flex-col">
              <OnboardingChecklist className="h-full w-full border-none bg-transparent p-0 shadow-none" />
            </div>
          </AspectRatio>
        </CardContent>
      </Card>

      <Separator className="my-8" />

      {/* Client Component for Interactive Features */}
      <DashboardClient 
        user={user ? { role: user.role } : null} 
        tenantInfo={{ tenantId: user?.tenantId }} 
        initialFamilles={initialFamilles}
      />
    </div>
  );
}
