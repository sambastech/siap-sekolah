export type Book = {
  id: string;
  code: string;
  title: string;
  author: string | null;
  publisher: string | null;
  publishYear: number | null;
  isbn: string | null;
  category: string | null;
  shelf: string | null;
  copies: number;
  isActive: boolean;
  borrowed: number;
  available: number;
};

export type LoanStatus = 'BORROWED' | 'RETURNED' | 'LOST';

export type Loan = {
  id: string;
  number: string;
  book: { id: string; code: string; title: string };
  borrowerType: 'STUDENT' | 'TEACHER';
  borrower: { id: string; name: string; identifier: string | null };
  borrowedAt: string;
  dueDate: string;
  returnedAt: string | null;
  status: LoanStatus;
  isOverdue: boolean;
  lateDays: number;
  fine: string;
  note: string | null;
};

export type Borrower = {
  id: string;
  type: 'STUDENT' | 'TEACHER';
  name: string;
  nis: string | null;
  classroomName: string | null;
  activeLoans: number;
};

export type LibraryDashboard = {
  today: string;
  books: number;
  copies: number;
  borrowed: number;
  overdue: number;
  borrowedToday: number;
  returnedToday: number;
  finesThisMonth: string;
  overdueLoans: Loan[];
};

export type LibraryConfig = {
  loanDays: number;
  maxActiveLoans: number;
  finePerDay: string;
  numberFormat: string;
};
