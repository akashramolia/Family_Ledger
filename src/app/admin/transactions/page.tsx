'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Transaction, TransactionHead, UserProfile, TransactionType, Family } from '@/lib/types';
import { collection, query, where, doc, deleteDoc } from 'firebase/firestore';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { X, MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { EditTransactionDialog } from '@/components/edit-transaction-dialog';

export default function AdminTransactionsPage() {
  const { userProfile, isUserLoading } = useUser(); // To ensure admin access
  const firestore = useFirestore();
  const { toast } = useToast();

  // Filter States
  const [startDate, setStartDate] = useState<string | undefined>();
  const [endDate, setEndDate] = useState<string | undefined>();
  const [selectedFamilyId, setSelectedFamilyId] = useState('all');
  const [selectedMemberId, setSelectedMemberId] = useState('all');
  const [selectedHeadId, setSelectedHeadId] = useState('all');
  const [selectedType, setSelectedType] = useState<TransactionType | 'all'>('all');

  // Dialog states
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  // Set default dates on client-side mount to avoid hydration mismatch
  useEffect(() => {
    const today = new Date();
    setStartDate(format(startOfMonth(today), 'yyyy-MM-dd'));
    setEndDate(format(endOfMonth(today), 'yyyy-MM-dd'));
  }, []); // Empty dependency array ensures this runs once on mount


  // Data Fetching
  const { data: families, isLoading: isFamiliesLoading } = useCollection<Family>(
    useMemoFirebase(() => (firestore ? collection(firestore, 'families') : null), [firestore])
  );

  const familyMembersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    if (selectedFamilyId === 'all') return collection(firestore, 'users');
    return query(collection(firestore, 'users'), where('familyId', '==', selectedFamilyId));
  }, [firestore, selectedFamilyId]);
  const { data: familyMembers, isLoading: isMembersLoading } = useCollection<UserProfile>(familyMembersQuery);

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    // Real-time listener will handle updates, no need for manual re-fetch state
    if (selectedFamilyId === 'all') return collection(firestore, 'transactions');
    return query(collection(firestore, 'transactions'), where('familyId', '==', selectedFamilyId));
  }, [firestore, selectedFamilyId]);
  const { data: transactions, isLoading: isTransactionsLoading } = useCollection<Transaction>(transactionsQuery);

  const headsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    if (selectedFamilyId === 'all') return collection(firestore, 'transactionHeads');
    return query(collection(firestore, 'transactionHeads'), where('familyId', '==', selectedFamilyId));
  }, [firestore, selectedFamilyId]);
  const { data: transactionHeads, isLoading: isHeadsLoading } = useCollection<TransactionHead>(headsQuery);

  // Reset member and head filters if family changes
  useEffect(() => {
    setSelectedMemberId('all');
    setSelectedHeadId('all');
  }, [selectedFamilyId]);

  // Memoized Data Processing
  const usersById = useMemo(() => {
    return familyMembers?.reduce((acc, u) => ({ ...acc, [u.id]: u }), {} as Record<string, UserProfile>) ?? {};
  }, [familyMembers]);

  const headsById = useMemo(() => {
    return transactionHeads?.reduce((acc, h) => ({ ...acc, [h.id]: h }), {} as Record<string, TransactionHead>) ?? {};
  }, [transactionHeads]);

  const filteredTransactions = useMemo(() => {
    if (!transactions) return [];

    return transactions.filter(tx => {
      const txDateString = tx.date.substring(0, 10);
      if (startDate && txDateString < startDate) return false;
      if (endDate && txDateString > endDate) return false;
      if (selectedMemberId !== 'all' && tx.userId !== selectedMemberId) return false;
      if (selectedHeadId !== 'all' && tx.transactionHeadId !== selectedHeadId) return false;
      if (selectedType !== 'all') {
        const head = headsById[tx.transactionHeadId];
        if (!head || head.type !== selectedType) return false;
      }
      return true;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, startDate, endDate, selectedMemberId, selectedHeadId, selectedType, headsById]);

  const totalFilteredAmount = useMemo(() => {
    return filteredTransactions.reduce((total, tx) => total + tx.amount, 0);
  }, [filteredTransactions]);

  const resetFilters = () => {
    const today = new Date();
    setStartDate(format(startOfMonth(today), 'yyyy-MM-dd'));
    setEndDate(format(endOfMonth(today), 'yyyy-MM-dd'));
    setSelectedFamilyId('all');
    setSelectedMemberId('all');
    setSelectedHeadId('all');
    setSelectedType('all');
  };

  const handleEdit = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setIsEditOpen(true);
  };

  const handleDelete = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setIsDeleteOpen(true);
  };
  
  const confirmDelete = async () => {
    if (!firestore || !selectedTransaction) return;
    
    try {
      await deleteDoc(doc(firestore, 'transactions', selectedTransaction.id));
      toast({ title: 'Transaction deleted' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error deleting transaction', description: (error as Error).message });
    } finally {
      setIsDeleteOpen(false);
      setSelectedTransaction(null);
    }
  };

  const isLoading = isUserLoading || isFamiliesLoading || isMembersLoading || isTransactionsLoading || isHeadsLoading;

  if (isLoading) {
    return <div>Loading transactions...</div>;
  }

  if (userProfile?.role !== 'Admin') {
      return <div>You do not have permission to view this page.</div>
  }
  
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Filter All Transactions</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          <div className="grid gap-1.5">
            <Label>Start Date</Label>
            <Input
              type="date"
              value={startDate || ''}
              onChange={(e) => setStartDate(e.target.value || undefined)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label>End Date</Label>
             <Input
              type="date"
              value={endDate || ''}
              onChange={(e) => setEndDate(e.target.value || undefined)}
            />
          </div>
           <div className="grid gap-1.5">
            <Label>Family</Label>
            <Select value={selectedFamilyId} onValueChange={setSelectedFamilyId}>
              <SelectTrigger><SelectValue placeholder="Select family" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Families</SelectItem>
                {families?.map(family => (
                  <SelectItem key={family.id} value={family.id}>{family.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Member</Label>
            <Select value={selectedMemberId} onValueChange={setSelectedMemberId} disabled={!familyMembers}>
              <SelectTrigger><SelectValue placeholder="Select member" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Members</SelectItem>
                {familyMembers?.map(member => (
                  <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Head</Label>
            <Select value={selectedHeadId} onValueChange={setSelectedHeadId} disabled={!transactionHeads}>
              <SelectTrigger><SelectValue placeholder="Select head" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Heads</SelectItem>
                {transactionHeads?.map(head => (
                  <SelectItem key={head.id} value={head.id}>{head.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Type</Label>
            <Select value={selectedType} onValueChange={(value) => setSelectedType(value as any)}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="Income">Income</SelectItem>
                <SelectItem value="Expense">Expense</SelectItem>
                <SelectItem value="Investment">Investment</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5 col-span-1 md:col-span-2 lg:col-span-4">
            <Button onClick={resetFilters} variant="outline"><X className="mr-2 h-4 w-4" /> Reset Filters</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Transactions</CardTitle>
        </CardHeader>
        <CardContent>
           <div className="min-w-full overflow-x-auto">
            <Table className="min-w-[640px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.length === 0 ? (
                   <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      No transactions found for the selected filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTransactions.map((tx) => {
                    const user = usersById[tx.userId];
                    const head = headsById[tx.transactionHeadId];
                    const avatar = PlaceHolderImages.find((img) => img.id === user?.avatarId);
                    if (!user || !head) return null;

                    const userInitials = user.name.split(' ').map((n) => n[0]).join('');
                    const canModify = userProfile && (userProfile.role === 'Admin' || userProfile.id === tx.userId);

                    return (
                      <TableRow key={tx.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="hidden h-9 w-9 sm:flex">
                              {avatar && <AvatarImage src={avatar.imageUrl} alt={user.name} data-ai-hint={avatar.imageHint} />}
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
                                head.type === 'Income' && 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
                                head.type === 'Expense' && 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
                                head.type === 'Investment' && 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                            )}
                          >
                            {head.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-muted-foreground">{tx.notes || '-'}</TableCell>
                        <TableCell>{formatDate(tx.date)}</TableCell>
                        <TableCell className={cn(
                          "text-right font-medium",
                          head.type === 'Income' && 'text-green-600',
                          head.type === 'Expense' && 'text-red-600'
                        )}>
                          {head.type === 'Expense' ? '-' : ''}
                          {formatCurrency(tx.amount)}
                        </TableCell>
                         <TableCell className="text-right">
                          {canModify && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button size="icon" variant="ghost">
                                  <MoreHorizontal className="h-4 w-4" />
                                  <span className="sr-only">Actions</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleEdit(tx); }}>
                                  <Edit className="mr-2 h-4 w-4" /> Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={(e) => { e.preventDefault(); handleDelete(tx); }} className="text-destructive">
                                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={5} className="text-right font-bold">Total</TableCell>
                  <TableCell className="text-right font-bold">
                    {formatCurrency(totalFilteredAmount)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      <EditTransactionDialog 
        isOpen={isEditOpen}
        onOpenChange={setIsEditOpen}
        transaction={selectedTransaction}
      />

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the transaction.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
