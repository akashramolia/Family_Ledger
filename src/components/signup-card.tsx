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
import { collection, addDoc, doc, setDoc, query, where, getDocs } from 'firebase/firestore';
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
      // 1. Create the user in Firebase Auth first.
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;

      // 2. Update the user's profile in Auth
      await updateProfile(user, { displayName: values.name });

      // 3. Check if a user profile was pre-created by an admin
      const userProfileQuery = query(collection(firestore, 'users'), where('email', '==', values.email));
      const querySnapshot = await getDocs(userProfileQuery);

      if (!querySnapshot.empty) {
        // User profile exists, link auth account to it.
        const userDoc = querySnapshot.docs[0];
        const userDocRef = doc(firestore, 'users', userDoc.id);
        
        // We use setDoc with merge to update the existing doc, but importantly,
        // we're also setting the ID to be the user's auth UID now.
        // This is a simplified approach. A more robust system might keep the original doc ID.
        // For this prototype, we'll replace the doc with one keyed by the auth UID.
        const userProfileData = userDoc.data();
        const finalProfile = {
            ...userProfileData,
            name: values.name, // Update name to what user entered on sign up
            id: user.uid, // Ensure ID matches auth UID
        };

        const newUserDocRef = doc(firestore, 'users', user.uid);
        await setDoc(newUserDocRef, finalProfile);
        
        // If original doc was auto-generated, we can delete it.
        if(userDoc.id !== user.uid) {
            await setDoc(userDoc.ref, { DEPRECATED: true }, { merge: true }); // Mark for cleanup or just delete
        }

        toast({
          title: 'Account created!',
          description: "You've been linked to your family.",
        });

      } else {
        // No pre-existing profile, create a new family and user profile
        const familiesCollection = collection(firestore, 'families');
        const familyDocRef = await addDoc(familiesCollection, {
          name: `${values.name}'s Family`,
          createdAt: new Date().toISOString(),
          createdBy: user.uid, 
        });

        const userProfile = {
          id: user.uid,
          name: values.name,
          email: values.email,
          familyId: familyDocRef.id,
          role: 'Admin', // First user of a family is an Admin
          avatarId: `avatar${Math.floor(Math.random() * 4) + 1}`,
        };
        
        const userDocRef = doc(firestore, 'users', user.uid);
        await setDoc(userDocRef, userProfile);

        toast({
          title: 'Account created!',
          description: "You're now being logged in.",
        });
      }
      // Auth state listener will handle the redirect

    } catch (error) {
      const err = error as Error;
      toast({
        variant: 'destructive',
        title: 'Sign up failed.',
        description: err.message,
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
