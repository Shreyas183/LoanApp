// src/routes/loan.routes.ts
import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { uploadSalarySlip as multerUpload } from '../middleware/upload';
import {
  submitPersonalDetails,
  uploadSalarySlip,
  applyForLoan,
  getLoans,
  getLoan,
  sanctionLoan,
  disburseLoan,
  recordPayment,
  getPayments,
  getBorrowers,
} from '../controllers/loan.controller';
import { UserRole } from '../types';

const router = Router();

// All routes require authentication
router.use(authenticate);

// ─── Borrower Routes ──────────────────────────────────────────────────────────
router.post(
  '/borrower/personal-details',
  authorize(UserRole.BORROWER),
  submitPersonalDetails
);

router.post(
  '/borrower/upload-salary-slip',
  authorize(UserRole.BORROWER),
  (req, res, next) => {
    multerUpload(req, res, (err) => {
      if (err) return next(err);
      next();
    });
  },
  uploadSalarySlip
);

// ─── Loan Routes ──────────────────────────────────────────────────────────────
router.post(
  '/loans/apply',
  authorize(UserRole.BORROWER),
  applyForLoan
);

router.get(
  '/loans',
  authorize(
    UserRole.ADMIN,
    UserRole.SALES,
    UserRole.SANCTION,
    UserRole.DISBURSEMENT,
    UserRole.COLLECTION,
    UserRole.BORROWER
  ),
  getLoans
);

router.get(
  '/loans/:id',
  authorize(
    UserRole.ADMIN,
    UserRole.SALES,
    UserRole.SANCTION,
    UserRole.DISBURSEMENT,
    UserRole.COLLECTION,
    UserRole.BORROWER
  ),
  getLoan
);

router.patch(
  '/loans/:id/sanction',
  authorize(UserRole.ADMIN, UserRole.SANCTION),
  sanctionLoan
);

router.patch(
  '/loans/:id/disburse',
  authorize(UserRole.ADMIN, UserRole.DISBURSEMENT),
  disburseLoan
);

// ─── Payment Routes ───────────────────────────────────────────────────────────
router.post(
  '/payments',
  authorize(UserRole.ADMIN, UserRole.COLLECTION),
  recordPayment
);

router.get(
  '/payments/:loanId',
  authorize(
    UserRole.ADMIN,
    UserRole.COLLECTION,
    UserRole.DISBURSEMENT,
    UserRole.SANCTION,
    UserRole.BORROWER
  ),
  getPayments
);

// ─── User Routes ──────────────────────────────────────────────────────────────
router.get(
  '/users/borrowers',
  authorize(UserRole.ADMIN, UserRole.SALES),
  getBorrowers
);

export default router;
