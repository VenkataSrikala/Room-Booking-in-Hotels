import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import config from './config';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';
import { checkConnection } from './db/pool';

const app = express();

// Middleware
app.use(helmet({
  contentSecurityPolicy: false, // Allow inline scripts for frontend
}));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Health check endpoint
app.get('/health', async (_req, res) => {
  const dbHealthy = await checkConnection();
  res.status(dbHealthy ? 200 : 503).json({ 
    status: dbHealthy ? 'ok' : 'degraded',
    database: dbHealthy ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString() 
  });
});

// API routes
app.use(routes);

// Error handling
app.use(errorHandler);

// Start server
const PORT = config.server.port;
app.listen(PORT, async () => {
  console.log(`Hotel Booking System API running on port ${PORT}`);
  console.log(`Environment: ${config.server.nodeEnv}`);
  
  // Check database connection
  const dbHealthy = await checkConnection();
  console.log(`Database: ${dbHealthy ? 'Connected' : 'Disconnected'}`);
});

export default app;
