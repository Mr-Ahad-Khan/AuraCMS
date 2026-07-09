const mongoose = require('mongoose');

/**
 * Establishes a connection to the MongoDB database using Mongoose.
 * Features auto-reconnection events to handle transient network issues cleanly.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    
    // We log the host name to distinguish between localhost and staging/prod Atlas clusters immediately.
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[Database Error] Connection failed: ${error.message}`);
    // If the database connection fails at startup, we terminate the process immediately.
    // Continuing to run without a DB in a CMS will cause all endpoints to throw errors, 
    // so it is safer to crash early and let process managers like PM2 or Docker restart it.
    process.exit(1);
  }
};

// Monitor ongoing connection events to log unexpected disconnections or reconnects.
mongoose.connection.on('disconnected', () => {
  console.warn('[Database Alert] Lost MongoDB connection. Attempting to reconnect...');
});

mongoose.connection.on('reconnected', () => {
  console.log('[Database] Reconnected to MongoDB successfully.');
});

module.exports = connectDB;
