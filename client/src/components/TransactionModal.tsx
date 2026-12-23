import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  CategoryDto,
  PaymentMethodDto,
  TransactionDto,
  TransactionType,
  UpsertTransactionRequest,
} from '../api/types';

interface TransactionModalProps {
  open: boolean;
  initial?: TransactionDto | null;
  categories: CategoryDto[];
  paymentMethods: PaymentMethodDto[];
  saving: boolean;
  onClose: () => void;
  onSave: (payload: UpsertTransactionRequest, id?: number) => void;
}

function toDateInputValue(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function TransactionModal({
  open,
  initial,
  categories,
  paymentMethods,
  saving,
  onClose,
  onSave,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>('Expense');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => toDateInputValue(new Date()));
  const [categoryId, setCategoryId] = useState<number>(0);
  const [paymentMethodId, setPaymentMethodId] = useState<number>(0);
  const [memo, setMemo] = useState('');

  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setType(initial.type);
      setAmount(String(initial.amount));
      setDate(toDateInputValue(initial.occurredAt));
      setCategoryId(initial.categoryId);
      setPaymentMethodId(initial.paymentMethodId);
      setMemo(initial.memo);
    } else {
      setType('Expense');
      setAmount('');
      setDate(toDateInputValue(new Date()));
      const defaultCat = categories.find((c) => c.type === 'Expense');
      setCategoryId(defaultCat?.id ?? 0);
      setPaymentMethodId(paymentMethods[0]?.id ?? 0);
      setMemo('');
    }
  }, [open, initial, categories, paymentMethods]);

  useEffect(() => {
    if (!open) return;
    if (!filteredCategories.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCategories[0]?.id ?? 0);
    }
  }, [type, filteredCategories, categoryId, open]);

  if (!open) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount.replace(/,/g, ''));
    if (!numericAmount || numericAmount <= 0 || !categoryId || !paymentMethodId) return;

    onSave(
      {
        amount: numericAmount,
        occurredAt: `${date}T12:00:00`,
        type,
        memo,
        categoryId,
        paymentMethodId,
      },
      initial?.id
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-xl p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            {initial ? '내역 수정' : '새 내역 추가'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setType('Expense')}
              className={`py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                type === 'Expense'
                  ? 'bg-white text-rose-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              지출
            </button>
            <button
              type="button"
              onClick={() => setType('Income')}
              className={`py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                type === 'Income'
                  ? 'bg-white text-emerald-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              수입
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">금액 (원)</label>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              step="any"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="15000"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-lg font-semibold focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">날짜</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">결제수단</label>
              <select
                value={paymentMethodId}
                onChange={(e) => setPaymentMethodId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
              >
                {paymentMethods.map((pm) => (
                  <option key={pm.id} value={pm.id}>
                    {pm.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">카테고리</label>
            <div className="flex flex-wrap gap-2">
              {filteredCategories.map((cat) => {
                const active = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">메모</label>
            <input
              type="text"
              maxLength={200}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="예: 점심 김치찌개"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition cursor-pointer"
          >
            {saving ? '저장 중...' : initial ? '수정 완료' : '저장하기'}
          </button>
        </form>
      </div>
    </div>
  );
}
