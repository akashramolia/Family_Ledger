'use client';

import { useState } from 'react';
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
import { MoreHorizontal, PlusCircle } from 'lucide-react';
import { Badge } from '../ui/badge';
import { useCollection, useFirestore, useUser, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import type { Family, User } from '@/lib/types';
import { collection, collectionGroup, query } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { formatDate } from '@/lib/utils';

export function FamilyManagement() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newFamilyName, setNewFamilyName] = useState('');
  
  const firestore = useFirestore();
  const { user, isUserLoading: isAuthLoading } = useUser();
  const { toast } = useToast();

  const { data: families, isLoading: familiesLoading } = useCollection<Family>(
    useMemoFirebase(() => firestore ? collection(firestore, 'families') : null, [firestore])
  );
  
  const { data: users, isLoading: usersLoading } = useCollection<User>(
    useMemoFirebase(() => firestore ? query(collectionGroup(firestore, 'members')) : null, [firestore])
  );
  
  const handleCreateFamily = async () => {
    if (!newFamilyName.trim()) {
      toast({
        variant: "destructive",
        title: "Family name is required.",
      });
      return;
    }
    if (!user || !firestore) {
      toast({
        variant: "destructive",
        title: "Authentication error",
        description: "You must be logged in to create a family.",
      });
      return;
    }

    const newFamily = {
      name: newFamilyName,
      createdAt: new Date().toISOString(),
      createdBy: user.uid,
    };

    const familiesCollection = collection(firestore, 'families');
    addDocumentNonBlocking(familiesCollection, newFamily);

    toast({
      title: "Family created!",
      description: `The "${newFamilyName}" family has been successfully created.`,
    });

    setNewFamilyName('');
    setIsDialogOpen(false);
  };

  if (familiesLoading || usersLoading || isAuthLoading) {
      return <div>Loading family data...</div>
  }

  const usersById = users?.reduce((acc, u) => ({ ...acc, [u.id]: u }), {} as Record<string, User>);


  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
            <div>
                <CardTitle>Family Management</CardTitle>
                <CardDescription>
                Create and manage families and their members.
                </CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Family
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create a New Family</DialogTitle>
                  <DialogDescription>
                    Enter a name for the new family.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right">
                      Family Name
                    </Label>
                    <Input
                      id="name"
                      value={newFamilyName}
                      onChange={(e) => setNewFamilyName(e.target.value)}
                      className="col-span-3"
                      placeholder="e.g., The Incredibles"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleCreateFamily}>Create Family</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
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
              const creator = family.createdBy && usersById ? usersById[family.createdBy] : null;
              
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
                    {creator ? creator.name : 'Unknown'}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {family.createdAt ? formatDate(family.createdAt) : 'N/A'}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button aria-haspopup="true" size="icon" variant="ghost">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Toggle menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem>Edit Family</DropdownMenuItem>
                        <DropdownMenuItem>Manage Members</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive">
                          Delete Family
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
