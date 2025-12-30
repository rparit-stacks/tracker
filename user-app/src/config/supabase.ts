import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL || '';

if (!connectionString) {
    throw new Error('Missing DATABASE_URL. Please add it to .env file');
}

export const pool = new Pool({
    connectionString,
    ssl: {
        rejectUnauthorized: false
    }
});

pool.on('error', (err) => {
    console.error('Unexpected error on idle client', err);
});

// Test connection
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.error('✗ Database connection failed:', err.message);
    } else {
        console.log('✓ PostgreSQL connected:', res.rows[0].now);
    }
});

export default pool;
