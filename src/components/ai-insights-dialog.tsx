'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { generateFinancialInsights } from '@/ai/flows/generate-financial-insights';
import { Sparkles, Loader2 } from 'lucide-react';
import type { Transaction, TransactionHead } from '@/lib/types';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';

type AIInsightsDialogProps = {
  userId: string;
  familyId: string;
};

export function AIInsightsDialog({ userId, familyId }: AIInsightsDialogProps) {
  const [insights, setInsights] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const firestore = useFirestore();

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    
    let baseQuery = query(collection(firestore, 'transactions'), where('familyId', '==', familyId));
    
    if (userId !== 'all') {
      baseQuery = query(baseQuery, where('userId', '==', userId));
    }
    
    return baseQuery;
  }, [firestore, familyId, userId]);

  const { data: userTransactions } = useCollection<Transaction>(transactionsQuery);

  const { data: transactionHeads } = useCollection<TransactionHead>(
    useMemoFirebase(() => firestore ? collection(firestore, 'transactionHeads') : null, [firestore])
  );

  const handleGenerateInsights = async () => {
    setIsLoading(true);
    setInsights('');

    if (!userTransactions || !transactionHeads) {
        setInsights('Could not fetch transaction data to generate insights.');
        setIsLoading(false);
        return;
    }

    const transactionHistoryString = userTransactions
      .map((tx: Transaction) => {
        const head = transactionHeads.find(h => h.id === tx.transactionHeadId);
        return `${tx.date}: ${head?.type} of ${tx.amount} for ${head?.name} (${tx.transactionMode}). Notes: ${tx.notes || 'N/A'}`;
      })
      .join('\n');

    try {
      const result = await generateFinancialInsights({
        familyId,
        memberId: userId,
        transactionHistory: transactionHistoryString,
      });
      setInsights(result.insights);
    } catch (error) {
      console.error('Failed to generate insights:', error);
      setInsights('Sorry, we were unable to generate insights at this time.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" onClick={handleGenerateInsights}>
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="mr-2 h-4 w-4" />
          )}
          Get AI Insights
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Your Personal Financial Insights</DialogTitle>
          <DialogDescription>
            Powered by AI, here are some observations based on your recent activity.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 space-y-4 text-sm whitespace-pre-wrap">
          {isLoading && (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
          {insights && <p>{insights}</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
