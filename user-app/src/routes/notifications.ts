import express, { Request, Response } from 'express';
import { Notification } from '../models/types';
import { pool } from '../config/supabase';

const router = express.Router();

// POST - Add new notification
router.post('/add', async (req: Request, res: Response) => {
    try {
        const { userId, title, message, type, timestamp, read } = req.body;

        // Validation
        if (!userId || !title || !message || !type || !timestamp) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: userId, title, message, type, timestamp'
            });
        }

        const result = await pool.query(
            `INSERT INTO notifications (user_id, title, message, type, timestamp, read)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, user_id, title, message, type, timestamp, read, created_at`,
            [userId, title, message, type, timestamp, read || false]
        );

        const notification = result.rows[0];
        console.log('✓ Notification saved:', notification.id);

        res.status(201).json({
            success: true,
            message: 'Notification saved successfully',
            data: notification
        });
    } catch (error) {
        console.error('Error saving notification:', error);
        res.status(500).json({
            success: false,
            message: 'Error saving notification',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// GET - Fetch all notifications for a user
router.get('/user/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { limit = 50, offset = 0 } = req.query;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        const result = await pool.query(
            `SELECT id, user_id, title, message, type, timestamp, read, created_at
             FROM notifications
             WHERE user_id = $1
             ORDER BY timestamp DESC
             LIMIT $2 OFFSET $3`,
            [userId, parseInt(limit as string), parseInt(offset as string)]
        );

        console.log(`✓ Fetched ${result.rows.length} notifications for user ${userId}`);

        res.status(200).json({
            success: true,
            message: 'Notifications fetched successfully',
            data: result.rows
        });
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching notifications',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// DELETE - Delete notification by ID
router.delete('/:notificationId', async (req: Request, res: Response) => {
    try {
        const { notificationId } = req.params;

        if (!notificationId) {
            return res.status(400).json({
                success: false,
                message: 'notificationId is required'
            });
        }

        const result = await pool.query(
            `DELETE FROM notifications WHERE id = $1`,
            [notificationId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        console.log('✓ Notification deleted:', notificationId);

        res.status(200).json({
            success: true,
            message: 'Notification deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting notification:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting notification',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
