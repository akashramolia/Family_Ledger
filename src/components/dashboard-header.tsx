import { UserProfile } from '@/lib/types';
import { UserNav } from './user-nav';

type DashboardHeaderProps = {
  user: UserProfile;
  title: string;
  children?: React.ReactNode;
};

export function DashboardHeader({ user, title, children }: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur sm:h-16 sm:px-6">
      <div className="flex-1">
        <h1 className="font-headline text-2xl font-semibold">{title}</h1>
      </div>
      <div className="flex flex-1 items-center justify-end gap-4">
        {children}
        <UserNav user={user} />
      </div>
    </header>
  );
}
