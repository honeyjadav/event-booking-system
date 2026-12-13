# TicketHub: Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata. Users can register, browse and search upcoming events, book tickets and cancel bookings. Admins can create, edit and delete events and add seats.

The backend was built **test-first** (Red → Green → Refactor), guided by a written specification with numbered acceptance criteria ([`docs/SPEC.md`](docs/SPEC.md)). Test names and commit messages carry the spec IDs, such as `[BKG-6]`.

- **Backend:** Node.js, Express 5, Mongoose (MongoDB), JWT, Jest and Supertest, in plain JavaScript
- **Frontend:** React (Vite), Tailwind CSS, React Router, Axios
- **Not deployed:** the live link is optional, so the app runs locally (see Setup).

## Screenshots

| Login | Events dashboard |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Book tickets | My Bookings |
|---|---|
| ![Registration](docs/screenshots/registration.png) | ![My Bookings](docs/screenshots/my-bookings.png) |

| Admin panel |
|---|
| ![Admin](docs/screenshots/admin.png) |

## Features

**Users**
- Register and log in (JWT)
- Browse upcoming events, sorted by date
- Search and filter by name, venue, category, date range and price range
- Book a chosen number of tickets (the Book button is disabled for sold-out or started events)
- "My Bookings" page with a Cancel button on bookings that can still be cancelled

**Admins**
- Create, update and delete events
- Add seats to an event

## Architecture

```mermaid
flowchart LR
  subgraph Frontend [React + Tailwind SPA]
    Pages --> AuthContext
    Pages --> ApiClient[Axios client]
  end
  ApiClient -- "HTTP + JWT" --> Routes
  subgraph Backend [Express API]
    Routes --> MW[authenticate / requireRole]
    MW --> Controllers --> Services --> Models
    Controllers -.errors.-> EH[errorHandler]
  end
  Models --> DB[(MongoDB)]
```

### Booking flow

```mermaid
sequenceDiagram
  participant U as User (React)
  participant A as API
  participant S as bookingService
  participant DB as MongoDB
  U->>A: POST /api/events/:id/book {tickets} + JWT
  A->>A: authenticate middleware verifies token
  A->>S: bookEvent(userId, eventId, tickets)
  S->>S: tickets is an integer >= 1?
  S->>DB: findOneAndUpdate(date > now, seats >= tickets, $inc -tickets)
  alt no match
    DB-->>S: null
    S-->>U: 404 / 409 (started or not enough seats)
  else matched
    DB-->>S: updated event
    S->>DB: create Booking (tickets, totalPrice, confirmed)
    S-->>U: 201 booking
  end
```

### Backend layers

```
backend/
├── src/
│   ├── app.js            # builds the Express app (exported, so Supertest can use it)
│   ├── server.js         # connects to MongoDB and starts listening
│   ├── routes/           # URL → middleware → controller
│   ├── controllers/      # translate HTTP ↔ service calls; no business rules
│   ├── services/         # ALL business rules (plain functions, no req/res)
│   ├── validators/       # input validation; throws 400 errors listing every bad field
│   ├── models/           # Mongoose schemas
│   ├── middleware/       # authenticate, requireRole, errorHandler
│   ├── utils/            # AppError, token (JWT), objectId, mongoErrors
│   └── scripts/seedAdmin.js
└── tests/
    ├── unit/             # service and middleware tests (real MongoDB)
    ├── api/              # Supertest tests through HTTP
    └── helpers/          # db, factories, auth, seed data
```

## Setup

