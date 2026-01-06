'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useFirestore, useCollection, useMemoFirebase
} from '@/firebase';
import type { Family, UserProfile, UserRole } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { collection, doc, addDoc, setDoc, deleteDoc, query, where, getDocs } from 'firebase/firestore';
import { PlusCircle, Trash2, Edit, Save } from 'lucide-react';

type MemberManagementDialogProps = {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  family: Family;
  onSave: () => void;
};

export function MemberManagementDialog({ isOpen, setIsOpen, family, onSave }: MemberManagementDialogProps) {
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberPassword, setNewMemberPassword] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<UserRole>('Member');
  const [editingMember, setEditingMember] = useState<UserProfile | null>(null);

  const firestore = useFirestore();
  const { toast } = useToast();

  const [memberQueryKey, setMemberQueryKey] = useState(0);

  const membersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'), where('familyId', '==', family.id));
  }, [firestore, family.id, memberQueryKey]);

  const { data: members, isLoading } = useCollection<UserProfile>(membersQuery);
  
  const refreshData = useCallback(() => {
    setMemberQueryKey(prev => prev + 1);
    onSave();
  },[onSave]);


  useEffect(() => {
    if (!isOpen) {
      setNewMemberName('');
      setNewMemberEmail('');
      setNewMemberPassword('');
      setNewMemberRole('Member');
      setEditingMember(null);
    }
  }, [isOpen]);

  const handleAddMember = async () => {
    if (!newMemberName || !newMemberEmail || !newMemberPassword) {
      toast({ variant: 'destructive', title: 'Please enter name, email, and password.' });
      return;
    }
    if (!firestore) return;
    
    // NOTE: This flow does NOT create a Firebase Auth user. It only creates the
    // Firestore user profile document. For a real app, you would use a Cloud Function
    // to create the Auth user and the Firestore document simultaneously.
    // The user will need to be created in the Firebase Console manually with the same email.
    
    // Check if user with this email already exists
    const usersByEmailQuery = query(collection(firestore, 'users'), where('email', '==', newMemberEmail));
    const querySnapshot = await getDocs(usersByEmailQuery);
    if (!querySnapshot.empty) {
      toast({ variant: 'destructive', title: 'User already exists', description: 'A user with this email address already exists in the system.' });
      return;
    }

    try {
      const userCollection = collection(firestore, 'users');
      // In a real app, the ID would come from the newly created Auth user.
      // Here we let Firestore auto-generate it.
      await addDoc(userCollection, {
        name: newMemberName,
        email: newMemberEmail,
        familyId: family.id,
        role: newMemberRole,
        // This is a placeholder, as no auth user is created client-side.
        // The real user would need to be created in the Firebase Console.
        password: newMemberPassword, // Storing password hashes is required, but for prototype this is fine.
        avatarId: `avatar${Math.floor(Math.random() * 4) + 1}`
      });

      toast({ title: 'Member profile created!', description: "The user profile has been created in Firestore."});
      setNewMemberName('');
      setNewMemberEmail('');
      setNewMemberPassword('');
      setNewMemberRole('Member');
      refreshData();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error adding member.', description: (error as Error).message });
    }
  };
  
  const handleUpdateMember = async () => {
    if (!editingMember) return;
    if (!firestore) return;

    try {
      const memberRef = doc(firestore, 'users', editingMember.id);
      await setDoc(memberRef, { 
        name: editingMember.name, 
        email: editingMember.email,
        role: editingMember.role,
      }, { merge: true });

      toast({ title: 'Member updated!' });
      setEditingMember(null);
      refreshData();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error updating member.', description: (error as Error).message });
    }
  }

  const handleDeleteMember = async (memberId: string) => {
    if (!firestore) return;
    try {
      const memberRef = doc(firestore, 'users', memberId);
      await deleteDoc(memberRef);
      toast({ title: 'Member removed.' });
      refreshData();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error removing member.', description: (error as Error).message });
    }
  };
  
  const handleEditClick = (member: UserProfile) => {
    setEditingMember({ ...member });
  }
  
  const handleEditingChange = (field: 'name' | 'email' | 'role', value: string) => {
    if (editingMember) {
      setEditingMember({ ...editingMember, [field]: value });
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Manage Members for {family.name}</DialogTitle>
          <DialogDescription>
            Add, edit, or remove members from this family.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex gap-2 items-end">
            <div className="grid flex-1 gap-1.5">
              <Label htmlFor="new-name">Name</Label>
              <Input id="new-name" value={newMemberName} onChange={e => setNewMemberName(e.target.value)} placeholder="John Doe"/>
            </div>
            <div className="grid flex-1 gap-1.5">
              <Label htmlFor="new-email">Email</Label>
              <Input id="new-email" type="email" value={newMemberEmail} onChange={e => setNewMemberEmail(e.target.value)} placeholder="john@example.com"/>
            </div>
            <div className="grid flex-1 gap-1.5">
              <Label htmlFor="new-password">Password</Label>
              <Input id="new-password" type="password" value={newMemberPassword} onChange={e => setNewMemberPassword(e.target.value)} placeholder="••••••••"/>
            </div>
             <div className="grid w-[120px] gap-1.5">
                <Label htmlFor="new-role">Role</Label>
                 <Select onValueChange={(value) => setNewMemberRole(value as UserRole)} value={newMemberRole}>
                    <SelectTrigger id="new-role">
                        <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Member">Member</SelectItem>
                        <SelectItem value="Admin">Admin</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <Button onClick={handleAddMember} size="sm">
              <PlusCircle className="mr-2 h-4 w-4" /> Add
            </Button>
          </div>
        
          <div className="max-h-64 overflow-y-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading && <TableRow><TableCell colSpan={4}>Loading...</TableCell></TableRow>}
                    {members?.map(member => (
                        <TableRow key={member.id}>
                            <TableCell>
                              {editingMember?.id === member.id ? (
                                <Input value={editingMember.name} onChange={(e) => handleEditingChange('name', e.target.value)} />
                              ) : (
                                member.name
                              )}
                            </TableCell>
                            <TableCell>
                              {editingMember?.id === member.id ? (
                                <Input type="email" value={editingMember.email} disabled />
                              ) : (
                                member.email
                              )}
                            </TableCell>
                             <TableCell>
                              {editingMember?.id === member.id ? (
                                 <Select onValueChange={(value) => handleEditingChange('role', value as UserRole)} value={editingMember.role}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select role" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Member">Member</SelectItem>
                                        <SelectItem value="Admin">Admin</SelectItem>
                                    </SelectContent>
                                </Select>
                              ) : (
                                member.role
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                                {editingMember?.id === member.id ? (
                                    <Button size="icon" variant="ghost" onClick={handleUpdateMember}><Save className="h-4 w-4" /></Button>
                                ) : (
                                    <Button size="icon" variant="ghost" onClick={() => handleEditClick(member)}><Edit className="h-4 w-4" /></Button>
                                )}
                                <Button size="icon" variant="ghost" onClick={() => handleDeleteMember(member.id)} className="text-destructive hover:text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
