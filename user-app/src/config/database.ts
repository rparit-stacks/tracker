import { pool } from './supabase';

export async function initializeDatabase() {
    try {
        // Create notifications table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS notifications (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                title VARCHAR(255) NOT NULL,
                message TEXT NOT NULL,
                type VARCHAR(50) NOT NULL,
                timestamp TIMESTAMP NOT NULL,
                read BOOLEAN DEFAULT false,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
        `);
        console.log('✓ Notifications table created');

        // Create SMS table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS sms (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                phone_number VARCHAR(20) NOT NULL,
                message_content TEXT NOT NULL,
                direction VARCHAR(20) NOT NULL CHECK (direction IN ('incoming', 'outgoing')),
                timestamp TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_sms_user_id ON sms(user_id);
        `);
        console.log('✓ SMS table created');

        // Create call logs table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS call_logs (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                phone_number VARCHAR(20) NOT NULL,
                contact_name VARCHAR(255),
                call_type VARCHAR(20) NOT NULL CHECK (call_type IN ('incoming', 'outgoing', 'missed')),
                duration INTEGER NOT NULL,
                timestamp TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_call_logs_user_id ON call_logs(user_id);
        `);
        console.log('✓ Call logs table created');

        // Create locations table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS locations (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                latitude DECIMAL(10, 8) NOT NULL,
                longitude DECIMAL(11, 8) NOT NULL,
                accuracy DECIMAL(8, 2),
                timestamp TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_locations_user_id ON locations(user_id);
        `);
        console.log('✓ Locations table created');

        console.log('\n✓ All tables initialized successfully\n');
    } catch (error) {
        console.error('Error initializing database:', error);
        throw error;
    }
}
