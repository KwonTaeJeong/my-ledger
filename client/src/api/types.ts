export type TransactionType = 'Expense' | 'Income';
export type PaymentMethodType = 'Card' | 'DebitCard' | 'Cash' | 'BankTransfer';

export interface UserDto {
  id: number;
  username: string;
  displayName: string;
}

export interface AuthResponse {
  token: string;
  user: UserDto;
}

export interface AuthStatusResponse {
  hasUsers: boolean;
  allowRegistration: boolean;
}

export interface CategoryDto {
  id: number;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
  sortOrder: number;
}

export interface PaymentMethodDto {
  id: number;
  name: string;
  type: PaymentMethodType;
  sortOrder: number;
}

export interface TransactionDto {
  id: number;
  amount: number;
  occurredAt: string;
  type: TransactionType;
  memo: string;
  categoryId: number;
  categoryName: string;
  categoryColor: string;
  paymentMethodId: number;
  paymentMethodName: string;
  createdBy: string;
}

export interface UpsertTransactionRequest {
  amount: number;
  occurredAt: string;
  type: TransactionType;
  memo: string;
  categoryId: number;
  paymentMethodId: number;
}

export interface CategoryBreakdownDto {
  categoryId: number;
  categoryName: string;
  color: string;
  amount: number;
  percentage: number;
}

export interface MonthlySummaryDto {
  year: number;
  month: number;
  totalIncome: number;
  totalExpense: number;
  balance: number;
  transactionCount: number;
  expenseByCategory: CategoryBreakdownDto[];
}
