import express, { Request, Response } from 'express';
import { CallLog } from '../models/types';
import { pool } from '../config/supabase';

const router = express.Router();

// POST - Add new call log
router.post('/add', async (req: Request, res: Response) => {
    try {
        const { userId, phoneNumber, contactName, callType, duration, timestamp } = req.body;

        // Validation
        if (!userId || !phoneNumber || !callType || duration === undefined || !timestamp) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: userId, phoneNumber, callType, duration, timestamp'
            });
        }

        if (!['incoming', 'outgoing', 'missed'].includes(callType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid callType. Must be "incoming", "outgoing", or "missed"'
            });
        }

        if (typeof duration !== 'number' || duration < 0) {
            return res.status(400).json({
                success: false,
                message: 'Duration must be a non-negative number (in seconds)'
            });
        }

        const result = await pool.query(
            `INSERT INTO call_logs (user_id, phone_number, contact_name, call_type, duration, timestamp)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, user_id, phone_number, contact_name, call_type, duration, timestamp, created_at`,
            [userId, phoneNumber, contactName || null, callType, duration, timestamp]
        );

        const callLog = result.rows[0];
        console.log('✓ Call log saved:', callLog.id);

        res.status(201).json({
            success: true,
            message: 'Call log saved successfully',
            data: callLog
        });
    } catch (error) {
        console.error('Error saving call log:', error);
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

        if (!userId) {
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

        const result = await pool.query(query, params);

        console.log(`✓ Fetched ${result.rows.length} call logs for user ${userId}`);

        res.status(200).json({
            success: true,
            message: 'Call logs fetched successfully',
            data: result.rows
        });
    } catch (error) {
        console.error('Error fetching call logs:', error);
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

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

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

        console.log(`✓ Fetched call statistics for user ${userId}`);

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
        console.error('Error fetching call statistics:', error);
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

        if (!callLogId) {
            return res.status(400).json({
                success: false,
                message: 'callLogId is required'
            });
        }

        const result = await pool.query(
            `DELETE FROM call_logs WHERE id = $1`,
            [callLogId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Call log not found'
            });
        }

        console.log('✓ Call log deleted:', callLogId);

        res.status(200).json({
            success: true,
            message: 'Call log deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting call log:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting call log',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
