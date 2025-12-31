import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './config/database';
import { pool } from './config/supabase';
import { logRequest, logError } from './middleware/logger';

// Routes
import notificationsRouter from './routes/notifications';
import smsRouter from './routes/sms';
import callsRouter from './routes/calls';
import locationRouter from './routes/location';
import deviceRouter from './routes/device';
import testRouter from './routes/test';
import analyticsRouter from './routes/analytics';
import mediaRouter from './routes/media';
import uploadRouter from './routes/upload';

dotenv.config();

const app: Express = express();
const PORT = parseInt(process.env.PORT || '8080', 10);

// Middleware - CORS with proper configuration
app.use(cors({
    origin: '*', // Allow all origins for development
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

// Log all requests (including OPTIONS)
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} - IP: ${req.ip || req.socket.remoteAddress}`);
    next();
});

// Increase body size limit for large file uploads (videos can be 200MB+)
app.use(express.json({ limit: '200mb' }));
app.use(express.urlencoded({ extended: true, limit: '200mb' }));

// Request logging middleware (must be after body parser)
app.use(logRequest);

// Health check route
app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// Test Routes (for connectivity testing)
app.use('/test', testRouter);

// API Routes
app.use('/api/notifications', notificationsRouter);
app.use('/api/sms', smsRouter);
app.use('/api/calls', callsRouter);
app.use('/api/location', locationRouter);
app.use('/api/device', deviceRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/media', mediaRouter);
app.use('/api/upload', uploadRouter);

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: any) => {
    logError(err, `Route: ${req.method} ${req.path}`);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
});

// 404 Handler
app.use((req: Request, res: Response) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
        path: req.path
    });
});

// Start server and initialize database
async function startServer() {
    try {
        // Initialize database tables
        await initializeDatabase();

        // Check if port is already in use
        const server = app.listen(PORT, '0.0.0.0', () => {
            console.log(`
╔═══════════════════════════════════════════════════════╗
║         Tracker Backend Server Running                ║
╠═══════════════════════════════════════════════════════╣
║ Server: http://0.0.0.0:${PORT} (all interfaces)            ║
║ Local:  http://localhost:${PORT}                         ║
║ Health: http://localhost:${PORT}/health                  ║
║                                                       ║
║ For Real Device, use: http://192.168.1.7:${PORT}          ║
║ Database: PostgreSQL (Neon)                           ║
║                                                       ║
║ Available APIs:                                       ║
║ • POST   /api/notifications/add                       ║
║ • GET    /api/notifications/user/:userId              ║
║ • DELETE /api/notifications/:notificationId           ║
║                                                       ║
║ • POST   /api/sms/add                                 ║
║ • GET    /api/sms/user/:userId                        ║
║ • DELETE /api/sms/:smsId                              ║
║                                                       ║
║ • POST   /api/calls/add                               ║
║ • GET    /api/calls/user/:userId                      ║
║ • GET    /api/calls/stats/:userId                     ║
║ • DELETE /api/calls/:callLogId                        ║
║                                                       ║
║ • POST   /api/location/add                            ║
║ • GET    /api/location/current/:userId                ║
║ • GET    /api/location/history/:userId                ║
║ • DELETE /api/location/:locationId                    ║
║                                                       ║
║ • POST   /api/device/status                           ║
║ • GET    /api/device/status/:userId                   ║
║                                                       ║
║ • GET    /api/analytics/most-contacted/:userId        ║
║ • GET    /api/analytics/phone-analytics/:userId       ║
║ • POST   /api/analytics/phone-analytics/:userId      ║
║                                                       ║
║ • POST   /api/media/add                               ║
║ • GET    /api/media/user/:userId                     ║
║                                                       ║
║ • POST   /api/upload/cloudinary                       ║
╚═══════════════════════════════════════════════════════╝
            `);
        });

        // Handle server errors
        server.on('error', (err: any) => {
            if (err.code === 'EADDRINUSE') {
                console.error(`\n⚠ Port ${PORT} is already in use!`);
                console.error('The predev script should have killed it automatically.');
                console.error('If this persists, run: npm run kill-port\n');
                process.exit(1);
            } else {
                logError(err, 'Server Error');
                process.exit(1);
            }
        });

        // Graceful shutdown
        process.on('SIGTERM', () => {
            console.log('\nSIGTERM received, shutting down gracefully...');
            server.close(() => {
                console.log('Server closed');
                pool.end();
                process.exit(0);
            });
        });
    } catch (error) {
        logError(error as Error, 'Server Startup');
        process.exit(1);
    }
}

// Graceful shutdown on SIGINT (Ctrl+C)
process.on('SIGINT', async () => {
    console.log('\nSIGINT received, shutting down gracefully...');
    await pool.end();
    process.exit(0);
});

startServer();

export default app;
