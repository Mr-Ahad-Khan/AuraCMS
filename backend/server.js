const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');
const errorHandler = require('./middleware/errorHandler');

// Establish database connection immediately before server starts booting
connectDB();

const app = express();

// 1. Configure CORS
// We need to explicitly allow credentials (cookies) to be sent from the frontend.
// Wildcards (origin: '*') cannot be used when credentials are enabled, so we specify the exact origin.
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);

// 2. Body parsing and Cookie parsing middlewares
app.use(express.json()); // Parses application/json payloads
app.use(cookieParser()); // Parses cookies so protect middleware can verify HttpOnly JWTs

// 3. API Route Registration
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

// Health check endpoint for devops/monitoring platforms
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// 4. Centralized Error Handling Middleware
// Must be registered LAST, after all routes, so it catches all errors passed down by next(error)
app.use(errorHandler);

// Launch server listener
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(
    `[Server] Express CMS Backend running in ${process.env.NODE_ENV} mode on port ${PORT}`
  );
});

// Graceful shutdown handling to close MongoDB connections and keep server termination clean
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received. Gracefully shutting down...');
  server.close(() => {
    console.log('[Server] Http server closed.');
    mongoose.connection.close(false, () => {
      console.log('[Database] MongoDB connection closed.');
      process.exit(0);
    });
  });
});
