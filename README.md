# OpsBoard — Engineering Task & Incident Tracker

OpsBoard is a full-stack web application built to help small engineering and cloud operations teams track daily tasks, triage service incidents, manage workflow transitions, and maintain timestamped investigation and resolution notes in one place.

---

## Problem Statement & Solution

Small engineering teams often juggle spreadsheets, chat threads, and disconnected checklists when responding to service incidents or tracking operational chores. OpsBoard solves this by providing:

- A **single operational board** for both routine engineering tasks and time-sensitive service incidents.
- **Clear accountability and triage workflows** with severity priorities (`low`, `medium`, `high`, `critical`), affected service tags, assignees, and enforced status transitions (`open` → `in_progress` → `resolved`).
- **Timestamped activity logs** so every status change and investigation note is recorded chronologically on the item.
- **Role-aware permissions** (`engineer` and `lead`) backed by JWT authentication and server-side validation.

---

## Features & Functionality

- **Authentication & Team Roles:**
  - User registration and sign-in with `bcryptjs` password hashing and JWT bearer tokens.
  - Role support for `engineer` and `lead` accounts, plus one-click demo credential fill on the login screen.
- **Live Operational KPI Summary:**
  - Real-time MongoDB aggregation cards displaying Total Items, Open, In Progress, Resolved (with completion percentage), and Critical Active items.
- **Work Item Management (CRUD):**
  - Create, view, edit, and delete Tasks and Incidents with validation on both client and server.
  - Automatic `resolvedAt` timestamp tracking when items transition to or from `resolved`.
- **Search, Filtering, Sorting & Pagination:**
  - Filter by item type (`All`, `Incidents`, `Tasks`), status, priority, and keyword search across title, description, service name, and assignee.
  - Sort by newest, oldest, or highest priority.
- **Investigation & Resolution Notes:**
  - Detail view with an interactive status switcher and chronological activity/resolution note feed.
- **Validation & Error Handling:**
  - Centralized Express error middleware normalizing validation errors (`400`), auth failures (`401`), permission denials (`403`), missing records (`404`), and duplicate accounts (`409`).

---

## Technologies Used

### Frontend
- **React 18** & **Vite** — Component-driven SPA and fast build tooling
- **React Router v6** — Protected and guest-only route guards
- **Tailwind CSS** — Responsive dark-mode operational UI
- **Axios** — HTTP client with JWT request interceptor and error normalization
- **Lucide React** — Consistent vector iconography
- **Vitest & React Testing Library** — Component and validation unit tests

### Backend & Database
- **Node.js** & **Express.js** — RESTful API server and middleware pipeline
- **MongoDB** & **Mongoose** — Document persistence, schemas, indexing, and aggregations
- **JSON Web Tokens (`jsonwebtoken`)** & **`bcryptjs`** — Stateless authentication and password hashing
- **Helmet** & **CORS** — Security headers and cross-origin configuration
- **Node Test Runner (`node --test`) & Supertest** — Automated API and database integration tests

---

## Application Architecture

```
┌───────────────────────────┐        HTTP / JSON (JWT)        ┌──────────────────────────────┐
│     React Client (Vite)   │  ─────────────────────────────▶ │     Express REST API         │
│  - AuthContext            │                                 │  - Helmet, CORS, JSON parser │
│  - Dashboard & Filters    │  ◀───────────────────────────── │  - Auth & Error Middleware   │
│  - Modals & Detail View   │        Structured JSON          │  - Controllers & Validators  │
└───────────────────────────┘                                 └──────────────┬───────────────┘
                                                                             │ Mongoose ODM
                                                                             ▼
                                                              ┌──────────────────────────────┐
                                                              │           MongoDB            │
                                                              │  - users collection          │
                                                              │  - workitems collection      │
                                                              │    (embedded notes array)    │
                                                              └──────────────────────────────┘
```

### Folder Structure

```text
opsboard/
├── client/
│   ├── src/
│   │   ├── api/              # Axios instance and error parser
│   │   ├── components/       # Navbar, KpiCards, FilterBar, Cards, Modals
│   │   ├── context/          # AuthContext for session persistence
│   │   ├── pages/            # LoginPage, RegisterPage, DashboardPage
│   │   ├── test/             # Vitest component tests
│   │   ├── utils/            # Labels, styles, date formatters
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── config/db.js      # MongoDB connection management
│   │   ├── controllers/      # authController, workItemController
│   │   ├── middleware/       # requireAuth, notFoundHandler, errorHandler
│   │   ├── models/           # User & WorkItem Mongoose schemas
│   │   ├── routes/           # /api/auth and /api/work-items
│   │   ├── utils/            # AppError, asyncHandler, validators
│   │   ├── app.js            # Express app definition
│   │   ├── server.js         # HTTP server startup & graceful shutdown
│   │   └── seed.js           # Sample data seeder
│   ├── tests/
│   │   └── api.test.js       # End-to-end API + MongoDB integration suite
│   └── .env.example
├── docs/
│   ├── EXPLAINER.md          # Component, schema & design walkthrough
│   ├── demo/                 # Walkthrough demo video (opsboard-demo.webm)
│   └── screenshots/          # Application screenshots
├── package.json              # Root workspace convenience scripts
└── README.md
```

