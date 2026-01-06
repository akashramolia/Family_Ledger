'use client';

import { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Landmark, TrendingDown, TrendingUp } from 'lucide-react';
import { StatsCard } from '@/components/stats-card';
import { OverviewChart } from '@/components/overview-chart';
import { BreakdownChart } from '@/components/breakdown-chart';
import { RecentTransactions } from '@/components/recent-transactions';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FamilySelector } from '@/components/admin/family-selector';
import { FamilyManagement } from '@/components/admin/family-management';
import { HeadManagement } from '@/components/admin/head-management';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Family, Transaction, TransactionHead } from '@/lib/types';

export default function AdminDashboardPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const firestore = useFirestore();
  const { userProfile } = useUser();
  
  const currentTab = searchParams.get('tab') || 'dashboard';

  // const { data: families, isLoading: familiesLoading } = useCollection<Family>(
  //   useMemoFirebase(() => (firestore ? collection(firestore, 'families') : null), [firestore])
  // );
  
  // const [selectedFamilyId, setSelectedFamilyId] = useState<string | null>(null);

  // Set default selected family when families load
  // useEffect(() => {
  //   if (families && families.length > 0 && !selectedFamilyId) {
  //     setSelectedFamilyId(families[0].id);
  //   }
  // }, [families, selectedFamilyId]);

  // const transactionsQuery = useMemoFirebase(() => {
  //   // IMPORTANT: Only run this query if we have a selected family AND the user is an admin.
  //   if (!firestore || !selectedFamilyId || userProfile?.role !== 'Admin') return null;
  //   const now = new Date();
  //   const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  //   return query(
  //     collection(firestore, 'transactions'),
  //     where('familyId', '==', selectedFamilyId),
  //     where('date', '>=', startOfMonth.toISOString())
  //   );
  // }, [firestore, selectedFamilyId, userProfile]);

  // const { data: familyTransactions, isLoading: transactionsLoading } = useCollection<Transaction>(transactionsQuery);

  // const { data: transactionHeads, isLoading: headsLoading } = useCollection<TransactionHead>(
  //   useMemoFirebase(() => (firestore ? collection(firestore, 'transactionHeads') : null), [firestore])
  // );

  // const { totalIncome, totalExpense, totalInvestment, expenseBreakdownData, overviewData } = useMemo(() => {
  //   if (!familyTransactions || !transactionHeads) {
  //     return { totalIncome: 0, totalExpense: 0, totalInvestment: 0, expenseBreakdownData: [], overviewData: [] };
  //   }

  //   const income = familyTransactions
  //     .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Income')
  //     .reduce((acc, tx) => acc + tx.amount, 0);

  //   const expense = familyTransactions
  //     .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Expense')
  //     .reduce((acc, tx) => acc + tx.amount, 0);

  //   const investment = familyTransactions
  //     .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Investment')
  //     .reduce((acc, tx) => acc + tx.amount, 0);

  //   const overview = [
  //     { month: 'Jan', income: 8000, expense: 4500 },
  //     { month: 'Feb', income: 8100, expense: 4600 },
  //     { month: 'Mar', income: 8200, expense: 4550 },
  //     { month: 'Apr', income: 8050, expense: 4700 },
  //     { month: 'May', income: 9500, expense: 5200 },
  //     { month: 'Jun', income: 9500, expense: 5300 },
  //     { month: 'Jul', income: income, expense: expense },
  //   ];

  //   const breakdown = transactionHeads
  //     .filter(h => h.type === 'Expense')
  //     .map((head, index) => {
  //       const amount = familyTransactions
  //         .filter(tx => tx.transactionHeadId === head.id)
  //         .reduce((acc, tx) => acc + tx.amount, 0);
  //       return {
  //         name: head.name,
  //         amount: amount,
  //         fill: `var(--color-expense-cat-${index + 1})`,
  //       };
  //     })
  //     .filter(d => d.amount > 0);

  //     return { totalIncome: income, totalExpense: expense, totalInvestment: investment, expenseBreakdownData: breakdown, overviewData: overview };

  // }, [familyTransactions, transactionHeads]);
  
  const handleTabChange = (value: string) => {
    router.push(`/admin?tab=${value}`);
  };


  // if (familiesLoading || headsLoading) {
  //     return <div>Loading admin dashboard...</div>;
  // }
  
  // if (!selectedFamilyId && families && families.length > 0) {
  //   setSelectedFamilyId(families[0].id);
  //   return <div>Loading...</div>
  // }

  // if (!families || families.length === 0) {
      return (
         <Tabs defaultValue="families" onValueChange={handleTabChange} className="space-y-4">
            <TabsList>
              <TabsTrigger value="dashboard" disabled>Dashboard</TabsTrigger>
              <TabsTrigger value="families">Families</TabsTrigger>
              <TabsTrigger value="heads">Transaction Heads</TabsTrigger>
            </TabsList>
            <TabsContent value="families">
              <FamilyManagement />
            </TabsContent>
            <TabsContent value="heads">
              <HeadManagement />
            </TabsContent>
        </Tabs>
      )
  // }

  return (
    <Tabs value={currentTab} onValueChange={handleTabChange} className="space-y-4">
      <div className="flex items-center justify-between">
        <TabsList>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="families">Families</TabsTrigger>
          <TabsTrigger value="heads">Transaction Heads</TabsTrigger>
        </TabsList>
        {/* {selectedFamilyId && currentTab === 'dashboard' && <FamilySelector selectedFamilyId={selectedFamilyId} onFamilyChange={setSelectedFamilyId} />} */}
      </div>
      <TabsContent value="dashboard" className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* <StatsCard title="Total Income" value={totalIncome} icon={TrendingUp} description="This month" />
            <StatsCard title="Total Expenses" value={totalExpense} icon={TrendingDown} description="This month" />
            <StatsCard title="Total Investments" value={totalInvestment} icon={Landmark} description="This month" /> */}
        </div>
        {/* <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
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
        </div> */}
        {/* <div>
            {selectedFamilyId && <RecentTransactions familyId={selectedFamilyId} limit={10}/>}
        </div> */}
      </TabsContent>
      <TabsContent value="families">
        <FamilyManagement />
      </TabsContent>
      <TabsContent value="heads">
        <HeadManagement />
      </TabsContent>
    </Tabs>
  );
}
