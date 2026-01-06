'use client';
import {
  Auth,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

/** Initiate email/password sign-in (non-blocking). */
export function initiateEmailSignIn(authInstance: Auth, email: string, password: string): void {
  // CRITICAL: Call signInWithEmailAndPassword directly. Do NOT use 'await signInWithEmailAndPassword(...)'.
  signInWithEmailAndPassword(authInstance, email, password);
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}

/** Signs the user out. */
export function initiateSignOut(authInstance: Auth): void {
  signOut(authInstance);
}
