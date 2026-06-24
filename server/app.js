require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 5000;

// --- Fail fast if required secrets are missing ---
if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET is not set. Create a .env file (see .env.example).');
  process.exit(1);
}
if (!process.env.MONGO_URI) {
  console.error('FATAL: MONGO_URI is not set. Create a .env file (see .env.example).');
  process.exit(1);
}

// --- Middleware ---
app.use(cors());
app.use(express.json());

// --- Serve the static frontend from /client ---
app.use(express.static(path.join(__dirname, '..', 'client')));

// --- API routes ---
app.use('/api/auth', authRoutes);

// Health check
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

// 404 for unknown API routes
app.use('/api', (_req, res) => res.status(404).json({ message: 'Route not found' }));

// --- Centralized error handler ---
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

// --- Start ---
async function start() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

start();

module.exports = app;
