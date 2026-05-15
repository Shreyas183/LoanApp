// src/controllers/loan.controller.ts
import { Request, Response } from 'express';
import User from '../models/User';
import Loan from '../models/Loan';
import Payment from '../models/Payment';
import { LoanStatus, UserRole } from '../types';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { runBRE, calculateLoanDetails } from '../services/bre.service';

/**
 * POST /api/borrower/personal-details
 * Submit personal details and run BRE check
 */
export const submitPersonalDetails = asyncHandler(
  async (req: Request, res: Response) => {
    const { fullName, panNumber, dateOfBirth, monthlySalary, employmentMode } =
      req.body;

    if (
      !fullName ||
      !panNumber ||
      !dateOfBirth ||
      !monthlySalary ||
      !employmentMode
    ) {
      throw new AppError('All personal details are required', 400);
    }

    // Run BRE
    const breResult = runBRE({
      panNumber,
      dateOfBirth: new Date(dateOfBirth),
      monthlySalary: parseFloat(monthlySalary),
      employmentMode,
    });

    // Update user with personal details and BRE result
    const user = await User.findByIdAndUpdate(
      req.user?.userId,
      {
        fullName,
        panNumber: panNumber.toUpperCase(),
        dateOfBirth: new Date(dateOfBirth),
        monthlySalary: parseFloat(monthlySalary),
        employmentMode,
        breStatus: breResult.passed ? 'PASSED' : 'FAILED',
        breFailReason: breResult.passed ? undefined : breResult.reason,
      },
      { new: true, runValidators: true }
    );

    if (!user) throw new AppError('User not found', 404);

    res.status(200).json({
      success: true,
      message: breResult.passed
        ? 'BRE check passed. You may proceed.'
        : 'BRE check failed',
      data: {
        breStatus: breResult.passed ? 'PASSED' : 'FAILED',
        breFailReason: breResult.reason,
        user,
      },
    });
  }
);

/**
 * POST /api/borrower/upload-salary-slip
 * Upload salary slip document
 */
export const uploadSalarySlip = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.file) {
      throw new AppError('Salary slip file is required', 400);
    }

    const user = await User.findByIdAndUpdate(
      req.user?.userId,
      { salarySlipPath: req.file.path },
      { new: true }
    );

    if (!user) throw new AppError('User not found', 404);

    res.status(200).json({
      success: true,
      message: 'Salary slip uploaded successfully',
      data: {
        filePath: req.file.path,
        fileName: req.file.filename,
      },
    });
  }
);

/**
 * POST /api/loans/apply
 * Apply for a loan
 */
export const applyForLoan = asyncHandler(
  async (req: Request, res: Response) => {
    const { amount, tenureDays } = req.body;

    // Validate inputs
    if (!amount || !tenureDays) {
      throw new AppError('Loan amount and tenure are required', 400);
    }

    const parsedAmount = parseFloat(amount);
    const parsedTenure = parseInt(tenureDays);

    if (parsedAmount < 50000 || parsedAmount > 500000) {
      throw new AppError('Loan amount must be between ₹50,000 and ₹5,00,000', 400);
    }

    if (parsedTenure < 30 || parsedTenure > 365) {
      throw new AppError('Tenure must be between 30 and 365 days', 400);
    }

    // Check borrower profile completeness
    const user = await User.findById(req.user?.userId);
    if (!user) throw new AppError('User not found', 404);

    if (user.breStatus !== 'PASSED') {
      throw new AppError(
        'BRE check must be passed before applying for a loan',
        400
      );
    }

    if (!user.salarySlipPath) {
      throw new AppError('Salary slip must be uploaded before applying', 400);
    }

    // Check for existing active loan
    const existingLoan = await Loan.findOne({
      borrower: req.user?.userId,
      status: { $in: [LoanStatus.APPLIED, LoanStatus.SANCTIONED, LoanStatus.DISBURSED] },
    });

    if (existingLoan) {
      throw new AppError('You already have an active loan application', 409);
    }

    // Calculate interest and total repayment
    const INTEREST_RATE = 12; // 12% per annum
    const { simpleInterest, totalRepayment } = calculateLoanDetails(
      parsedAmount,
      INTEREST_RATE,
      parsedTenure
    );

    // Create loan application
    const loan = await Loan.create({
      borrower: req.user?.userId,
      amount: parsedAmount,
      tenureDays: parsedTenure,
      interestRate: INTEREST_RATE,
      simpleInterest,
      totalRepayment,
      status: LoanStatus.APPLIED,
      outstandingBalance: totalRepayment,
    });

    res.status(201).json({
      success: true,
      message: 'Loan application submitted successfully',
      data: { loan },
    });
  }
);

