import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format } from "date-fns"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateString: string) {
  // Using new Date() should be sufficient if the input is always a valid
  // date string (either from ISO or yyyy-MM-dd). The main risk is
  // timezone interpretation of yyyy-MM-dd, but format() will then use the
  // same local timezone for output, so it should be consistent.
  return format(new Date(dateString), 'dd/MM/yyyy');
}
