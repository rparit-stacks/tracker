import express, { Request, Response } from 'express';
import { Notification } from '../models/types';
import { pool } from '../config/supabase';
import { logApiHit, logDatabaseOperation, logError, logValidationError } from '../middleware/logger';

const router = express.Router();

// POST - Add new notification
router.post('/add', async (req: Request, res: Response) => {
    try {
        const { userId, title, message, type, timestamp, read } = req.body;

        // Log API hit
        logApiHit('POST /api/notifications/add', { userId, title, type }, userId);

        // Validation
        if (!userId || !title || !message || !type || !timestamp) {
            logValidationError('notifications/add', 'Missing required fields: userId, title, message, type, timestamp');
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: userId, title, message, type, timestamp'
            });
        }

        logDatabaseOperation('UPSERT', 'notifications', { userId, title, type });

        // Check if same notification exists (same title, message, within 5 seconds)
        const existingNotification = await pool.query(
            `SELECT id, timestamp FROM notifications 
             WHERE user_id = $1 
             AND title = $2 
             AND message = $3
             AND timestamp > $4::timestamp - INTERVAL '5 seconds'
             ORDER BY timestamp DESC LIMIT 1`,
            [userId, title, message, timestamp]
        );

        let notification;
        if (existingNotification.rows.length > 0) {
            // Update timestamp of existing notification
            const result = await pool.query(
                `UPDATE notifications 
                 SET timestamp = $1, read = $2
                 WHERE id = $3
                 RETURNING id, user_id, title, message, type, timestamp, read, created_at`,
                [timestamp, read || false, existingNotification.rows[0].id]
            );
            notification = result.rows[0];
            logDatabaseOperation('UPDATE_SUCCESS', 'notifications', { id: notification.id, userId, action: 'timestamp_updated' });
        } else {
            // Insert new notification
            const result = await pool.query(
                `INSERT INTO notifications (user_id, title, message, type, timestamp, read)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING id, user_id, title, message, type, timestamp, read, created_at`,
                [userId, title, message, type, timestamp, read || false]
            );
            notification = result.rows[0];
            logDatabaseOperation('INSERT_SUCCESS', 'notifications', { id: notification.id, userId });
        }

        res.status(201).json({
            success: true,
            message: 'Notification saved successfully',
            data: notification
        });
    } catch (error) {
        logError(error as Error, 'POST /api/notifications/add');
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

        logApiHit('GET /api/notifications/user/:userId', { limit, offset }, userId);

        if (!userId) {
            logValidationError('notifications/user', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        logDatabaseOperation('SELECT', 'notifications', { userId, limit, offset });

        const result = await pool.query(
            `SELECT id, user_id, title, message, type, timestamp, read, created_at
             FROM notifications
             WHERE user_id = $1
             ORDER BY timestamp DESC
             LIMIT $2 OFFSET $3`,
            [userId, parseInt(limit as string), parseInt(offset as string)]
        );

        logDatabaseOperation('SELECT_SUCCESS', 'notifications', { userId, count: result.rows.length });

        res.status(200).json({
            success: true,
            message: 'Notifications fetched successfully',
            data: result.rows
        });
    } catch (error) {
        logError(error as Error, 'GET /api/notifications/user/:userId');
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

        logApiHit('DELETE /api/notifications/:notificationId', { notificationId });

        if (!notificationId) {
            logValidationError('notifications/delete', 'notificationId is required');
            return res.status(400).json({
                success: false,
                message: 'notificationId is required'
            });
        }

        logDatabaseOperation('DELETE', 'notifications', { notificationId });

        const result = await pool.query(
            `DELETE FROM notifications WHERE id = $1`,
            [notificationId]
        );

        if (result.rowCount === 0) {
            logValidationError('notifications/delete', `Notification not found: ${notificationId}`);
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        logDatabaseOperation('DELETE_SUCCESS', 'notifications', { notificationId });

        res.status(200).json({
            success: true,
            message: 'Notification deleted successfully'
        });
    } catch (error) {
        logError(error as Error, 'DELETE /api/notifications/:notificationId');
        res.status(500).json({
            success: false,
            message: 'Error deleting notification',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
