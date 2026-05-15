// src/services/bre.service.ts

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

interface BREInput {
  panNumber: string;
  dateOfBirth: Date;
  monthlySalary: number;
  employmentMode: string;
}

interface BREResult {
  passed: boolean;
  reason?: string;
}

/**
 * Business Rule Engine for loan eligibility
 * Validates borrower against predefined rules
 */
export const runBRE = (input: BREInput): BREResult => {
  const { panNumber, dateOfBirth, monthlySalary, employmentMode } = input;

  // Rule 1: Validate PAN format
  if (!PAN_REGEX.test(panNumber.toUpperCase())) {
    return {
      passed: false,
      reason: 'Invalid PAN number format. Expected format: ABCDE1234F',
    };
  }

  // Rule 2: Check employment status
  if (employmentMode === 'Unemployed') {
    return {
      passed: false,
      reason: 'Unemployed applicants are not eligible for loans',
    };
  }

  // Rule 3: Check age (must be between 23 and 50)
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  if (age < 23) {
    return {
      passed: false,
      reason: `Applicant age ${age} is below minimum required age of 23`,
    };
  }

  if (age > 50) {
    return {
      passed: false,
      reason: `Applicant age ${age} exceeds maximum allowed age of 50`,
    };
  }

  // Rule 4: Check minimum salary
  if (monthlySalary < 25000) {
    return {
      passed: false,
      reason: `Monthly salary ₹${monthlySalary.toLocaleString()} is below the minimum required ₹25,000`,
    };
  }

  return { passed: true };
};

/**
 * Calculate simple interest and total repayment
 * SI = (P × R × T) / (365 × 100)
 */
export const calculateLoanDetails = (
  principal: number,
  ratePercent: number,
  tenureDays: number
): { simpleInterest: number; totalRepayment: number } => {
  const simpleInterest = (principal * ratePercent * tenureDays) / (365 * 100);
  const totalRepayment = principal + simpleInterest;

  return {
    simpleInterest: Math.round(simpleInterest * 100) / 100,
    totalRepayment: Math.round(totalRepayment * 100) / 100,
  };
};
