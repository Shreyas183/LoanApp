'use client';
// src/app/dashboard/disbursement/page.tsx
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Loan } from '@/types';

function formatCurrency(n: number) {
  return `₹${n.toLocaleString('en-IN')}`;
}

export default function DisbursementPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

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

  const handleDisburse = async (loanId: string) => {
    setProcessing(loanId);
    try {
      await api.patch(`/loans/${loanId}/disburse`);
      toast.success('Loan disbursed successfully!');
      fetchLoans();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Disbursement failed');
    } finally {
      setProcessing(null);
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
        <h1 className="text-2xl font-bold text-white">Disbursement Module</h1>
        <p className="text-slate-400 mt-1">Disburse sanctioned loans to borrowers</p>
      </div>

      <div className="card">
        {loans.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <p className="text-slate-400">No sanctioned loans pending disbursement</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="table-th">Borrower</th>
                  <th className="table-th">PAN</th>
                  <th className="table-th">Loan Amount</th>
                  <th className="table-th">Tenure</th>
                  <th className="table-th">Total Repayment</th>
                  <th className="table-th">Sanctioned On</th>
                  <th className="table-th">Action</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((loan) => {
                  const borrower = typeof loan.borrower === 'object' ? loan.borrower : null;
                  const isProcessing = processing === loan._id;
                  return (
                    <tr key={loan._id} className="border-b border-slate-800/50 hover:bg-slate-800/20 transition-colors">
                      <td className="table-td">
                        <div>
                          <p className="font-medium text-white">{borrower?.fullName || '—'}</p>
                          <p className="text-xs text-slate-500">{borrower?.email}</p>
                        </div>
                      </td>
                      <td className="table-td font-mono text-slate-300">{borrower?.panNumber || '—'}</td>
                      <td className="table-td font-bold text-white">{formatCurrency(loan.amount)}</td>
                      <td className="table-td">{loan.tenureDays} days</td>
                      <td className="table-td text-brand-400 font-semibold">
                        {formatCurrency(loan.totalRepayment)}
                      </td>
                      <td className="table-td text-slate-400">
                        {loan.sanctionedAt
                          ? new Date(loan.sanctionedAt).toLocaleDateString('en-IN')
                          : '—'}
                      </td>
                      <td className="table-td">
                        <button
                          onClick={() => handleDisburse(loan._id)}
                          disabled={isProcessing}
                          className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center gap-1.5"
                        >
                          {isProcessing ? (
                            <>
                              <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
                              Processing...
                            </>
                          ) : (
                            'Mark Disbursed'
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
