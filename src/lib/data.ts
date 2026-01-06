import { Family, User, TransactionHead, Transaction } from './types';

export const families: Family[] = [
  { id: 'fam1', name: 'The Smiths' },
  { id: 'fam2', name: 'The Johnsons' },
];

export const users: User[] = [
  { id: 'user_admin', name: 'Admin User', email: 'admin@ledger.com', role: 'Admin', familyId: 'fam_admin', avatarId: 'admin_avatar' },
  { id: 'user1', name: 'John Smith', email: 'john@smith.com', role: 'Member', familyId: 'fam1', avatarId: 'avatar1' },
  { id: 'user2', name: 'Jane Smith', email: 'jane@smith.com', role: 'Member', familyId: 'fam1', avatarId: 'avatar2' },
  { id: 'user3', name: 'Peter Johnson', email: 'peter@johnson.com', role: 'Member', familyId: 'fam2', avatarId: 'avatar3' },
  { id: 'user4', name: 'Mary Johnson', email: 'mary@johnson.com', role: 'Member', familyId: 'fam2', avatarId: 'avatar4' },
];

export const transactionHeads: TransactionHead[] = [
  { id: 'head1', name: 'Salary', type: 'Income' },
  { id: 'head2', name: 'Bonus', type: 'Income' },
  { id: 'head3', name: 'Groceries', type: 'Expense' },
  { id: 'head4', name: 'Rent', type: 'Expense' },
  { id: 'head5', name: 'Utilities', type: 'Expense' },
  { id: 'head6', name: 'Transport', type: 'Expense' },
  { id: 'head7', name: 'Entertainment', type: 'Expense' },
  { id: 'head8', name: 'Stock Market', type: 'Investment' },
  { id: 'head9', name: 'Real Estate', type: 'Investment' },
];

const now = new Date();
const getTxDate = (daysAgo: number) => {
  const date = new Date();
  date.setDate(now.getDate() - daysAgo);
  return date.toISOString();
};

export const transactions: Transaction[] = [
  // Smith Family Transactions
  { id: 'tx1', userId: 'user1', familyId: 'fam1', transactionHeadId: 'head1', amount: 5000, date: getTxDate(25), mode: 'Bank', notes: 'Monthly Salary' },
  { id: 'tx2', userId: 'user2', familyId: 'fam1', transactionHeadId: 'head1', amount: 4500, date: getTxDate(24), mode: 'Bank' },
  { id: 'tx3', userId: 'user1', familyId: 'fam1', transactionHeadId: 'head4', amount: 1500, date: getTxDate(23), mode: 'Bank', notes: 'Monthly Rent' },
  { id: 'tx4', userId: 'user2', familyId: 'fam1', transactionHeadId: 'head3', amount: 350, date: getTxDate(20), mode: 'Cash', notes: 'Weekly groceries' },
  { id: 'tx5', userId: 'user1', familyId: 'fam1', transactionHeadId: 'head5', amount: 150, date: getTxDate(18), mode: 'Bank', notes: 'Electricity bill' },
  { id: 'tx6', userId: 'user2', familyId: 'fam1', transactionHeadId: 'head6', amount: 80, date: getTxDate(15), mode: 'Cash', notes: 'Gas for car' },
  { id: 'tx7', userId: 'user1', familyId: 'fam1', transactionHeadId: 'head7', amount: 120, date: getTxDate(12), mode: 'Bank', notes: 'Movie tickets' },
  { id: 'tx8', userId: 'user1', familyId: 'fam1', transactionHeadId: 'head8', amount: 1000, date: getTxDate(10), mode: 'Bank', notes: 'Invested in VTSAX' },
  { id: 'tx9', userId: 'user2', familyId: 'fam1', transactionHeadId: 'head3', amount: 200, date: getTxDate(5), mode: 'Cash' },
  { id: 'tx10', userId: 'user1', familyId: 'fam1', transactionHeadId: 'head7', amount: 75, date: getTxDate(2), mode: 'Cash', notes: 'Dinner out' },
  
  // Johnson Family Transactions
  { id: 'tx11', userId: 'user3', familyId: 'fam2', transactionHeadId: 'head1', amount: 6000, date: getTxDate(26), mode: 'Bank', notes: 'Monthly Salary' },
  { id: 'tx12', userId: 'user3', familyId: 'fam2', transactionHeadId: 'head4', amount: 2000, date: getTxDate(22), mode: 'Bank', notes: 'Mortgage' },
  { id: 'tx13', userId: 'user4', familyId: 'fam2', transactionHeadId: 'head3', amount: 450, date: getTxDate(19), mode: 'Bank' },
  { id: 'tx14', userId: 'user3', familyId: 'fam2', transactionHeadId: 'head9', amount: 500, date: getTxDate(14), mode: 'Bank', notes: 'Real estate fund' },
  { id: 'tx15', userId: 'user4', familyId: 'fam2', transactionHeadId: 'head5', amount: 250, date: getTxDate(3), mode: 'Bank', notes: 'Gas and water bills' },
];
