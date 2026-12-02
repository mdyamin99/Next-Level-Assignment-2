# 🎪 EventHive — Event Booking API

A RESTful API for discovering events and booking tickets, built with **Express 5 + TypeScript + PostgreSQL**. It supports two roles — **organizers** (create/manage events) and **attendees** (browse and book tickets) — with JWT-based authentication, seat-availability control, and a uniform JSON response envelope.

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Live Deployment](#-live-deployment)
- [Interview Video](#-interview-video)
- [Tech Stack](#-tech-stack)
- [Setup Instructions](#-setup-instructions)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)
- [Database Schema](#-database-schema)
- [API Documentation](#-api-documentation)
  - [Response Envelope](#response-envelope)
  - [Authentication](#authentication)
  - [Error Handling](#error-handling)
  - [Auth Endpoints](#1-auth-endpoints)
  - [Event Endpoints](#2-event-endpoints)
  - [Booking Endpoints](#3-booking-endpoints)
- [Deployment (Vercel)](#-deployment-vercel)

---

## 📖 Overview

EventHive is a backend service for an event ticketing platform. It exposes a versioned REST API (`/api/v1`) covering:

- **Authentication** — signup and login with hashed passwords (bcrypt) and signed JWT access tokens.
- **Events** — organizers can create, update, and delete their own events; anyone can list/search and view a single event (with organizer details joined in).
- **Bookings** — authenticated users book tickets for future events, view their booking history, and cancel bookings (seats are restored automatically).

Key behaviours implemented in the service layer:

- Seat inventory is decremented atomically on booking and restored on cancellation.
- Bookings are blocked for past events, fully-booked events, and an organizer's own event.
- Events with confirmed bookings cannot be deleted.
- Event creation/update validates every field and keeps `available_seats` consistent with `total_seats` minus confirmed tickets sold.

---

## 🌐 Live Deployment

**Base URL:** `https://event-hive-beige.vercel.app`

All endpoints below are relative to this base URL, e.g. `https://event-hive-beige.vercel.app/api/v1/events`.

---

## 🎥 Interview Video

<a href="https://drive.google.com/drive/folders/1VTXow_hLutT9UD5pYC8HffmsGztMVduJ?usp=drive_link">▶️ Watch the interview walkthrough (Google Drive)</a>

Video link: <https://drive.google.com/drive/folders/1VTXow_hLutT9UD5pYC8HffmsGztMVduJ?usp=drive_link>

> 📁 The video is hosted in a Google Drive folder. Open the folder and play the video — make sure the link is shared with *"Anyone with the link"* so viewers without access don't hit a permission wall.

---

## 🛠 Tech Stack

| Layer      | Technology                                                        |
| ---------- | ----------------------------------------------------------------- |
| Runtime    | Node.js (ESM)                                                     |
| Framework  | Express 5                                                         |
| Language   | TypeScript (tsx in dev, tsup for production build)                |
| Database   | PostgreSQL (Neon) via `pg` connection pool                         |
| Auth       | JWT (`jsonwebtoken`) + `bcryptjs` password hashing                |
| Config     | `dotenv`                                                          |
| Deploy     | Vercel (`@vercel/node` serving the bundled `dist/server.js`)      |

---

## 🚀 Setup Instructions

### Prerequisites

- **Node.js** ≥ 18
- **PostgreSQL** database (a free [Neon](https://neon.tech) or Supabase instance works, or a local Postgres)

### 1. Clone & install

```bash
git clone <your-repo-url>
cd EventHive-Assignment-2
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your own values (see [Environment Variables](#-environment-variables)).

### 3. Run the development server

```bash
npm run dev
```

The API starts on `http://localhost:4000` (or the port in `PORT`). On startup the app connects to Postgres and **automatically creates the `users`, `events`, and `bookings` tables** if they don't exist — no manual migration step is needed.

### 4. Production build

```bash
npm run build   # bundles src/server.ts -> dist/server.js with tsup
npm start       # node dist/server.js
```

### Available scripts

| Script        | Description                                       |
| ------------- | ------------------------------------------------- |
| `npm run dev` | Start the server in watch mode with `tsx`         |
| `npm run build` | Bundle the app for production into `dist/`        |
| `npm start`   | Run the built production bundle                   |

---

## 🔐 Environment Variables

Copy `.env.example` to `.env` and provide:

```env
# Server
PORT=4000

# PostgreSQL connection string (e.g. Neon, Supabase, local Postgres)
DATABASE_URL=postgresql://user:password@localhost:5432/eventhive?sslmode=require

# JWT auth
JWT_SECRET=change-me-to-a-long-random-secret
JWT_EXPIRES_IN=7d
```

| Variable         | Required | Default | Description                                              |
| ---------------- | -------- | ------- | -------------------------------------------------------- |
| `PORT`           | Yes      | `4000`  | Port the Express server listens on                       |
| `DATABASE_URL`   | Yes      | —       | Full PostgreSQL connection string                         |
| `JWT_SECRET`     | Yes      | —       | Secret used to sign access tokens                         |
| `JWT_EXPIRES_IN` | No       | `7d`    | JWT lifetime, any value accepted by `jsonwebtoken` (`7d`, `24h`, …) |

> ⚠️ Never commit `.env`. It is excluded via `.gitignore`.

---

## 📂 Project Structure

```
src/
├── server.ts                 # Entry point: init DB + start Express
├── app.ts                    # Express app, body parsing, route mounting
├── config/
│   ├── db.ts                 # pg Pool + auto table creation (initDB)
│   └── env.ts                # dotenv loading + typed config
├── middleware/
│   ├── auth.ts               # Role-based JWT guard factory
│   └── globalErrorHandler.ts  # Centralized error responder
├── modules/
│   ├── auth/                 # signup / login        (controller, service, routes, types)
│   ├── event/                # event CRUD + search
│   └── booking/              # book / list / cancel
├── types/                    # Role types + USER_ROLE constants
└── utils/                    # AppError, sendResponse
```

---

## 🗄 Database Schema

Tables are created automatically on boot (`CREATE TABLE IF NOT EXISTS`):

**users** — `id`, `name`, `email` (unique), `password` (bcrypt hash), `role` (`attendee` | `organizer`), `created_at`, `updated_at`

**events** — `id`, `title`, `description`, `category`, `date` (timestamptz), `location`, `total_seats` (> 0), `available_seats` (0 … total_seats), `price` (≥ 0), `organizer_id → users.id`, `created_at`, `updated_at`

**bookings** — `id`, `event_id → events.id` (CASCADE delete), `attendee_id → users.id`, `tickets_booked` (> 0), `total_price` (≥ 0), `status` (`confirmed` | `cancelled`), `created_at`, `updated_at`

---

## 📚 API Documentation

### Response Envelope

Every endpoint — success or failure — returns the same JSON shape:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": []
}
```

### Authentication

Protected routes require a JWT in the request header:

```
Authorization: Bearer <access_token>
```

- Tokens are issued by `POST /api/v1/auth/login` and carry `{ id, role }`.
- Roles: `attendee` (default at signup) and `organizer`.
- Route guards:
  - **organizer only** → event create/update/delete
  - **organizer or attendee** → all booking routes
  - **public** → signup, login, event listing/detail

### Error Handling

Errors use the same envelope with `success: false`:

```json
{
  "success": false,
  "message": "Insufficient seats"
}
```

> Error responses carry only `success` and `message` (the `data` field is omitted). The schema also reserves an `error` field for future use.

| Status | Meaning                                                        |
| ------ | -------------------------------------------------------------- |
| 400    | Validation failure, invalid id, insufficient seats, event passed, event has confirmed bookings |
| 401    | Missing / invalid / expired token, or wrong email & password   |
| 403    | Wrong role, not the event owner, organizer booking own event, booking belongs to another user |
| 404    | Event or booking not found                                     |
| 409    | Email already registered, booking already cancelled             |
| 500    | Internal Server Error                                          |

---

### 1. Auth Endpoints

#### `POST /api/v1/auth/signup`

Create a new user. **Public.**

**Request body**

| Field      | Type   | Required | Notes                                        |
| ---------- | ------ | -------- | -------------------------------------------- |
| `name`     | string | ✅       |                                              |
| `email`    | string | ✅       | Must be unique                               |
| `password` | string | ✅       | Hashed with bcrypt (cost 10)                 |
| `role`     | string | ❌       | `attendee` \| `organizer` — defaults to `attendee` |

```bash
curl -X POST https://event-hive-beige.vercel.app/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"secret123","role":"attendee"}'
```

**`201 Created`**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "attendee",
    "created_at": "2026-01-01T00:00:00.000Z",
    "updated_at": "2026-01-01T00:00:00.000Z"
  }
}
```

**Errors:** `400` invalid/missing fields or invalid role · `409` email already registered

---

#### `POST /api/v1/auth/login`

Exchange credentials for a JWT. **Public.**

**Request body**

| Field      | Type   | Required |
| ---------- | ------ | -------- |
| `email`    | string | ✅       |
| `password` | string | ✅       |

```bash
curl -X POST https://event-hive-beige.vercel.app/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com","password":"secret123"}'
```

**`200 OK`**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "attendee"
    }
  }
}
```

**Errors:** `400` invalid payload · `401` invalid email or password

---

### 2. Event Endpoints

#### `POST /api/v1/events` 🔒 organizer

Create an event owned by the authenticated organizer.

**Request body**

| Field         | Type   | Required | Validation                                   |
| ------------- | ------ | -------- | -------------------------------------------- |
| `title`       | string | ✅       | non-empty                                    |
| `description`  | string | ✅       | non-empty                                    |
| `category`    | string | ✅       | non-empty                                    |
| `date`        | string | ✅       | parseable date/time (ISO-8601 recommended)   |
| `location`    | string | ✅       | non-empty                                    |
| `total_seats` | number | ✅       | positive integer                             |
| `price`       | number | ✅       | finite, ≥ 0                                 |

`available_seats` is set equal to `total_seats` automatically.

```bash
curl -X POST https://event-hive-beige.vercel.app/api/v1/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"title":"Tech Summit 2026","description":"A full-day tech conference","category":"Technology","date":"2026-06-01T09:00:00.000Z","location":"Dhaka Convention Center","total_seats":200,"price":25.5}'
```

**`201 Created`** → returns the full created event row (`id`, `title`, `description`, `category`, `date`, `location`, `total_seats`, `available_seats`, `price`, `organizer_id`, `created_at`, `updated_at`).

**Errors:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer

---

#### `GET /api/v1/events` 🌐 public

List all events, newest first.

**Query parameters**

| Param    | Type   | Required | Description                                              |
| -------- | ------ | -------- | -------------------------------------------------------- |
| `search` | string | ❌       | Case-insensitive match against `title` or `description`   |

```bash
curl "https://event-hive-beige.vercel.app/api/v1/events?search=tech"
```

**`200 OK`** → `data` is an array of event rows ordered by `created_at DESC`.

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "Tech Summit 2026",
      "description": "A full-day tech conference",
      "category": "Technology",
      "date": "2026-06-01T09:00:00.000Z",
      "location": "Dhaka Convention Center",
      "total_seats": 200,
      "available_seats": 200,
      "price": "25.50",
      "organizer_id": 2,
      "created_at": "2026-01-01T00:00:00.000Z",
      "updated_at": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

---

#### `GET /api/v1/events/:id` 🌐 public

Fetch a single event together with its organizer.

```bash
curl https://event-hive-beige.vercel.app/api/v1/events/1
```

**`200 OK`**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "Tech Summit 2026",
    "description": "A full-day tech conference",
    "category": "Technology",
    "date": "2026-06-01T09:00:00.000Z",
    "location": "Dhaka Convention Center",
    "total_seats": 200,
    "available_seats": 197,
    "price": "25.50",
    "organizer_id": 2,
    "organizer": {
      "id": 2,
      "name": "Event Organizers Ltd",
      "email": "organizer@example.com"
    },
    "created_at": "2026-01-01T00:00:00.000Z",
    "updated_at": "2026-01-01T00:00:00.000Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

---

#### `PATCH /api/v1/events/:id` 🔒 organizer (owner)

Partially update an event. Only the event's owner organizer may update it. Send only the fields you want to change.

**Request body** (all optional, same validation as create)

| Field         | Type   |
| ------------- | ------ |
| `title`       | string |
| `description` | string |
| `category`    | string |
| `date`        | string |
| `location`    | string |
| `total_seats` | number |
| `price`       | number |

> If `total_seats` is provided, `available_seats` is recalculated as `total_seats − confirmed tickets sold`.

```bash
curl -X PATCH https://event-hive-beige.vercel.app/api/v1/events/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"price":30,"total_seats":250}'
```

**`200 OK`** → returns the updated event row.

**Errors:** `400` validation failure / invalid id / new capacity below tickets sold · `401` missing or invalid token · `403` caller is not an organizer, or `Not the owner` · `404` event not found

---

#### `DELETE /api/v1/events/:id` 🔒 organizer (owner)

Delete an event owned by the authenticated organizer. Blocked while confirmed bookings exist.

```bash
curl -X DELETE https://event-hive-beige.vercel.app/api/v1/events/1 \
  -H "Authorization: Bearer <TOKEN>"
```

**`200 OK`**

```json
{ "success": true, "message": "Event deleted successfully", "data": null }
```

**Errors:** `400` invalid id, or `Event has confirmed bookings` · `401` missing or invalid token · `403` caller is not an organizer, or `Not the owner` · `404` event not found

---

### 3. Booking Endpoints

All booking routes require authentication as `attendee` **or** `organizer`.

#### `POST /api/v1/bookings` 🔒 attendee | organizer

Book tickets for a future event.

**Request body**

| Field           | Type   | Required | Validation                                  |
| --------------- | ------ | -------- | ------------------------------------------- |
| `event_id`      | number | ✅       | positive integer                            |
| `tickets_booked` | number | ✅       | positive integer                            |

```bash
curl -X POST https://event-hive-beige.vercel.app/api/v1/bookings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"event_id":1,"tickets_booked":2}'
```

**`201 Created`**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 5,
    "event_id": 1,
    "attendee_id": 1,
    "tickets_booked": 2,
    "total_price": "51.00",
    "status": "confirmed",
    "created_at": "2026-01-01T00:00:00.000Z",
    "updated_at": "2026-01-01T00:00:00.000Z"
  }
}
```

`total_price = event price × tickets_booked`. Seats are decremented atomically.

**Errors:**

| Status | Message                          | Cause                                          |
| ------ | -------------------------------- | ---------------------------------------------- |
| 400    | Validation failure               | Missing or non-integer fields                  |
| 400    | Event already passed             | Event date is in the past                      |
| 400    | Insufficient seats               | Not enough available seats (double-checked atomically) |
| 403    | Organizer booking own event      | The caller owns the event                      |
| 404    | Event not found                  | Unknown `event_id`                             |
| 401/403 | Token / role errors            | Missing/invalid token or disallowed role        |

---

#### `GET /api/v1/bookings` 🔒 attendee | organizer

List the authenticated user's bookings, newest first.

```bash
curl https://event-hive-beige.vercel.app/api/v1/bookings \
  -H "Authorization: Bearer <TOKEN>"
```

**`200 OK`**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 5,
      "event": {
        "id": 1,
        "title": "Tech Summit 2026",
        "date": "2026-06-01T09:00:00.000Z",
        "location": "Dhaka Convention Center"
      },
      "tickets_booked": 2,
      "total_price": "51.00",
      "status": "confirmed",
      "created_at": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

**Errors:** `401` missing/invalid token · `403` disallowed role

---

#### `PATCH /api/v1/bookings/:id/cancel` 🔒 attendee | organizer

Cancel one of **your own** bookings before the event date. Seats are returned to the event.

```bash
curl -X PATCH https://event-hive-beige.vercel.app/api/v1/bookings/5/cancel \
  -H "Authorization: Bearer <TOKEN>"
```

**`200 OK`** → returns the booking row with `status: "cancelled"`.

**Errors:**

| Status | Message                          | Cause                                        |
| ------ | -------------------------------- | -------------------------------------------- |
| 400    | Invalid id                       | Non-numeric or out-of-range `:id`            |
| 400    | Event already passed            | Cancellation after the event started        |
| 403    | Booking belongs to another user  | Booking belongs to a different user           |
| 404    | Booking not found                | Unknown `:id`                                |
| 409    | Already cancelled                | Booking was cancelled previously             |
| 401/403 | Token / role errors            | Missing/invalid token or disallowed role      |

---

## 📡 Endpoint Summary

| Method | Endpoint                      | Auth            | Description                        |
| ------ | ----------------------------- | --------------- | ---------------------------------- |
| POST   | `/api/v1/auth/signup`         | Public          | Register a user                    |
| POST   | `/api/v1/auth/login`         | Public          | Login, receive JWT                 |
| POST   | `/api/v1/events`             | Organizer       | Create an event                    |
| GET    | `/api/v1/events`             | Public          | List/search events                 |
| GET    | `/api/v1/events/:id`         | Public          | Get event with organizer details   |
| PATCH  | `/api/v1/events/:id`         | Organizer owner | Update an event                    |
| DELETE | `/api/v1/events/:id`         | Organizer owner | Delete an event                    |
| POST   | `/api/v1/bookings`           | Any authed user | Book tickets                       |
| GET    | `/api/v1/bookings`           | Any authed user | My bookings                        |
| PATCH  | `/api/v1/bookings/:id/cancel` | Any authed user | Cancel my booking                  |

---

## ☁️ Deployment (Vercel)

- `npm run build` bundles `src/server.ts` into `dist/server.js` with **tsup** (ESM, with a `createRequire` banner for CJS deps).
- `vercel.json` builds `dist/server.js` with `@vercel/node` and routes **all** traffic (`/(.*)`) to it.
- Set the environment variables from [`.env.example`](./.env.example) in the Vercel project settings (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`).
- The database schema is created automatically on the first request/boot, so no separate migration step is required.
