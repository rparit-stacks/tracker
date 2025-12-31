# Connection Setup Guide

## ✅ All Connections Are Properly Configured

### 1. Backend Server
- **Port:** 2487
- **File:** `user-app/src/index.ts`
- **Configuration:** `const PORT = process.env.PORT || 2487;`
- **Status:** ✅ Configured

### 2. Frontend to Backend Connection
- **Frontend Port:** 5173 (Vite dev server)
- **Backend Port:** 2487
- **File:** `user-app/frontend/vite.config.ts`
- **Proxy Configuration:**
  ```typescript
  proxy: {
      '/api': {
          target: 'http://localhost:2487',
          changeOrigin: true,
          secure: false
      }
  }
  ```
- **Status:** ✅ Properly Connected

### 3. Android App to Backend Connection
- **Backend Port:** 2487
- **File:** `tracker-app/app/src/main/java/com/rps/tracker/api/ApiClient.kt`
- **Configuration:**
  - **For Emulator:** `http://10.0.2.2:2487/` ✅
  - **For Real Device:** Change to `http://YOUR_COMPUTER_IP:2487/`
- **Status:** ✅ Configured for Emulator

## Connection Flow

```
┌─────────────────┐
│  Android App    │
│  (Port N/A)     │
└────────┬────────┘
         │ HTTP Requests
         │ to port 2487
         ▼
┌─────────────────┐
│  Backend Server │
│  Port: 2487     │
└────────┬────────┘
         │ REST API
         │ /api/*
         ▼
┌─────────────────┐
│  Frontend       │
│  Port: 5173     │
└─────────────────┘
         │
         │ (Proxy)
         │ /api → localhost:2487
         ▼
┌─────────────────┐
│  Backend Server │
│  Port: 2487     │
└─────────────────┘
```

## How to Test Connections

### 1. Start Backend
```bash
cd user-app
npm run dev
```
**Expected Output:**
```
╔═══════════════════════════════════════════════════════╗
║         Tracker Backend Server Running                ║
╠═══════════════════════════════════════════════════════╣
║ Server: http://localhost:2487                         ║
║ Health: http://localhost:2487/health                  ║
```

### 2. Start Frontend
```bash
cd user-app/frontend
npm run dev
```
**Expected Output:**
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### 3. Test Backend Health
Open browser: `http://localhost:2487/health`

**Expected Response:**
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2024-..."
}
```

### 4. Test Frontend to Backend
- Open: `http://localhost:5173`
- Login with: `admin` / `admin`
- Navigate to any page (Notifications, SMS, Calls, Location)
- Check if data loads (if database has data)

### 5. Test Android App to Backend
- Run Android app on emulator or device
- App will automatically start sending data to backend
- Check backend logs for incoming requests
- Check database for saved data

## Troubleshooting

### Frontend Not Loading Data
1. ✅ Check if backend is running on port 2487
2. ✅ Check browser console for errors
3. ✅ Verify proxy configuration in `vite.config.ts`
4. ✅ Check Network tab in browser DevTools

### Android App Not Connecting
**For Emulator:**
- ✅ Use `http://10.0.2.2:2487/` (already configured)

**For Real Device:**
1. Find your computer's IP address:
   - Windows: `ipconfig` (look for IPv4 Address)
   - Mac/Linux: `ifconfig` or `ip addr`
2. Update `ApiClient.kt`:
   ```kotlin
   private const val BASE_URL = "http://YOUR_COMPUTER_IP:2487/"
   ```
3. Make sure phone and computer are on same WiFi network
4. Make sure firewall allows port 2487

### Backend Not Starting
1. Check if port 2487 is already in use
2. Check `.env` file for DATABASE_URL
3. Check database connection

## Summary

✅ **Backend:** Running on port 2487  
✅ **Frontend:** Connected to backend via proxy (port 5173 → 2487)  
✅ **Android App:** Configured to connect to backend on port 2487  
✅ **All connections:** Properly set up and ready to use



