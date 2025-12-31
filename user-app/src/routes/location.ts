import express, { Request, Response } from 'express';
import { LiveLocation } from '../models/types';
import { pool } from '../config/supabase';
import { logApiHit, logDatabaseOperation, logError, logValidationError } from '../middleware/logger';

const router = express.Router();

// POST - Add new location data
router.post('/add', async (req: Request, res: Response) => {
    try {
        const { userId, latitude, longitude, accuracy, timestamp } = req.body;

        // Log API hit
        logApiHit('POST /api/location/add', { userId, latitude, longitude, accuracy, timestamp }, userId);

        // Validation
        if (!userId || latitude === undefined || longitude === undefined || !timestamp) {
            logValidationError('location/add', 'Missing required fields: userId, latitude, longitude, timestamp');
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: userId, latitude, longitude, timestamp'
            });
        }

        if (typeof latitude !== 'number' || typeof longitude !== 'number') {
            logValidationError('location/add', 'latitude and longitude must be numbers');
            return res.status(400).json({
                success: false,
                message: 'latitude and longitude must be numbers'
            });
        }

        if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
            logValidationError('location/add', `Invalid coordinates: lat=${latitude}, lng=${longitude}`);
            return res.status(400).json({
                success: false,
                message: 'Invalid coordinates. Latitude: -90 to 90, Longitude: -180 to 180'
            });
        }

        logDatabaseOperation('UPSERT', 'locations', { userId, latitude, longitude });

        // Check if same location exists (within 1 minute and same coordinates)
        const existingLocation = await pool.query(
            `SELECT id, timestamp FROM locations 
             WHERE user_id = $1 
             AND ABS(latitude - $2) < 0.0001 
             AND ABS(longitude - $3) < 0.0001
             AND timestamp > NOW() - INTERVAL '1 minute'
             ORDER BY timestamp DESC LIMIT 1`,
            [userId, latitude, longitude]
        );

        let location;
        if (existingLocation.rows.length > 0) {
            // Update timestamp of existing location
            const result = await pool.query(
                `UPDATE locations 
                 SET timestamp = $1, updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2
                 RETURNING id, user_id, latitude, longitude, accuracy, timestamp, created_at, updated_at`,
                [timestamp, existingLocation.rows[0].id]
            );
            location = result.rows[0];
            logDatabaseOperation('UPDATE_SUCCESS', 'locations', { id: location.id, userId, action: 'timestamp_updated' });
        } else {
            // Insert new location
            const result = await pool.query(
                `INSERT INTO locations (user_id, latitude, longitude, accuracy, timestamp)
                 VALUES ($1, $2, $3, $4, $5)
                 RETURNING id, user_id, latitude, longitude, accuracy, timestamp, created_at, updated_at`,
                [userId, latitude, longitude, accuracy || null, timestamp]
            );
            location = result.rows[0];
            logDatabaseOperation('INSERT_SUCCESS', 'locations', { id: location.id, userId });
        }

        // Ensure response is sent properly
        res.status(201).json({
            success: true,
            message: 'Location saved successfully',
            data: location
        });
    } catch (error) {
        logError(error as Error, 'POST /api/location/add');
        res.status(500).json({
            success: false,
            message: 'Error saving location',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// GET - Get current location (creates entry if not exists, or updates)
router.get('/current/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { latitude, longitude, accuracy } = req.query;

        logApiHit('GET /api/location/current/:userId', { latitude, longitude, accuracy }, userId);

        if (!userId) {
            logValidationError('location/current', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        // If location data provided, create/update entry
        if (latitude && longitude) {
            const lat = parseFloat(latitude as string);
            const lng = parseFloat(longitude as string);
            const acc = accuracy ? parseFloat(accuracy as string) : null;

            if (isNaN(lat) || isNaN(lng)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid latitude or longitude'
                });
            }

            logDatabaseOperation('UPSERT', 'locations', { userId, latitude: lat, longitude: lng });

            // Check if same location exists (within 1 minute and same coordinates)
            const existingLocation = await pool.query(
                `SELECT id, timestamp FROM locations 
                 WHERE user_id = $1 
                 AND ABS(latitude - $2) < 0.0001 
                 AND ABS(longitude - $3) < 0.0001
                 AND timestamp > NOW() - INTERVAL '1 minute'
                 ORDER BY timestamp DESC LIMIT 1`,
                [userId, lat, lng]
            );

            let result;
            if (existingLocation.rows.length > 0) {
                // Update timestamp of existing location
                result = await pool.query(
                    `UPDATE locations 
                     SET timestamp = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
                     WHERE id = $1
                     RETURNING id, user_id, latitude, longitude, accuracy, timestamp, created_at, updated_at`,
                    [existingLocation.rows[0].id]
                );
                logDatabaseOperation('UPDATE_SUCCESS', 'locations', { userId, id: result.rows[0].id, action: 'timestamp_updated' });
            } else {
                // Insert new location
                result = await pool.query(
                    `INSERT INTO locations (user_id, latitude, longitude, accuracy, timestamp)
                     VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
                     RETURNING id, user_id, latitude, longitude, accuracy, timestamp, created_at, updated_at`,
                    [userId, lat, lng, acc]
                );
                logDatabaseOperation('INSERT_SUCCESS', 'locations', { userId, id: result.rows[0].id });
            }

            return res.status(200).json({
                success: true,
                message: 'Location saved successfully',
                data: result.rows[0]
            });
        }

        // Otherwise, just fetch latest location
        logDatabaseOperation('SELECT', 'locations', { userId, operation: 'current' });

        const result = await pool.query(
            `SELECT id, user_id, latitude, longitude, accuracy, timestamp, created_at, updated_at
             FROM locations
             WHERE user_id = $1
             ORDER BY timestamp DESC
             LIMIT 1`,
            [userId]
        );

        const location = result.rows[0] || null;

        logDatabaseOperation('SELECT_SUCCESS', 'locations', { userId, found: !!location });

        res.status(200).json({
            success: true,
            message: 'Current location fetched successfully',
            data: location
        });
    } catch (error) {
        logError(error as Error, 'GET /api/location/current/:userId');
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

        logApiHit('GET /api/location/history/:userId', { limit, offset, startDate, endDate }, userId);

        if (!userId) {
            logValidationError('location/history', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        let query = `SELECT id, user_id, latitude, longitude, accuracy, timestamp, created_at, updated_at
                     FROM locations
                     WHERE user_id = $1`;
        const params: any[] = [userId];

        if (startDate && endDate) {
            query += ` AND timestamp BETWEEN $${params.length + 1} AND $${params.length + 2}`;
            params.push(startDate, endDate);
        }

        query += ` ORDER BY timestamp DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(parseInt(limit as string), parseInt(offset as string));

        logDatabaseOperation('SELECT', 'locations', { userId, limit, offset, startDate, endDate });

        const result = await pool.query(query, params);

        logDatabaseOperation('SELECT_SUCCESS', 'locations', { userId, count: result.rows.length });

        res.status(200).json({
            success: true,
            message: 'Location history fetched successfully',
            data: result.rows
        });
    } catch (error) {
        logError(error as Error, 'GET /api/location/history/:userId');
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

        logApiHit('DELETE /api/location/:locationId', { locationId });

        if (!locationId) {
            logValidationError('location/delete', 'locationId is required');
            return res.status(400).json({
                success: false,
                message: 'locationId is required'
            });
        }

        logDatabaseOperation('DELETE', 'locations', { locationId });

        const result = await pool.query(
            `DELETE FROM locations WHERE id = $1`,
            [locationId]
        );

        if (result.rowCount === 0) {
            logValidationError('location/delete', `Location not found: ${locationId}`);
            return res.status(404).json({
                success: false,
                message: 'Location not found'
            });
        }

        logDatabaseOperation('DELETE_SUCCESS', 'locations', { locationId });

        res.status(200).json({
            success: true,
            message: 'Location deleted successfully'
        });
    } catch (error) {
        logError(error as Error, 'DELETE /api/location/:locationId');
        res.status(500).json({
            success: false,
            message: 'Error deleting location',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
