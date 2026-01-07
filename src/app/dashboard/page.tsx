'use client';

import { useMemo, useState, useEffect } from 'react';
import { Landmark, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { StatsCard } from '@/components/stats-card';
import { OverviewChart } from '@/components/overview-chart';
import { BreakdownChart } from '@/components/breakdown-chart';
import { RecentTransactions } from '@/components/recent-transactions';
import { AddTransactionDialog } from '@/components/add-transaction-dialog';
import { AIInsightsDialog } from '@/components/ai-insights-dialog';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Transaction, TransactionHead, UserProfile } from '@/lib/types';
import { collection, query, where } from 'firebase/firestore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

export default function DashboardPage() {
  const { user, userProfile, isUserLoading } = useUser();
  const firestore = useFirestore();

  const currentFamilyId = userProfile?.familyId;

  const [selectedMemberId, setSelectedMemberId] = useState<string>('all');

  const familyMembersQuery = useMemoFirebase(() => {
    if (!firestore || !currentFamilyId) return null;
    return query(collection(firestore, 'users'), where('familyId', '==', currentFamilyId));
  }, [firestore, currentFamilyId]);

  const { data: familyMembers, isLoading: isMembersLoading } = useCollection<UserProfile>(familyMembersQuery);

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore || !currentFamilyId) return null;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    return query(
      collection(firestore, 'transactions'),
      where('familyId', '==', currentFamilyId),
      where('date', '>=', startOfMonth)
    );
  }, [firestore, currentFamilyId]);

  const { data: familyTransactions, isLoading: isTransactionsLoading } = useCollection<Transaction>(transactionsQuery);
  
  const { data: transactionHeads, isLoading: isHeadsLoading } = useCollection<TransactionHead>(
    useMemoFirebase(() => firestore ? collection(firestore, 'transactionHeads') : null, [firestore])
  );

  const { totalIncome, totalExpense, totalInvestment, expenseBreakdownData } = useMemo(() => {
    if (!familyTransactions || !transactionHeads || !currentFamilyId) {
      return { totalIncome: 0, totalExpense: 0, totalInvestment: 0, expenseBreakdownData: [] };
    }
    
    // The query now handles filtering for the current month.
    const filteredTransactions = selectedMemberId === 'all'
      ? familyTransactions
      : familyTransactions.filter(tx => tx.userId === selectedMemberId);

    const totalIncome = filteredTransactions
      .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Income')
      .reduce((acc, tx) => acc + tx.amount, 0);

    const totalExpense = filteredTransactions
      .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Expense')
      .reduce((acc, tx) => acc + tx.amount, 0);

    const totalInvestment = filteredTransactions
      .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Investment')
      .reduce((acc, tx) => acc + tx.amount, 0);

    const expenseBreakdownData = (transactionHeads ?? [])
      .filter(h => h.type === 'Expense')
      .map((head, index) => {
        const amount = (filteredTransactions ?? [])
          .filter(tx => tx.transactionHeadId === head.id)
          .reduce((acc, tx) => acc + tx.amount, 0);
        return {
          name: head.name,
          amount: amount,
          fill: `var(--color-expense-cat-${index + 1})`,
        };
      })
      .filter(d => d.amount > 0);

    return { totalIncome, totalExpense, totalInvestment, expenseBreakdownData };
  }, [familyTransactions, transactionHeads, selectedMemberId, currentFamilyId]);

  // Dummy data for chart - replace with real aggregated data later
  const overviewData = [
    { month: 'Jan', income: 8000, expense: 4500 },
    { month: 'Feb', income: 8100, expense: 4600 },
    { month: 'Mar', income: 8200, expense: 4550 },
    { month: 'Apr', income: 8050, expense: 4700 },
    { month: 'May', income: 9500, expense: 5200 },
    { month: 'Jun', income: 9500, expense: 5300 },
    { month: 'Jul', income: totalIncome, expense: totalExpense },
  ];

  if (isUserLoading || (user && !currentFamilyId)) { // Added a check here for currentFamilyId
    return <div>Loading...</div>; // Or a proper skeleton loader
  }
  
  if (!userProfile) {
    // This case might be hit if a user is authenticated but has no profile document.
    // You might want to redirect to a profile creation page or show a specific message.
    return <div>Loading user profile...</div>;
  }
  
  const membersForSelector = familyMembers ?? (userProfile ? [userProfile] : []);

  return (
    <div className="space-y-6">
       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-headline text-3xl font-bold tracking-tight">
          Welcome Back, {userProfile.name.split(' ')[0]}!
        </h2>
        <div className="flex items-center gap-2">
          {user && currentFamilyId && <AIInsightsDialog userId={selectedMemberId === 'all' ? user.uid : selectedMemberId} familyId={currentFamilyId} />}
          {user && currentFamilyId && <AddTransactionDialog familyId={currentFamilyId} userId={user.uid} />}
        </div>
      </div>
      <div className="grid w-full max-w-sm items-center gap-1.5">
        <Label htmlFor="member-filter" className="flex items-center">
            <Users className="mr-2 h-4 w-4" />
            Showing data for
        </Label>
        <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
            <SelectTrigger id="member-filter" className="w-[240px]">
                <SelectValue placeholder="Select member" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="all">All Members</SelectItem>
                {membersForSelector.map(member => (
                    <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>
                ))}
            </SelectContent>
        </Select>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatsCard title="Total Income" value={totalIncome} icon={TrendingUp} description="This month" />
        <StatsCard title="Total Expenses" value={totalExpense} icon={TrendingDown} description="This month" />
        <StatsCard title="Total Investments" value={totalInvestment} icon={Landmark} description="This month" />
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <OverviewChart data={overviewData} />
        </div>
        <div className="lg:col-span-2">
           <style>
            {expenseBreakdownData.map((_, index) => `
              :root { --color-expense-cat-${index + 1}: hsl(var(--chart-${(index % 5) + 1})); }
            `)}
          </style>
          <BreakdownChart 
            data={expenseBreakdownData}
            title="Expense Breakdown"
            description="Spending by category this month."
            />
        </div>
       </div> 
      <div>
        {currentFamilyId && <RecentTransactions familyId={currentFamilyId} memberId={selectedMemberId} limit={5}/>}
      </div>
    </div>
  );
}
