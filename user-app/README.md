# Tracker Backend API

Node.js + TypeScript backend for the Tracker application. This server collects and stores user data including notifications, SMS, call logs, and live location data from Android devices.

## Features

- **Notifications API** - Store and retrieve push notifications
- **SMS API** - Track incoming and outgoing SMS messages
- **Call Logs API** - Record call history with duration and call type
- **Location Tracking** - Store live location data with coordinates and accuracy
- **Supabase Integration** - PostgreSQL database for persistent storage
- **TypeScript** - Type-safe backend development
- **Express.js** - Lightweight HTTP server

## Project Structure

```
user-app/
├── src/
│   ├── config/
│   │   └── supabase.ts          # Supabase client configuration
│   ├── models/
│   │   └── types.ts             # TypeScript interfaces for all data types
│   ├── routes/
│   │   ├── notifications.ts      # Notifications endpoints
│   │   ├── sms.ts               # SMS endpoints
│   │   ├── calls.ts             # Call logs endpoints
│   │   └── location.ts          # Location tracking endpoints
│   └── index.ts                 # Main server file
├── .env                         # Environment variables
├── package.json                 # Dependencies
└── tsconfig.json               # TypeScript configuration
```

## Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase

Update `.env` file with your Supabase credentials:
```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_anon_key
PORT=3000
NODE_ENV=development
```

### 3. Create Supabase Tables

Run these SQL queries in your Supabase dashboard:

#### Notifications Table
```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL,
  timestamp TIMESTAMP NOT NULL,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### SMS Table
```sql
CREATE TABLE sms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  message_content TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('incoming', 'outgoing')),
  timestamp TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Call Logs Table
```sql
CREATE TABLE call_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  contact_name TEXT,
  call_type TEXT NOT NULL CHECK (call_type IN ('incoming', 'outgoing', 'missed')),
  duration INTEGER NOT NULL,
  timestamp TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Location Table
```sql
CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  accuracy DECIMAL(8, 2),
  timestamp TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## Running the Server

### Development Mode
```bash
npm run dev
```

### Build
```bash
npm run build
```

### Production Mode
```bash
npm start
```

Server will start on `http://localhost:3000`

## API Documentation

### Notifications

**Add Notification**
```
POST /api/notifications/add
Content-Type: application/json

{
  "userId": "user123",
  "title": "Alert",
  "message": "You have a new message",
  "type": "alert",
  "timestamp": "2025-01-01T10:30:00Z",
  "read": false
}
```

**Get User Notifications**
```
GET /api/notifications/user/:userId
```

**Delete Notification**
```
DELETE /api/notifications/:notificationId
```

### SMS

**Add SMS**
```
POST /api/sms/add
Content-Type: application/json

{
  "userId": "user123",
  "phoneNumber": "+1234567890",
  "messageContent": "Hello, how are you?",
  "direction": "incoming",
  "timestamp": "2025-01-01T10:30:00Z"
}
```

**Get User SMS**
```
GET /api/sms/user/:userId?direction=incoming&limit=10&offset=0
```

**Delete SMS**
```
DELETE /api/sms/:smsId
```

### Call Logs

**Add Call Log**
```
POST /api/calls/add
Content-Type: application/json

{
  "userId": "user123",
  "phoneNumber": "+1234567890",
  "contactName": "John Doe",
  "callType": "incoming",
  "duration": 300,
  "timestamp": "2025-01-01T10:30:00Z"
}
```

**Get User Call Logs**
```
GET /api/calls/user/:userId?callType=incoming&limit=10&offset=0
```

**Get Call Statistics**
```
GET /api/calls/stats/:userId
```

**Delete Call Log**
```
DELETE /api/calls/:callLogId
```

### Location

**Add Location**
```
POST /api/location/add
Content-Type: application/json

{
  "userId": "user123",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "accuracy": 10,
  "timestamp": "2025-01-01T10:30:00Z"
}
```

**Get Current Location**
```
GET /api/location/current/:userId
```

**Get Location History**
```
GET /api/location/history/:userId?limit=50&offset=0&startDate=2025-01-01&endDate=2025-01-31
```

**Delete Location**
```
DELETE /api/location/:locationId
```

## Next Steps

1. ✅ Create all API endpoints
2. ⏳ Integrate Supabase for database operations
3. ⏳ Add authentication middleware
4. ⏳ Add input validation
5. ⏳ Deploy to production

## Android Integration

Once Supabase is integrated, the Android app can send data like this:

```kotlin
// Example Kotlin code for Android
val client = HttpClient()
client.post<Response>("http://your-server:3000/api/calls/add") {
    contentType(ContentType.Application.Json)
    body = CallLog(
        userId = deviceId,
        phoneNumber = "+1234567890",
        callType = "incoming",
        duration = 300,
        timestamp = LocalDateTime.now().toString()
    )
}
```
