'use client';

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { generateFinancialInsights } from '@/ai/flows/generate-financial-insights';
import { Sparkles, Loader2, Users } from 'lucide-react';
import type { Transaction, TransactionHead, UserProfile } from '@/lib/types';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';

export default function InsightsPage() {
  const [insights, setInsights] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState('all');

  const { user, userProfile } = useUser();
  const firestore = useFirestore();

  const currentFamilyId = userProfile?.familyId;

  const familyMembersQuery = useMemoFirebase(() => {
    if (!firestore || !currentFamilyId) return null;
    return query(collection(firestore, 'users'), where('familyId', '==', currentFamilyId));
  }, [firestore, currentFamilyId]);
  const { data: familyMembers, isLoading: isMembersLoading } = useCollection<UserProfile>(familyMembersQuery);

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore || !currentFamilyId) return null;
    let baseQuery = query(collection(firestore, 'transactions'), where('familyId', '==', currentFamilyId));
    if (selectedMemberId !== 'all') {
      baseQuery = query(baseQuery, where('userId', '==', selectedMemberId));
    }
    return baseQuery;
  }, [firestore, currentFamilyId, selectedMemberId]);
  const { data: memberTransactions, isLoading: isTransactionsLoading } = useCollection<Transaction>(transactionsQuery);

  const headsQuery = useMemoFirebase(() => {
    if (!firestore || !currentFamilyId) return null;
    return query(collection(firestore, 'transactionHeads'), where('familyId', '==', currentFamilyId));
  }, [firestore, currentFamilyId]);

  const { data: transactionHeads, isLoading: isHeadsLoading } = useCollection<TransactionHead>(headsQuery);

  const handleGenerateInsights = async () => {
    if (!user || !currentFamilyId || !memberTransactions || !transactionHeads) {
        setInsights('Could not fetch transaction data to generate insights.');
        return;
    }

    setIsGenerating(true);
    setInsights('');

    const transactionHistoryString = memberTransactions
      .map((tx: Transaction) => {
        const head = transactionHeads.find(h => h.id === tx.transactionHeadId);
        return `${tx.date}: ${head?.type} of ${tx.amount} for ${head?.name} (${tx.transactionMode}). Notes: ${tx.notes || 'N/A'}`;
      })
      .join('\n');

    try {
      const result = await generateFinancialInsights({
        familyId: currentFamilyId,
        memberId: selectedMemberId === 'all' ? user.uid : selectedMemberId,
        transactionHistory: transactionHistoryString,
      });
      setInsights(result.insights);
    } catch (error) {
      console.error('Failed to generate insights:', error);
      setInsights('Sorry, we were unable to generate insights at this time.');
    } finally {
      setIsGenerating(false);
    }
  };

  const isLoading = isMembersLoading || isTransactionsLoading || isHeadsLoading;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>AI-Powered Financial Insights</CardTitle>
          <CardDescription>
            Select a family member (or all members) and generate personalized financial advice based on their transaction history.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="grid w-full max-w-xs items-center gap-1.5">
                <Label htmlFor="member-filter" className="flex items-center">
                    <Users className="mr-2 h-4 w-4" />
                    Generate insights for
                </Label>
                <Select value={selectedMemberId} onValueChange={setSelectedMemberId} disabled={isLoading}>
                    <SelectTrigger id="member-filter">
                        <SelectValue placeholder="Select member" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Members</SelectItem>
                        {familyMembers?.map(member => (
                            <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <Button onClick={handleGenerateInsights} disabled={isGenerating || isLoading}>
            {isGenerating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <Sparkles className="mr-2 h-4 w-4" />
            )}
            Generate Insights
            </Button>
        </CardContent>
      </Card>

      {isGenerating && (
        <Card>
            <CardContent className="p-6">
                <div className="flex flex-col items-center justify-center gap-4 text-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <p className="text-muted-foreground">Analyzing transactions and generating your report... this may take a moment.</p>
                </div>
            </CardContent>
        </Card>
      )}

      {insights && (
        <Card>
          <CardHeader>
            <CardTitle>Your Insights Report</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="whitespace-pre-wrap font-body text-foreground/90">
                {insights}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
