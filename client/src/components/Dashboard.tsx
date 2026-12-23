import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  useCategories,
  useMonthlySummary,
  usePaymentMethods,
  useTransactionMutations,
  useTransactions,
} from '../hooks/useLedger';
import type { TransactionDto, UpsertTransactionRequest, UserDto } from '../api/types';
import { TransactionModal } from './TransactionModal';

interface DashboardProps {
  user: UserDto;
  onLogout: () => void;
}

const krw = new Intl.NumberFormat('ko-KR');

function formatMoney(value: number): string {
  return `${krw.format(Math.round(value))}원`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function Dashboard({ user, onLogout }: DashboardProps) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionDto | null>(null);

  const { data: categories = [] } = useCategories();
  const { data: paymentMethods = [] } = usePaymentMethods();
  const { data: transactions = [], isLoading } = useTransactions(year, month);
  const { data: summary } = useMonthlySummary(year, month);
  const { create, update, remove } = useTransactionMutations();

  function moveMonth(delta: number) {
    const next = new Date(year, month - 1 + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth() + 1);
  }

  function handleSave(payload: UpsertTransactionRequest, id?: number) {
    if (id) {
      update.mutate(
        { id, payload },
        {
          onSuccess: () => {
            setModalOpen(false);
            setEditing(null);
          },
        }
      );
    } else {
      create.mutate(payload, {
        onSuccess: () => {
          setModalOpen(false);
        },
      });
    }
  }

  function handleDelete(tx: TransactionDto) {
    if (window.confirm(`"${tx.memo || tx.categoryName}" (${formatMoney(tx.amount)}) 내역을 삭제할까요?`)) {
      remove.mutate(tx.id);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900">My Ledger</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-600 hidden sm:inline">{user.displayName}</span>
            <button
              type="button"
              onClick={onLogout}
              title="로그아웃"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Month Switcher */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => moveMonth(-1)}
              className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h1 className="text-lg font-bold text-slate-900 min-w-[116px] text-center">
              {year}년 {month}월
            </h1>
            <button
              type="button"
              onClick={() => moveMonth(1)}
              className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            내역 추가
          </button>
        </div>

        {/* Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              총 수입
            </div>
            <p className="mt-1.5 text-xl font-bold text-emerald-600">
              {formatMoney(summary?.totalIncome ?? 0)}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <TrendingDown className="w-4 h-4 text-rose-500" />
              총 지출
            </div>
            <p className="mt-1.5 text-xl font-bold text-rose-600">
              {formatMoney(summary?.totalExpense ?? 0)}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Wallet className="w-4 h-4 text-indigo-500" />
              월 잔액
            </div>
            <p className="mt-1.5 text-xl font-bold text-slate-900">
              {formatMoney(summary?.balance ?? 0)}
            </p>
          </div>
        </section>

        {/* Expense Breakdown by Category */}
        {summary && summary.expenseByCategory.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="text-sm font-bold text-slate-900 mb-4">카테고리별 지출</h2>
            <div className="space-y-3">
              {summary.expenseByCategory.map((item) => (
                <div key={item.categoryId}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.categoryName}
                    </span>
                    <span className="text-slate-600">
                      <strong className="text-slate-900">{formatMoney(item.amount)}</strong>{' '}
                      <span className="text-xs text-slate-400">({item.percentage}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(item.percentage, 100)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Transaction List */}
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              거래 내역 ({transactions.length}건)
            </h2>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-sm text-slate-400">불러오는 중...</div>
          ) : transactions.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-slate-500">이번 달 등록된 내역이 없습니다.</p>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
                className="mt-3 text-sm font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                + 첫 내역 등록하기
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {transactions.map((tx) => (
                <li
                  key={tx.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: tx.categoryColor }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {tx.memo || tx.categoryName}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                          {tx.categoryName}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {formatDate(tx.occurredAt)} · {tx.paymentMethodName} · {tx.createdBy}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-sm font-bold ${
                        tx.type === 'Income' ? 'text-emerald-600' : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'Income' ? '+' : '-'}
                      {formatMoney(tx.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(tx);
                        setModalOpen(true);
                      }}
                      title="수정"
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(tx)}
                      title="삭제"
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <TransactionModal
        open={modalOpen}
        initial={editing}
        categories={categories}
        paymentMethods={paymentMethods}
        saving={create.isPending || update.isPending}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />
    </div>
  );
}
