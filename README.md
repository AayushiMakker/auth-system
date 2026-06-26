# Secure Full-Stack Authentication System

A complete authentication system built with **Node.js + Express**, **MongoDB (Mongoose)**, **JWT**, and **bcrypt**. It includes registration, login, a protected route, logout, and a vanilla-JS frontend (no framework) that stores the JWT in `localStorage`.

---

## Features

- User registration with input validation and duplicate-email checks
- Password hashing with **bcrypt** (10 salt rounds)
- Stateless authentication with **JWT** (7-day expiry)
- Protected route (`/api/auth/me`) guarded by auth middleware
- Frontend pages: register, login, protected dashboard
- Route guards: logged-in users are redirected away from login/register; unauthenticated users are redirected to login from the dashboard

---

## Project Structure

```
.
├── server/
│   ├── app.js                      # Express app + MongoDB connection + static hosting
│   ├── routes/
│   │   └── auth.js                 # /api/auth routes
│   ├── controllers/
│   │   └── authController.js       # register / login / me / logout logic
│   ├── middleware/
│   │   └── authMiddleware.js       # Bearer token verification
│   └── models/
│       └── User.js                 # Mongoose user schema
├── client/
│   ├── index.html                  # Entry redirect based on auth state
│   ├── register.html               # Registration page
│   ├── login.html                  # Login page
│   ├── dashboard.html              # Protected dashboard
│   └── auth.js                     # Shared token handling + API helpers
├── .env                            # Local secrets (git-ignored)
├── .env.example                    # Template for .env
├── .gitignore
├── package.json
└── README.md
```

---

## Setup Instructions

### 1. Prerequisites

- [Node.js](https://nodejs.org/) v18+ (developed on v26)
- A running MongoDB instance — either local or [MongoDB Atlas](https://www.mongodb.com/atlas)

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the template and edit the values:

```bash
cp .env.example .env
```

| Variable     | Description                                              |
| ------------ | -------------------------------------------------------- |
| `JWT_SECRET` | Long random string used to sign tokens                   |
| `MONGO_URI`  | MongoDB connection string                                |
| `PORT`       | Port the server listens on (default `5000`)              |

Generate a strong secret with:

```bash
openssl rand -hex 32
```

### 4. Start the server

```bash
npm start        # production
npm run dev      # auto-restart on file changes (node --watch)
```

The server hosts both the API and the frontend. Open:

```
http://localhost:5000
```

You'll be redirected to the login page (or dashboard if already logged in).

---

## API Endpoints

Base URL: `http://localhost:5000/api/auth`

All requests and responses use JSON.

### `POST /api/auth/register`

Create a new user.

**Body**
```json
{
  "username": "alice",
  "email": "alice@example.com",
  "password": "secret123"
}
```

**Success — `201 Created`**
```json
{
  "message": "Registration successful",
  "user": {
    "_id": "665f...",
    "username": "alice",
    "email": "alice@example.com",
    "createdAt": "2026-06-28T12:00:00.000Z"
  }
}
```

**Errors**
- `400` — missing/invalid fields (e.g. `"Password must be at least 6 characters"`)
- `409` — `"Email already registered"`

---

### `POST /api/auth/login`

Authenticate and receive a JWT.

**Body**
```json
{
  "email": "alice@example.com",
  "password": "secret123"
}
```

**Success — `200 OK`**
```json
{
  "message": "Login successful",
  "token": "<jwt>",
  "user": {
    "_id": "665f...",
    "username": "alice",
    "email": "alice@example.com",
    "createdAt": "2026-06-28T12:00:00.000Z"
  }
}
```

**Errors**
- `400` — `"Email and password are required"`
- `401` — `"Invalid credentials"` (returned whether the email is unknown or the password is wrong, so attackers can't enumerate accounts)

---

### `GET /api/auth/me` *(protected)*

Return the current user's data.

**Headers**
```
Authorization: Bearer <jwt>
```

**Success — `200 OK`**
```json
{
  "user": {
    "_id": "665f...",
    "username": "alice",
    "email": "alice@example.com",
    "createdAt": "2026-06-28T12:00:00.000Z"
  }
}
```

**Errors**
- `401` — `"No token provided"`, `"Invalid or expired token"`, or `"User no longer exists"`

---

### `POST /api/auth/logout`

Stateless logout. With JWT there is no server-side session to destroy, so this simply returns success; the **frontend clears the token** from `localStorage`.

**Success — `200 OK`**
```json
{ "message": "Logout successful" }
```

---

### `GET /api/health`

Simple health check → `{ "status": "ok" }`.

---

## Security Notes

### Why bcrypt for passwords?
- **Passwords are never stored in plain text.** bcrypt produces a one-way hash, so even if the database is leaked the original passwords are not directly recoverable.
- **Per-password salt.** bcrypt automatically generates and embeds a unique salt in every hash, defeating rainbow-table attacks and ensuring two identical passwords produce different hashes.
- **Deliberately slow / tunable cost.** The work factor (here **10 salt rounds**) makes brute-force guessing expensive. The cost can be raised over time as hardware gets faster, without changing application logic.
- Verification uses `bcrypt.compare`, a constant-time comparison that avoids timing leaks.

### Why JWT with a 7-day expiry?
- **Stateless authentication.** The token itself carries the signed user id, so the server doesn't need to store sessions — this scales horizontally with no shared session store.
- **Signed, not encrypted.** Tokens are signed with `JWT_SECRET` using HMAC; any tampering invalidates the signature, so `jwt.verify` rejects modified tokens.
- **Expiry limits exposure.** A leaked token is only useful for a bounded window. **7 days** balances convenience (users aren't forced to log in constantly) against risk (a stolen token eventually becomes useless). Shorten it for higher-security applications, optionally pairing with refresh tokens.

### Other measures in this project
- **No account enumeration** — login returns a generic `"Invalid credentials"` for both unknown emails and wrong passwords.
- **Passwords stripped from responses** — the Mongoose model deletes `password` in its `toJSON` transform, so it never leaves the server.
- **Input validation & sanitization** — fields are trimmed, emails normalized to lowercase, and validated both client- and server-side.
- **Unique email index** — enforced at the database level; a race-condition duplicate is caught via the `11000` error code.
- **Secrets in environment variables** — `JWT_SECRET` and `MONGO_URI` are loaded from `.env`, which is git-ignored. The server refuses to start if they're missing.

### Production hardening (recommended next steps)
- Serve over **HTTPS** only.
- Consider storing the JWT in an **HttpOnly, Secure cookie** instead of `localStorage` to reduce XSS token theft (requires CSRF protection).
- Add **rate limiting** (e.g. `express-rate-limit`) on `/login` and `/register`.
- Add security headers with **helmet** and restrict **CORS** to known origins.
- Implement **refresh tokens** and/or token revocation for true logout.

---

## License

MIT
