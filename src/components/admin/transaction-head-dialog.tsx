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
import { useFirestore } from '@/firebase';
import type { TransactionHead, TransactionType } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { collection, doc, addDoc, setDoc } from 'firebase/firestore';

type TransactionHeadDialogProps = {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  head: TransactionHead | null;
  familyId: string | null; // Family ID is required for new heads
  onSave: () => void;
};

export function TransactionHeadDialog({ isOpen, setIsOpen, head, familyId, onSave }: TransactionHeadDialogProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType | ''>('');
  const firestore = useFirestore();
  const { toast } = useToast();

  useEffect(() => {
    if (head) {
      setName(head.name);
      setType(head.type);
    } else {
      setName('');
      setType('');
    }
  }, [head, isOpen]);

  const handleSubmit = async () => {
    if (!name || !type) {
      toast({
        variant: "destructive",
        title: "Missing fields",
        description: "Please fill out all required fields.",
      });
      return;
    }

    if (!firestore) return;

    try {
      if (head) {
        // Editing existing head
        const headData = { name, type };
        const headRef = doc(firestore, 'transactionHeads', head.id);
        await setDoc(headRef, headData, { merge: true });
        toast({
          title: "Transaction head updated",
          description: `"${name}" has been saved.`,
        });
      } else {
        // Creating new head
        if (!familyId) {
          toast({ variant: "destructive", title: "Family not selected", description: "A family must be selected to create a new head." });
          return;
        }
        const headData = { name, type, familyId };
        const headsCollection = collection(firestore, 'transactionHeads');
        await addDoc(headsCollection, headData);
        toast({
          title: "Transaction head created",
          description: `"${name}" has been added.`,
        });
      }

      onSave();
      setIsOpen(false);
    } catch(error) {
      toast({
        variant: "destructive",
        title: "An error occurred.",
        description: (error as Error).message || "Could not save the transaction head.",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{head ? 'Edit' : 'Add'} Transaction Head</DialogTitle>
          <DialogDescription>
            {head ? 'Update the details for this category.' : 'Create a new category for transactions.'}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Name
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="col-span-3"
              placeholder="e.g. Groceries"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="type" className="text-right">
              Type
            </Label>
            <Select onValueChange={(value) => setType(value as TransactionType)} value={type}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select a type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Income">Income</SelectItem>
                <SelectItem value="Expense">Expense</SelectItem>
                <SelectItem value="Investment">Investment</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit}>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
