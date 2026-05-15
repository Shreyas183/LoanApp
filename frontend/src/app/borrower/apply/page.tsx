'use client';
// src/app/borrower/apply/page.tsx
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';

type Step = 1 | 2 | 3 | 4;

interface PersonalDetailsForm {
  fullName: string;
  panNumber: string;
  dateOfBirth: string;
  monthlySalary: number;
  employmentMode: string;
}

const INTEREST_RATE = 12;

function calculateSI(principal: number, tenure: number) {
  const si = (principal * INTEREST_RATE * tenure) / (365 * 100);
  return {
    simpleInterest: Math.round(si * 100) / 100,
    totalRepayment: Math.round((principal + si) * 100) / 100,
  };
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function ApplyPage() {
  const { user, isAuthenticated, isLoading, refreshUser } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [submitting, setSubmitting] = useState(false);
  const [breResult, setBreResult] = useState<{ status: string; reason?: string } | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [loanAmount, setLoanAmount] = useState(100000);
  const [tenureDays, setTenureDays] = useState(180);

  const { register, handleSubmit, formState: { errors } } = useForm<PersonalDetailsForm>();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/auth/login');
    if (!isLoading && user?.role !== 'BORROWER') router.push('/dashboard');
    // If BRE passed already, skip to step 3
    if (user?.breStatus === 'PASSED' && !user?.salarySlipPath) setStep(3);
    if (user?.breStatus === 'PASSED' && user?.salarySlipPath) setStep(4);
  }, [isLoading, isAuthenticated, user, router]);

  const { simpleInterest, totalRepayment } = calculateSI(loanAmount, tenureDays);

  // Step 1: Personal Details + BRE
  const submitPersonalDetails = async (data: PersonalDetailsForm) => {
    setSubmitting(true);
    try {
      const res = await api.post('/borrower/personal-details', {
        ...data,
        monthlySalary: parseFloat(String(data.monthlySalary)),
      });
      const { breStatus, breFailReason } = res.data.data;
      setBreResult({ status: breStatus, reason: breFailReason });
      if (breStatus === 'PASSED') {
        toast.success('BRE check passed! You are eligible.');
        await refreshUser();
        setStep(3);
      } else {
        toast.error('BRE check failed: ' + breFailReason);
        setStep(2);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to submit details');
    } finally {
      setSubmitting(false);
    }
  };

  // Step 3: Upload Salary Slip
  const uploadFile = async () => {
    if (!uploadedFile) {
      toast.error('Please select a file first');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('salarySlip', uploadedFile);
      await api.post('/borrower/upload-salary-slip', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Salary slip uploaded successfully!');
      await refreshUser();
      setStep(4);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Upload failed');
    } finally {
      setSubmitting(false);
    }
  };

  // Step 4: Apply for loan
  const applyLoan = async () => {
    setSubmitting(true);
    try {
      await api.post('/loans/apply', {
        amount: loanAmount,
        tenureDays,
      });
      toast.success('Loan application submitted successfully!');
      router.push('/borrower/dashboard');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Application failed');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, label: 'Personal Details' },
    { num: 2, label: 'BRE Result' },
    { num: 3, label: 'Documents' },
    { num: 4, label: 'Loan Config' },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="auth-bg min-h-screen py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white">Loan Application</h1>
          <p className="text-slate-400 text-sm mt-1">Complete all steps to apply</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-between mb-8 relative">
          <div className="absolute top-4 left-0 right-0 h-px bg-slate-800" />
          {steps.map((s) => (
            <div key={s.num} className="flex flex-col items-center relative z-10 flex-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                  step > s.num
                    ? 'bg-brand-600 text-white'
                    : step === s.num
                    ? 'bg-brand-600 text-white ring-4 ring-brand-600/20'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                {step > s.num ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  s.num
                )}
              </div>
              <p className={`text-xs mt-2 font-medium ${step === s.num ? 'text-brand-400' : 'text-slate-500'}`}>
                {s.label}
              </p>
            </div>
          ))}
        </div>

        {/* Step 1: Personal Details */}
        {step === 1 && (
          <div className="card p-8 fade-in">
            <h2 className="text-xl font-bold text-white mb-6">Personal Information</h2>
            <form onSubmit={handleSubmit(submitPersonalDetails)} className="space-y-5">
              <div>
                <label className="label">Full Name</label>
                <input
                  {...register('fullName', { required: 'Full name is required' })}
                  className="input-field"
                  placeholder="John Doe"
                />
                {errors.fullName && <p className="error-text">{errors.fullName.message}</p>}
              </div>

              <div>
                <label className="label">PAN Number</label>
                <input
                  {...register('panNumber', {
                    required: 'PAN is required',
                    pattern: {
                      value: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
                      message: 'Invalid PAN format (e.g., ABCDE1234F)',
                    },
                  })}
                  className="input-field font-mono uppercase"
                  placeholder="ABCDE1234F"
                  maxLength={10}
                  style={{ textTransform: 'uppercase' }}
                />
                {errors.panNumber && <p className="error-text">{errors.panNumber.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Date of Birth</label>
                  <input
                    {...register('dateOfBirth', { required: 'Date of birth is required' })}
                    type="date"
                    className="input-field"
                    max={new Date().toISOString().split('T')[0]}
                  />
                  {errors.dateOfBirth && <p className="error-text">{errors.dateOfBirth.message}</p>}
                </div>

                <div>
                  <label className="label">Monthly Salary (₹)</label>
                  <input
                    {...register('monthlySalary', {
                      required: 'Salary is required',
                      min: { value: 1, message: 'Enter valid salary' },
                    })}
                    type="number"
                    className="input-field"
                    placeholder="50000"
                  />
                  {errors.monthlySalary && <p className="error-text">{errors.monthlySalary.message}</p>}
                </div>
              </div>

              <div>
                <label className="label">Employment Mode</label>
                <select
                  {...register('employmentMode', { required: 'Employment mode is required' })}
                  className="input-field"
                >
                  <option value="">Select employment mode</option>
                  <option value="Salaried">Salaried</option>
                  <option value="Self-Employed">Self-Employed</option>
                  <option value="Unemployed">Unemployed</option>
                </select>
                {errors.employmentMode && <p className="error-text">{errors.employmentMode.message}</p>}
              </div>

              {/* BRE Rules Info */}
              <div className="bg-brand-950/30 border border-brand-900/50 rounded-xl p-4 text-sm">
                <p className="text-brand-300 font-semibold mb-2">Eligibility Criteria:</p>
                <ul className="text-slate-400 space-y-1 list-disc list-inside">
                  <li>Age between 23 and 50 years</li>
                  <li>Monthly salary ≥ ₹25,000</li>
                  <li>Valid PAN format</li>
                  <li>Must not be Unemployed</li>
                </ul>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full flex items-center justify-center gap-2">
                {submitting ? (
                  <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Running BRE Check...</>
                ) : 'Submit & Check Eligibility'}
              </button>
            </form>
          </div>
        )}

        {/* Step 2: BRE Failed */}
        {step === 2 && (
          <div className="card p-8 fade-in text-center">
            <div className="w-16 h-16 bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-red-400 mb-2">BRE Check Failed</h2>
            <p className="text-slate-400 mb-6">{breResult?.reason}</p>
            <button onClick={() => setStep(1)} className="btn-secondary">
              Edit Details
            </button>
          </div>
        )}

        {/* Step 3: Upload Salary Slip */}
        {step === 3 && (
          <div className="card p-8 fade-in">
            <h2 className="text-xl font-bold text-white mb-2">Upload Salary Slip</h2>
            <p className="text-slate-400 text-sm mb-6">Upload your recent salary slip for verification</p>

            <div
              className="border-2 border-dashed border-slate-700 rounded-xl p-8 text-center hover:border-brand-600/50 transition-colors cursor-pointer"
              onClick={() => document.getElementById('file-input')?.click()}
            >
              <input
                id="file-input"
                type="file"
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setUploadedFile(e.target.files?.[0] || null)}
              />
              {uploadedFile ? (
                <div>
                  <svg className="w-10 h-10 text-brand-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-white font-medium">{uploadedFile.name}</p>
                  <p className="text-slate-400 text-sm mt-1">{(uploadedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              ) : (
                <div>
                  <svg className="w-10 h-10 text-slate-600 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <p className="text-slate-400">Click to upload or drag and drop</p>
                  <p className="text-slate-500 text-sm mt-1">PDF, JPG, PNG — max 5MB</p>
                </div>
              )}
            </div>

            <button
              onClick={uploadFile}
              disabled={!uploadedFile || submitting}
              className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Uploading...</>
              ) : 'Upload & Continue'}
            </button>
          </div>
        )}

        {/* Step 4: Loan Configuration */}
        {step === 4 && (
          <div className="card p-8 fade-in">
            <h2 className="text-xl font-bold text-white mb-6">Configure Your Loan</h2>

            <div className="space-y-8">
              {/* Loan Amount Slider */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="label mb-0">Loan Amount</label>
                  <span className="text-xl font-bold text-brand-400">{formatCurrency(loanAmount)}</span>
                </div>
                <input
                  type="range"
                  min={50000}
                  max={500000}
                  step={5000}
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>₹50,000</span>
                  <span>₹5,00,000</span>
                </div>
              </div>

              {/* Tenure Slider */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="label mb-0">Tenure</label>
                  <span className="text-xl font-bold text-brand-400">{tenureDays} days</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={365}
                  step={5}
                  value={tenureDays}
                  onChange={(e) => setTenureDays(Number(e.target.value))}
                  className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>30 days</span>
                  <span>365 days</span>
                </div>
              </div>

              {/* Interest Summary */}
              <div className="bg-slate-800/50 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Loan Summary</h3>
                <div className="flex justify-between">
                  <span className="text-slate-400">Principal</span>
                  <span className="text-white font-semibold">{formatCurrency(loanAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Interest Rate</span>
                  <span className="text-white font-semibold">{INTEREST_RATE}% p.a.</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tenure</span>
                  <span className="text-white font-semibold">{tenureDays} days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Simple Interest</span>
                  <span className="text-amber-400 font-semibold">{formatCurrency(simpleInterest)}</span>
                </div>
                <div className="border-t border-slate-700 pt-3 flex justify-between">
                  <span className="text-white font-bold">Total Repayment</span>
                  <span className="text-brand-400 text-xl font-bold">{formatCurrency(totalRepayment)}</span>
                </div>
              </div>

              <button
                onClick={applyLoan}
                disabled={submitting}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Submitting...</>
                ) : 'Submit Loan Application'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
