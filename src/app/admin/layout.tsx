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
import { LayoutDashboard, Users, FileText, Settings, Home, ArrowRightLeft } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

function AdminLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, userProfile, isUserLoading } = useUser();
  const router = useRouter();
  const { setOpenMobile } = useSidebar();
  
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
    // Also check if the user is an Admin
    if (!isUserLoading && userProfile && userProfile.role !== 'Admin') {
      router.push('/dashboard'); // or a dedicated 'unauthorized' page
    }
  }, [isUserLoading, user, userProfile, router]);

  if (isUserLoading || !user || !userProfile) {
    return <div>Loading admin user...</div>;
  }
  
  if (userProfile.role !== 'Admin') {
    return <div>Redirecting...</div>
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
                <Link href="/admin">
                  <LayoutDashboard />
                  <span>Dashboard</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Member Dashboard" onClick={() => setOpenMobile(false)}>
                <Link href="/dashboard">
                  <Home />
                  <span>Member Dashboard</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Families" onClick={() => setOpenMobile(false)}>
                <Link href="/admin?tab=families">
                  <Users />
                  <span>Families</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
             <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Transaction Heads" onClick={() => setOpenMobile(false)}>
                <Link href="/admin?tab=heads">
                  <FileText />
                  <span>Transaction Heads</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="All Transactions" onClick={() => setOpenMobile(false)}>
                    <Link href="/admin/transactions">
                        <ArrowRightLeft />
                        <span>All Transactions</span>
                    </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Settings" onClick={() => setOpenMobile(false)}>
                <Link href="#">
                  <Settings />
                  <span>Settings</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset className="flex flex-col">
        <DashboardHeader user={userProfile} title="Admin Panel" />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </SidebarInset>
    </>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </SidebarProvider>
  );
}
