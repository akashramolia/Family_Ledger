export type TransactionType = "Income" | "Expense" | "Investment";
export type TransactionMode = "Cash" | "Bank";
export type UserRole = "Admin" | "Member";

export interface Family {
  id: string;
  name: string;
  createdAt?: string; // ISO string
  createdBy?: string; // User ID
}

export interface UserProfile {
  id: string; // This will be the auth UID
  name:string;
  email: string;
  role: UserRole;
  familyId: string;
  avatarId: string;
}

export interface TransactionHead {
  id: string;
  familyId: string;
  name: string;
  type: TransactionType;
}

export interface Transaction {
  id: string;
  userId: string;
  familyId: string;
  transactionHeadId: string;
  amount: number;
  date: string; // ISO string
  transactionMode: TransactionMode;
  notes?: string;
}
