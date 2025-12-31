import express, { Request, Response } from 'express';
import multer from 'multer';
import cloudinary from '../config/cloudinary';
import { logApiHit, logError } from '../middleware/logger';

const router = express.Router();

// Configure multer for memory storage (for Cloudinary)
// Increased limit for videos (can be up to 200MB)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 200 * 1024 * 1024 // 200MB max file size (for videos)
    }
});

// POST - Upload image/video to Cloudinary
router.post('/cloudinary', upload.single('file'), async (req: Request, res: Response) => {
    try {
        const file = req.file;
        if (!file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const { userId, fileType } = req.body; // fileType: 'image' or 'video'
        logApiHit('POST /api/upload/cloudinary', { userId, fileType, fileName: file.originalname }, userId);

        // Upload to Cloudinary
        const uploadOptions: any = {
            resource_type: fileType === 'video' ? 'video' : 'image',
            folder: `tracker/${userId || 'default'}`,
            public_id: `${Date.now()}_${file.originalname.replace(/\.[^/.]+$/, '')}`,
            // Increase timeout for large files
            timeout: 60000, // 60 seconds
            chunk_size: 6000000 // 6MB chunks for large files
        };

        // For images, add optimization
        if (fileType === 'image') {
            uploadOptions.quality = 'auto';
            uploadOptions.fetch_format = 'auto';
        }
        
        // For videos, add processing options (optional - can be removed if causing issues)
        // Note: Large videos might take time, so we'll upload without eager processing
        // if (fileType === 'video') {
        //     uploadOptions.eager = [
        //         { quality: 'auto', format: 'mp4' }
        //     ];
        //     uploadOptions.eager_async = true;
        // }

        console.log(`[UPLOAD] Starting Cloudinary upload: ${file.originalname}, Size: ${(file.buffer.length / 1024 / 1024).toFixed(2)}MB, Type: ${fileType}`);
        
        const result = await new Promise((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
                uploadOptions,
                (error, result) => {
                    if (error) {
                        console.error('[UPLOAD] Cloudinary error:', error);
                        reject(error);
                    } else {
                        console.log(`[UPLOAD] Cloudinary success: ${result?.secure_url}`);
                        resolve(result);
                    }
                }
            );
            
            // Handle stream errors
            uploadStream.on('error', (err) => {
                console.error('[UPLOAD] Stream error:', err);
                reject(err);
            });
            
            uploadStream.end(file.buffer);
        });

        const cloudinaryResult = result as any;
        
        if (!cloudinaryResult) {
            throw new Error('Cloudinary upload returned null result');
        }

        res.status(200).json({
            success: true,
            message: 'File uploaded to Cloudinary successfully',
            data: {
                url: cloudinaryResult.secure_url,
                publicId: cloudinaryResult.public_id,
                width: cloudinaryResult.width,
                height: cloudinaryResult.height,
                format: cloudinaryResult.format,
                bytes: cloudinaryResult.bytes,
                duration: cloudinaryResult.duration || null
            }
        });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        const errorStack = error instanceof Error ? error.stack : '';
        
        console.error('[UPLOAD] Upload failed:', errorMessage);
        console.error('[UPLOAD] Stack:', errorStack);
        
        logError(error as Error, 'POST /api/upload/cloudinary');
        
        res.status(500).json({
            success: false,
            message: 'Error uploading file to Cloudinary',
            error: errorMessage,
            details: process.env.NODE_ENV === 'development' ? errorStack : undefined
        });
    }
});

export default router;

