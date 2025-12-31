import express, { Request, Response } from 'express';
import { pool } from '../config/supabase';
import { logApiHit, logDatabaseOperation, logError, logValidationError } from '../middleware/logger';

const router = express.Router();

// POST - Update device status (heartbeat)
router.post('/status', async (req: Request, res: Response) => {
    try {
        const { userId, isRunning, appVersion, deviceInfo } = req.body;

        logApiHit('POST /api/device/status', { userId, isRunning }, userId);

        if (!userId) {
            logValidationError('device/status', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        logDatabaseOperation('UPSERT', 'device_status', { userId, isRunning });

        const result = await pool.query(
            `INSERT INTO device_status (user_id, is_running, last_connection, app_version, device_info, updated_at)
             VALUES ($1, $2, CURRENT_TIMESTAMP, $3, $4, CURRENT_TIMESTAMP)
             ON CONFLICT (user_id) 
             DO UPDATE SET 
                 is_running = $2,
                 last_connection = CURRENT_TIMESTAMP,
                 app_version = $3,
                 device_info = $4,
                 updated_at = CURRENT_TIMESTAMP
             RETURNING id, user_id, is_running, last_connection, app_version, device_info, created_at, updated_at`,
            [userId, isRunning !== undefined ? isRunning : true, appVersion || null, deviceInfo || null]
        );

        const deviceStatus = result.rows[0];
        logDatabaseOperation('UPSERT_SUCCESS', 'device_status', { userId, isRunning: deviceStatus.is_running });

        res.status(200).json({
            success: true,
            message: 'Device status updated successfully',
            data: deviceStatus
        });
    } catch (error) {
        logError(error as Error, 'POST /api/device/status');
        res.status(500).json({
            success: false,
            message: 'Error updating device status',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// GET - Get device status
router.get('/status/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;

        logApiHit('GET /api/device/status/:userId', null, userId);

        if (!userId) {
            logValidationError('device/status', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        logDatabaseOperation('SELECT', 'device_status', { userId });

        const result = await pool.query(
            `SELECT id, user_id, is_running, last_connection, app_version, device_info, created_at, updated_at
             FROM device_status
             WHERE user_id = $1`,
            [userId]
        );

        const deviceStatus = result.rows[0] || null;

        logDatabaseOperation('SELECT_SUCCESS', 'device_status', { userId, found: !!deviceStatus });

        res.status(200).json({
            success: true,
            message: 'Device status fetched successfully',
            data: deviceStatus
        });
    } catch (error) {
        logError(error as Error, 'GET /api/device/status/:userId');
        res.status(500).json({
            success: false,
            message: 'Error fetching device status',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// GET - Get all device statuses
router.get('/status', async (req: Request, res: Response) => {
    try {
        logApiHit('GET /api/device/status', null);

        logDatabaseOperation('SELECT', 'device_status', { operation: 'all' });

        const result = await pool.query(
            `SELECT id, user_id, is_running, last_connection, app_version, device_info, created_at, updated_at
             FROM device_status
             ORDER BY last_connection DESC`
        );

        logDatabaseOperation('SELECT_SUCCESS', 'device_status', { count: result.rows.length });

        res.status(200).json({
            success: true,
            message: 'All device statuses fetched successfully',
            data: result.rows
        });
    } catch (error) {
        logError(error as Error, 'GET /api/device/status');
        res.status(500).json({
            success: false,
            message: 'Error fetching device statuses',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;

