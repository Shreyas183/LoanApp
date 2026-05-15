'use client';
// src/app/dashboard/page.tsx
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Loan } from '@/types';

function StatCard({ title, value, color }: { title: string; value: number; color: string }) {
  return (
    <div className="card p-6">
      <p className="text-sm text-slate-400 font-medium">{title}</p>
      <p className={`text-3xl font-bold mt-2 ${color}`}>{value}</p>
    </div>
  );
}

export default function DashboardOverview() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/loans').then((res) => {
      setLoans(res.data.data.loans);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const stats = {
    total: loans.length,
    applied: loans.filter((l) => l.status === 'APPLIED').length,
    sanctioned: loans.filter((l) => l.status === 'SANCTIONED').length,
    disbursed: loans.filter((l) => l.status === 'DISBURSED').length,
    closed: loans.filter((l) => l.status === 'CLOSED').length,
    rejected: loans.filter((l) => l.status === 'REJECTED').length,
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
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Operations Dashboard</h1>
        <p className="text-slate-400 mt-1">Overview of all loan activities</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <StatCard title="Total Loans" value={stats.total} color="text-white" />
        <StatCard title="Applied" value={stats.applied} color="text-blue-400" />
        <StatCard title="Sanctioned" value={stats.sanctioned} color="text-amber-400" />
        <StatCard title="Disbursed" value={stats.disbursed} color="text-purple-400" />
        <StatCard title="Closed" value={stats.closed} color="text-emerald-400" />
        <StatCard title="Rejected" value={stats.rejected} color="text-red-400" />
      </div>

      {/* Recent Loans */}
      <div className="card">
        <div className="px-6 py-4 border-b border-slate-800">
          <h2 className="text-lg font-bold text-white">Recent Loan Applications</h2>
        </div>
        {loans.length === 0 ? (
          <div className="p-8 text-center text-slate-400">No loans yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="table-th">Borrower</th>
                  <th className="table-th">Amount</th>
                  <th className="table-th">Tenure</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Applied</th>
                </tr>
              </thead>
              <tbody>
                {loans.slice(0, 10).map((loan) => {
                  const borrower = typeof loan.borrower === 'object' ? loan.borrower : null;
                  const statusColors: Record<string, string> = {
                    APPLIED: 'bg-blue-900/40 text-blue-300 border-blue-800',
                    SANCTIONED: 'bg-amber-900/40 text-amber-300 border-amber-800',
                    DISBURSED: 'bg-purple-900/40 text-purple-300 border-purple-800',
                    CLOSED: 'bg-emerald-900/40 text-emerald-300 border-emerald-800',
                    REJECTED: 'bg-red-900/40 text-red-300 border-red-800',
                  };
                  return (
                    <tr key={loan._id} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                      <td className="table-td">
                        <div>
                          <p className="font-medium text-white">{borrower?.fullName || 'N/A'}</p>
                          <p className="text-xs text-slate-500">{borrower?.email}</p>
                        </div>
                      </td>
                      <td className="table-td font-semibold">
                        ₹{loan.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="table-td">{loan.tenureDays}d</td>
                      <td className="table-td">
                        <span className={`badge border ${statusColors[loan.status]}`}>{loan.status}</span>
                      </td>
                      <td className="table-td text-slate-400">
                        {new Date(loan.createdAt).toLocaleDateString('en-IN')}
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
