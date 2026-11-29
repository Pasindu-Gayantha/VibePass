# VibePass

**VibePass** is a university group project for discovering events, booking tickets and managing event operations through a web application. It provides separate experiences for attendees, organizers and administrators.

**Live application:** https://vibe-pass-lemon.vercel.app  
**Backend health check:** https://vibe-pass-ox2p.vercel.app/api/health  
**GitHub repository:** https://github.com/Pasindu-Gayantha/VibePass

> **Project status:** The frontend and backend are deployed on Vercel and an end-to-end attendee booking, demo payment and ticket PDF workflow has been tested successfully. Payments in this project are simulated; no real money is charged.

## Features

### Attendees
- Browse published events and view event details.
- Search and filter events by category, location and date.
- Register, sign in and manage a user profile.
- Select ticket tiers and quantities and create bookings.
- Apply supported promotional codes during checkout.
- Complete a **demo payment** and view booking history.
- Access issued tickets and download ticket PDFs.

### Organizers
- Submit event proposals and view their status.
- Access organizer-specific features, including dashboard information for their events.

### Administrators
- Review organizer inquiries and event proposals.
- Create, edit and manage events, including draft events.
- View management information and perform ticket check-in/verification.

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, JavaScript, Vite, React Router, CSS |
| Backend | Node.js, Express.js (ES modules) |
| Database and authentication | Supabase (PostgreSQL and Auth) |
| Validation and API protection | Zod, Helmet, CORS, Express Rate Limit |
| Ticket generation | jsPDF, QR Code |
| Deployment | Vercel (frontend and backend) |
| Version control | Git and GitHub |

## Project Structure

```text
VibePass/
├── client/                 # React + Vite frontend
│   ├── public/             # Static assets
│   ├── src/
│   │   ├── components/     # Shared UI components
│   │   ├── context/        # Authentication context
│   │   ├── layouts/        # Application layout
│   │   ├── pages/          # App pages and dashboards
│   │   └── services/       # API and Supabase clients
│   └── package.json
├── server/                 # Express backend API
│   ├── routes/             # API routes
│   ├── middleware/         # Request and error handling
│   ├── .env.example        # Backend environment template
│   ├── app.js
│   ├── server.js
│   └── package.json
├── docs/                   # Project documentation and SQL resources
└── README.md
```

## Local Setup

### Prerequisites

- Node.js and npm compatible with the project's Vite version. **Node.js 22.12+ or 20.19+** is recommended for this snapshot.
- A configured Supabase project with the required database schema, policies, functions and authentication settings.
- Git (optional if using a downloaded ZIP).

### 1. Get the project

```bash
git clone https://github.com/Pasindu-Gayantha/VibePass.git
cd VibePass
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create `server/.env` using `server/.env.example` as a guide:

```dotenv
PORT=5001
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPABASE_SECRET_KEY=your-server-only-secret-key
```

Start the backend:

```bash
npm run dev
```

It should serve the health endpoint at `http://localhost:5001/api/health`.

### 3. Configure the frontend

Open **another terminal** at the repository root:

```bash
cd client
npm install
```

Create `client/.env`:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-public-anon-or-publishable-key
VITE_API_BASE_URL=http://localhost:5001/api
```

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:5173`.

> The API base URL **includes `/api`**. The frontend API client appends endpoint paths such as `/health`.

### 4. Build and test

**Frontend:**

```bash
cd client
npm run build
```

**Backend tests:**

```bash
cd server
npm test
```

## Backend API Overview

The Express API uses the `/api` prefix. Core routes include:

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Backend health check |
| `GET /api/events` | List available published events |
| `GET /api/events/:id` | Get a published event's details |
| `GET /api/me` | Get the authenticated user's profile |
| `POST /api/promos/validate` | Validate a promo code |
| `POST /api/orders` | Create a ticket order |
| `GET /api/orders/my` | Get the user's orders |
| `POST /api/payments/verify` | Verify simulated payment and issue tickets |
| `GET /api/tickets/my` | Get issued tickets |
| `POST /api/tickets/check-in` | Verify and check in tickets (authorized roles) |

Most account, booking and management operations require appropriate authentication and authorization.

## Deployment

The application uses **two Vercel projects** connected to the GitHub repository's `main` branch.

### Frontend project

- Root directory: `client`
- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL`
- Production URL: https://vibe-pass-lemon.vercel.app

### Backend project

- Root directory: `server`
- Node.js/Express application
- Environment variables: `NODE_ENV`, `CLIENT_ORIGIN`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`
- Backend URL: https://vibe-pass-ox2p.vercel.app
- Health endpoint: https://vibe-pass-ox2p.vercel.app/api/health

Set the backend `CLIENT_ORIGIN` to the **exact frontend production origin** (without a trailing slash). Set the frontend `VITE_API_BASE_URL` to the backend URL **followed by `/api`**.

## Development Workflow

- `develop`: ongoing changes and testing.
- `main`: stable branch used for production deployments.
- Changes are merged into `main` through GitHub pull requests; Vercel then deploys the updated version.

## Notes and Limitations

- **Demo payment only:** the checkout flow does not process real card payments.
- **Database setup:** a new Supabase project requires the correct schema, row-level security policies, functions and authentication configuration. The frontend/backend `.env` files alone do not create the database structure.
- **Secrets:** never commit `.env` files, Supabase secret/service-role keys, access tokens or real credentials. `VITE_` values are included in the browser bundle and must contain only browser-safe public configuration.
- **Availability:** the public demo depends on Vercel, Supabase and their active project configurations.

## Academic Context

Developed as a university group project to demonstrate full-stack web development concepts, including React components and state, API integration, authentication, role-based access, relational database operations and deployment.
