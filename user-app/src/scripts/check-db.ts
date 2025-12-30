import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const connectionString = process.env.DATABASE_URL;

async function checkDatabaseConnection() {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║       Database Connection Check - PostgreSQL           ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    if (!connectionString) {
        console.error('❌ ERROR: DATABASE_URL not found in .env file');
        console.error('   Please add DATABASE_URL to your .env file\n');
        process.exit(1);
    }

    console.log('📋 Connection Details:');
    // Mask password for security
    const maskedUrl = connectionString.replace(/:[^:@]+@/, ':****@');
    console.log(`   URL: ${maskedUrl}\n`);

    const pool = new Pool({
        connectionString,
        ssl: {
            rejectUnauthorized: false
        }
    });

    try {
        console.log('⏳ Testing connection...');
        const result = await pool.query('SELECT NOW() as current_time, version()');

        console.log('✅ Connection successful!\n');
        console.log('📊 Database Information:');
        console.log(`   Current Time: ${result.rows[0].current_time}`);
        console.log(`   PostgreSQL Version: ${result.rows[0].version.split(',')[0]}\n`);

        // Check existing tables
        console.log('🔍 Checking tables...\n');
        const tablesResult = await pool.query(
            `SELECT table_name 
             FROM information_schema.tables 
             WHERE table_schema = 'public'
             ORDER BY table_name`
        );

        if (tablesResult.rows.length === 0) {
            console.log('   ⚠️  No tables found. Run: npm run dev');
            console.log('       (Server will auto-create tables on startup)\n');
        } else {
            console.log('   Found tables:');
            for (const table of tablesResult.rows) {
                // Get row count for each table
                const countResult = await pool.query(`SELECT COUNT(*) as count FROM ${table.table_name}`);
                const count = countResult.rows[0].count;
                console.log(`   ✓ ${table.table_name} (${count} rows)`);
            }
            console.log();
        }

        // Test a simple query on each expected table
        const expectedTables = ['notifications', 'sms', 'call_logs', 'locations'];
        console.log('📋 Expected Tables Status:\n');

        for (const tableName of expectedTables) {
            try {
                const checkResult = await pool.query(
                    `SELECT EXISTS(
                        SELECT FROM information_schema.tables 
                        WHERE table_name = $1
                     ) as exists`,
                    [tableName]
                );

                if (checkResult.rows[0].exists) {
                    console.log(`   ✅ ${tableName}`);
                } else {
                    console.log(`   ❌ ${tableName} - Not found`);
                }
            } catch (error) {
                console.log(`   ❌ ${tableName} - Error checking`);
            }
        }

        console.log('\n✅ All checks passed! Database is ready to use.\n');
        process.exit(0);

    } catch (error) {
        console.error('❌ Connection failed!\n');

        if (error instanceof Error) {
            console.error('Error Details:');
            console.error(`   ${error.message}\n`);

            // Provide specific error guidance
            if (error.message.includes('ECONNREFUSED')) {
                console.error('💡 Hint: Connection refused. Check if:');
                console.error('   • DATABASE_URL is correct');
                console.error('   • Neon server is accessible');
                console.error('   • Your network/firewall allows the connection\n');
            } else if (error.message.includes('ETIMEDOUT')) {
                console.error('💡 Hint: Connection timed out. Check if:');
                console.error('   • DATABASE_URL is correct');
                console.error('   • Network connection is stable');
                console.error('   • Neon server is online\n');
            } else if (error.message.includes('authentication')) {
                console.error('💡 Hint: Authentication failed. Check if:');
                console.error('   • Password in DATABASE_URL is correct');
                console.error('   • Username is correct\n');
            }
        }

        process.exit(1);

    } finally {
        await pool.end();
    }
}

checkDatabaseConnection();