/**
 * GET /api/loans
 * Get loans based on user role
 */
export const getLoans = asyncHandler(async (req: Request, res: Response) => {
  const { role, userId } = req.user!;

  let query: Record<string, any> = {};

  // Borrowers can only see their own loans
  if (role === UserRole.BORROWER) {
    query.borrower = userId;
  } else if (role === UserRole.SANCTION) {
    query.status = LoanStatus.APPLIED;
  } else if (role === UserRole.DISBURSEMENT) {
    query.status = LoanStatus.SANCTIONED;
  } else if (role === UserRole.COLLECTION) {
    query.status = LoanStatus.DISBURSED;
  }
  // ADMIN and SALES see all loans

  const loans = await Loan.find(query)
    .populate('borrower', 'fullName email panNumber monthlySalary employmentMode salarySlipPath')
    .populate('sanctionedBy', 'email')
    .populate('disbursedBy', 'email')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: { loans, count: loans.length },
  });
});

/**
 * GET /api/loans/:id
 * Get single loan
 */
export const getLoan = asyncHandler(async (req: Request, res: Response) => {
  const loan = await Loan.findById(req.params.id)
    .populate('borrower', 'fullName email panNumber monthlySalary employmentMode salarySlipPath')
    .populate('sanctionedBy', 'email')
    .populate('disbursedBy', 'email');

  if (!loan) throw new AppError('Loan not found', 404);

  // Borrowers can only see their own loans
  if (
    req.user?.role === UserRole.BORROWER &&
    loan.borrower._id.toString() !== req.user.userId
  ) {
    throw new AppError('Not authorized to view this loan', 403);
  }

  res.status(200).json({ success: true, data: { loan } });
});

/**
 * PATCH /api/loans/:id/sanction
 * Sanction or reject a loan
 */
export const sanctionLoan = asyncHandler(
  async (req: Request, res: Response) => {
    const { action, rejectionReason } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      throw new AppError('Action must be "approve" or "reject"', 400);
    }

    if (action === 'reject' && !rejectionReason) {
      throw new AppError('Rejection reason is required', 400);
    }

    const loan = await Loan.findById(req.params.id);
    if (!loan) throw new AppError('Loan not found', 404);

    if (loan.status !== LoanStatus.APPLIED) {
      throw new AppError('Only APPLIED loans can be sanctioned or rejected', 400);
    }

    loan.status =
      action === 'approve' ? LoanStatus.SANCTIONED : LoanStatus.REJECTED;
    loan.sanctionedBy = req.user?.userId as any;
    loan.sanctionedAt = new Date();

    if (action === 'reject') {
      loan.rejectionReason = rejectionReason;
    }

    await loan.save();

    res.status(200).json({
      success: true,
      message: `Loan ${action === 'approve' ? 'sanctioned' : 'rejected'} successfully`,
      data: { loan },
    });
  }
);

/**
 * PATCH /api/loans/:id/disburse
 * Disburse a sanctioned loan
 */
