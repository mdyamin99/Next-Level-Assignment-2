# 🎪 EventHive — Event Booking API

> **A RESTful API for discovering events and booking tickets, built with Express 5 + TypeScript + PostgreSQL.**

[![Live](https://img.shields.io/badge/Live-EventHive-8b5cf6?style=flat-square&logo=vercel)](https://event-hive-beige.vercel.app)
![Express](https://img.shields.io/badge/Express-5.x-000000?style=flat-square&logo=express&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?style=flat-square&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169e1?style=flat-square&logo=postgresql&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

**🌐 Live:** <https://event-hive-beige.vercel.app>
**🎥 Interview Video:** [Google Drive](https://drive.google.com/drive/folders/1VTXow_hLutT9UD5pYC8HffmsGztMVduJ?usp=drive_link)

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Screenshot](#-screenshot)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Dependencies](#-dependencies)
- [Live Deployment & Links](#-live-deployment--links)
- [Setup Instructions (Local)](#-setup-instructions-local)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)
- [Database Schema](#-database-schema)
- [API Documentation](#-api-documentation)
- [Endpoint Summary](#-endpoint-summary)
- [Why These Technologies](#-why-these-technologies)
- [Challenges Faced](#-challenges-faced)
- [Challenges Solved](#-challenges-solved)
- [Deployment (Vercel)](#-deployment-vercel)

---

## 📖 Overview

EventHive is a backend service for an event ticketing platform. It exposes a versioned REST API (`/api/v1`) covering:

- **Authentication** — signup and login with hashed passwords (bcrypt) and signed JWT access tokens.
- **Events** — organizers can create, update, and delete their own events; anyone can list/search and view a single event (with organizer details joined in).
- **Bookings** — authenticated users book tickets for future events, view their booking history, and cancel bookings (seats are restored automatically).

It supports two roles — **organizers** (create/manage events) and **attendees** (browse and book tickets) — with JWT-based authentication, seat-availability control, and a uniform JSON response envelope for every endpoint.

Key behaviours implemented in the service layer:

- Seat inventory is decremented atomically on booking and restored on cancellation.
- Bookings are blocked for past events, fully-booked events, and an organizer's own event.
- Events with confirmed bookings cannot be deleted.
- Event creation/update validates every field and keeps `available_seats` consistent with `total_seats` minus confirmed tickets sold.

---

## 📸 Screenshot

![EventHive API screenshot](./docs/screenshot.png)

> A sample request against the live API — `GET /api/v1/events` returning the standard success envelope with event data.
>
> 💡 **To add your own:** capture a request from Postman / Thunder Client / Bruno (or your frontend), save it as `docs/screenshot.png`, and it will appear here automatically. Keep it around 1200px wide for a crisp render.

---

## ✨ Features

- **🔐 JWT Authentication** — signup & login, bcrypt password hashing (cost 10), signed access tokens with expiry.
- **👥 Role-based Authorization** — two roles (`attendee`, `organizer`) with route-level guards: organizer-only event CRUD, public event browsing, and protected booking routes.
- **🎪 Event Management** — organizers can create, partially update (`PATCH`), and delete their events; ownership is enforced at the service layer.
- **🔍 Event Search & Discovery** — case-insensitive search across title and description, newest-first listing, single-event fetch with organizer details.
- **🎟️ Ticket Booking** — book tickets for future events with automatic `total_price` calculation (`price × tickets`).
- **💺 Atomic Seat Control** — `available_seats` is decremented with a conditional SQL update (`WHERE available_seats >= $1`), so overselling can never happen even under concurrent requests; cancellation restores the seats.
- **🚫 Booking Rules** — blocks booking for past events, fully-booked events, and an organizer's own event.
- **🧾 Booking History** — each user sees only their own bookings with nested event details, newest first.
- **❌ Safe Cancellation** — cancel only your own, non-cancelled booking before the event starts; seats are returned automatically.
- **🔒 Protected Deletes** — events with confirmed bookings cannot be deleted.
- **📐 Uniform Response Envelope** — every success and error response follows the same `{ success, message, data }` shape.
- **🗂️ Centralized Error Handling** — custom `AppError` + global error handler middleware with meaningful HTTP status codes (400/401/403/404/409/500).
- **🗄️ Zero-config Database Bootstrap** — tables (`users`, `events`, `bookings`) with CHECK constraints are created automatically on boot — no migration tool needed.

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

## 📦 Dependencies

### Runtime dependencies

| Package            | Purpose                                                              |
| ------------------ | -------------------------------------------------------------------- |
| `express`          | Web framework — routing, middleware, HTTP handling (v5)              |
| `pg`               | PostgreSQL client with a reusable connection pool                    |
| `jsonwebtoken`     | Sign & verify JWT access tokens                                      |
| `bcryptjs`         | Hash and compare passwords (pure-JS, no native build)                |
| `dotenv`           | Load `.env` variables into `process.env`                             |
| `cookie-parser`    | Parse cookies (available for cookie-based auth extension)            |
| `tsup`             | Bundle `src/server.ts` → `dist/server.js` for production            |
| `tsx`              | Instant TypeScript dev runner with watch mode                       |

### Dev / type dependencies

| Package            | Purpose                                            |
| ------------------ | -------------------------------------------------- |
| `typescript`       | Type checking & compile-time safety               |
| `@types/express`   | Type definitions for Express 5                    |
| `@types/pg`        | Type definitions for the `pg` driver               |
| `@types/jsonwebtoken` | Type definitions for JWT                       |
| `@types/cookie-parser` | Type definitions for cookie-parser            |
| `@types/node`      | Type definitions for Node.js APIs                  |

---

## 🌍 Live Deployment & Links

| Resource            | Link                                                                          |
| ------------------- | ----------------------------------------------------------------------------- |
| 🌐 **Live API**     | <https://event-hive-beige.vercel.app>                                        |
| 📡 Base URL         | `https://event-hive-beige.vercel.app/api/v1`                                 |
| 🎥 Interview Video  | <https://drive.google.com/drive/folders/1VTXow_hLutT9UD5pYC8HffmsGztMVduJ?usp=drive_link> |
| 📄 `.env.example`   | [./.env.example](./.env.example)                                             |

> All endpoints below are relative to the base URL, e.g. `https://event-hive-beige.vercel.app/api/v1/events`.

---

## 🚀 Setup Instructions (Local)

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

| Script          | Description                                     |
| --------------- | ----------------------------------------------- |
| `npm run dev`   | Start the server in watch mode with `tsx`       |
| `npm run build` | Bundle the app for production into `dist/`      |
| `npm start`     | Run the built production bundle                 |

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

Each module follows the **controller → service → database** separation, keeping route handlers thin and business logic testable.

---

## 🗄 Database Schema

Tables are created automatically on boot (`CREATE TABLE IF NOT EXISTS`):

**users** — `id`, `name`, `email` (unique), `password` (bcrypt hash), `role` (`attendee` | `organizer`), `created_at`, `updated_at`

**events** — `id`, `title`, `description`, `category`, `date` (timestamptz), `location`, `total_seats` (> 0), `available_seats` (0 … total_seats), `price` (≥ 0), `organizer_id → users.id`, `created_at`, `updated_at`

**bookings** — `id`, `event_id → events.id` (CASCADE delete), `attendee_id → users.id`, `tickets_booked` (> 0), `total_price` (≥ 0), `status` (`confirmed` | `cancelled`), `created_at`, `updated_at`

Data integrity is enforced at the database level with `CHECK` constraints and foreign keys, not just in application code.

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
| `description`  | string |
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

## 🎯 Why These Technologies

| Technology      | Why I chose it                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Express 5**   | Minimal, well-documented, and the standard for building REST APIs in Node. Version 5 brings native async error handling and better router semantics, which reduces boilerplate error code. |
| **TypeScript**  | Catches bugs at compile time — wrong request payload shapes, null handling, and service-layer return types are all validated before the code ever runs. Makes the layered architecture safer to refactor. |
| **PostgreSQL**  | A ticketing system is highly relational (users → events → bookings) and needs real transactional integrity. `CHECK` constraints, foreign keys, and atomic `UPDATE` statements let the database itself guarantee no overselling. |
| **Neon (Serverless Postgres)** | Free tier, serverless scaling, and a simple connection string that works identically in local dev and on Vercel. |
| **JWT**         | Stateless authentication — the API stays scalable without server-side sessions, and roles (`attendee`/`organizer`) travel inside the token for instant authorization checks. |
| **bcryptjs**    | Industry-standard password hashing with a per-user salt; pure JS so it deploys anywhere without native build tools. |
| **tsx + tsup**  | `tsx` gives instant hot-reload in development, while `tsup` bundles everything into a single `dist/server.js` for a fast, dependency-light Vercel deployment. |
| **Vercel**      | Zero-config deploys from Git with free HTTPS, environment variable management, and first-class Node.js runtime support. |

---

## 🧗 Challenges Faced

1. **Race condition on seat booking** — Initially seats were checked in JS and then updated in a separate query. Two concurrent requests could both read the same `available_seats` and oversell the event.
2. **Vercel + PostgreSQL cold starts & connection limits** — Serverless functions create many short-lived instances; a naively created `Pool` per request exhausted Neon's connection limit and caused 500s.
3. **Express 5 migration quirks** — Error handling for rejected async handlers and changed route-path syntax behaved differently from Express 4 tutorials/Stack Overflow answers.
4. **TypeScript + ESM interop** — The project uses `"type": "module"`, and some CommonJS dependencies (`pg`, `bcryptjs`) needed a `createRequire` banner in the tsup build to avoid `require is not defined` errors at runtime.
5. **Keeping `available_seats` consistent** — Updating `total_seats` from an organizer could push capacity below already-sold tickets, violating the DB `CHECK` constraint and returning an ugly 500.
6. **Uniform error responses** — Validation errors, DB errors, and JWT errors were originally leaking different shapes (and sometimes raw stack traces) to the client.
7. **Timezone-safe event dates** — Comparing event dates against "now" across serverless regions and `TIMESTAMPTZ` needed careful `Date` parsing to avoid rejecting valid future events.

---

## ✅ Challenges Solved

1. **Atomic seat decrement** — Replaced the read-then-write approach with a single conditional update:
   `UPDATE events SET available_seats = available_seats - $1 WHERE id = $2 AND available_seats >= $1` — if `rowCount === 0`, the booking is rejected with `400 Insufficient seats`. Overselling is now impossible, no matter how many requests arrive at once.
2. **Single shared connection pool** — One module-level `pg Pool` is reused by every request, and the schema is created idempotently (`CREATE TABLE IF NOT EXISTS`) on boot, so no migration step or per-request connection spike is needed.
3. **Centralized error handling** — Custom `AppError(status, message)` thrown from services is caught by a single `globalErrorHandler` middleware, so every failure returns the same `{ success: false, message }` envelope with the right HTTP status.
4. **Layered architecture** — Controllers validate/parse input, services own the business rules, and routes only wire up auth guards. Ownership checks (e.g. only the event's organizer can update/delete it, only the booking's owner can cancel it) live in one place instead of being scattered.
5. **Data integrity at the DB level** — `CHECK` constraints (`total_seats > 0`, `available_seats` between 0 and `total_seats`, `price >= 0`, valid `role`/`status` enums) plus FK `CASCADE` rules mean the database refuses invalid states even if application code has a bug.
6. **Business-rule guards** — Bookings are blocked for past events, sold-out events, and an organizer's own event; events with confirmed bookings can't be deleted; re-cancelling returns `409`.
7. **Clean production build** — `tsup` bundles to a single ESM file with a `createRequire` banner for CJS deps, and `vercel.json` routes all traffic to `dist/server.js`, making the deploy deterministic and fast.
8. **Environment safety** — Typed config in `src/config/env.ts` validates required variables at startup, and `.env` is git-ignored with a documented `.env.example`.

---

## ☁️ Deployment (Vercel)

- `npm run build` bundles `src/server.ts` into `dist/server.js` with **tsup** (ESM, with a `createRequire` banner for CJS deps).
- `vercel.json` builds `dist/server.js` with `@vercel/node` and routes **all** traffic (`/(.*)`) to it.
- Set the environment variables from [`.env.example`](./.env.example) in the Vercel project settings (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`).
- The database schema is created automatically on the first request/boot, so no separate migration step is required.

---

## 📝 Suggested Repository Description

For the GitHub repository *About* field (Settings → General → Description), pick one below — all are within GitHub's **350-character** limit.

**Full-featured (recommended)**

```
EventHive — Event Booking API built with Express 5, TypeScript & PostgreSQL. JWT auth, role-based access (organizer/attendee), atomic seat booking, zero-config DB bootstrap. Live: https://event-hive-beige.vercel.app
```

**Short**

```
REST API for event discovery & ticket booking — Express 5 + TypeScript + PostgreSQL with JWT auth and atomic seat control.
```

**Compact (single line)**

```
EventHive — Event Booking API | Express 5 + TypeScript + PostgreSQL | JWT auth, role-based access, atomic seat booking | Live: https://event-hive-beige.vercel.app
```

**Tech-focused**

```
Production-ready event ticketing REST API: Express 5, TypeScript, PostgreSQL (Neon), JWT + bcrypt, atomic seat inventory, deployed on Vercel.
```

> 💡 **How to set it:** GitHub → your repository → **About** (right-hand sidebar) → **⚙ (edit)** → paste into *Description* → *Save*. You can also add up to 3 topics there (e.g. `express`, `typescript`, `postgresql`, `rest-api`, `jwt`).
