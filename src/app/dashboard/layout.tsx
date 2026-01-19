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
  useSidebar,
} from '@/components/ui/sidebar';
import { DashboardHeader } from '@/components/dashboard-header';
import { useUser } from '@/firebase';
import { Logo } from '@/components/icons';
import { LayoutDashboard, PlusCircle, ArrowRightLeft, Shield, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AddTransactionDialog } from '@/components/add-transaction-dialog';

function DashboardLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, userProfile, isUserLoading } = useUser();
  const router = useRouter();
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const { setOpenMobile } = useSidebar();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [isUserLoading, user, router]);

  if (isUserLoading || !user || !userProfile) {
    return <div>Loading user...</div>;
  }

  return (
    <>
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
              <SidebarMenuButton asChild tooltip="Dashboard" onClick={() => setOpenMobile(false)}>
                <Link href="/dashboard">
                  <LayoutDashboard />
                  <span>Dashboard</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Add Transaction" onClick={() => {
                setIsAddTransactionOpen(true);
                setOpenMobile(false);
              }}>
                <PlusCircle />
                <span>Add Transaction</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="All Transactions" onClick={() => setOpenMobile(false)}>
                <Link href="/dashboard/transactions">
                  <ArrowRightLeft />
                  <span>All Transactions</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="AI Insights" onClick={() => setOpenMobile(false)}>
                    <Link href="/dashboard/insights">
                        <Sparkles />
                        <span>AI Insights</span>
                    </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
            {userProfile && userProfile.role === 'Admin' && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Admin Dashboard" onClick={() => setOpenMobile(false)}>
                  <Link href="/admin">
                    <Shield />
                    <span>Admin Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset className="flex flex-col">
        <DashboardHeader user={userProfile} title="Dashboard" />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </SidebarInset>
       {user && userProfile && (
        <AddTransactionDialog 
          isOpen={isAddTransactionOpen} 
          onOpenChange={setIsAddTransactionOpen} 
          familyId={userProfile.familyId} 
          userId={user.uid} 
        />
      )}
    </>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </SidebarProvider>
  );
}
