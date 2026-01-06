'use client';

import { useState } from 'react';
import { Landmark, TrendingDown, TrendingUp } from 'lucide-react';
import { StatsCard } from '@/components/stats-card';
import { OverviewChart } from '@/components/overview-chart';
import { BreakdownChart } from '@/components/breakdown-chart';
import { RecentTransactions } from '@/components/recent-transactions';
import { transactions, transactionHeads, families } from '@/lib/data';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FamilySelector } from '@/components/admin/family-selector';
import { FamilyManagement } from '@/components/admin/family-management';
import { HeadManagement } from '@/components/admin/head-management';

export default function AdminDashboardPage() {
  const [selectedFamilyId, setSelectedFamilyId] = useState(families[0].id);

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const familyTransactions = transactions.filter(
    (tx) => {
        const txDate = new Date(tx.date);
        return tx.familyId === selectedFamilyId && txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear
    }
  );

  const totalIncome = familyTransactions
    .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Income')
    .reduce((acc, tx) => acc + tx.amount, 0);

  const totalExpense = familyTransactions
    .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Expense')
    .reduce((acc, tx) => acc + tx.amount, 0);

  const totalInvestment = familyTransactions
    .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Investment')
    .reduce((acc, tx) => acc + tx.amount, 0);

   const overviewData = [
    { month: 'Jan', income: 8000, expense: 4500 },
    { month: 'Feb', income: 8100, expense: 4600 },
    { month: 'Mar', income: 8200, expense: 4550 },
    { month: 'Apr', income: 8050, expense: 4700 },
    { month: 'May', income: 9500, expense: 5200 },
    { month: 'Jun', income: 9500, expense: 5300 },
    { month: 'Jul', income: totalIncome, expense: totalExpense },
  ];

  const expenseBreakdownData = transactionHeads
    .filter(h => h.type === 'Expense')
    .map((head, index) => {
      const amount = familyTransactions
        .filter(tx => tx.transactionHeadId === head.id)
        .reduce((acc, tx) => acc + tx.amount, 0);
      return {
        name: head.name,
        amount: amount,
        fill: `var(--color-expense-cat-${index + 1})`,
      };
    })
    .filter(d => d.amount > 0);

  return (
    <Tabs defaultValue="dashboard" className="space-y-4">
      <div className="flex items-center justify-between">
        <TabsList>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="families">Families</TabsTrigger>
          <TabsTrigger value="heads">Transaction Heads</TabsTrigger>
        </TabsList>
        <FamilySelector selectedFamilyId={selectedFamilyId} onFamilyChange={setSelectedFamilyId} />
      </div>
      <TabsContent value="dashboard" className="space-y-6">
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
            <RecentTransactions familyId={selectedFamilyId} limit={10}/>
        </div>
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
