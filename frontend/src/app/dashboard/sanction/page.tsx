'use client';
// src/app/dashboard/sanction/page.tsx
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Loan } from '@/types';

interface SanctionForm {
  rejectionReason: string;
}

function formatCurrency(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

export default function SanctionPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [processing, setProcessing] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<SanctionForm>();

  const fetchLoans = async () => {
    try {
      const res = await api.get('/loans');
      setLoans(res.data.data.loans);
    } catch {
      toast.error('Failed to fetch loans');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLoans(); }, []);

  const handleApprove = async (loan: Loan) => {
    setProcessing(true);
    try {
      await api.patch(`/loans/${loan._id}/sanction`, { action: 'approve' });
      toast.success('Loan sanctioned successfully!');
      fetchLoans();
      setSelectedLoan(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Action failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (data: SanctionForm) => {
    if (!selectedLoan) return;
    setProcessing(true);
    try {
      await api.patch(`/loans/${selectedLoan._id}/sanction`, {
        action: 'reject',
        rejectionReason: data.rejectionReason,
      });
      toast.success('Loan rejected');
      setShowRejectModal(false);
      setSelectedLoan(null);
      reset();
      fetchLoans();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Action failed');
    } finally {
      setProcessing(false);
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
        <h1 className="text-2xl font-bold text-white">Sanction Module</h1>
        <p className="text-slate-400 mt-1">Review and approve/reject loan applications</p>
      </div>

      <div className="card">
        {loans.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-slate-400">No loans pending sanction</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="table-th">Borrower</th>
                  <th className="table-th">PAN</th>
                  <th className="table-th">Amount</th>
                  <th className="table-th">Tenure</th>
                  <th className="table-th">Repayment</th>
                  <th className="table-th">Employment</th>
                  <th className="table-th">Applied</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((loan) => {
                  const borrower = typeof loan.borrower === 'object' ? loan.borrower : null;
                  return (
                    <tr key={loan._id} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                      <td className="table-td">
                        <div>
                          <p className="font-medium text-white">{borrower?.fullName || '—'}</p>
                          <p className="text-xs text-slate-500">{borrower?.email}</p>
                        </div>
                      </td>
                      <td className="table-td font-mono text-slate-300">{borrower?.panNumber || '—'}</td>
                      <td className="table-td font-semibold text-white">{formatCurrency(loan.amount)}</td>
                      <td className="table-td">{loan.tenureDays}d</td>
                      <td className="table-td text-brand-400 font-semibold">{formatCurrency(loan.totalRepayment)}</td>
                      <td className="table-td">{borrower?.employmentMode || '—'}</td>
                      <td className="table-td text-slate-400">
                        {new Date(loan.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="table-td">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApprove(loan)}
                            disabled={processing}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs rounded-lg font-medium transition-colors disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => { setSelectedLoan(loan); setShowRejectModal(true); }}
                            disabled={processing}
                            className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs rounded-lg font-medium transition-colors disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && selectedLoan && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md p-6 fade-in">
            <h3 className="text-lg font-bold text-white mb-4">Reject Loan Application</h3>
            <p className="text-slate-400 text-sm mb-4">
              You are rejecting a loan of {formatCurrency(selectedLoan.amount)} for{' '}
              {typeof selectedLoan.borrower === 'object' ? selectedLoan.borrower.fullName : 'borrower'}.
            </p>
            <form onSubmit={handleSubmit(handleReject)}>
              <div className="mb-4">
                <label className="label">Rejection Reason *</label>
                <textarea
                  {...register('rejectionReason', { required: 'Rejection reason is required' })}
                  rows={3}
                  className="input-field resize-none"
                  placeholder="Enter reason for rejection..."
                />
                {errors.rejectionReason && (
                  <p className="error-text">{errors.rejectionReason.message}</p>
                )}
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setShowRejectModal(false); reset(); }}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button type="submit" disabled={processing} className="btn-danger flex-1">
                  {processing ? 'Rejecting...' : 'Confirm Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
