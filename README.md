# MediSlot — Clinic Appointment Booking System

Full-stack MERN web platform (React + Vite, Express.js, MongoDB + Mongoose) for multi-speciality clinic appointment booking, patient tracking, and doctor visit management.

## Project Structure

```text
├── .env.example
├── README.md
├── backend/
│   ├── server.js
│   ├── seed.js
│   ├── .env.example
│   ├── config/
│   ├── events/
│   ├── listeners/
│   ├── middleware/
│   ├── models/
│   └── routes/
└── frontend/
    ├── .env.example
    ├── index.html
    └── src/
        ├── api/
        ├── components/
        ├── context/
        ├── data/
        └── pages/
```

## MongoDB Setup Steps

1. Start MongoDB locally (default `mongodb://127.0.0.1:27017`) or create a MongoDB Atlas cluster.
2. Copy `backend/.env.example` to `backend/.env` and configure `MONGO_URI`, `JWT_SECRET`, `PORT`, and `CLIENT_ORIGIN`.
3. Seed sample doctors (including one with `isAvailable: false`) and demo accounts:
   ```bash
   cd backend
   npm install
   npm run seed
   ```
   Seeded demo credentials (default password `123456` for all accounts):
   - **Patient**: `patient@medislot.in` / `123456`
   - **Admin**: `admin@medislot.in` / `123456`
   - **Doctors**:
     - `ananya@medislot.in` / `123456` (Dr. Ananya Sharma — General Medicine)
     - `rohan@medislot.in` / `123456` (Dr. Rohan Patel — Cardiology)
     - `meera@medislot.in` / `123456` (Dr. Meera Nair — Dermatology)
     - `vikram@medislot.in` / `123456` (Dr. Vikram Desai — Orthopedics)

## Running the Backend

```bash
cd backend
npm install
npm start
# or: node server.js
```

The Express API listens on `http://localhost:5000` (or the `PORT` defined in `backend/.env`).

## Running the Frontend

1. Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL=http://localhost:5000`.
2. Start the Vite development server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## Task 2: Lazy Loading Bundle Size Comparison

Measured with `npm run build` (`vite build`) in `/frontend`:

| Build Configuration | Main JS Bundle | Gzipped Size | Separate Lazy Chunk |
| :--- | :--- | :--- | :--- |
| Before lazy loading (`DoctorPanel` eager import) | `dist/assets/index-3w1SsN-H.js` (`279.54 kB`) | `87.43 kB` | None |
| After lazy loading (`React.lazy` + `Suspense`) | `dist/assets/index-BPqOHive.js` (`277.76 kB`) | `87.46 kB` | `dist/assets/DoctorPanel-CqRZwy1D.js` (`3.94 kB` / `1.43 kB` gzip) |

Final production build chunks after adding `AdminPanel` and `ConsultationsPage`: `index-sVkJTlOm.js` (`285.09 kB` / `89.22 kB` gzip), `DoctorPanel-BbKoqj-Y.js` (`3.51 kB`), `AdminPanel-BsIwCGpb.js` (`6.02 kB`), and `ConsultationsPage-Disdbj55.js` (`11.74 kB`).

---

## Task 3: Richardson Maturity Model Assessment

This API reaches **Level 2** of the Richardson Maturity Model. It models distinct domain resources via dedicated URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`), uses standard HTTP methods (`GET`, `POST`, `PATCH`) with proper semantics, and returns accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without including HATEOAS hypermedia control links (Level 3).

---

## Task 5(b): `GET /api/v1/doctors` Cache Response-Time Evidence

Measured against `GET http://localhost:5000/api/v1/doctors` (`node-cache` TTL = 60s, invalidated on `PATCH /api/v1/doctors/:id`):

| Run | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| :--- | :--- | :--- |
| Run 1 | 20.33 | 4.90 |
| Run 2 | 13.48 | 3.77 |
| Run 3 | 12.44 | 5.28 |
| **Average** | **15.42 ms** | **4.65 ms** |

**Interpretation:** Cache hits (`4.65 ms` average) are roughly **3.3x faster** than cache misses (`15.42 ms` average) because `node-cache` serves the pre-serialized doctor list directly from Node.js process memory without querying MongoDB.

---

## Task 5(d): Multi-Instance Scaling Analysis

When running 3 backend instances behind a load balancer, in-memory `node-cache` becomes inconsistent across instances (a doctor availability update invalidates only the receiving instance's cache, leaving stale reads on the other two), the in-process `EventEmitter` loses pending 2-second SMS reminder tasks if an instance crashes or restarts before completion, and the read-then-write slot-clash check has a race condition where two concurrent requests on different instances both pass `findOne` and double-book the same slot. To preserve **stateless service design** (where any instance can serve any request without local state), replace `node-cache` with a shared **Redis** cache, replace the local `EventEmitter` with a durable external message queue such as **BullMQ (Redis)** or **RabbitMQ**, and enforce slot uniqueness at the database layer using a **MongoDB partial unique compound index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }` (or a multi-document transaction).
