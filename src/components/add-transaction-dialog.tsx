'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCollection, useFirestore, addDocumentNonBlocking, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { PlusCircle } from 'lucide-react';
import type { TransactionHead } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

type AddTransactionDialogProps = {
  familyId: string;
  userId: string;
}

export function AddTransactionDialog({ familyId, userId }: AddTransactionDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [transactionHeadId, setTransactionHeadId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [mode, setMode] = useState('');
  const [notes, setNotes] = useState('');

  const firestore = useFirestore();
  const { toast } = useToast();

  const { data: transactionHeads, isLoading } = useCollection<TransactionHead>(
    useMemoFirebase(() => firestore ? collection(firestore, 'transactionHeads') : null, [firestore])
  );

  const handleSubmit = async () => {
    if (!transactionHeadId || !amount || !date || !mode) {
      toast({
        variant: "destructive",
        title: "Missing fields",
        description: "Please fill out all required fields.",
      });
      return;
    }

    const newTransaction = {
      familyId,
      userId,
      transactionHeadId,
      amount: parseFloat(amount),
      date,
      transactionMode: mode,
      notes,
    };
    
    if (firestore) {
      const transactionsCollection = collection(firestore, 'families', familyId, 'transactions');
      addDocumentNonBlocking(transactionsCollection, newTransaction);
      
      toast({
        title: "Transaction added",
        description: "Your new transaction has been saved.",
      });

      setIsOpen(false);
      // Reset form
      setTransactionHeadId('');
      setAmount('');
      setDate(new Date().toISOString().split('T')[0]);
      setMode('');
      setNotes('');
    }
  };


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Add New Transaction</DialogTitle>
          <DialogDescription>
            Log a new income, expense, or investment. Click save when you&apos;re done.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="head" className="text-right">
              Category
            </Label>
            <Select onValueChange={setTransactionHeadId} value={transactionHeadId}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select a transaction head" />
              </SelectTrigger>
              <SelectContent>
                {isLoading ? (
                  <SelectItem value="loading" disabled>Loading...</SelectItem>
                ) : (
                  transactionHeads?.map((head) => (
                    <SelectItem key={head.id} value={head.id}>
                      {head.name} ({head.type})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="amount" className="text-right">
              Amount
            </Label>
            <Input id="amount" type="number" placeholder="0.00" className="col-span-3" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="date" className="text-right">
              Date
            </Label>
            <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="col-span-3" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="mode" className="text-right">
              Mode
            </Label>
            <Select onValueChange={setMode} value={mode}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select a payment mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Bank">Bank</SelectItem>
                <SelectItem value="Cash">Cash</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="notes" className="text-right">
              Notes
            </Label>
            <Textarea id="notes" placeholder="Optional notes..." className="col-span-3" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit}>Save Transaction</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
