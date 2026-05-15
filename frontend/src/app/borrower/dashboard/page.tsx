'use client';
// src/app/borrower/dashboard/page.tsx
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import { Loan, Payment } from '@/types';
import Link from 'next/link';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

function LoanStatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    APPLIED: 'bg-blue-900/40 text-blue-300 border-blue-800',
    SANCTIONED: 'bg-amber-900/40 text-amber-300 border-amber-800',
    DISBURSED: 'bg-purple-900/40 text-purple-300 border-purple-800',
    CLOSED: 'bg-emerald-900/40 text-emerald-300 border-emerald-800',
    REJECTED: 'bg-red-900/40 text-red-300 border-red-800',
  };
  return (
    <span className={`badge border ${variants[status] || 'bg-slate-800 text-slate-300'}`}>
      {status}
    </span>
  );
}

export default function BorrowerDashboard() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/auth/login');
    if (!isLoading && user?.role !== 'BORROWER') router.push('/dashboard');
  }, [isLoading, isAuthenticated, user, router]);

  useEffect(() => {
    const fetchLoans = async () => {
      try {
        const res = await api.get('/loans');
        const loanList: Loan[] = res.data.data.loans;
        setLoans(loanList);
        if (loanList.length > 0) {
          setSelectedLoan(loanList[0]);
          // Fetch payments for first loan
          const payRes = await api.get(`/payments/${loanList[0]._id}`);
          setPayments(payRes.data.data.payments);
        }
      } catch {
        // No loans yet
      } finally {
        setFetching(false);
      }
    };
    if (isAuthenticated) fetchLoans();
  }, [isAuthenticated]);

  if (isLoading || fetching) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const handleSelectLoan = async (loan: Loan) => {
    setSelectedLoan(loan);
    try {
      const res = await api.get(`/payments/${loan._id}`);
      setPayments(res.data.data.payments);
    } catch {
      setPayments([]);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Navbar */}
      <nav className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <span className="font-bold text-white">LoanFlow</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-slate-400 text-sm">{user?.email}</span>
          <button onClick={logout} className="text-slate-400 hover:text-white text-sm transition-colors">
            Sign out
          </button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">
            Welcome back, {user?.fullName || user?.email?.split('@')[0]} 👋
          </h1>
          <p className="text-slate-400 mt-1">Track your loan applications and payments</p>
        </div>

        {/* No loans state */}
        {loans.length === 0 && (
          <div className="card p-12 text-center fade-in">
            <div className="w-16 h-16 bg-brand-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-white mb-2">No loan applications yet</h2>
            <p className="text-slate-400 mb-6">Apply for a loan to get started</p>
            <Link href="/borrower/apply" className="btn-primary inline-block">
              Apply for a Loan
            </Link>
          </div>
        )}

        {/* Loan Cards */}
        {loans.length > 0 && (
          <div className="space-y-6">
            {/* Loan selector */}
            {loans.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {loans.map((loan) => (
                  <button
                    key={loan._id}
                    onClick={() => handleSelectLoan(loan)}
                    className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      selectedLoan?._id === loan._id
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    {formatCurrency(loan.amount)} — {loan.status}
                  </button>
                ))}
              </div>
            )}

            {selectedLoan && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 fade-in">
                {/* Loan Details */}
                <div className="lg:col-span-2 card p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold text-white">Loan Details</h2>
                    <LoanStatusBadge status={selectedLoan.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { label: 'Loan Amount', value: formatCurrency(selectedLoan.amount) },
                      { label: 'Tenure', value: `${selectedLoan.tenureDays} days` },
                      { label: 'Interest Rate', value: `${selectedLoan.interestRate}% p.a.` },
                      { label: 'Simple Interest', value: formatCurrency(selectedLoan.simpleInterest) },
                      { label: 'Total Repayment', value: formatCurrency(selectedLoan.totalRepayment), highlight: true },
                      { label: 'Total Paid', value: formatCurrency(selectedLoan.totalPaid), highlight: true },
                    ].map(({ label, value, highlight }) => (
                      <div key={label} className="bg-slate-800/50 rounded-xl p-4">
                        <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">{label}</p>
                        <p className={`text-lg font-bold ${highlight ? 'text-brand-400' : 'text-white'}`}>
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {selectedLoan.status === 'REJECTED' && selectedLoan.rejectionReason && (
                    <div className="mt-4 p-4 bg-red-900/20 border border-red-800 rounded-xl">
                      <p className="text-sm text-red-400">
                        <strong>Rejection Reason:</strong> {selectedLoan.rejectionReason}
                      </p>
                    </div>
                  )}

                  {selectedLoan.status === 'DISBURSED' && (
                    <div className="mt-4">
                      <div className="flex justify-between text-sm text-slate-400 mb-2">
                        <span>Repayment Progress</span>
                        <span>{Math.round((selectedLoan.totalPaid / selectedLoan.totalRepayment) * 100)}%</span>
                      </div>
                      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min((selectedLoan.totalPaid / selectedLoan.totalRepayment) * 100, 100)}%` }}
                        />
                      </div>
                      <p className="text-sm text-slate-400 mt-2">
                        Outstanding: <span className="text-amber-400 font-semibold">{formatCurrency(selectedLoan.outstandingBalance)}</span>
                      </p>
                    </div>
                  )}
                </div>

                {/* Status Timeline */}
                <div className="card p-6">
                  <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Status Timeline</h3>
                  <div className="space-y-4">
                    {['APPLIED', 'SANCTIONED', 'DISBURSED', 'CLOSED'].map((s, i) => {
                      const statuses = ['APPLIED', 'SANCTIONED', 'DISBURSED', 'CLOSED', 'REJECTED'];
                      const currentIdx = statuses.indexOf(selectedLoan.status);
                      const stepIdx = statuses.indexOf(s);
                      const isRejected = selectedLoan.status === 'REJECTED' && s === 'SANCTIONED';
                      const isDone = stepIdx <= currentIdx && selectedLoan.status !== 'REJECTED';
                      const isCurrent = s === selectedLoan.status;

                      return (
                        <div key={s} className="flex items-start gap-3">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                            isDone ? 'bg-brand-600' : isRejected ? 'bg-red-600' : 'bg-slate-800'
                          }`}>
                            {isDone && (
                              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                          <div>
                            <p className={`text-sm font-medium ${isCurrent ? 'text-brand-400' : isDone ? 'text-white' : 'text-slate-500'}`}>
                              {s}
                            </p>
                            {isCurrent && <p className="text-xs text-slate-500">Current status</p>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Payment History */}
            {payments.length > 0 && (
              <div className="card fade-in">
                <div className="px-6 py-4 border-b border-slate-800">
                  <h3 className="text-lg font-bold text-white">Payment History</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-800">
                        <th className="table-th">UTR Number</th>
                        <th className="table-th">Amount</th>
                        <th className="table-th">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((pay) => (
                        <tr key={pay._id} className="border-b border-slate-800/50 hover:bg-slate-800/20 transition-colors">
                          <td className="table-td font-mono text-brand-400">{pay.utrNumber}</td>
                          <td className="table-td font-semibold">{formatCurrency(pay.amount)}</td>
                          <td className="table-td">{new Date(pay.paymentDate).toLocaleDateString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
