# OpsBoard — Architecture & Implementation Walkthrough

This document explains how every part of OpsBoard works, why each technical choice was made, and how data flows from the React UI to MongoDB.

---

## 1. High-Level Flow

1. The **React client** (`client/`) runs on Vite and sends JSON requests through a shared Axios instance (`client/src/api/client.js`).
2. An Axios request interceptor automatically attaches `Authorization: Bearer <token>` from `localStorage` to every request.
3. Requests pass through Express security and parsing middleware (`helmet`, `cors`, `express.json`) in `server/src/app.js`.
4. Protected routes run `requireAuth` (`server/src/middleware/authMiddleware.js`), which verifies the JWT signature and loads the user from MongoDB into `req.user`.
5. Controllers validate input (`server/src/utils/validators.js`), run Mongoose queries/aggregations, and return a uniform `{ success, message, data }` payload.
6. Any thrown `AppError`, Mongoose validation error, cast error, or duplicate-key error is caught by `asyncHandler` and formatted into `{ success: false, message, details? }` by `errorHandler` (`server/src/middleware/errorMiddleware.js`).

---

## 2. Database Models & Indexes

### `User` (`server/src/models/User.js`)
- Fields: `name`, `email` (unique, lowercase), `password` (`select: false`), `role` (`'engineer' | 'lead'`).
- A Mongoose `pre('save')` hook hashes the password using `bcryptjs` whenever `password` is modified.
- `toSafeObject()` ensures password hashes are never returned in API responses.

### `WorkItem` (`server/src/models/WorkItem.js`)
- Fields: `title`, `description`, `type` (`'task' | 'incident'`), `priority` (`'low' | 'medium' | 'high' | 'critical'`), `status` (`'open' | 'in_progress' | 'resolved'`), `serviceName`, `assigneeName`, `dueDate`, `resolvedAt`, `createdBy` (`ObjectId` ref `User`), and embedded `notes` subdocuments (`author`, `authorName`, `message`, `createdAt`).
- Why embed `notes` inside `WorkItem`? Every item typically has a small, bounded list of operational updates, and embedding keeps the detail view to a single database read without extra joins.
- Indexes on `{ status: 1, priority: 1, type: 1 }` and `{ createdAt: -1 }` speed up filtered dashboard listings.

---

## 3. Business Rules & Permissions

- **Role-Based Edit/Delete (`ensureCanModifyItem`):** Any authenticated team member can create work items, transition workflow status (`PATCH /api/work-items/:id/status`), and add investigation notes (`POST /api/work-items/:id/notes`). Editing core item metadata (`PUT`) or deleting an item (`DELETE`) is restricted to the original creator (`createdBy`) or a user with `role === 'lead'`. Unauthorized attempts return `403 Forbidden`.
- **Automatic `resolvedAt` Management (`applyStatusTransition`):** Transitioning a work item to `'resolved'` automatically sets `resolvedAt`, and reopening it (`'open'` or `'in_progress'`) resets `resolvedAt` to `null`. Every status transition appends an audit note so the timeline reflects who changed what and when.
- **Safe Search Queries (`escapeRegex`):** User search strings are escaped before building a case-insensitive `RegExp`, avoiding regex syntax crashes when searching characters like `[` or `(` across `title`, `description`, `serviceName`, and `assigneeName`.

---

## 4. Dashboard KPIs & Filtering

- `GET /api/work-items` runs two operations concurrently via `Promise.all`:
  1. Count of documents matching the active filter (`type`, `status`, `priority`, `search`) for pagination.
  2. A MongoDB `$group` aggregation across all work items to compute live KPI totals (`total`, `open`, `inProgress`, `resolved`, `incidents`, `tasks`, `criticalActive`).
- On the frontend (`client/src/pages/DashboardPage.jsx`), keyword search input is debounced by `250ms` so typing does not fire unnecessary API calls on every keystroke.

---

## 5. Testing Strategy

- **Backend Integration Tests (`server/tests/api.test.js`):** Uses Node's built-in test runner (`node --test`) and `supertest` against a dedicated MongoDB test database (`opsboard_test`). Tests verify health checks, invalid input `400`, duplicate email `409`, wrong password `401`, missing token `401`, non-owner edit `403`, `resolvedAt` set/clear behavior, note creation, search/priority filtering, invalid ObjectId `400`, and `404` after deletion.
- **Frontend Unit Tests (`client/src/test/App.test.jsx`):** Uses Vitest and React Testing Library to verify KPI metric calculations, demo credential quick-fill on `LoginPage`, and client-side validation inside `WorkItemModal`.