### Key API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API & MongoDB health check |
| `POST` | `/api/auth/register` | Public | Register user account & issue JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user & issue JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Get current authenticated profile |
| `GET` | `/api/auth/members` | Bearer JWT | List team members for assignment |
| `GET` | `/api/work-items` | Bearer JWT | List items with filters, search, pagination & KPI summary |
| `POST` | `/api/work-items` | Bearer JWT | Create a new task or incident |
| `GET` | `/api/work-items/:id` | Bearer JWT | Fetch single work item details & notes |
| `PUT` | `/api/work-items/:id` | Creator / Lead | Update item fields |
| `PATCH` | `/api/work-items/:id/status` | Bearer JWT | Transition status & record audit note |
| `POST` | `/api/work-items/:id/notes` | Bearer JWT | Append investigation or resolution note |
| `DELETE` | `/api/work-items/:id` | Creator / Lead | Permanently delete work item |

---

## Setup & Installation

### Prerequisites
- **Node.js** v18+ (tested on Node.js v24)
- **npm** v9+
- **MongoDB** (local Community Server running on `mongodb://127.0.0.1:27017` or a MongoDB Atlas connection string)

### 1. Clone the repository
```bash
git clone <YOUR_GITHUB_REPO_URL>
cd opsboard
```

### 2. Configure the backend
```bash
cd server
npm install
cp .env.example .env
```
Update `server/.env` if needed (`MONGO_URI`, `JWT_SECRET`, `PORT`, `CLIENT_ORIGIN`).

### 3. Configure the frontend
```bash
cd ../client
npm install
cp .env.example .env
```

---

## Running the Application

### 1. Seed sample data (optional, recommended for quick testing)
From `server/`:
```bash
npm run seed
```
This creates two sample accounts and six realistic engineering tasks/incidents:
- **Lead account:** `praneeta@opsboard.dev` / `Password123!`
- **Engineer account:** `alex@opsboard.dev` / `Password123!`

### 2. Start the backend server
From `server/`:
```bash
npm run dev
```
The API listens on `http://localhost:5000`.

### 3. Start the frontend development server
From `client/` in a second terminal:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

### 4. Run automated tests & checks
- **Backend API & MongoDB integration tests** (requires MongoDB running locally):
  ```bash
  cd server
  npm test
  ```
- **Frontend component tests & production build**:
  ```bash
  cd client
  npm test
  npm run lint
  npm run build
  ```

---

## Screenshots & Demonstration

- **Demo Walkthrough Video:** [Watch / Download OpsBoard Demo (`docs/demo/opsboard-demo.webm`)](docs/demo/opsboard-demo.webm) *(1.9 MB live walkthrough covering sign-in, KPI dashboard, filtering, creating a work item, adding an operational note, and marking it resolved)*

### 1. Sign-In & Demo Quick-Fill
![OpsBoard Login](docs/screenshots/01-login.png)

### 2. Operational KPI Dashboard & Work Item Feed
![OpsBoard Dashboard](docs/screenshots/02-dashboard.png)

### 3. Item Details, Workflow Status & Resolution Notes
![OpsBoard Item Details](docs/screenshots/03-item-details.png)

### 4. Create / Edit Work Item Modal
![OpsBoard Create Modal](docs/screenshots/04-create-modal.png)

> For a component-by-component architecture and design walkthrough, see [`docs/EXPLAINER.md`](docs/EXPLAINER.md).

---

## AI Development Experience (Code0)

During development, the **Code0 VS Code Extension** (`frigga.code0`) was used inside Visual Studio Code to assist with codebase exploration, API/component refinement, testing, and debugging.

> **Note:** Complete the 3–5 activities below directly inside VS Code with `frigga.code0` installed before submitting, recording your verified checks and outcomes.

### Task 1: Application Architecture & Schema Review
- **How Code0 helped:** _[Describe how you asked Code0 to trace the Express routes, `WorkItem` schema, and `AuthContext` flow.]_
- **What I independently verified:** _[Note what you checked in `server/src/models/WorkItem.js` and `server/src/controllers/workItemController.js`.]_
- **Final outcome:** _[Summarize the outcome.]_

### Task 2: API Validation & Edge-Case Handling
- **How Code0 helped:** _[Describe how you used Code0 to review input validation and error responses in `validators.js` and `errorMiddleware.js`.]_
- **What I independently verified:** _[Note the invalid IDs, duplicate email `409`, and `403` permission checks you verified via `npm test`.]_
- **Final outcome:** _[Summarize the outcome.]_

### Task 3: Frontend Component & Filtering Workflow
- **How Code0 helped:** _[Describe how you used Code0 while working on `DashboardPage.jsx`, `FilterBar.jsx`, or `WorkItemModal.jsx`.]_
- **What I independently verified:** _[Note what you verified in the browser and via Vitest (`npm test`).]_
- **Final outcome:** _[Summarize the outcome.]_

### Task 4: Debugging & Integration Testing
- **How Code0 helped:** _[Describe how Code0 assisted with reviewing or extending `server/tests/api.test.js` or resolving an issue.]_
- **What I independently verified:** _[Note the exact test results you ran and confirmed.]_
- **Final outcome:** _[Summarize the outcome.]_

---

## Known Limitations

- **Single-workspace model:** All registered users share one team board rather than multi-tenant isolated organizations.
- **No real-time WebSocket push:** Updates made by another team member appear after refreshing or mutating an item rather than via live WebSocket broadcast.
- **Local JWT storage:** Tokens are stored in `localStorage` for simplicity; a production deployment would move refresh/session tokens to `HttpOnly`, `Secure` cookies.
- **No email/password reset flow:** User accounts support registration and login without SMTP-based password recovery.
