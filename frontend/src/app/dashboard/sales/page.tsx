'use client';
// src/app/dashboard/sales/page.tsx
import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { User } from '@/types';

export default function SalesPage() {
  const [allBorrowers, setAllBorrowers] = useState<User[]>([]);
  const [noBorrowers, setNoBorrowers] = useState<User[]>([]);
  const [tab, setTab] = useState<'all' | 'no-app'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [all, noApp] = await Promise.all([
          api.get('/users/borrowers'),
          api.get('/users/borrowers?filter=no-application'),
        ]);
        setAllBorrowers(all.data.data.borrowers);
        setNoBorrowers(noApp.data.data.borrowers);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const displayed = tab === 'all' ? allBorrowers : noBorrowers;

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
        <h1 className="text-2xl font-bold text-white">Sales Module</h1>
        <p className="text-slate-400 mt-1">Manage and track registered borrowers</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="card p-5">
          <p className="text-sm text-slate-400">Total Registered Borrowers</p>
          <p className="text-3xl font-bold text-white mt-1">{allBorrowers.length}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-400">Haven&apos;t Applied Yet</p>
          <p className="text-3xl font-bold text-amber-400 mt-1">{noBorrowers.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'all' ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
          }`}
        >
          All Borrowers ({allBorrowers.length})
        </button>
        <button
          onClick={() => setTab('no-app')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            tab === 'no-app' ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
          }`}
        >
          No Application ({noBorrowers.length})
        </button>
      </div>

      {/* Table */}
      <div className="card fade-in">
        {displayed.length === 0 ? (
          <div className="p-8 text-center text-slate-400">No borrowers found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="table-th">Name</th>
                  <th className="table-th">Email</th>
                  <th className="table-th">PAN</th>
                  <th className="table-th">Employment</th>
                  <th className="table-th">Salary</th>
                  <th className="table-th">BRE Status</th>
                  <th className="table-th">Registered</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((b) => (
                  <tr key={b.id} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                    <td className="table-td font-medium text-white">{b.fullName || '—'}</td>
                    <td className="table-td text-slate-400">{b.email}</td>
                    <td className="table-td font-mono text-slate-300">{b.panNumber || '—'}</td>
                    <td className="table-td">{b.employmentMode || '—'}</td>
                    <td className="table-td">
                      {b.monthlySalary ? `₹${b.monthlySalary.toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="table-td">
                      {b.breStatus ? (
                        <span className={`badge border ${
                          b.breStatus === 'PASSED'
                            ? 'bg-emerald-900/40 text-emerald-300 border-emerald-800'
                            : b.breStatus === 'FAILED'
                            ? 'bg-red-900/40 text-red-300 border-red-800'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}>
                          {b.breStatus}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="table-td text-slate-400">
                      {b.createdAt ? new Date(b.createdAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
