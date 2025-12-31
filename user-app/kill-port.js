// Auto-kill process on port 8080 before starting server
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

async function killPort(port) {
    try {
        // Windows command to find process using port
        const { stdout } = await execPromise(`netstat -ano | findstr :${port} | findstr LISTENING`);
        
        if (stdout) {
            const lines = stdout.trim().split('\n');
            const pids = new Set();
            
            lines.forEach(line => {
                const parts = line.trim().split(/\s+/);
                const pid = parts[parts.length - 1];
                if (pid && !isNaN(pid)) {
                    pids.add(pid);
                }
            });
            
            if (pids.size > 0) {
                console.log(`\n⚠ Found ${pids.size} process(es) using port ${port}`);
                
                for (const pid of pids) {
                    try {
                        await execPromise(`taskkill /F /PID ${pid}`);
                        console.log(`✓ Killed process ${pid}`);
                    } catch (err) {
                        // Process might already be dead, ignore
                    }
                }
                
                // Wait a bit for port to be released
                await new Promise(resolve => setTimeout(resolve, 1000));
                console.log(`✓ Port ${port} is now free\n`);
            } else {
                console.log(`✓ Port ${port} is already free\n`);
            }
        } else {
            console.log(`✓ Port ${port} is already free\n`);
        }
    } catch (error) {
        // No process found or port is free - that's fine
        console.log(`✓ Port ${port} is already free\n`);
    }
}

// If run directly, kill port 8080
if (require.main === module) {
    killPort(8080).catch(console.error);
}

module.exports = killPort;

