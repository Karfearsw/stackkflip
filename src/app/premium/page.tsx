"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Lock, Star } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function PremiumPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const isGuest = typeof window !== 'undefined' && localStorage.getItem('guestAccess') === 'true';
  const role = (session?.user as any)?.role || (isGuest ? 'GUEST' : 'USER');

  const isPremium = (session?.user as any)?.subscriptionTier === 'premium';

  return (
    <MainLayout navigationTitle="Premium Features" breadcrumbs={[
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Premium' }
    ]}>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-black">
              <Star className="h-5 w-5 text-yellow-500" /> Premium Tools
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isGuest && (
              <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md mb-4">
                <Lock className="h-4 w-4 text-yellow-600" />
                <span className="text-sm text-yellow-800">Guest mode: premium features are locked. Sign up to unlock.</span>
              </div>
            )}
            {!isPremium && !isGuest && (
              <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-md mb-4">
                <Lock className="h-4 w-4 text-blue-600" />
                <span className="text-sm text-blue-800">Upgrade required: get access to swipe analytics, AI prioritization, and more.</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-gray-200">
                <CardHeader>
                  <CardTitle className="text-black text-base">Property Swipe Analytics</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600" /> Gesture tracking and decision history</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600" /> Match scoring and buyer fit analysis</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600" /> Export swipe sessions and insights</li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="border-gray-200">
                <CardHeader>
                  <CardTitle className="text-black text-base">AI Deal Tools</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600" /> On-demand model invocation</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600" /> Configurable prompts per property type</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600" /> Result visualization and export</li>
                  </ul>
                </CardContent>
              </Card>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <Button
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={() => {
                  const target = '/signup?plan=premium';
                  router.push(target);
                }}
              >
                {isGuest ? 'Sign up to Upgrade' : 'Upgrade to Premium'}
              </Button>
              <Button variant="outline" className="border-gray-300">Learn More</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}