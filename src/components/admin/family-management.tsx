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
import { MoreHorizontal, PlusCircle } from 'lucide-react';
import { Badge } from '../ui/badge';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import type { Family, UserProfile } from '@/lib/types';
import { collection, query, doc, deleteDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { formatDate } from '@/lib/utils';
import { FamilyDialog } from './family-dialog';
import { MemberManagementDialog } from './member-management-dialog';

export function FamilyManagement() {
  const [isFamilyDialogOpen, setIsFamilyDialogOpen] = useState(false);
  const [isMemberDialogOpen, setIsMemberDialogOpen] = useState(false);
  const [selectedFamily, setSelectedFamily] = useState<Family | null>(null);
  
  const firestore = useFirestore();
  const { user: authUser, isUserLoading: isAuthLoading } = useUser();
  const { toast } = useToast();

  // This key is used to force a re-fetch of data after a mutation.
  const [queryKey, setQueryKey] = useState(0);

  const familiesQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'families') : null),
    [firestore, queryKey]
  );
  const { data: families, isLoading: familiesLoading } = useCollection<Family>(familiesQuery);
  
  const usersQuery = useMemoFirebase(
      () => (firestore ? collection(firestore, 'users') : null),
      [firestore, queryKey]
  );
  const { data: users, isLoading: usersLoading } = useCollection<UserProfile>(usersQuery);

  // This function is passed to child dialogs to trigger a data refresh.
  const refreshData = useCallback(() => {
    setQueryKey(prev => prev + 1);
  }, []);

  const handleFamilyDialogOpen = (family: Family | null) => {
    setSelectedFamily(family);
    setIsFamilyDialogOpen(true);
  };
  
  const handleMemberDialogOpen = (family: Family) => {
    setSelectedFamily(family);
    setIsMemberDialogOpen(true);
  }
  
  const handleDialogClose = (setter: React.Dispatch<React.SetStateAction<boolean>>) => {
      return (open: boolean) => {
          if (!open) {
              setSelectedFamily(null); // Reset selection when any dialog closes
          }
          setter(open);
      }
  }

  const handleDeleteFamily = async (familyId: string) => {
    if (!firestore) return;
    try {
      const docRef = doc(firestore, 'families', familyId);
      await deleteDoc(docRef);
      toast({
        title: "Family deleted",
        description: "The family has been removed.",
      });
      refreshData();
    } catch(error) {
       toast({
        variant: "destructive",
        title: "An error occurred.",
        description: (error as Error).message || "Could not delete the family.",
      });
    }
  }

  if (familiesLoading || usersLoading || isAuthLoading) {
      return <div>Loading family data...</div>
  }

  const usersById = users?.reduce((acc, u) => ({ ...acc, [u.id]: u }), {} as Record<string, UserProfile>);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
              <div>
                  <CardTitle>Family Management</CardTitle>
                  <CardDescription>
                  Create and manage families and their members.
                  </CardDescription>
              </div>
              <Button size="sm" onClick={() => handleFamilyDialogOpen(null)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Family
              </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Family Name</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Created By</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {families?.map((family) => {
                const familyMembers = users?.filter((u) => u.familyId === family.id) || [];
                const creator = family.createdBy && usersById && usersById[family.createdBy] ? usersById[family.createdBy] : null;
                
                return (
                  <TableRow key={family.id}>
                    <TableCell className="font-medium">{family.name}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                          {familyMembers.length > 0 
                              ? familyMembers.map(m => <Badge key={m.id} variant="secondary">{m.name}</Badge>)
                              : <span className="text-xs text-muted-foreground">No members yet</span>
                          }
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {creator ? creator.name : (family.createdBy || 'Unknown')}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {family.createdAt ? formatDate(family.createdAt) : 'N/A'}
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
                            <DropdownMenuItem onClick={() => handleFamilyDialogOpen(family)}>Edit Family</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleMemberDialogOpen(family)}>Manage Members</DropdownMenuItem>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive">
                                Delete Family
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the family. Associated users and transactions will not be deleted.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteFamily(family.id)}>Continue</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <FamilyDialog 
        isOpen={isFamilyDialogOpen}
        onOpenChange={handleDialogClose(setIsFamilyDialogOpen)}
        family={selectedFamily}
        user={authUser}
        onDataChange={refreshData}
      />
      
      {selectedFamily && isMemberDialogOpen && (
        <MemberManagementDialog
          isOpen={isMemberDialogOpen}
          onOpenChange={handleDialogClose(setIsMemberDialogOpen)}
          familyId={selectedFamily.id}
          familyName={selectedFamily.name}
          onDataChange={refreshData}
        />
      )}
    </>
  );
}
