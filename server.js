const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');
require('dotenv').config();

// Import configurations
const { connectDatabase } = require('./config/database');
const { connectRedis } = require('./config/redis');
const { errorHandler } = require('./middleware/errorHandler');
const logger = require('./middleware/logger');

// Import routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const prayerRoutes = require('./routes/prayerRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const tasbihRoutes = require('./routes/islamicToolsRoutes');
const preferencesRoutes = require('./routes/preferencesRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const aiChatRoutes = require('./routes/aiChatRoutes');
const amolRoutes = require('./routes/amolRoutes');
const amolAdminRoutes = require('./routes/amolAdminRoutes');
const quranGroupRoutes = require('./routes/quranGroupRoutes');
const quranRoutes = require('./routes/quranRoutes');
const ywtlRoutes = require('./routes/ywtlRoutes');
const mcpRoutes = require('./routes/mcpRoutes');
const masjidRoutes = require('./routes/masjidRoutes');
const lmsRoutes = require('./routes/lmsRoutes');

// Import Socket.IO handlers
const AIChatSocket = require('./sockets/aiChatSocket');

const app = express();
const PORT = process.env.PORT || 3000;

// Create HTTP server and Socket.IO server
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: true
  },
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000
});

// Trust proxy configuration for rate limiting behind nginx
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));

// CORS configuration (temporarily allow all origins)
const corsOptions = {
  origin: (origin, callback) => callback(null, true),
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};
app.use(cors(corsOptions));

// General middleware
app.use(compression());

// Skip body parsing for MCP routes to allow SDK to handle streaming
app.use((req, res, next) => {
  if (req.path.startsWith('/api/v1/mcp')) {
    next();
  } else {
    express.json({ limit: '500mb' })(req, res, next);
  }
});

app.use((req, res, next) => {
  if (req.path.startsWith('/api/v1/mcp')) {
    next();
  } else {
    express.urlencoded({ extended: true, limit: '500mb' })(req, res, next);
  }
});

// Serve static files for uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Request logging
app.use(logger);

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '9000000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '10000'), // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // You can add database connectivity checks here
    res.json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '1.0.0'
    });
  } catch (error) {
    res.status(503).json({
      status: 'ERROR',
      message: 'Service unavailable'
    });
  }
});

// API Routes
const apiVersion = process.env.API_VERSION || 'v1';
app.use(`/api/${apiVersion}/auth`, authRoutes);
app.use(`/api/${apiVersion}/users`, userRoutes);
app.use(`/api/${apiVersion}/prayers`, prayerRoutes);
app.use(`/api/${apiVersion}/notifications`, notificationRoutes);
app.use(`/api/${apiVersion}/tasbih`, tasbihRoutes);
app.use(`/api/${apiVersion}/masjids`, masjidRoutes);
app.use(`/api/${apiVersion}/preferences`, preferencesRoutes);
app.use(`/api/${apiVersion}/subscriptions`, subscriptionRoutes);
app.use(`/api/${apiVersion}/ai-chat`, aiChatRoutes);
app.use(`/api/${apiVersion}/amols`, amolRoutes);
app.use(`/api/${apiVersion}/admin`, amolAdminRoutes);
app.use(`/api/${apiVersion}/quran-groups`, quranGroupRoutes);
app.use(`/api/${apiVersion}/quran`, quranRoutes);
app.use(`/api/${apiVersion}/ywtl`, ywtlRoutes);
app.use(`/api/${apiVersion}/mcp`, mcpRoutes);
app.use(`/api/${apiVersion}/lms`, lmsRoutes);


// Welcome route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Ibadah API',
    version: '1.0.0',
    documentation: `/api/${apiVersion}/docs`,
    health: '/health'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
    method: req.method
  });
});

// Error handling middleware
app.use(errorHandler);

// Graceful shutdown handlers
process.on('SIGTERM', async () => {
  console.log('[INFO] SIGTERM received, shutting down gracefully...');
  // Add cleanup logic here
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('[INFO] SIGINT received, shutting down gracefully...');
  // Add cleanup logic here
  process.exit(0);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[ERROR] Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('[ERROR] Uncaught Exception:', error);
});

// Start server
async function startServer() {
  try {
    // Initialize database connection
    await connectDatabase();
    console.log('[INFO] ✅ Database connected successfully');

    // Initialize Redis connection
    await connectRedis();
    console.log('[INFO] ✅ Redis connected successfully');

    // Initialize Socket.IO handlers
    const aiChatSocket = new AIChatSocket(io);
    console.log('[INFO] ✅ Socket.IO AI Chat handlers initialized');

    // Start HTTP server with Socket.IO
    httpServer.listen(PORT, () => {
      console.log('[INFO] 🚀 Ibadah API Server running on port', PORT);
      console.log('[INFO] 📖 Environment:', process.env.NODE_ENV || 'development');
      console.log('[INFO] 🔗 Health check: http://localhost:' + PORT + '/health');
      console.log('[INFO] 📚 API Documentation: http://localhost:' + PORT + '/api/' + apiVersion + '/docs');
      console.log('[INFO] 🔌 Socket.IO server ready for AI Chat connections');
    });
  } catch (error) {
    console.error('[ERROR] Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
startServer();

module.exports = app;
