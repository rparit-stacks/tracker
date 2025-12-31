@echo off
echo Killing processes on port 8080...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8080 ^| findstr LISTENING') do (
    echo Killing process %%a...
    taskkill /F /PID %%a
    echo Process %%a killed
)
echo Done!

