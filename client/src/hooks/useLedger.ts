import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import type { PaymentMethodType, TransactionType, UpsertTransactionRequest } from '../api/types';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: api.categories.list,
  });
}

export function usePaymentMethods() {
  return useQuery({
    queryKey: ['paymentMethods'],
    queryFn: api.paymentMethods.list,
  });
}

export function useTransactions(year: number, month: number) {
  return useQuery({
    queryKey: ['transactions', year, month],
    queryFn: () => api.transactions.list(year, month),
  });
}

export function useMonthlySummary(year: number, month: number) {
  return useQuery({
    queryKey: ['summary', year, month],
    queryFn: () => api.transactions.summary(year, month),
  });
}

export function useTransactionMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['transactions'] });
    void qc.invalidateQueries({ queryKey: ['summary'] });
  };

  const create = useMutation({
    mutationFn: (payload: UpsertTransactionRequest) => api.transactions.create(payload),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpsertTransactionRequest }) =>
      api.transactions.update(id, payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.transactions.remove(id),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

export function useCategoryMutations() {
  const qc = useQueryClient();
  const invalidate = () => void qc.invalidateQueries({ queryKey: ['categories'] });

  const create = useMutation({
    mutationFn: (payload: { name: string; type: TransactionType; color: string; icon: string }) =>
      api.categories.create(payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.categories.remove(id),
    onSuccess: invalidate,
  });

  return { create, remove };
}

export function usePaymentMethodMutations() {
  const qc = useQueryClient();
  const invalidate = () => void qc.invalidateQueries({ queryKey: ['paymentMethods'] });

  const create = useMutation({
    mutationFn: (payload: { name: string; type: PaymentMethodType }) =>
      api.paymentMethods.create(payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.paymentMethods.remove(id),
    onSuccess: invalidate,
  });

  return { create, remove };
}
