import express, { Request, Response } from 'express';
import { CallLog } from '../models/types';
import { pool } from '../config/supabase';
import { logApiHit, logDatabaseOperation, logError, logValidationError } from '../middleware/logger';

const router = express.Router();

// POST - Add new call log
router.post('/add', async (req: Request, res: Response) => {
    try {
        const { userId, phoneNumber, contactName, callType, duration, timestamp } = req.body;

        // Log API hit
        logApiHit('POST /api/calls/add', { userId, phoneNumber, callType, duration }, userId);

        // Validation
        if (!userId || !phoneNumber || !callType || duration === undefined || !timestamp) {
            logValidationError('calls/add', 'Missing required fields: userId, phoneNumber, callType, duration, timestamp');
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: userId, phoneNumber, callType, duration, timestamp'
            });
        }

        if (!['incoming', 'outgoing', 'missed'].includes(callType)) {
            logValidationError('calls/add', `Invalid callType: ${callType}`);
            return res.status(400).json({
                success: false,
                message: 'Invalid callType. Must be "incoming", "outgoing", or "missed"'
            });
        }

        if (typeof duration !== 'number' || duration < 0) {
            logValidationError('calls/add', `Invalid duration: ${duration}`);
            return res.status(400).json({
                success: false,
                message: 'Duration must be a non-negative number (in seconds)'
            });
        }

        logDatabaseOperation('UPSERT', 'call_logs', { userId, phoneNumber, callType, duration });

        // Check if same call exists (same number, type, within 10 seconds)
        const existingCall = await pool.query(
            `SELECT id, timestamp FROM call_logs 
             WHERE user_id = $1 
             AND phone_number = $2 
             AND call_type = $3
             AND timestamp > $4::timestamp - INTERVAL '10 seconds'
             ORDER BY timestamp DESC LIMIT 1`,
            [userId, phoneNumber, callType, timestamp]
        );

        let callLog;
        if (existingCall.rows.length > 0) {
            // Update timestamp and duration of existing call
            const result = await pool.query(
                `UPDATE call_logs 
                 SET timestamp = $1, duration = $2, contact_name = $3
                 WHERE id = $4
                 RETURNING id, user_id, phone_number, contact_name, call_type, duration, timestamp, created_at`,
                [timestamp, duration, contactName || null, existingCall.rows[0].id]
            );
            callLog = result.rows[0];
            logDatabaseOperation('UPDATE_SUCCESS', 'call_logs', { id: callLog.id, userId, action: 'timestamp_updated' });
        } else {
            // Insert new call
            const result = await pool.query(
                `INSERT INTO call_logs (user_id, phone_number, contact_name, call_type, duration, timestamp)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING id, user_id, phone_number, contact_name, call_type, duration, timestamp, created_at`,
                [userId, phoneNumber, contactName || null, callType, duration, timestamp]
            );
            callLog = result.rows[0];
            logDatabaseOperation('INSERT_SUCCESS', 'call_logs', { id: callLog.id, userId });
        }

        res.status(201).json({
            success: true,
            message: 'Call log saved successfully',
            data: callLog
        });
    } catch (error) {
        logError(error as Error, 'POST /api/calls/add');
        res.status(500).json({
            success: false,
            message: 'Error saving call log',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// GET - Fetch all call logs for a user
router.get('/user/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { callType, limit = 50, offset = 0 } = req.query;

        logApiHit('GET /api/calls/user/:userId', { callType, limit, offset }, userId);

        if (!userId) {
            logValidationError('calls/user', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        let query = `SELECT id, user_id, phone_number, contact_name, call_type, duration, timestamp, created_at
                     FROM call_logs
                     WHERE user_id = $1`;
        const params: any[] = [userId];

        if (callType && ['incoming', 'outgoing', 'missed'].includes(callType as string)) {
            query += ` AND call_type = $${params.length + 1}`;
            params.push(callType);
        }

        query += ` ORDER BY timestamp DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(parseInt(limit as string), parseInt(offset as string));

        logDatabaseOperation('SELECT', 'call_logs', { userId, callType, limit, offset });

        const result = await pool.query(query, params);

        logDatabaseOperation('SELECT_SUCCESS', 'call_logs', { userId, count: result.rows.length });

        res.status(200).json({
            success: true,
            message: 'Call logs fetched successfully',
            data: result.rows
        });
    } catch (error) {
        logError(error as Error, 'GET /api/calls/user/:userId');
        res.status(500).json({
            success: false,
            message: 'Error fetching call logs',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// GET - Get call statistics for a user
router.get('/stats/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;

        logApiHit('GET /api/calls/stats/:userId', null, userId);

        if (!userId) {
            logValidationError('calls/stats', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        logDatabaseOperation('SELECT', 'call_logs', { userId, operation: 'stats' });

        const result = await pool.query(
            `SELECT 
                COUNT(*) as total_calls,
                COALESCE(SUM(CASE WHEN call_type = 'incoming' THEN 1 ELSE 0 END), 0) as incoming_calls,
                COALESCE(SUM(CASE WHEN call_type = 'outgoing' THEN 1 ELSE 0 END), 0) as outgoing_calls,
                COALESCE(SUM(CASE WHEN call_type = 'missed' THEN 1 ELSE 0 END), 0) as missed_calls,
                COALESCE(SUM(duration), 0) as total_duration
             FROM call_logs
             WHERE user_id = $1`,
            [userId]
        );

        const stats = result.rows[0];

        logDatabaseOperation('SELECT_SUCCESS', 'call_logs', { userId, stats: stats.total_calls });

        res.status(200).json({
            success: true,
            message: 'Call statistics fetched successfully',
            data: {
                totalCalls: parseInt(stats.total_calls),
                totalDuration: parseInt(stats.total_duration),
                incomingCalls: parseInt(stats.incoming_calls),
                outgoingCalls: parseInt(stats.outgoing_calls),
                missedCalls: parseInt(stats.missed_calls)
            }
        });
    } catch (error) {
        logError(error as Error, 'GET /api/calls/stats/:userId');
        res.status(500).json({
            success: false,
            message: 'Error fetching call statistics',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// DELETE - Delete call log by ID
router.delete('/:callLogId', async (req: Request, res: Response) => {
    try {
        const { callLogId } = req.params;

        logApiHit('DELETE /api/calls/:callLogId', { callLogId });

        if (!callLogId) {
            logValidationError('calls/delete', 'callLogId is required');
            return res.status(400).json({
                success: false,
                message: 'callLogId is required'
            });
        }

        logDatabaseOperation('DELETE', 'call_logs', { callLogId });

        const result = await pool.query(
            `DELETE FROM call_logs WHERE id = $1`,
            [callLogId]
        );

        if (result.rowCount === 0) {
            logValidationError('calls/delete', `Call log not found: ${callLogId}`);
            return res.status(404).json({
                success: false,
                message: 'Call log not found'
            });
        }

        logDatabaseOperation('DELETE_SUCCESS', 'call_logs', { callLogId });

        res.status(200).json({
            success: true,
            message: 'Call log deleted successfully'
        });
    } catch (error) {
        logError(error as Error, 'DELETE /api/calls/:callLogId');
        res.status(500).json({
            success: false,
            message: 'Error deleting call log',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
