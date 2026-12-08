# MediSlot — Clinic Appointment Booking System

**ITUE301: Advanced Web Development Frameworks | Set B**  
Full-stack clinic appointment platform built with **React (Vite)**, **Express.js**, **MongoDB + Mongoose**, **JWT (`jsonwebtoken`)**, **bcrypt**, **`node-cache`**, and **Node.js `EventEmitter`**.

---

## Project Structure

```text
itue301-exam-24IT063-C1/
├── .env.example
├── .gitignore
├── MediSlot_Postman_Collection.json
├── README.md
├── backend/
│   ├── .env.example
│   ├── config/db.js
│   ├── controllers/
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   ├── utils/
│   │   ├── cache.js
│   │   └── dateUtils.js
│   ├── seed.js
│   └── server.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── components/
        │   ├── AppointmentCard.jsx
        │   ├── NavBar.jsx
        │   └── ProtectedRoute.jsx
        ├── context/AuthContext.jsx
        ├── pages/
        │   ├── BookAppointmentPage.jsx
        │   ├── DoctorPanel.jsx
        │   ├── LoginPage.jsx
        │   └── MyAppointmentsPage.jsx
        └── services/api.js
```

---

## MongoDB Setup Steps

1. Install and start **MongoDB Community Server** locally (default port `27017`), or create a **MongoDB Atlas** cluster and copy its connection string.
2. Verify MongoDB is running:
   ```bash
   mongosh --eval "db.runCommand({ ping: 1 })"
   ```
3. Configure `MONGO_URI` in `backend/.env` (e.g., `mongodb://127.0.0.1:27017/medislot_db`).
4. Seed initial doctors (3 available + 1 with `isAvailable: false`), demo accounts, and sample appointments:
   ```bash
   cd backend
   npm run seed
   ```

**Seeded Demo Credentials:**
- **Patient:** `patient@medislot.com` / `Patient@123` (role: `patient`)
- **Second Patient:** `riya@medislot.com` / `Patient@123` (role: `patient`)
- **Doctor:** `doctor@medislot.com` / `Doctor@123` (role: `doctor`)
- **Admin:** `admin@medislot.com` / `Admin@123` (role: `admin` — accesses `/api-verify` verification console)

---

## Run Instructions

### 1. Backend (`/backend`)

```bash
cd backend
cp .env.example .env
# Edit .env with your MONGO_URI, JWT_SECRET, and PORT=5000
npm install
npm run seed
npm start
# Or directly: node server.js
```

The backend API runs on `http://localhost:5000`.

### 2. Frontend (`/frontend`)

```bash
cd frontend
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:5000
npm install
npm run dev
```

To build and preview the production bundle (including split lazy chunks):
```bash
npm run build
npm run preview
```

---

## REST API & Richardson Maturity Model (Task 3)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash, role always `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Verify credentials and issue 1h JWT (`{ id, role }`) |
| `GET` | `/api/v1/doctors` | Public | List doctors with consultation fees (60s `node-cache`) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Book appointment, compute fee, emit reminder event |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient appointments (populated & sorted) |
| `GET` | `/api/v1/appointments` | Doctor / Admin | List clinic appointments for doctor status workflow |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel a `booked` appointment (`403` if not owner) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Forward-only transition (`booked → checked-in → in-consultation → completed`) |

### Richardson Maturity Model Level

This API reaches **Level 2 (HTTP Verbs + Resource URIs + Status Codes)** of the Richardson Maturity Model because each entity is exposed via distinct resource URIs (`/api/v1/doctors`, `/api/v1/appointments/my`) manipulated with standard HTTP methods (`GET`, `POST`, `PATCH`). It communicates outcomes semantically using status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), while stopping short of Level 3 since responses do not embed HATEOAS hypermedia control links.

---

## Task 2: Lazy Loading & Bundle-Size Measurement

`DoctorPanel` is code-split using `React.lazy(() => import('./pages/DoctorPanel'))` and wrapped in `<Suspense fallback={...}>` so patient routes do not download doctor-only code upfront.

| Build Stage | Main JS Bundle | Main JS Size (Raw / Gzip) | Separate `DoctorPanel` Chunk |
| :--- | :--- | :--- | :--- |
| **Before `React.lazy`** (static import) | `dist/assets/index-DTsiccgN.js` | **185.21 kB** (gzip: 59.30 kB) | None (bundled in main JS) |
| **After `React.lazy` + `Suspense`** | `dist/assets/index-B0JGiToC.js` | **184.20 kB** (gzip: 59.28 kB) | `dist/assets/DoctorPanel-_7Rlarks.js` (**4.09 kB**, gzip: 1.48 kB) |

---

## Task 5: Caching Response-Time Evidence

Measured via sequential HTTP calls against `GET /api/v1/doctors` (cache invalidated via `PATCH /api/v1/doctors/:id` between MISS runs, then served from `node-cache` with 60s TTL):

| Trial | `X-Cache: MISS` (MongoDB Query) | `X-Cache: HIT` (`node-cache`) |
| :--- | :--- | :--- |
| Run 1 | 3.32 ms | 0.71 ms |
| Run 2 | 2.33 ms | 0.68 ms |
| Run 3 | 3.69 ms | 0.69 ms |
| **Average** | **3.11 ms** | **0.69 ms** |

**Interpretation:** Serving `GET /api/v1/doctors` from in-memory `node-cache` reduced average HTTP response time from **3.11 ms** to **0.69 ms** (~4.5× faster) by eliminating MongoDB query execution, network I/O, and Mongoose deserialization on repeated morning-rush reads.

---

## Task 5: Non-Blocking EventEmitter Verification

Observed backend console log when `POST /api/v1/appointments` saves an appointment and emits `appointment-booked`:

```text
[REMINDER] start [2026-12-08T08:17:25.212Z] Sending SMS reminder for MS1796717845206695 (Dr. Ananya Mehta on 2026-12-20 at 10:00)
[POST] /api/v1/appointments 201 10.20 ms
...
[REMINDER] done [2026-12-08T08:17:27.217Z] SMS reminder delivered for MS1796717845206695
```

The `requestLogger` records the `201` HTTP response in **10.20 ms**, nearly 2 full seconds before `[REMINDER] done` finishes asynchronously.

---

## Task 5: Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running three Express instances behind a load balancer breaks stateful in-process assumptions: each instance has an isolated `node-cache` (so invalidating `'doctors:all'` on Instance A leaves stale availability data cached on Instances B and C), an in-process `EventEmitter` only notifies listeners in the originating instance (and drops queued SMS reminders if that container crashes), and the `findOne` + `create` slot-clash check suffers from a race condition when two simultaneous requests hit different instances and both see the slot as free. To maintain **stateless service design**, replace `node-cache` with a shared external **Redis** cache, replace the in-process `EventEmitter` with a durable distributed message broker/queue (**Redis Streams / BullMQ / RabbitMQ**), and enforce slot uniqueness atomically in MongoDB using a **partial unique compound index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }` (or a Redis distributed lock). Because stateless services must never hold authoritative mutable state or unpersisted side-effect work in local process memory, externalizing cache, job queues, and concurrency locks ensures any load-balanced instance behaves identically and safely.
