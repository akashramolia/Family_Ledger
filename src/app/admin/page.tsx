'use client';

import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Landmark, TrendingDown, TrendingUp } from 'lucide-react';
import { StatsCard } from '@/components/stats-card';
import { OverviewChart } from '@/components/overview-chart';
import { BreakdownChart } from '@/components/breakdown-chart';
import { RecentTransactions } from '@/components/recent-transactions';
import { FamilySelector } from '@/components/admin/family-selector';
import { FamilyManagement } from '@/components/admin/family-management';
import { HeadManagement } from '@/components/admin/head-management';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Family, Transaction, TransactionHead } from '@/lib/types';

export default function AdminDashboardPage() {
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  
  const currentTab = searchParams.get('tab') || 'dashboard';

  const { data: families, isLoading: familiesLoading } = useCollection<Family>(
    useMemoFirebase(() => (firestore ? collection(firestore, 'families') : null), [firestore])
  );
  
  const [selectedFamilyId, setSelectedFamilyId] = useState<string | null>(null);

  // Set default selected family when families load
  useEffect(() => {
    if (families && families.length > 0 && !selectedFamilyId) {
      setSelectedFamilyId(families[0].id);
    }
  }, [families, selectedFamilyId]);

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore || !selectedFamilyId) return null;
    return query(
      collection(firestore, 'transactions'),
      where('familyId', '==', selectedFamilyId)
    );
  }, [firestore, selectedFamilyId]);

  const { data: familyTransactions, isLoading: transactionsLoading } = useCollection<Transaction>(transactionsQuery);

  const headsQuery = useMemoFirebase(() => {
    if (!firestore || !selectedFamilyId) return null;
    return query(
      collection(firestore, 'transactionHeads'),
      where('familyId', '==', selectedFamilyId)
    );
  }, [firestore, selectedFamilyId]);
  
  const { data: transactionHeads, isLoading: headsLoading } = useCollection<TransactionHead>(headsQuery);

  const { totalIncome, totalExpense, totalInvestment, expenseBreakdownData, overviewData } = useMemo(() => {
    if (!familyTransactions || !transactionHeads) {
      return { totalIncome: 0, totalExpense: 0, totalInvestment: 0, expenseBreakdownData: [], overviewData: [] };
    }

    const income = familyTransactions
      .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Income')
      .reduce((acc, tx) => acc + tx.amount, 0);

    const expense = familyTransactions
      .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Expense')
      .reduce((acc, tx) => acc + tx.amount, 0);

    const investment = familyTransactions
      .filter((tx) => transactionHeads.find(h => h.id === tx.transactionHeadId)?.type === 'Investment')
      .reduce((acc, tx) => acc + tx.amount, 0);

    const overview = [
      { month: 'Jan', income: 8000, expense: 4500 },
      { month: 'Feb', income: 8100, expense: 4600 },
      { month: 'Mar', income: 8200, expense: 4550 },
      { month: 'Apr', income: 8050, expense: 4700 },
      { month: 'May', income: 9500, expense: 5200 },
      { month: 'Jun', income: 9500, expense: 5300 },
      { month: 'Jul', income: income, expense: expense },
    ];

    const breakdown = transactionHeads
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

      return { totalIncome: income, totalExpense: expense, totalInvestment: investment, expenseBreakdownData: breakdown, overviewData: overview };

  }, [familyTransactions, transactionHeads]);
  
  if (familiesLoading || headsLoading) {
      return <div>Loading admin dashboard...</div>;
  }
  
  if (!selectedFamilyId && families && families.length > 0) {
    setSelectedFamilyId(families[0].id);
    return <div>Loading...</div>
  }

  if (!families || families.length === 0) {
      return <FamilyManagement />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end h-10">
        {selectedFamilyId && (currentTab === 'dashboard' || currentTab === 'heads') && <FamilySelector selectedFamilyId={selectedFamilyId} onFamilyChange={setSelectedFamilyId} />}
      </div>

      {currentTab === 'dashboard' && (
        <div className="space-y-6">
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
              {selectedFamilyId && <RecentTransactions familyId={selectedFamilyId} limit={10}/>}
          </div>
        </div>
      )}

      {currentTab === 'families' && <FamilyManagement />}

      {currentTab === 'heads' && (
        selectedFamilyId ? <HeadManagement familyId={selectedFamilyId} /> : <p>Please select a family.</p>
      )}
    </div>
  );
}
