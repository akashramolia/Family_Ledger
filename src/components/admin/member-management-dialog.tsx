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
  useFirestore, useCollection, useMemoFirebase, useFirebaseApp
} from '@/firebase';
import type { Family, UserProfile, UserRole } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { collection, doc, setDoc, deleteDoc, query, where, getDocs } from 'firebase/firestore';
import { PlusCircle, Trash2, Edit, Save } from 'lucide-react';
import { createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { initializeApp, deleteApp } from 'firebase/app';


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
  const [didChange, setDidChange] = useState(false);

  const firestore = useFirestore();
  const mainApp = useFirebaseApp();
  const { toast } = useToast();

  const [memberQueryKey, setMemberQueryKey] = useState(0);

  const membersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'), where('familyId', '==', family.id));
  }, [firestore, family.id, memberQueryKey]);

  const { data: members, isLoading } = useCollection<UserProfile>(membersQuery);
  
  const localRefresh = useCallback(() => {
    setMemberQueryKey(prev => prev + 1);
    setDidChange(true);
  },[]);


  useEffect(() => {
    // This effect now handles two distinct scenarios:
    // 1. When the dialog is closing (!isOpen), it notifies the parent if changes were made.
    // 2. When the dialog is opening (isOpen), it resets its internal state for a clean slate.
    if (!isOpen) {
      if (didChange) {
        onSave(); // Refresh parent data only if there were changes.
      }
    } else {
      // Reset all internal state when the dialog is opened.
      setNewMemberName('');
      setNewMemberEmail('');
      setNewMemberPassword('');
      setNewMemberRole('Member');
      setEditingMember(null);
      setDidChange(false); // Reset the change tracker.
      setMemberQueryKey(prev => prev + 1); // Refresh local member list
    }
  }, [isOpen]); // This effect should ONLY run when `isOpen` changes.


  const handleAddMember = async () => {
    if (!newMemberName || !newMemberEmail || !newMemberPassword) {
      toast({ variant: 'destructive', title: 'Please enter name, email, and a password.' });
      return;
    }
    if (!firestore) return;

    // Check if user with this email already exists in Firestore
    const usersByEmailQuery = query(collection(firestore, 'users'), where('email', '==', newMemberEmail));
    const querySnapshot = await getDocs(usersByEmailQuery);
    if (!querySnapshot.empty) {
      toast({ variant: 'destructive', title: 'User already exists', description: 'A user with this email address already has a profile.' });
      return;
    }
    
    // Create a temporary secondary Firebase app to create the user
    // This is a workaround to avoid signing out the current admin user.
    const tempAppName = `temp-auth-app-${Date.now()}`;
    let tempApp;
    let newUserCredential;

    try {
      tempApp = initializeApp(mainApp.options, tempAppName);
      const tempAuth = getAuth(tempApp);
      newUserCredential = await createUserWithEmailAndPassword(tempAuth, newMemberEmail, newMemberPassword);
      
      const newUser = newUserCredential.user;

      if (newUser) {
        // Now create the user profile document in Firestore with the correct UID
        const userDocRef = doc(firestore, 'users', newUser.uid);
        await setDoc(userDocRef, {
          id: newUser.uid, // Ensure ID matches auth UID
          name: newMemberName,
          email: newMemberEmail,
          familyId: family.id,
          role: newMemberRole,
          avatarId: `avatar${Math.floor(Math.random() * 4) + 1}`
        });

        toast({ title: 'Member created!', description: "The user can now log in with the provided credentials."});
        localRefresh();
        setNewMemberName('');
        setNewMemberEmail('');
        setNewMemberPassword('');
      } else {
        throw new Error("User creation in Auth succeeded, but no user object was returned.");
      }

    } catch (error: any) {
      // Handle Firebase Auth errors (e.g., email-already-in-use)
      let description = "An unknown error occurred.";
      if (error.code === 'auth/email-already-in-use') {
        description = "This email is already registered for authentication.";
      } else if (error.message) {
        description = error.message;
      }
      toast({ variant: 'destructive', title: 'Error creating member.', description });
    } finally {
      // Clean up the temporary app instance
      if (tempApp) {
        await deleteApp(tempApp);
      }
    }
  };
  
  const handleUpdateMember = async () => {
    if (!editingMember) return;
    if (!firestore) return;

    try {
      const memberRef = doc(firestore, 'users', editingMember.id);
      await setDoc(memberRef, { 
        name: editingMember.name, 
        role: editingMember.role,
      }, { merge: true });

      toast({ title: 'Member updated!' });
      setEditingMember(null);
      localRefresh();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error updating member.', description: (error as Error).message });
    }
  }

  const handleDeleteMember = async (memberId: string) => {
    if (!firestore) return;
    // NOTE: This does not delete the Firebase Auth user, only the Firestore profile.
    // Deleting auth users requires admin privileges, typically via a Cloud Function.
    try {
      const memberRef = doc(firestore, 'users', memberId);
      await deleteDoc(memberRef);
      toast({ title: 'Member profile removed.', description: "The user's authentication record is not removed." });
      localRefresh();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error removing member.', description: (error as Error).message });
    }
  };
  
  const handleEditClick = (member: UserProfile) => {
    setEditingMember({ ...member });
  }
  
  const handleEditingChange = (field: 'name' | 'role', value: string) => {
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
            Add, edit, or remove members from this family. Members can log in with the email and password you set.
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
                                {member.email}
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
