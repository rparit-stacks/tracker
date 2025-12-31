// Vercel serverless function wrapper for Express app
import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from '../src/config/database';
import { logRequest, logError } from '../src/middleware/logger';

// Routes
import notificationsRouter from '../src/routes/notifications';
import smsRouter from '../src/routes/sms';
import callsRouter from '../src/routes/calls';
import locationRouter from '../src/routes/location';
import deviceRouter from '../src/routes/device';
import testRouter from '../src/routes/test';
import analyticsRouter from '../src/routes/analytics';
import mediaRouter from '../src/routes/media';
import uploadRouter from '../src/routes/upload';

dotenv.config();

const app: Express = express();

// Middleware - CORS with proper configuration
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

// Log all requests
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

// Increase body size limit for large file uploads
app.use(express.json({ limit: '200mb' }));
app.use(express.urlencoded({ extended: true, limit: '200mb' }));

// Request logging middleware
app.use(logRequest);

// Health check route
app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// Test Routes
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

// Initialize database on cold start
let dbInitialized = false;
app.use(async (req: Request, res: Response, next: any) => {
    if (!dbInitialized) {
        try {
            await initializeDatabase();
            dbInitialized = true;
        } catch (error) {
            console.error('Database initialization failed:', error);
        }
    }
    next();
});

// Vercel serverless function handler
export default app;

