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
import { useFirestore } from '@/firebase';
import type { Family } from '@/lib/types';
import type { User as AuthUser } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { collection, doc, addDoc, setDoc } from 'firebase/firestore';

type FamilyDialogProps = {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  family: Family | null;
  user: AuthUser | null;
  onSave: () => void;
};

export function FamilyDialog({ isOpen, setIsOpen, family, user, onSave }: FamilyDialogProps) {
  const [name, setName] = useState('');
  const [didSave, setDidSave] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      if (family) {
        setName(family.name);
      } else {
        setName('');
      }
      setDidSave(false);
    }
  }, [family, isOpen]);

  const handleOpenChange = (open: boolean) => {
    if (!open && didSave) {
      onSave(); // Trigger refresh only when closing after a save
    }
    setIsOpen(open);
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast({
        variant: 'destructive',
        title: 'Family name is required.',
      });
      return;
    }

    if (!firestore) return;

    try {
      if (family) {
        // Editing existing family
        const familyRef = doc(firestore, 'families', family.id);
        await setDoc(familyRef, { name }, { merge: true });
        toast({
          title: 'Family updated',
          description: `The family name has been changed to "${name}".`,
        });
      } else {
        // Creating new family
        if (!user) {
          toast({
            variant: 'destructive',
            title: 'Authentication error',
            description: 'You must be logged in to create a family.',
          });
          return;
        }
        const familiesCollection = collection(firestore, 'families');
        const newFamily = {
          name,
          createdAt: new Date().toISOString(),
          createdBy: user.uid,
        };
        await addDoc(familiesCollection, newFamily);
        toast({
          title: 'Family created',
          description: `The "${name}" family has been created.`,
        });
      }
      setDidSave(true);
      setIsOpen(false);
    } catch (error) {
       toast({
        variant: 'destructive',
        title: 'An error occurred.',
        description: (error as Error).message || 'Could not save the family.',
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{family ? 'Edit' : 'Create'} Family</DialogTitle>
          <DialogDescription>
            {family ? 'Update the name of this family.' : 'Enter a name for the new family.'}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Family Name
            </Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="col-span-3"
              placeholder="e.g., The Incredibles"
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit}>Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
