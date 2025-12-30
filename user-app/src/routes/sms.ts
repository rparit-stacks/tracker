import express, { Request, Response } from 'express';
import { SMS } from '../models/types';
import { pool } from '../config/supabase';

const router = express.Router();

// POST - Add new SMS
router.post('/add', async (req: Request, res: Response) => {
    try {
        const { userId, phoneNumber, messageContent, direction, timestamp } = req.body;

        // Validation
        if (!userId || !phoneNumber || !messageContent || !direction || !timestamp) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: userId, phoneNumber, messageContent, direction, timestamp'
            });
        }

        if (!['incoming', 'outgoing'].includes(direction)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid direction. Must be "incoming" or "outgoing"'
            });
        }

        const result = await pool.query(
            `INSERT INTO sms (user_id, phone_number, message_content, direction, timestamp)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, user_id, phone_number, message_content, direction, timestamp, created_at`,
            [userId, phoneNumber, messageContent, direction, timestamp]
        );

        const sms = result.rows[0];
        console.log('✓ SMS saved:', sms.id);

        res.status(201).json({
            success: true,
            message: 'SMS saved successfully',
            data: sms
        });
    } catch (error) {
        console.error('Error saving SMS:', error);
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

        if (!userId) {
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

        const result = await pool.query(query, params);

        console.log(`✓ Fetched ${result.rows.length} SMS for user ${userId}`);

        res.status(200).json({
            success: true,
            message: 'SMS fetched successfully',
            data: result.rows
        });
    } catch (error) {
        console.error('Error fetching SMS:', error);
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

        if (!smsId) {
            return res.status(400).json({
                success: false,
                message: 'smsId is required'
            });
        }

        const result = await pool.query(
            `DELETE FROM sms WHERE id = $1`,
            [smsId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'SMS not found'
            });
        }

        console.log('✓ SMS deleted:', smsId);

        res.status(200).json({
            success: true,
            message: 'SMS deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting SMS:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting SMS',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
