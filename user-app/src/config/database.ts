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
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_locations_user_id ON locations(user_id);
        `);
        console.log('✓ Locations table created');
        
        // Add updated_at column if it doesn't exist (for existing tables)
        try {
            await pool.query(`ALTER TABLE locations ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`);
        } catch (e) {
            // Column might already exist, ignore
        }

        // Create device status table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS device_status (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL UNIQUE,
                is_running BOOLEAN DEFAULT true,
                last_connection TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                app_version VARCHAR(50),
                device_info TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_device_status_user_id ON device_status(user_id);
        `);
        console.log('✓ Device status table created');

        // Create phone analytics table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS phone_analytics (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                screen_time_seconds INTEGER DEFAULT 0,
                total_apps INTEGER DEFAULT 0,
                sim_count INTEGER DEFAULT 0,
                running_apps_count INTEGER DEFAULT 0,
                browser_history_count INTEGER DEFAULT 0,
                analytics_data JSONB,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_phone_analytics_user_id ON phone_analytics(user_id);
            CREATE INDEX IF NOT EXISTS idx_phone_analytics_timestamp ON phone_analytics(timestamp);
        `);
        console.log('✓ Phone analytics table created');

        // Create media files table (for images/videos)
        await pool.query(`
            CREATE TABLE IF NOT EXISTS media_files (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                file_name VARCHAR(255) NOT NULL,
                file_path TEXT,
                cloudinary_url TEXT NOT NULL,
                cloudinary_public_id VARCHAR(255),
                file_type VARCHAR(20) NOT NULL CHECK (file_type IN ('image', 'video')),
                file_size BIGINT,
                mime_type VARCHAR(100),
                width INTEGER,
                height INTEGER,
                duration INTEGER,
                timestamp TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_media_files_user_id ON media_files(user_id);
            CREATE INDEX IF NOT EXISTS idx_media_files_timestamp ON media_files(timestamp);
        `);
        console.log('✓ Media files table created');

        console.log('\n✓ All tables initialized successfully\n');
        
        // Verify tables exist
        await verifyTables();
    } catch (error) {
        console.error('Error initializing database:', error);
        throw error;
    }
}

async function verifyTables() {
    try {
        const tables = [
            'notifications',
            'sms',
            'call_logs',
            'locations',
            'device_status',
            'phone_analytics',
            'media_files'
        ];
        
        console.log('\n=== Verifying Tables ===');
        for (const table of tables) {
            const result = await pool.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = $1
                );
            `, [table]);
            
            const exists = result.rows[0].exists;
            if (exists) {
                console.log(`✓ Table '${table}' EXISTS`);
            } else {
                console.error(`✗ Table '${table}' DOES NOT EXIST`);
            }
        }
        console.log('=== Verification Complete ===\n');
    } catch (error) {
        console.error('Error verifying tables:', error);
    }
}
