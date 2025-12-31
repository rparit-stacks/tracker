import express, { Request, Response } from 'express';
import { SMS } from '../models/types';
import { pool } from '../config/supabase';
import { logApiHit, logDatabaseOperation, logError, logValidationError } from '../middleware/logger';

const router = express.Router();

// POST - Add new SMS
router.post('/add', async (req: Request, res: Response) => {
    try {
        const { userId, phoneNumber, messageContent, direction, timestamp } = req.body;

        // Log API hit with full details
        console.log('\n========== SMS RECEIVED ==========');
        console.log('Full Request Body:', JSON.stringify(req.body, null, 2));
        console.log('Request Headers:', JSON.stringify(req.headers, null, 2));
        logApiHit('POST /api/sms/add', { userId, phoneNumber, direction, messageLength: messageContent?.length }, userId);

        // Validation
        if (!userId || !phoneNumber || !messageContent || !direction || !timestamp) {
            logValidationError('sms/add', 'Missing required fields: userId, phoneNumber, messageContent, direction, timestamp');
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: userId, phoneNumber, messageContent, direction, timestamp'
            });
        }

        if (!['incoming', 'outgoing'].includes(direction)) {
            logValidationError('sms/add', `Invalid direction: ${direction}`);
            return res.status(400).json({
                success: false,
                message: 'Invalid direction. Must be "incoming" or "outgoing"'
            });
        }

        logDatabaseOperation('UPSERT', 'sms', { userId, phoneNumber, direction });

        // Check if same SMS exists (same content, number, within 5 seconds)
        const existingSms = await pool.query(
            `SELECT id, timestamp FROM sms 
             WHERE user_id = $1 
             AND phone_number = $2 
             AND message_content = $3 
             AND direction = $4
             AND timestamp > $5::timestamp - INTERVAL '5 seconds'
             ORDER BY timestamp DESC LIMIT 1`,
            [userId, phoneNumber, messageContent, direction, timestamp]
        );

        let sms;
        if (existingSms.rows.length > 0) {
            // Update timestamp of existing SMS
            const result = await pool.query(
                `UPDATE sms 
                 SET timestamp = $1
                 WHERE id = $2
                 RETURNING id, user_id, phone_number, message_content, direction, timestamp, created_at`,
                [timestamp, existingSms.rows[0].id]
            );
            sms = result.rows[0];
            logDatabaseOperation('UPDATE_SUCCESS', 'sms', { id: sms.id, userId, action: 'timestamp_updated' });
        } else {
            // Insert new SMS
            const result = await pool.query(
                `INSERT INTO sms (user_id, phone_number, message_content, direction, timestamp)
                 VALUES ($1, $2, $3, $4, $5)
                 RETURNING id, user_id, phone_number, message_content, direction, timestamp, created_at`,
                [userId, phoneNumber, messageContent, direction, timestamp]
            );
            sms = result.rows[0];
            logDatabaseOperation('INSERT_SUCCESS', 'sms', { id: sms.id, userId });
        }

        res.status(201).json({
            success: true,
            message: 'SMS saved successfully',
            data: sms
        });
    } catch (error) {
        logError(error as Error, 'POST /api/sms/add');
        res.status(500).json({
            success: false,
            message: 'Error saving SMS',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// GET - Fetch all SMS for a user
router.get('/user/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { direction, limit = 50, offset = 0 } = req.query;

        logApiHit('GET /api/sms/user/:userId', { direction, limit, offset }, userId);

        if (!userId) {
            logValidationError('sms/user', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        let query = `SELECT id, user_id, phone_number, message_content, direction, timestamp, created_at
                     FROM sms
                     WHERE user_id = $1`;
        const params: any[] = [userId];

        if (direction && ['incoming', 'outgoing'].includes(direction as string)) {
            query += ` AND direction = $${params.length + 1}`;
            params.push(direction);
        }

        query += ` ORDER BY timestamp DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(parseInt(limit as string), parseInt(offset as string));

        logDatabaseOperation('SELECT', 'sms', { userId, direction, limit, offset });

        const result = await pool.query(query, params);

        logDatabaseOperation('SELECT_SUCCESS', 'sms', { userId, count: result.rows.length });

        res.status(200).json({
            success: true,
            message: 'SMS fetched successfully',
            data: result.rows
        });
    } catch (error) {
        logError(error as Error, 'GET /api/sms/user/:userId');
        res.status(500).json({
            success: false,
            message: 'Error fetching SMS',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// DELETE - Delete SMS by ID
router.delete('/:smsId', async (req: Request, res: Response) => {
    try {
        const { smsId } = req.params;

        logApiHit('DELETE /api/sms/:smsId', { smsId });

        if (!smsId) {
            logValidationError('sms/delete', 'smsId is required');
            return res.status(400).json({
                success: false,
                message: 'smsId is required'
            });
        }

        logDatabaseOperation('DELETE', 'sms', { smsId });

        const result = await pool.query(
            `DELETE FROM sms WHERE id = $1`,
            [smsId]
        );

        if (result.rowCount === 0) {
            logValidationError('sms/delete', `SMS not found: ${smsId}`);
            return res.status(404).json({
                success: false,
                message: 'SMS not found'
            });
        }

        logDatabaseOperation('DELETE_SUCCESS', 'sms', { smsId });

        res.status(200).json({
            success: true,
            message: 'SMS deleted successfully'
        });
    } catch (error) {
        logError(error as Error, 'DELETE /api/sms/:smsId');
        res.status(500).json({
            success: false,
            message: 'Error deleting SMS',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