### Prerequisites
- Node.js 20 or newer
- A MongoDB database (local or MongoDB Atlas). You need **two** databases: one for the app and one for tests.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env     # then fill in the values below
npm run seed:admin       # creates the first admin user (safe to run twice)
npm run dev              # starts the API on http://localhost:5000
```

`backend/.env`:

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://localhost:27017/event-booking` | App database |
| `TEST_MONGO_URI` | `mongodb://localhost:27017/event-booking-test` | Test database. **Its name must contain "test"**; the test helper refuses to clear any other database. |
| `JWT_SECRET` | a long random string | Signs tokens |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `ADMIN_EMAIL` | `admin@example.com` | Used by `seed:admin` |
| `ADMIN_PASSWORD` | your own password | Used by `seed:admin` |

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api
npm run dev              # http://localhost:5173
```

Log in with the admin from `seed:admin` to see the **Admin** page, or register a normal user. Registration always creates a normal user, and a `role` sent in the request body is ignored.

## API

All `/api/events` and `/api/bookings` routes need `Authorization: Bearer <token>`.

| Method and path | Who | Body | Success | Errors |
|---|---|---|---|---|
| POST `/api/auth/register` | public | name, email, password | 201 `{ token, user }` | 400, 409 |
| POST `/api/auth/login` | public | email, password | 200 `{ token, user }` | 400, 401 |
| POST `/api/events` | admin | code, name, venue, category, date, price, seatsAvailable | 201 event | 400, 401, 403, 409 |
| GET `/api/events` | user | none | 200 upcoming events | 401 |
| GET `/api/events/search` | user | query: `name, venue, category, from, to, minPrice, maxPrice` | 200 events | 400, 401 |
| PUT `/api/events/:id` | admin | any of code, name, venue, category, date, price | 200 event | 400, 401, 403, 404, 409 |
| DELETE `/api/events/:id` | admin | none | 204 | 401, 403, 404, 409 |
| POST `/api/events/:id/book` | user | `{ tickets }` | 201 booking | 400, 401, 404, 409 |
| POST `/api/events/:id/add-seats` | admin | `{ seats }` | 200 event | 400, 401, 403, 404 |
| GET `/api/bookings/me` | user | none | 200 bookings | 401 |
| POST `/api/bookings/:id/cancel` | owner | none | 200 booking | 401, 403, 404, 409 |

### Error format

Every error has the same shape:

```json
{ "error": { "code": "NOT_ENOUGH_SEATS", "message": "Only 3 seats are available", "details": [] } }
```

| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR`, `INVALID_ID` |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN`, `NOT_BOOKING_OWNER` |
| 404 | `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND` |
| 409 | `EMAIL_TAKEN`, `DUPLICATE_EVENT_CODE`, `NOT_ENOUGH_SEATS`, `EVENT_STARTED`, `ALREADY_CANCELLED`, `EVENT_HAS_BOOKINGS` |
| 500 | `INTERNAL_ERROR` (generic message, no stack trace) |

## Business rules and where they are enforced

| Rule | Enforced in | How |
|---|---|---|
| Unique event code | `eventService.createEvent` / `updateEvent` | Unique index on `code` (stored uppercase). The service turns Mongo error 11000 into `409 DUPLICATE_EVENT_CODE`. |
| Ticket count | `bookingValidator`, `bookingService.bookEvent` | Must be an integer ≥ 1, otherwise 400. Not exceeding the seats is enforced by the atomic update. |
| No past events | `bookingService.bookEvent` | The atomic update filter includes `date > now`. |
| Booking record | `bookingService.bookEvent` | Stores user, event, tickets, `totalPrice` (price at booking time × tickets), `bookedAt` and status. |
| Cancellation | `bookingService.cancelBooking` | Owner only (403), before the event starts (409), never twice (409). Seats go back exactly once. |

## Key design decisions

- **No overselling:** booking uses one atomic `findOneAndUpdate` whose filter is `{ date > now, seatsAvailable >= tickets }` with `$inc: -tickets`. The check and the change happen in one database operation, so two users can't take the last seat. A concurrency test books the last 5 seats with 10 parallel requests and expects exactly 5 successes.
- **Compensation instead of transactions:** transactions need a MongoDB replica set. If saving the booking fails after seats were taken, the seats are given back. The same applies when cancelling.
- **Cancel flips the status first:** the update only matches `status: "confirmed"`, so only one of two simultaneous cancel requests restores seats.
- **Seats change in only three ways** (book, cancel, add-seats), all with `$inc`. `PUT /events/:id` ignores `seatsAvailable`.
- **Price snapshot:** `totalPrice` is stored on the booking, so later price changes don't affect old bookings.
- **Deleting an event that has confirmed bookings is blocked** (`409 EVENT_HAS_BOOKINGS`), so "My Bookings" never points at a missing event.
- **One generic login error** for "unknown email" and "wrong password", so the API can't be used to discover which emails exist.
- **JWT in `localStorage`:** simple, and it survives a refresh. The trade-off is exposure to XSS, since an httpOnly cookie would be safer but needs CORS and CSRF handling. The API enforces every permission, so hiding admin UI is only for convenience.
- **Search shows upcoming events only,** matching the list endpoint. Text filters are regex-escaped.

## Testing

```bash
cd backend
npm test                # run all tests
npm run test:coverage   # with a coverage report
```

Tests use a **real MongoDB** (`TEST_MONGO_URI`), because the atomic-update and concurrency behaviour should be tested against real database semantics, not mocks. The run takes about two minutes.

### Test report

-----------------------|---------|----------|---------|---------|-------------------
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-----------------------|---------|----------|---------|---------|-------------------
All files              |   98.67 |    93.37 |     100 |   98.54 |                   
 src                   |     100 |      100 |     100 |     100 |                   
  app.js               |     100 |      100 |     100 |     100 |                   
 src/controllers       |     100 |      100 |     100 |     100 |                   
  authController.js    |     100 |      100 |     100 |     100 |                   
  bookingController.js |     100 |      100 |     100 |     100 |                   
  eventController.js   |     100 |      100 |     100 |     100 |                   
 src/middleware        |    93.1 |    93.33 |     100 |   92.59 |                   
  authenticate.js      |     100 |      100 |     100 |     100 |                   
  errorHandler.js      |      80 |       80 |     100 |   77.77 | 21-22             
  requireRole.js       |     100 |      100 |     100 |     100 |                   
 src/models            |     100 |      100 |     100 |     100 |                   
  Booking.js           |     100 |      100 |     100 |     100 |                   
  Event.js             |     100 |      100 |     100 |     100 |                   
  User.js              |     100 |      100 |     100 |     100 |                   
  jsonOptions.js       |     100 |      100 |     100 |     100 |                   
 src/routes            |     100 |      100 |     100 |     100 |                   
  authRoutes.js        |     100 |      100 |     100 |     100 |                   
  bookingRoutes.js     |     100 |      100 |     100 |     100 |                   
  eventRoutes.js       |     100 |      100 |     100 |     100 |                   
 src/services          |    97.9 |    92.85 |     100 |   97.52 |                   
  authService.js       |   96.29 |    83.33 |     100 |      96 | 25                
  bookingService.js    |     100 |      100 |     100 |     100 |                   
  eventService.js      |   97.18 |    91.66 |     100 |   96.42 | 35,74             
 src/utils             |     100 |    85.71 |     100 |     100 |                   
  AppError.js          |     100 |      100 |     100 |     100 |                   
  mongoErrors.js       |     100 |      100 |     100 |     100 |                   
  objectId.js          |     100 |      100 |     100 |     100 |                   
  token.js             |     100 |       50 |     100 |     100 | 8                 
 src/validators        |     100 |    94.31 |     100 |     100 |                   
  authValidator.js     |     100 |    96.15 |     100 |     100 | 23                
  bookingValidator.js  |     100 |      100 |     100 |     100 |                   
  eventValidator.js    |     100 |     93.1 |     100 |     100 | 35,49,62,112      
-----------------------|---------|----------|---------|---------|-------------------

Test Suites: 8 passed, 8 total
Tests:       201 passed, 201 total
Snapshots:   0 total
Time:        114.782 s
Ran all test suites.


```
Test Suites: 8 passed, 8 total
Tests:       201 passed, 201 total

