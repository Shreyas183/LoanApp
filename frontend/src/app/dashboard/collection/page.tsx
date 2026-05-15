'use client';
// src/app/dashboard/collection/page.tsx
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Loan, Payment } from '@/types';

interface PaymentForm {
  utrNumber: string;
  amount: number;
  paymentDate: string;
}

function formatCurrency(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

function ProgressBar({ paid, total }: { paid: number; total: number }) {
  const pct = Math.min((paid / total) * 100, 100);
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-slate-400 mb-1">
        <span>{formatCurrency(paid)} paid</span>
        <span>{Math.round(pct)}%</span>
      </div>
      <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-500 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function CollectionPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PaymentForm>({
    defaultValues: {
      paymentDate: new Date().toISOString().split('T')[0],
    },
  });

  const fetchLoans = async () => {
    try {
      const res = await api.get('/loans');
      const loanList: Loan[] = res.data.data.loans;
      setLoans(loanList);
      if (loanList.length > 0 && !selectedLoan) {
        await selectLoan(loanList[0]);
      }
    } catch {
      toast.error('Failed to fetch loans');
    } finally {
      setLoading(false);
    }
  };

  const selectLoan = async (loan: Loan) => {
    setSelectedLoan(loan);
    try {
      const res = await api.get(`/payments/${loan._id}`);
      setPayments(res.data.data.payments);
    } catch {
      setPayments([]);
    }
  };

  useEffect(() => { fetchLoans(); }, []); // eslint-disable-line

  const onSubmitPayment = async (data: PaymentForm) => {
    if (!selectedLoan) return;
    setSubmitting(true);
    try {
      await api.post('/payments', {
        loanId: selectedLoan._id,
        utrNumber: data.utrNumber,
        amount: parseFloat(String(data.amount)),
        paymentDate: data.paymentDate,
      });
      toast.success('Payment recorded successfully!');
      setShowModal(false);
      reset({ paymentDate: new Date().toISOString().split('T')[0] });
      // Refresh data
      await fetchLoans();
      // Re-select the same loan with updated data
      const res = await api.get('/loans');
      const updatedLoans: Loan[] = res.data.data.loans;
      const updated = updatedLoans.find((l) => l._id === selectedLoan._id);
      if (updated) await selectLoan(updated);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Payment failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Collection Module</h1>
        <p className="text-slate-400 mt-1">Record payments for disbursed loans</p>
      </div>

      {loans.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-slate-400">No disbursed loans pending collection</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Loan List */}
          <div className="xl:col-span-1 space-y-3">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider px-1">
              Disbursed Loans
            </h2>
            {loans.map((loan) => {
              const borrower = typeof loan.borrower === 'object' ? loan.borrower : null;
              const isSelected = selectedLoan?._id === loan._id;
              return (
                <button
                  key={loan._id}
                  onClick={() => selectLoan(loan)}
                  className={`w-full text-left card p-4 transition-all duration-200 ${
                    isSelected
                      ? 'border-brand-600 ring-1 ring-brand-600/50'
                      : 'hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <p className="font-semibold text-white text-sm">
                      {borrower?.fullName || borrower?.email || '—'}
                    </p>
                    <span
                      className={`badge border text-xs ${
                        loan.status === 'CLOSED'
                          ? 'bg-emerald-900/40 text-emerald-300 border-emerald-800'
                          : 'bg-purple-900/40 text-purple-300 border-purple-800'
                      }`}
                    >
                      {loan.status}
                    </span>
                  </div>
                  <p className="text-brand-400 font-bold">{formatCurrency(loan.amount)}</p>
                  <div className="mt-2">
                    <ProgressBar paid={loan.totalPaid} total={loan.totalRepayment} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Loan Detail + Payments */}
          <div className="xl:col-span-2 space-y-6">
            {selectedLoan && (
              <>
                {/* Loan Summary */}
                <div className="card p-6 fade-in">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-lg font-bold text-white">Loan Summary</h2>
                    {selectedLoan.status === 'DISBURSED' && (
                      <button
                        onClick={() => setShowModal(true)}
                        className="btn-primary py-2 px-4 text-sm"
                      >
                        + Record Payment
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4">
                    {[
                      { label: 'Loan Amount', value: formatCurrency(selectedLoan.amount) },
                      { label: 'Total Repayment', value: formatCurrency(selectedLoan.totalRepayment) },
                      { label: 'Interest', value: formatCurrency(selectedLoan.simpleInterest) },
                      { label: 'Total Paid', value: formatCurrency(selectedLoan.totalPaid), green: true },
                      {
                        label: 'Outstanding',
                        value: formatCurrency(selectedLoan.outstandingBalance),
                        amber: true,
                      },
                      { label: 'Tenure', value: `${selectedLoan.tenureDays} days` },
                    ].map(({ label, value, green, amber }) => (
                      <div key={label} className="bg-slate-800/50 rounded-xl p-3">
                        <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">{label}</p>
                        <p
                          className={`font-bold text-base ${
                            green ? 'text-emerald-400' : amber ? 'text-amber-400' : 'text-white'
                          }`}
                        >
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <ProgressBar
                    paid={selectedLoan.totalPaid}
                    total={selectedLoan.totalRepayment}
                  />
                </div>

                {/* Payments Table */}
                <div className="card fade-in">
                  <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center">
                    <h3 className="font-bold text-white">Payment History</h3>
                    <span className="text-xs text-slate-500">{payments.length} payments</span>
                  </div>
                  {payments.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-sm">
                      No payments recorded yet
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-slate-800">
                            <th className="table-th">UTR Number</th>
                            <th className="table-th">Amount</th>
                            <th className="table-th">Payment Date</th>
                            <th className="table-th">Recorded By</th>
                          </tr>
                        </thead>
                        <tbody>
                          {payments.map((pay) => (
                            <tr
                              key={pay._id}
                              className="border-b border-slate-800/50 hover:bg-slate-800/20 transition-colors"
                            >
                              <td className="table-td font-mono text-brand-400 text-xs">
                                {pay.utrNumber}
                              </td>
                              <td className="table-td font-semibold text-white">
                                {formatCurrency(pay.amount)}
                              </td>
                              <td className="table-td text-slate-400">
                                {new Date(pay.paymentDate).toLocaleDateString('en-IN')}
                              </td>
                              <td className="table-td text-slate-500 text-xs">
                                {typeof pay.recordedBy === 'object'
                                  ? pay.recordedBy.email
                                  : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {showModal && selectedLoan && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md p-6 fade-in">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-bold text-white">Record Payment</h3>
              <button
                onClick={() => { setShowModal(false); reset(); }}
                className="text-slate-500 hover:text-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mb-5 p-3 bg-slate-800/50 rounded-xl text-sm">
              <p className="text-slate-400">
                Outstanding balance:{' '}
                <span className="text-amber-400 font-bold">
                  {formatCurrency(selectedLoan.outstandingBalance)}
                </span>
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmitPayment)} className="space-y-4">
              <div>
                <label className="label">UTR Number *</label>
                <input
                  {...register('utrNumber', {
                    required: 'UTR number is required',
                    minLength: { value: 4, message: 'Enter a valid UTR number' },
                  })}
                  className="input-field font-mono uppercase"
                  placeholder="UTR123456789"
                  style={{ textTransform: 'uppercase' }}
                />
                {errors.utrNumber && (
                  <p className="error-text">{errors.utrNumber.message}</p>
                )}
              </div>

              <div>
                <label className="label">Amount (₹) *</label>
                <input
                  {...register('amount', {
                    required: 'Amount is required',
                    min: { value: 1, message: 'Amount must be greater than 0' },
                    max: {
                      value: selectedLoan.outstandingBalance,
                      message: `Cannot exceed outstanding balance of ${formatCurrency(selectedLoan.outstandingBalance)}`,
                    },
                  })}
                  type="number"
                  step="0.01"
                  className="input-field"
                  placeholder="Enter amount"
                />
                {errors.amount && (
                  <p className="error-text">{errors.amount.message}</p>
                )}
              </div>

              <div>
                <label className="label">Payment Date *</label>
                <input
                  {...register('paymentDate', { required: 'Payment date is required' })}
                  type="date"
                  className="input-field"
                  max={new Date().toISOString().split('T')[0]}
                />
                {errors.paymentDate && (
                  <p className="error-text">{errors.paymentDate.message}</p>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); reset(); }}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Recording...
                    </>
                  ) : (
                    'Record Payment'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
