'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { collection, addDoc, doc, setDoc, query, where, getDocs, writeBatch } from 'firebase/firestore';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';

const formSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  email: z.string().email({ message: 'Invalid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
});

export function SignUpCard() {
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!firestore || !auth) {
      toast({ variant: 'destructive', title: 'Firebase not initialized.' });
      return;
    }

    try {
      // First, create the user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;
      
      // Update the auth profile with the display name
      await updateProfile(user, { displayName: values.name });

      // Check if a profile was pre-created by an admin
      const userProfileQuery = query(collection(firestore, 'users'), where('email', '==', values.email));
      const querySnapshot = await getDocs(userProfileQuery);
      
      let finalProfile: any;

      if (!querySnapshot.empty) {
        // A profile for this email already exists. Use its data.
        const existingProfileData = querySnapshot.docs.find(doc => doc.id !== user.uid)?.data();
        
        finalProfile = {
          // Start with the existing data (most importantly familyId and role)
          ...(existingProfileData || {}),
          id: user.uid, // CRITICAL: The document ID is the user's auth UID
          name: values.name, // Update name to what user entered on sign up
          email: values.email,
        };
        
        // Clean up old doc if it has a different ID
        const oldDoc = querySnapshot.docs.find(d => d.id !== user.uid);
        if (oldDoc) {
             const batch = writeBatch(firestore);
             const userDocRef = doc(firestore, 'users', user.uid);
             batch.set(userDocRef, finalProfile);
             batch.delete(oldDoc.ref);
             await batch.commit();
        } else {
            const userDocRef = doc(firestore, 'users', user.uid);
            await setDoc(userDocRef, finalProfile, { merge: true });
        }


        toast({
          title: 'Account created!',
          description: "You've been successfully linked to your family.",
        });

      } else {
        // No pre-existing profile, this is a brand new user creating their own family.
        const familyDocRef = await addDoc(collection(firestore, 'families'), {
          name: `${values.name}'s Family`,
          createdAt: new Date().toISOString(),
          createdBy: user.uid, 
        });

        finalProfile = {
          id: user.uid,
          name: values.name,
          email: values.email,
          familyId: familyDocRef.id,
          role: 'Admin' as const, // First user of a family is an Admin
          avatarId: `avatar${Math.floor(Math.random() * 4) + 1}`,
        };
        
        const userDocRef = doc(firestore, 'users', user.uid);
        await setDoc(userDocRef, finalProfile);

        toast({
          title: 'Account created!',
          description: "A new family has been created for you.",
        });
      }
      // Auth state listener in layout will handle redirecting to dashboard.

    } catch (error: any) {
      let description = 'An unknown error occurred.';
      if (error.code === 'auth/email-already-in-use') {
        description = 'This email is already registered. Please log in or use a different email.';
      } else {
        description = error.message || 'Could not complete sign up.';
      }
      
      toast({
        variant: 'destructive',
        title: 'Sign up failed.',
        description: description,
      });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create an Account</CardTitle>
        <CardDescription>Join Family Ledger to start managing your finances.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input placeholder="John Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="name@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full">
              Create Account
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
