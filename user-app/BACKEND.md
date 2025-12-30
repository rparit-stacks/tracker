# Backend Architecture

## Overview

The backend is built with Node.js + Express + TypeScript and uses Supabase as the database. It collects user activity data from Android devices and stores it in a PostgreSQL database.

## What's in the Backend

### 1. **Notifications Service**
- Stores push notifications and alerts
- Tracks read/unread status
- Supports notification types: alert, info, warning
- Allows users to fetch and delete notifications

### 2. **SMS Service**
- Records all incoming and outgoing SMS messages
- Stores phone number, message content, and timestamp
- Supports filtering by direction (incoming/outgoing)
- Pagination support for large datasets

### 3. **Call Logs Service**
- Tracks all phone calls (incoming, outgoing, missed)
- Stores duration of each call
- Records contact name if available
- Provides statistics (total calls, total duration, breakdown by type)
- Pagination support

### 4. **Location Tracking Service**
- Stores GPS coordinates (latitude, longitude)
- Tracks accuracy of location data
- Records timestamp for each location
- Supports location history queries with date range filtering
- Can retrieve current location

## Data Flow

```
Android Device
     ↓
  [Service]
     ↓
  [API Request]
     ↓
  Express Router
     ↓
  Validation
     ↓
  Supabase Client
     ↓
  PostgreSQL Database
```

## API Endpoints Summary

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/notifications/add` | Add new notification |
| GET | `/api/notifications/user/:userId` | Get user notifications |
| DELETE | `/api/notifications/:id` | Delete notification |
| POST | `/api/sms/add` | Add new SMS |
| GET | `/api/sms/user/:userId` | Get user SMS |
| DELETE | `/api/sms/:id` | Delete SMS |
| POST | `/api/calls/add` | Add call log |
| GET | `/api/calls/user/:userId` | Get call logs |
| GET | `/api/calls/stats/:userId` | Get call statistics |
| DELETE | `/api/calls/:id` | Delete call log |
| POST | `/api/location/add` | Add location |
| GET | `/api/location/current/:userId` | Get current location |
| GET | `/api/location/history/:userId` | Get location history |
| DELETE | `/api/location/:id` | Delete location |

## Request Parameters

### Common Parameters
- `userId` - Unique user identifier (typically device ID or phone number)
- `timestamp` - ISO 8601 format (e.g., "2025-01-01T10:30:00Z")

### Pagination
- `limit` - Number of records to return (default: varies by endpoint)
- `offset` - Number of records to skip (default: 0)

### Filtering
- `direction` - For SMS: "incoming" or "outgoing"
- `callType` - For calls: "incoming", "outgoing", or "missed"
- `startDate` - For location history
- `endDate` - For location history

## Database Schema

All tables include:
- `id` - UUID primary key
- `user_id` - Foreign key to user
- `timestamp` - When the event occurred
- `created_at` - Server timestamp

Additional fields vary by table (see README.md for full schema)

## Current Status

✅ All API endpoints are created with:
- Input validation
- Error handling
- Basic logging
- TypeScript type safety

⏳ **Next Phase**: Supabase integration (database save/read operations)

## Configuration

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
PORT=3000
NODE_ENV=development
```

## Running Locally

```bash
npm install
npm run dev
```

Visit `http://localhost:3000/health` to verify the server is running.
