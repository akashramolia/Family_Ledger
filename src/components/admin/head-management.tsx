'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, PlusCircle } from 'lucide-react';
import { Badge } from '../ui/badge';
import { cn } from '@/lib/utils';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { TransactionHeadDialog } from './transaction-head-dialog';
import type { TransactionHead } from '@/lib/types';
import { collection, doc, deleteDoc, query, where } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

type HeadManagementProps = {
  familyId: string;
};

export function HeadManagement({ familyId }: HeadManagementProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedHead, setSelectedHead] = useState<TransactionHead | null>(null);
  const firestore = useFirestore();
  const { toast } = useToast();

  const [headQueryKey, setHeadQueryKey] = useState(0);

  const headsQuery = useMemoFirebase(
      () => firestore && familyId ? query(collection(firestore, 'transactionHeads'), where('familyId', '==', familyId)) : null, 
      [firestore, familyId, headQueryKey]
  );
  const { data: transactionHeads, isLoading } = useCollection<TransactionHead>(headsQuery);

  const refreshData = useCallback(() => {
    setHeadQueryKey(prev => prev + 1);
  }, []);

  const handleEdit = (head: TransactionHead) => {
    setSelectedHead(head);
    setDialogOpen(true);
  };

  const handleAddNew = () => {
    setSelectedHead(null);
    setDialogOpen(true);
  };
  
  const handleDelete = async (headId: string) => {
    if (!firestore) return;
    try {
      const docRef = doc(firestore, 'transactionHeads', headId);
      await deleteDoc(docRef);
      toast({
        title: "Transaction head deleted",
        description: "The category has been removed.",
      });
      refreshData();
    } catch (error) {
       toast({
        variant: "destructive",
        title: "An error occurred.",
        description: (error as Error).message || "Could not delete the head.",
      });
    }
  }

  if (isLoading) {
      return <div>Loading transaction heads...</div>
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
              <div>
                  <CardTitle>Transaction Heads</CardTitle>
                  <CardDescription>
                  Define categories for this family.
                  </CardDescription>
              </div>
              <Button size="sm" onClick={handleAddNew}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Head
              </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Head Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactionHeads?.map((head) => (
                <TableRow key={head.id}>
                  <TableCell className="font-medium">{head.name}</TableCell>
                  <TableCell>
                    <Badge 
                      variant="outline"
                      className={cn(
                          head.type === 'Income' && 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800',
                          head.type === 'Expense' && 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
                          head.type === 'Investment' && 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                      )}
                    >
                      {head.type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <AlertDialog>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button aria-haspopup="true" size="icon" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleEdit(head)}>Edit</DropdownMenuItem>
                          <AlertDialogTrigger asChild>
                            <DropdownMenuItem className="text-destructive">
                              Delete
                            </DropdownMenuItem>
                          </AlertDialogTrigger>
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the transaction head.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(head.id)}>Continue</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <TransactionHeadDialog 
        isOpen={dialogOpen}
        setIsOpen={setDialogOpen}
        head={selectedHead}
        familyId={familyId}
        onSave={refreshData}
      />
    </>
  );
}
