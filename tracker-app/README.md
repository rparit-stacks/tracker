# Tracker Android App

Background tracking Android app that sends location, calls, SMS, and notifications to the backend server.

## Features

✅ **Background Location Tracking** - Continuously tracks device location  
✅ **Call Logging** - Tracks incoming, outgoing, and missed calls  
✅ **SMS Tracking** - Monitors incoming SMS messages  
✅ **Notification Tracking** - Logs app notifications  
✅ **Automatic Data Sync** - Sends all data to backend server on port 2487

## Setup

### 1. Backend Server
Make sure the backend server is running on port **2487**:
```bash
cd user-app
npm run dev
```

### 2. Network Configuration

**For Android Emulator:**
- The app is configured to use `http://10.0.2.2:2487/` (this maps to `localhost:2487` on your computer)
- No changes needed

**For Real Android Device:**
- Open `app/src/main/java/com/rps/tracker/api/ApiClient.kt`
- Change `BASE_URL` from `http://10.0.2.2:2487/` to `http://YOUR_COMPUTER_IP:2487/`
- To find your computer's IP:
  - Windows: Run `ipconfig` in command prompt, look for IPv4 Address
  - Mac/Linux: Run `ifconfig` or `ip addr`, look for inet address
- Make sure your phone and computer are on the same WiFi network

### 3. Permissions

The app will request these permissions when first launched:
- Location (Foreground & Background)
- Phone & Call Log
- SMS
- Notifications

**Important:** You need to manually enable Notification Access:
1. Go to Settings → Apps → Tracker → Notification access
2. Enable the toggle

### 4. Build & Run

```bash
./gradlew build
./gradlew installDebug
```

Or open in Android Studio and click Run.

## How It Works

1. **LocationTrackingService** - Runs as foreground service, tracks location every 30 seconds
2. **CallReceiver** - Broadcast receiver that listens for phone state changes
3. **SmsReceiver** - Broadcast receiver that listens for incoming SMS
4. **TrackerNotificationListenerService** - Service that logs notifications

All services send data to backend API endpoints:
- `POST /api/location/add`
- `POST /api/calls/add`
- `POST /api/sms/add`
- `POST /api/notifications/add`

## Device ID

Each device is identified by its Android ID, which is automatically sent with all requests as `userId`.

## Troubleshooting

**Data not appearing in backend:**
- Check if backend is running on port 2487
- Check network connection (same WiFi for real device)
- Check Android Logcat for errors: `adb logcat | grep -E "LocationService|CallReceiver|SmsReceiver"`

**Location not updating:**
- Grant location permissions
- Enable location services on device
- Check if LocationTrackingService notification is visible

**Notifications not tracked:**
- Enable Notification Access in Settings
- Some apps may block notification access

