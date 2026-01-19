'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, query, where } from 'firebase/firestore';
import type { Transaction, TransactionHead, TransactionMode } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

type EditTransactionDialogProps = {
  transaction: Transaction | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function EditTransactionDialog({ transaction, isOpen, onOpenChange }: EditTransactionDialogProps) {
  const [transactionHeadId, setTransactionHeadId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const [mode, setMode] = useState<TransactionMode | ''>('');
  const [notes, setNotes] = useState('');

  const firestore = useFirestore();
  const { toast } = useToast();
  
  useEffect(() => {
    if (transaction) {
      setTransactionHeadId(transaction.transactionHeadId);
      setAmount(String(transaction.amount));
      setDate(transaction.date.split('T')[0]); // Handle ISO string or YYYY-MM-DD
      setMode(transaction.transactionMode);
      setNotes(transaction.notes || '');
    }
  }, [transaction, isOpen]);

  const headsQuery = useMemoFirebase(
    () => firestore && transaction ? query(collection(firestore, 'transactionHeads'), where('familyId', '==', transaction.familyId)) : null,
    [firestore, transaction]
  );
  const { data: transactionHeads, isLoading } = useCollection<TransactionHead>(headsQuery);

  const handleSubmit = async () => {
    if (!transaction) return;

    if (!transactionHeadId || !amount || !date || !mode) {
      toast({
        variant: "destructive",
        title: "Missing fields",
        description: "Please fill out all required fields.",
      });
      return;
    }

    const updatedData = {
      transactionHeadId,
      amount: parseFloat(amount),
      date: date,
      transactionMode: mode as TransactionMode,
      notes,
    };
    
    if (firestore) {
      const transactionRef = doc(firestore, 'transactions', transaction.id);
      await setDoc(transactionRef, updatedData, { merge: true });
      
      toast({
        title: "Transaction updated",
        description: "Your transaction has been successfully updated.",
      });

      onOpenChange(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Edit Transaction</DialogTitle>
          <DialogDescription>
            Update the details of your transaction. Click save when you're done.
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
            <Select onValueChange={(value) => setMode(value as TransactionMode)} value={mode}>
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
          <Button onClick={handleSubmit}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
