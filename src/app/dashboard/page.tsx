'use client';

import { useMemo } from 'react';
import { Banknote, Landmark, TrendingDown, TrendingUp } from 'lucide-react';
import { StatsCard } from '@/components/stats-card';
import { OverviewChart } from '@/components/overview-chart';
import { BreakdownChart } from '@/components/breakdown-chart';
import { RecentTransactions } from '@/components/recent-transactions';
import { AddTransactionDialog } from '@/components/add-transaction-dialog';
import { AIInsightsDialog } from '@/components/ai-insights-dialog';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Transaction, TransactionHead } from '@/lib/types';
import { collection, query, where } from 'firebase/firestore';

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  // TODO: This is a placeholder for family logic. In a real app,
  // you'd likely fetch the user's family from their profile.
  const currentFamilyId = 'fam1';

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore || !currentFamilyId) return null;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return query(
      collection(firestore, 'families', currentFamilyId, 'transactions'),
      where('date', '>=', startOfMonth.toISOString())
    );
  }, [firestore, currentFamilyId]);

  const { data: familyTransactions, isLoading: isTransactionsLoading } = useCollection<Transaction>(transactionsQuery);
  
  const { data: transactionHeads, isLoading: isHeadsLoading } = useCollection<TransactionHead>(
    useMemoFirebase(() => firestore ? collection(firestore, 'transactionHeads') : null, [firestore])
  );
  
  const { totalIncome, totalExpense, totalInvestment, expenseBreakdownData } = useMemo(() => {
    if (!familyTransactions || !transactionHeads) {
      return { totalIncome: 0, totalExpense: 0, totalInvestment: 0, expenseBreakdownData: [] };
    }

    const totalIncome = familyTransactions
      .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Income')
      .reduce((acc, tx) => acc + tx.amount, 0);

    const totalExpense = familyTransactions
      .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Expense')
      .reduce((acc, tx) => acc + tx.amount, 0);

    const totalInvestment = familyTransactions
      .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Investment')
      .reduce((acc, tx) => acc + tx.amount, 0);

    const expenseBreakdownData = (transactionHeads ?? [])
      .filter(h => h.type === 'Expense')
      .map((head, index) => {
        const amount = (familyTransactions ?? [])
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
  }, [familyTransactions, transactionHeads]);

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

  if (isUserLoading || isTransactionsLoading || isHeadsLoading) {
    return <div>Loading...</div>; // Or a proper skeleton loader
  }

  return (
    <div className="space-y-6">
       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-headline text-3xl font-bold tracking-tight">
          Welcome Back, {user?.displayName?.split(' ')[0] || 'User'}!
        </h2>
        <div className="flex items-center gap-2">
          {user && <AIInsightsDialog userId={user.uid} familyId={currentFamilyId} />}
          {user && <AddTransactionDialog familyId={currentFamilyId} userId={user.uid} />}
        </div>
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
        <RecentTransactions familyId={currentFamilyId} />
      </div>
    </div>
  );
}
