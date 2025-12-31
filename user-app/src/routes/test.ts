import express, { Request, Response } from 'express';

const router = express.Router();

// Simple test endpoint to verify connectivity
router.get('/ping', (req: Request, res: Response) => {
    console.log('\n[TEST] Ping received from:', req.ip || req.socket.remoteAddress);
    res.status(200).json({
        success: true,
        message: 'Server is reachable!',
        timestamp: new Date().toISOString(),
        clientIp: req.ip || req.socket.remoteAddress
    });
});

router.post('/test', (req: Request, res: Response) => {
    console.log('\n[TEST] Test POST received');
    console.log('Body:', JSON.stringify(req.body, null, 2));
    console.log('Headers:', JSON.stringify(req.headers, null, 2));
    
    res.status(200).json({
        success: true,
        message: 'Test endpoint working!',
        receivedData: req.body,
        timestamp: new Date().toISOString()
    });
});

export default router;

