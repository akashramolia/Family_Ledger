'use client';

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
} from '@/components/ui/sidebar';
import { DashboardHeader } from '@/components/dashboard-header';
import { useUser } from '@/firebase';
import { Logo } from '@/components/icons';
import { LayoutDashboard, PlusCircle, Sparkles, LogOut, ArrowRightLeft } from 'lucide-react';
import Link from 'next/link';
import { initiateAnonymousSignIn, useAuth } from '@/firebase';
import { useEffect } from 'react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  
  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [isUserLoading, user, auth]);


  if (isUserLoading || !user) {
    return <div>Loading user...</div>;
  }
  
  // This is a temporary User object for the UI, 
  // until we have user profiles in Firestore
  const displayUser = {
      id: user.uid,
      name: user.isAnonymous ? 'Anonymous User' : user.displayName || 'User',
      email: user.email || 'No email',
      role: 'Member' as const,
      familyId: 'fam1', // placeholder
      avatarId: 'avatar1' // placeholder
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2">
            <Logo className="size-7 text-primary" />
            <span className="font-headline text-lg font-bold">Family Ledger</span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Dashboard">
                <Link href="/dashboard">
                  <LayoutDashboard />
                  <span>Dashboard</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Add Transaction">
                <Link href="#">
                  <PlusCircle />
                  <span>Add Transaction</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="All Transactions">
                <Link href="#">
                  <ArrowRightLeft />
                  <span>All Transactions</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="AI Insights">
                <Link href="#">
                  <Sparkles />
                  <span>AI Insights</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset className="flex flex-col">
        <DashboardHeader user={displayUser} title="Dashboard" />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
