import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './config/database';
import { pool } from './config/supabase';

// Routes
import notificationsRouter from './routes/notifications';
import smsRouter from './routes/sms';
import callsRouter from './routes/calls';
import locationRouter from './routes/location';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 2487;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check route
app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// API Routes
app.use('/api/notifications', notificationsRouter);
app.use('/api/sms', smsRouter);
app.use('/api/calls', callsRouter);
app.use('/api/location', locationRouter);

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

        // Start listening
        app.listen(PORT, () => {
            console.log(`
╔═══════════════════════════════════════════════════════╗
║         Tracker Backend Server Running                ║
╠═══════════════════════════════════════════════════════╣
║ Server: http://localhost:${PORT}                         ║
║ Health: http://localhost:${PORT}/health                  ║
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
╚═══════════════════════════════════════════════════════╝
            `);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\nShutting down gracefully...');
    await pool.end();
    process.exit(0);
});

startServer();

export default app;
