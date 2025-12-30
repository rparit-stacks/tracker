import express, { Request, Response } from 'express';
import { LiveLocation } from '../models/types';
import { pool } from '../config/supabase';

const router = express.Router();

// POST - Add new location data
router.post('/add', async (req: Request, res: Response) => {
    try {
        const { userId, latitude, longitude, accuracy, timestamp } = req.body;

        // Validation
        if (!userId || latitude === undefined || longitude === undefined || !timestamp) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: userId, latitude, longitude, timestamp'
            });
        }

        if (typeof latitude !== 'number' || typeof longitude !== 'number') {
            return res.status(400).json({
                success: false,
                message: 'latitude and longitude must be numbers'
            });
        }

        if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
            return res.status(400).json({
                success: false,
                message: 'Invalid coordinates. Latitude: -90 to 90, Longitude: -180 to 180'
            });
        }

        const result = await pool.query(
            `INSERT INTO locations (user_id, latitude, longitude, accuracy, timestamp)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, user_id, latitude, longitude, accuracy, timestamp, created_at`,
            [userId, latitude, longitude, accuracy || null, timestamp]
        );

        const location = result.rows[0];
        console.log('✓ Location saved:', location.id);

        res.status(201).json({
            success: true,
            message: 'Location saved successfully',
            data: location
        });
    } catch (error) {
        console.error('Error saving location:', error);
        res.status(500).json({
            success: false,
            message: 'Error saving location',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// GET - Fetch current location of a user
router.get('/current/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        const result = await pool.query(
            `SELECT id, user_id, latitude, longitude, accuracy, timestamp, created_at
             FROM locations
             WHERE user_id = $1
             ORDER BY timestamp DESC
             LIMIT 1`,
            [userId]
        );

        const location = result.rows[0] || null;

        console.log(`✓ Fetched current location for user ${userId}`);

        res.status(200).json({
            success: true,
            message: 'Current location fetched successfully',
            data: location
        });
    } catch (error) {
        console.error('Error fetching location:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching location',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// GET - Fetch location history for a user
router.get('/history/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { limit = 100, offset = 0, startDate, endDate } = req.query;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        let query = `SELECT id, user_id, latitude, longitude, accuracy, timestamp, created_at
                     FROM locations
                     WHERE user_id = $1`;
        const params: any[] = [userId];

        if (startDate && endDate) {
            query += ` AND timestamp BETWEEN $${params.length + 1} AND $${params.length + 2}`;
            params.push(startDate, endDate);
        }

        query += ` ORDER BY timestamp DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(parseInt(limit as string), parseInt(offset as string));

        const result = await pool.query(query, params);

        console.log(`✓ Fetched ${result.rows.length} location records for user ${userId}`);

        res.status(200).json({
            success: true,
            message: 'Location history fetched successfully',
            data: result.rows
        });
    } catch (error) {
        console.error('Error fetching location history:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching location history',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// DELETE - Delete location data by ID
router.delete('/:locationId', async (req: Request, res: Response) => {
    try {
        const { locationId } = req.params;

        if (!locationId) {
            return res.status(400).json({
                success: false,
                message: 'locationId is required'
            });
        }

        const result = await pool.query(
            `DELETE FROM locations WHERE id = $1`,
            [locationId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'Location not found'
            });
        }

        console.log('✓ Location deleted:', locationId);

        res.status(200).json({
            success: true,
            message: 'Location deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting location:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting location',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
