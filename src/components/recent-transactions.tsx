'use client';

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { formatCurrency, formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { Transaction, UserProfile, TransactionHead } from '@/lib/types';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit as firestoreLimit, where } from 'firebase/firestore';


type RecentTransactionsProps = {
  familyId: string | null; // Allow null
  memberId?: string;
  limit?: number;
};

export function RecentTransactions({ familyId, memberId = 'all', limit = 5 }: RecentTransactionsProps) {
  const firestore = useFirestore();

  console.log('RecentTransactions - familyId prop:', familyId);

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore || !familyId) return null; // Guard against null familyId
    
    let baseQuery = query(
      collection(firestore, 'transactions'),
      where('familyId', '==', familyId)
    );

    if (memberId !== 'all') {
      baseQuery = query(baseQuery, where('userId', '==', memberId));
    }
    
    // We remove the orderBy here to avoid needing a composite index.
    // We will sort the data manually after fetching.
    return query(baseQuery, firestoreLimit(limit));

  }, [firestore, familyId, memberId, limit]);

  const { data: familyTransactions, isLoading: transactionsLoading } = useCollection<Transaction>(transactionsQuery);

  const usersQuery = useMemoFirebase(
    () => firestore && familyId ? query(collection(firestore, 'users'), where('familyId', '==', familyId)) : null,
    [firestore, familyId]
  );
  const { data: users, isLoading: usersLoading } = useCollection<UserProfile>(usersQuery);
  
  const { data: transactionHeads, isLoading: headsLoading } = useCollection<TransactionHead>(
    useMemoFirebase(() => firestore ? collection(firestore, 'transactionHeads') : null, [firestore])
  );

  if (transactionsLoading || usersLoading || headsLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>
            A log of the most recent financial activities in your family.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div>Loading transactions...</div>
        </CardContent>
      </Card>
    );
  }

  const usersById = users?.reduce((acc, u) => ({ ...acc, [u.id]: u }), {} as Record<string, UserProfile>);

  // Manually sort transactions by date since we removed the orderBy from the query.
  const sortedTransactions = familyTransactions?.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());


  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Transactions</CardTitle>
        <CardDescription>
          A log of the most recent financial activities in your family.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table className="min-w-[640px]">
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="hidden md:table-cell">Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedTransactions?.map((tx) => {
              const user = usersById ? usersById[tx.userId] : undefined;
              const head = transactionHeads?.find((h) => h.id === tx.transactionHeadId);
              const avatar = PlaceHolderImages.find((img) => img.id === user?.avatarId);
              if (!user || !head) return null;

              const userInitials = user.name
                .split(' ')
                .map((n) => n[0])
                .join('');

              return (
                <TableRow key={tx.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        {avatar && (
                           <AvatarImage src={avatar.imageUrl} alt={user.name} data-ai-hint={avatar.imageHint} />
                        )}
                        <AvatarFallback>{userInitials}</AvatarFallback>
                      </Avatar>
                      <div className="font-medium truncate">{user.name}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium truncate">{head.name}</div>
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-xs',
                        head.type === 'Income' &&
                          'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
                        head.type === 'Expense' &&
                          'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
                        head.type === 'Investment' &&
                          'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                      )}
                    >
                      {head.type}
                    </Badge>
                  </TableCell>
                  <TableCell className={cn(
                    "text-right font-medium",
                    head.type === 'Income' && 'text-green-600',
                    head.type === 'Expense' && 'text-red-600'
                    )}>
                    {head.type === 'Expense' ? '-' : ''}
                    {formatCurrency(tx.amount)}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{formatDate(tx.date)}</TableCell>
                </TableRow>
              );
            })}
             {sortedTransactions?.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  No transactions to display.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
