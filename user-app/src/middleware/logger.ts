import { Request, Response, NextFunction } from 'express';

// Color codes for terminal output
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    dim: '\x1b[2m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
};

// Get color based on status code
function getStatusColor(status: number): string {
    if (status >= 200 && status < 300) return colors.green;
    if (status >= 300 && status < 400) return colors.cyan;
    if (status >= 400 && status < 500) return colors.yellow;
    if (status >= 500) return colors.red;
    return colors.reset;
}

// Format timestamp
function getTimestamp(): string {
    return new Date().toISOString();
}

// Get client IP
function getClientIp(req: Request): string {
    return (
        (req.headers['x-forwarded-for'] as string)?.split(',')[0] ||
        (req.headers['x-real-ip'] as string) ||
        req.socket.remoteAddress ||
        'unknown'
    );
}

// Log request
export function logRequest(req: Request, res: Response, next: NextFunction) {
    const startTime = Date.now();
    const clientIp = getClientIp(req);
    const timestamp = getTimestamp();

    // Log incoming request
    console.log(
        `${colors.cyan}[${timestamp}]${colors.reset} ` +
        `${colors.bright}${req.method}${colors.reset} ` +
        `${colors.blue}${req.path}${colors.reset} ` +
        `${colors.dim}from ${clientIp}${colors.reset}`
    );

    // Log request body (sanitized for sensitive data)
    if (req.body && Object.keys(req.body).length > 0) {
        const sanitizedBody = sanitizeBody(req.body);
        console.log(
            `${colors.dim}  Body: ${JSON.stringify(sanitizedBody, null, 2)}${colors.reset}`
        );
    }

    // Log query parameters
    if (req.query && Object.keys(req.query).length > 0) {
        console.log(
            `${colors.dim}  Query: ${JSON.stringify(req.query)}${colors.reset}`
        );
    }

    // Log response when finished
    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const statusColor = getStatusColor(res.statusCode);
        const statusIcon = res.statusCode >= 200 && res.statusCode < 300 ? '✓' : '✗';

        console.log(
            `${colors.cyan}[${getTimestamp()}]${colors.reset} ` +
            `${statusColor}${statusIcon} ${req.method}${colors.reset} ` +
            `${colors.blue}${req.path}${colors.reset} ` +
            `${statusColor}${res.statusCode}${colors.reset} ` +
            `${colors.dim}(${duration}ms)${colors.reset}`
        );

        // Log error details if status is error
        if (res.statusCode >= 400) {
            console.log(
                `${colors.red}  Error Response: ${JSON.stringify(res.locals.error || 'Unknown error')}${colors.reset}`
            );
        }
    });

    next();
}

// Sanitize request body to hide sensitive information
function sanitizeBody(body: any): any {
    if (!body || typeof body !== 'object') return body;

    const sanitized = { ...body };
    const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'authorization'];

    for (const field of sensitiveFields) {
        if (sanitized[field]) {
            sanitized[field] = '***REDACTED***';
        }
    }

    return sanitized;
}

// Log API hit with details
export function logApiHit(endpoint: string, data: any, userId?: string) {
    const timestamp = getTimestamp();
    console.log(
        `${colors.green}[API HIT]${colors.reset} ` +
        `${colors.bright}${endpoint}${colors.reset} ` +
        `${colors.cyan}[${timestamp}]${colors.reset}`
    );
    
    if (userId) {
        console.log(`${colors.dim}  User ID: ${userId}${colors.reset}`);
    }
    
    if (data) {
        const sanitized = sanitizeBody(data);
        console.log(
            `${colors.dim}  Data: ${JSON.stringify(sanitized, null, 2)}${colors.reset}`
        );
    }
}

// Log database operation
export function logDatabaseOperation(operation: string, table: string, details?: any) {
    const timestamp = getTimestamp();
    console.log(
        `${colors.magenta}[DB]${colors.reset} ` +
        `${colors.bright}${operation}${colors.reset} ` +
        `${colors.blue}${table}${colors.reset} ` +
        `${colors.cyan}[${timestamp}]${colors.reset}`
    );
    
    if (details) {
        console.log(
            `${colors.dim}  Details: ${JSON.stringify(details, null, 2)}${colors.reset}`
        );
    }
}

// Log error with stack trace
export function logError(error: Error, context?: string) {
    const timestamp = getTimestamp();
    console.error(
        `${colors.red}[ERROR]${colors.reset} ` +
        `${colors.bright}${context || 'Unknown'}${colors.reset} ` +
        `${colors.cyan}[${timestamp}]${colors.reset}`
    );
    console.error(`${colors.red}  Message: ${error.message}${colors.reset}`);
    console.error(`${colors.red}  Stack: ${error.stack}${colors.reset}`);
}

// Log validation error
export function logValidationError(field: string, reason: string) {
    const timestamp = getTimestamp();
    console.log(
        `${colors.yellow}[VALIDATION]${colors.reset} ` +
        `${colors.bright}${field}${colors.reset} ` +
        `${colors.yellow}${reason}${colors.reset} ` +
        `${colors.cyan}[${timestamp}]${colors.reset}`
    );
}

