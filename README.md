# LoanFlow — Loan Management System

A full-stack production-ready Loan Management System built with Next.js 14, Express.js, TypeScript, MongoDB, and Tailwind CSS.

---

## 📁 Project Structure

```
loan-management/
├── backend/
│   ├── src/
│   │   ├── controllers/       # Route handlers
│   │   │   ├── auth.controller.ts
│   │   │   └── loan.controller.ts
│   │   ├── middleware/        # Express middleware
│   │   │   ├── auth.ts        # JWT + RBAC
│   │   │   ├── errorHandler.ts
│   │   │   └── upload.ts      # Multer
│   │   ├── models/            # Mongoose schemas
│   │   │   ├── User.ts
│   │   │   ├── Loan.ts
│   │   │   └── Payment.ts
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   └── loan.routes.ts
│   │   ├── services/
│   │   │   └── bre.service.ts # Business Rule Engine
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── utils/
│   │   │   └── seed.ts        # Demo data seeder
│   │   └── index.ts           # App entry point
│   ├── uploads/               # Uploaded salary slips
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── auth/
    │   │   │   ├── login/page.tsx
    │   │   │   └── register/page.tsx
    │   │   ├── borrower/
    │   │   │   ├── apply/page.tsx      # Multi-step loan application
    │   │   │   └── dashboard/page.tsx  # Borrower portal
    │   │   ├── dashboard/              # Operations dashboard
    │   │   │   ├── layout.tsx          # Sidebar layout
    │   │   │   ├── page.tsx            # Overview
    │   │   │   ├── sales/page.tsx
    │   │   │   ├── sanction/page.tsx
    │   │   │   ├── disbursement/page.tsx
    │   │   │   └── collection/page.tsx
    │   │   ├── globals.css
    │   │   ├── layout.tsx
    │   │   └── page.tsx               # Root redirect
    │   ├── context/
    │   │   └── AuthContext.tsx         # Auth state management
    │   ├── lib/
    │   │   └── api.ts                  # Axios instance
    │   └── types/
    │       └── index.ts
    ├── .env.example
    ├── next.config.js
    ├── tailwind.config.ts
    └── package.json
```

---

## ⚙️ Environment Variables

### Backend (`backend/.env`)

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/loan_management
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
NODE_ENV=development
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=5242880
```

### Frontend (`frontend/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

---

## 🚀 Setup & Installation

### Prerequisites

- Node.js v18+
- MongoDB running locally or MongoDB Atlas URI
- npm or yarn

---

### 1. Clone / Extract the project

```bash
cd loan-management
```

---

### 2. Setup Backend

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your MongoDB URI and JWT secret
# nano .env  (or open in editor)

# Create uploads directory (auto-created on start, but just in case)
mkdir -p uploads
```

---

### 3. Setup Frontend

```bash
cd ../frontend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env.local
```

---

### 4. Seed the Database

```bash
cd backend
npm run seed
```

This creates 6 demo users with password `123456`.

---

## ▶️ Running the Project

### Start Backend (Terminal 1)

```bash
cd backend
npm run dev
```

Backend runs at: **http://localhost:5000**

---

### Start Frontend (Terminal 2)

```bash
cd frontend
npm run dev
```

Frontend runs at: **http://localhost:3000**

---

## 👤 Demo Credentials

All accounts use password: **`123456`**

| Role          | Email                    | Access                          |
|---------------|--------------------------|----------------------------------|
| ADMIN         | admin@test.com           | Full access to all modules       |
| SALES         | sales@test.com           | View borrowers                   |
| SANCTION      | sanction@test.com        | Approve/reject applied loans     |
| DISBURSEMENT  | disbursement@test.com    | Disburse sanctioned loans        |
| COLLECTION    | collection@test.com      | Record payments on disbursed loans |
| BORROWER      | borrower@test.com        | Apply for loans, view status     |

---

## 🔄 Loan Status Flow

```
APPLIED → SANCTIONED → DISBURSED → CLOSED
APPLIED → REJECTED
```

---

## 📡 API Endpoints

### Auth
| Method | Endpoint             | Description         |
|--------|----------------------|---------------------|
| POST   | /api/auth/register   | Register borrower   |
| POST   | /api/auth/login      | Login               |
| GET    | /api/auth/me         | Get current user    |

### Borrower
| Method | Endpoint                          | Description              |
|--------|-----------------------------------|--------------------------|
| POST   | /api/borrower/personal-details    | Submit details + BRE     |
| POST   | /api/borrower/upload-salary-slip  | Upload salary slip       |

### Loans
| Method | Endpoint                  | Description               |
|--------|---------------------------|---------------------------|
| POST   | /api/loans/apply          | Apply for loan            |
| GET    | /api/loans                | Get loans (role-filtered) |
| GET    | /api/loans/:id            | Get single loan           |
| PATCH  | /api/loans/:id/sanction   | Approve or reject         |
| PATCH  | /api/loans/:id/disburse   | Disburse loan             |

### Payments
| Method | Endpoint               | Description              |
|--------|------------------------|--------------------------|
| POST   | /api/payments          | Record payment           |
| GET    | /api/payments/:loanId  | Get payments for loan    |

### Users
| Method | Endpoint                         | Description              |
|--------|----------------------------------|--------------------------|
| GET    | /api/users/borrowers             | List all borrowers       |
| GET    | /api/users/borrowers?filter=no-application | No-application borrowers |

---

## 🧠 BRE Rules

Applications are rejected if:
1. Age is not between **23 and 50**
2. Monthly salary is **below ₹25,000**
3. PAN format is invalid (must match `^[A-Z]{5}[0-9]{4}[A-Z]{1}$`)
4. Employment mode is **Unemployed**

---

## 💰 Interest Calculation

```
SI = (P × R × T) / (365 × 100)

Where:
  P = Principal (loan amount)
  R = 12% per annum
  T = Tenure in days
```

---

## 🔐 Security

- Passwords hashed with **bcrypt** (12 salt rounds)
- JWT tokens with configurable expiry
- Role-Based Access Control (RBAC) on all protected routes
- File upload validation (type + size)
- Centralized error handling with proper HTTP status codes
