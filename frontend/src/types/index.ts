// src/types/index.ts

export type UserRole =
  | 'ADMIN'
  | 'SALES'
  | 'SANCTION'
  | 'DISBURSEMENT'
  | 'COLLECTION'
  | 'BORROWER';

export type LoanStatus =
  | 'APPLIED'
  | 'SANCTIONED'
  | 'DISBURSED'
  | 'CLOSED'
  | 'REJECTED';

export type BreStatus = 'PENDING' | 'PASSED' | 'FAILED';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  fullName?: string;
  panNumber?: string;
  dateOfBirth?: string;
  monthlySalary?: number;
  employmentMode?: string;
  salarySlipPath?: string;
  breStatus?: BreStatus;
  breFailReason?: string;
  createdAt?: string;
}

export interface Loan {
  _id: string;
  borrower: User | string;
  amount: number;
  tenureDays: number;
  interestRate: number;
  simpleInterest: number;
  totalRepayment: number;
  status: LoanStatus;
  rejectionReason?: string;
  sanctionedBy?: User | string;
  sanctionedAt?: string;
  disbursedBy?: User | string;
  disbursedAt?: string;
  totalPaid: number;
  outstandingBalance: number;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  _id: string;
  loan: string;
  borrower: string;
  utrNumber: string;
  amount: number;
  paymentDate: string;
  recordedBy: User | string;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
