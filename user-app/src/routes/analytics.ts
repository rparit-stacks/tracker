import express, { Request, Response } from 'express';
import { pool } from '../config/supabase';
import { logApiHit, logDatabaseOperation, logError, logValidationError } from '../middleware/logger';

const router = express.Router();

// GET - Get most contacted numbers
router.get('/most-contacted/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { limit = 10 } = req.query;

        logApiHit('GET /api/analytics/most-contacted/:userId', { limit }, userId);

        if (!userId) {
            logValidationError('analytics/most-contacted', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        logDatabaseOperation('SELECT', 'call_logs', { userId, operation: 'most-contacted' });

        const result = await pool.query(
            `SELECT 
                phone_number,
                contact_name,
                COUNT(*) as call_count,
                SUM(duration) as total_duration,
                SUM(CASE WHEN call_type = 'incoming' THEN 1 ELSE 0 END) as incoming_count,
                SUM(CASE WHEN call_type = 'outgoing' THEN 1 ELSE 0 END) as outgoing_count,
                SUM(CASE WHEN call_type = 'missed' THEN 1 ELSE 0 END) as missed_count,
                MAX(timestamp) as last_call_time
             FROM call_logs
             WHERE user_id = $1
             GROUP BY phone_number, contact_name
             ORDER BY call_count DESC, total_duration DESC
             LIMIT $2`,
            [userId, parseInt(limit as string)]
        );

        logDatabaseOperation('SELECT_SUCCESS', 'call_logs', { userId, count: result.rows.length });

        res.status(200).json({
            success: true,
            message: 'Most contacted numbers fetched successfully',
            data: result.rows.map(row => ({
                phoneNumber: row.phone_number,
                contactName: row.contact_name,
                callCount: parseInt(row.call_count),
                totalDuration: parseInt(row.total_duration || 0),
                incomingCount: parseInt(row.incoming_count || 0),
                outgoingCount: parseInt(row.outgoing_count || 0),
                missedCount: parseInt(row.missed_count || 0),
                lastCallTime: row.last_call_time
            }))
        });
    } catch (error) {
        logError(error as Error, 'GET /api/analytics/most-contacted/:userId');
        res.status(500).json({
            success: false,
            message: 'Error fetching most contacted numbers',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// GET - Get latest phone analytics for a user
router.get('/phone-analytics/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;

        logApiHit('GET /api/analytics/phone-analytics/:userId', null, userId);

        if (!userId) {
            logValidationError('analytics/phone-analytics', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        logDatabaseOperation('SELECT', 'phone_analytics', { userId, operation: 'latest' });

        const result = await pool.query(
            `SELECT screen_time_seconds, total_apps, sim_count, running_apps_count, browser_history_count, analytics_data, timestamp
             FROM phone_analytics
             WHERE user_id = $1
             ORDER BY timestamp DESC
             LIMIT 1`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(200).json({
                success: true,
                message: 'No analytics data found',
                data: null
            });
        }

        const analytics = result.rows[0];
        const analyticsData = typeof analytics.analytics_data === 'string' 
            ? JSON.parse(analytics.analytics_data) 
            : analytics.analytics_data;

        logDatabaseOperation('SELECT_SUCCESS', 'phone_analytics', { userId });

        res.status(200).json({
            success: true,
            message: 'Phone analytics fetched successfully',
            data: {
                screenTime: analytics.screen_time_seconds,
                appUsage: analyticsData?.appUsage || [],
                browserHistory: analyticsData?.browserHistory || [],
                simCount: analytics.sim_count,
                runningApps: analyticsData?.runningApps || [],
                timestamp: analytics.timestamp
            }
        });
    } catch (error) {
        logError(error as Error, 'GET /api/analytics/phone-analytics/:userId');
        res.status(500).json({
            success: false,
            message: 'Error fetching phone analytics',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// POST - Store phone analytics (screen time, app usage, etc.)
router.post('/phone-analytics/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { screenTime, appUsage, browserHistory, simCount, runningApps } = req.body;

        logApiHit('POST /api/analytics/phone-analytics/:userId', { screenTime, appUsage, browserHistory, simCount, runningApps }, userId);

        if (!userId) {
            logValidationError('analytics/phone-analytics', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        // Store analytics data in database
        logDatabaseOperation('INSERT', 'phone_analytics', { userId });
        
        const result = await pool.query(
            `INSERT INTO phone_analytics (user_id, screen_time_seconds, total_apps, sim_count, running_apps_count, browser_history_count, analytics_data)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id, user_id, screen_time_seconds, total_apps, sim_count, running_apps_count, browser_history_count, analytics_data, timestamp, created_at`,
            [
                userId,
                screenTime || 0,
                appUsage?.length || 0,
                simCount || 0,
                runningApps?.length || 0,
                browserHistory?.length || 0,
                JSON.stringify({ screenTime, appUsage, browserHistory, simCount, runningApps })
            ]
        );
        
        logDatabaseOperation('INSERT_SUCCESS', 'phone_analytics', { id: result.rows[0].id, userId });

        res.status(200).json({
            success: true,
            message: 'Phone analytics received successfully',
            data: {
                screenTime,
                appUsage,
                browserHistory,
                simCount,
                runningApps,
                receivedAt: new Date().toISOString()
            }
        });
    } catch (error) {
        logError(error as Error, 'POST /api/analytics/phone-analytics/:userId');
        res.status(500).json({
            success: false,
            message: 'Error storing phone analytics',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