export const disburseLoan = asyncHandler(
  async (req: Request, res: Response) => {
    const loan = await Loan.findById(req.params.id);
    if (!loan) throw new AppError('Loan not found', 404);

    if (loan.status !== LoanStatus.SANCTIONED) {
      throw new AppError('Only SANCTIONED loans can be disbursed', 400);
    }

    loan.status = LoanStatus.DISBURSED;
    loan.disbursedBy = req.user?.userId as any;
    loan.disbursedAt = new Date();

    await loan.save();

    res.status(200).json({
      success: true,
      message: 'Loan disbursed successfully',
      data: { loan },
    });
  }
);

/**
 * POST /api/payments
 * Record a payment for a disbursed loan
 */
export const recordPayment = asyncHandler(
  async (req: Request, res: Response) => {
    const { loanId, utrNumber, amount, paymentDate } = req.body;

    if (!loanId || !utrNumber || !amount || !paymentDate) {
      throw new AppError('All payment fields are required', 400);
    }

    const loan = await Loan.findById(loanId);
    if (!loan) throw new AppError('Loan not found', 404);

    if (loan.status !== LoanStatus.DISBURSED) {
      throw new AppError('Payments can only be recorded for DISBURSED loans', 400);
    }

    const parsedAmount = parseFloat(amount);

    // Prevent overpayment
    if (parsedAmount > loan.outstandingBalance) {
      throw new AppError(
        `Payment amount ₹${parsedAmount.toLocaleString()} exceeds outstanding balance ₹${loan.outstandingBalance.toLocaleString()}`,
        400
      );
    }

    // Check UTR uniqueness
    const existingPayment = await Payment.findOne({
      utrNumber: utrNumber.toUpperCase(),
    });
    if (existingPayment) {
      throw new AppError('UTR number already exists', 409);
    }

    // Record payment
    const payment = await Payment.create({
      loan: loanId,
      borrower: loan.borrower,
      utrNumber: utrNumber.toUpperCase(),
      amount: parsedAmount,
      paymentDate: new Date(paymentDate),
      recordedBy: req.user?.userId,
    });

    // Update loan totals
    loan.totalPaid += parsedAmount;
    loan.outstandingBalance = Math.round((loan.totalRepayment - loan.totalPaid) * 100) / 100;

    // Auto-close loan if fully paid
    if (loan.totalPaid >= loan.totalRepayment) {
      loan.status = LoanStatus.CLOSED;
      loan.outstandingBalance = 0;
    }

    await loan.save();

    res.status(201).json({
      success: true,
      message: `Payment recorded successfully${loan.status === LoanStatus.CLOSED ? '. Loan is now CLOSED.' : ''}`,
      data: {
        payment,
        loan: {
          status: loan.status,
          totalPaid: loan.totalPaid,
          outstandingBalance: loan.outstandingBalance,
        },
      },
    });
  }
);

/**
 * GET /api/payments/:loanId
 * Get payments for a specific loan
 */
export const getPayments = asyncHandler(
  async (req: Request, res: Response) => {
    const loan = await Loan.findById(req.params.loanId);
    if (!loan) throw new AppError('Loan not found', 404);

    const payments = await Payment.find({ loan: req.params.loanId })
      .populate('recordedBy', 'email')
      .sort({ paymentDate: -1 });

    res.status(200).json({
      success: true,
      data: { payments, count: payments.length },
    });
  }
);

/**
 * GET /api/users/borrowers
 * Get all borrowers (SALES and ADMIN)
 */
export const getBorrowers = asyncHandler(
  async (req: Request, res: Response) => {
    const { filter } = req.query;

    let borrowers;

    if (filter === 'no-application') {
      // Borrowers who haven't applied yet
      const borrowersWithLoans = await Loan.distinct('borrower');
      borrowers = await User.find({
        role: UserRole.BORROWER,
        _id: { $nin: borrowersWithLoans },
      }).sort({ createdAt: -1 });
    } else {
      // All borrowers
      borrowers = await User.find({ role: UserRole.BORROWER }).sort({
        createdAt: -1,
      });
    }

    res.status(200).json({
      success: true,
      data: { borrowers, count: borrowers.length },
    });
  }
);
