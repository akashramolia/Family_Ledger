import { Banknote, Landmark, TrendingDown, TrendingUp } from 'lucide-react';
import { StatsCard } from '@/components/stats-card';
import { OverviewChart } from '@/components/overview-chart';
import { BreakdownChart } from '@/components/breakdown-chart';
import { RecentTransactions } from '@/components/recent-transactions';
import { transactions, transactionHeads } from '@/lib/data';
import { AddTransactionDialog } from '@/components/add-transaction-dialog';
import { AIInsightsDialog } from '@/components/ai-insights-dialog';

export default function DashboardPage() {
  const currentFamilyId = 'fam1';
  const currentUserId = 'user1';
  
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const familyTransactions = transactions.filter(
    (tx) => {
        const txDate = new Date(tx.date);
        return tx.familyId === currentFamilyId && txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear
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
    { month: 'Jul', income: 9600, expense: totalExpense }, // Current month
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
    <div className="space-y-6">
       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-headline text-3xl font-bold tracking-tight">
          Welcome Back, John!
        </h2>
        <div className="flex items-center gap-2">
          <AIInsightsDialog userId={currentUserId} familyId={currentFamilyId} />
          <AddTransactionDialog />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatsCard title="Total Income" value={totalIncome} icon={TrendingUp} change={2.5} />
        <StatsCard title="Total Expenses" value={totalExpense} icon={TrendingDown} change={-1.2} />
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
