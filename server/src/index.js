require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const { passport } = require('./auth');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const scoreRoutes = require('./routes/scores');
const adminRoutes = require('./routes/admin');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(passport.initialize());

// Serve admin dashboard static files
const clientPath =
  process.env.CLIENT_PATH ||
  path.join(process.cwd(), '..', 'admin-dashboard', 'dist', 'admin-dashboard', 'browser');
app.use(express.static(clientPath));

// Health check
app.get('/api/health', (_req, res) => {
  res.send('Hello World!');
});

// API routes
app.use('/api', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api', scoreRoutes);
app.use('/api/admin', adminRoutes);

// SPA fallback — serve index.html for non-API routes
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(clientPath, 'index.html'), (err) => {
    if (err) next();
  });
});

// Error handling middleware
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://0.0.0.0:${PORT}`);
});
