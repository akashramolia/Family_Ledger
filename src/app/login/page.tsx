'use client';

import { AuthTabs } from '@/components/auth-tabs';
import { Logo } from '@/components/icons';
import Link from 'next/link';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="absolute top-4 left-4">
        <Link href="/" className="flex items-center gap-2">
          <Logo className="h-8 w-8 text-primary" />
          <span className="font-headline text-xl font-bold">Family Ledger</span>
        </Link>
      </div>
      <div className="w-full max-w-md">
        <AuthTabs />
      </div>
    </div>
  );
}
