import express, { Request, Response } from 'express';
import { pool } from '../config/supabase';
import { logApiHit, logDatabaseOperation, logError, logValidationError } from '../middleware/logger';

const router = express.Router();

// POST - Add media file (image/video) with Cloudinary URL
router.post('/add', async (req: Request, res: Response) => {
    try {
        const { userId, fileName, filePath, cloudinaryUrl, cloudinaryPublicId, fileType, fileSize, mimeType, width, height, duration, timestamp } = req.body;

        logApiHit('POST /api/media/add', { userId, fileName, fileType }, userId);

        if (!userId || !fileName || !cloudinaryUrl || !fileType || !timestamp) {
            logValidationError('media/add', 'Missing required fields: userId, fileName, cloudinaryUrl, fileType, timestamp');
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: userId, fileName, cloudinaryUrl, fileType, timestamp'
            });
        }

        if (!['image', 'video'].includes(fileType)) {
            logValidationError('media/add', `Invalid fileType: ${fileType}`);
            return res.status(400).json({
                success: false,
                message: 'fileType must be "image" or "video"'
            });
        }

        logDatabaseOperation('INSERT', 'media_files', { userId, fileName, fileType });

        const result = await pool.query(
            `INSERT INTO media_files (user_id, file_name, file_path, cloudinary_url, cloudinary_public_id, file_type, file_size, mime_type, width, height, duration, timestamp)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
             RETURNING id, user_id, file_name, file_path, cloudinary_url, cloudinary_public_id, file_type, file_size, mime_type, width, height, duration, timestamp, created_at`,
            [userId, fileName, filePath || null, cloudinaryUrl, cloudinaryPublicId || null, fileType, fileSize || null, mimeType || null, width || null, height || null, duration || null, timestamp]
        );

        const mediaFile = result.rows[0];
        logDatabaseOperation('INSERT_SUCCESS', 'media_files', { id: mediaFile.id, userId });

        res.status(201).json({
            success: true,
            message: 'Media file saved successfully',
            data: mediaFile
        });
    } catch (error) {
        logError(error as Error, 'POST /api/media/add');
        res.status(500).json({
            success: false,
            message: 'Error saving media file',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

// GET - Get media files for a user
router.get('/user/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { fileType, limit = 50, offset = 0 } = req.query;

        logApiHit('GET /api/media/user/:userId', { fileType, limit, offset }, userId);

        if (!userId) {
            logValidationError('media/user', 'userId is required');
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        let query = `SELECT id, user_id, file_name, file_path, cloudinary_url, cloudinary_public_id, file_type, file_size, mime_type, width, height, duration, timestamp, created_at
                     FROM media_files
                     WHERE user_id = $1`;
        const params: any[] = [userId];

        if (fileType && ['image', 'video'].includes(fileType as string)) {
            query += ` AND file_type = $${params.length + 1}`;
            params.push(fileType);
        }

        query += ` ORDER BY timestamp DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(parseInt(limit as string), parseInt(offset as string));

        logDatabaseOperation('SELECT', 'media_files', { userId, fileType, limit, offset });

        const result = await pool.query(query, params);

        logDatabaseOperation('SELECT_SUCCESS', 'media_files', { userId, count: result.rows.length });

        res.status(200).json({
            success: true,
            message: 'Media files fetched successfully',
            data: result.rows
        });
    } catch (error) {
        logError(error as Error, 'GET /api/media/user/:userId');
        res.status(500).json({
            success: false,
            message: 'Error fetching media files',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;