All files | % Stmts 98.67 | % Branch 93.37 | % Funcs 100 | % Lines 98.54
```

The full output is in [`docs/test-report.txt`](docs/test-report.txt).

### How TDD was applied

- `docs/SPEC.md` lists every rule as an acceptance criterion (AUTH-1…7, EVT-1…8, BKG-1…10).
- Each feature follows Red → Green → Refactor, in separate commits: `test(...)` fails first, `feat(...)` makes it pass, and `refactor(...)` cleans up.
- Example of the loop: booking started as a deliberately naive read-then-write version. The parallel-booking test failed on it, which showed the race condition, and the atomic update then fixed it.
- Read the history with `git log --oneline`.

## Known limitations

- No pagination on event lists
- No refresh tokens or password reset
- A user's role is stored in the token, so a role change applies only after the token expires (1 day)
- Deleting an event could race with a booking made in the same instant (a transaction or soft delete would close this)
- Not deployed

## My AI Usage


### Tools used
- **Claude (claude.ai chat):** the main tool, used for design, specification, tests, implementation and frontend.
- **GitHub Copilot:** used for errors

The full chat history is in the [`prompts/`](prompts/) folder, exactly as exported or shared.

### How I used them
- **Design:** asked Claude for the Mongoose schemas, API table, layer structure, error format and Mermaid diagrams, then decided on the final design, for example atomic `$inc` updates instead of transactions, and the JWT storage choice.
- **Spec-driven development:** Claude drafted `docs/SPEC.md`; I reviewed the edge-case decisions (for example blocking deletion of events with confirmed bookings).
- **TDD:** for each feature Claude drafted failing tests and then the implementation. I ran the tests to see them fail, made them pass, and committed each step separately.
- **Adapting the code:** [ switched tests from mongodb-memory-server to a real MongoDB through `TEST_MONGO_URI`; added the DNS setup my network needed.]
- **Debugging and cleanup:** [ replaced the deprecated Mongoose `new: true` option with `returnDocument: "after"` after seeing the test warnings.]
- **Frontend:** Claude drafted the React components and Tailwind styling; I connected them to the API and manually tested every flow as a user and as an admin.
- **Commits:** every AI-assisted commit has a `Co-authored-by` trailer.

### Reflection
I used test-driven devlopment for the first time. It was better instead of doing code and skiping test everytime i used test and then development. I could have done better time management.In frontend, i have to commit many files into one. 

## Project structure

```
event-booking-system/
├── backend/        # Express API and tests
├── frontend/       # React + Tailwind SPA
├── docs/           # SPEC.md, test-report.txt, screenshots/
├── prompts/        # AI chat history
└── README.md
```