# Tracker Frontend - Mobile First UI

A fully functional mobile-first React frontend for the Tracker application with WhatsApp-like navigation.

## Features

✅ **Mobile-First Design** - Optimized for mobile devices  
✅ **Bottom Navigation** - WhatsApp-style tab navigation  
✅ **4 Main Sections** - Notifications, SMS, Calls, Location  
✅ **Full CRUD Operations** - Add, view, and delete data  
✅ **Statistics Dashboard** - Call stats, location tracking  
✅ **Login System** - Hardcoded credentials (admin/admin)  
✅ **Responsive Design** - Works on tablets and desktops  
✅ **Real-time API Integration** - Connected to backend  

## Installation

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Fix main.tsx
In `src/main.tsx`, change line 8 from `getElementById('src')` to `getElementById('root')`

### 3. Start Development Server
```bash
npm run dev
```

Server will start on `http://localhost:5173`

## Project Structure

```
frontend/
├── src/
│   ├── pages/
│   │   ├── Notifications.tsx    # Alerts page
│   │   ├── Sms.tsx             # SMS messages page
│   │   ├── Calls.tsx           # Call logs + stats
│   │   └── Location.tsx        # Location tracking
│   ├── components/
│   │   ├── BottomNav.tsx       # Navigation bar
│   │   ├── Login.tsx           # Login page
│   │   ├── NotificationItem.tsx
│   │   ├── SMSItem.tsx
│   │   ├── CallItem.tsx
│   │   └── ...
│   ├── api.ts                  # API client
│   ├── auth.tsx                # Auth context
│   ├── App.tsx                 # Main app
│   ├── main.tsx                # Entry point
│   └── index.css               # Mobile-first styles
├── index.html
├── vite.config.ts
├── package.json
└── tsconfig.json
```

## Default Credentials

- **Username:** `admin`
- **Password:** `admin`

## Pages Overview

### 📱 Notifications
- View push notifications and alerts
- Add new notifications (test feature)
- Mark as read/unread
- Delete notifications

### 💬 SMS
- View incoming and outgoing messages
- Filter by direction
- Add SMS records (test feature)
- Delete messages

### 📞 Calls
- View complete call history
- Call statistics dashboard (total calls, duration, incoming/outgoing/missed)
- Add call logs (test feature)
- Filter by call type
- Delete call records

### 📍 Location
- View current location
- Location history with timestamps
- View on Google Maps
- Add location manually (test feature)
- Delete location records

## API Integration

All pages consume the backend APIs:

- `/api/notifications/add` - Add notification
- `/api/notifications/user/:userId` - Get notifications
- `/api/notifications/:id` - Delete notification
- `/api/sms/add` - Add SMS
- `/api/sms/user/:userId` - Get SMS
- `/api/sms/:id` - Delete SMS
- `/api/calls/add` - Add call log
- `/api/calls/user/:userId` - Get calls
- `/api/calls/stats/:userId` - Get call statistics
- `/api/calls/:id` - Delete call
- `/api/location/add` - Add location
- `/api/location/current/:userId` - Get current location
- `/api/location/history/:userId` - Get location history
- `/api/location/:id` - Delete location

## Mobile-First Design

The UI is optimized for mobile with:

- **Fixed bottom navigation** - Always visible
- **Swipeable interface** - Smooth transitions
- **Touch-friendly buttons** - Large tap targets
- **Responsive layout** - Works on all screen sizes
- **WhatsApp-like design** - Familiar UX pattern

## Colors & Theme

- **Primary:** `#25d366` (Green, WhatsApp color)
- **Dark:** `#075e54` (Dark green)
- **Background:** White with light gray sections
- **Accent:** Red for deletions

## Build for Production

```bash
npm run build
```

Output will be in the `dist/` directory.

## Preview Production Build

```bash
npm run preview
```

## Requirements

- Node.js 16+
- npm or yarn
- Backend server running on `http://localhost:3000`

## Next Steps

1. Start backend: `npm run dev` (in user-app root)
2. Start frontend: `npm run dev` (in frontend directory)
3. Open browser to `http://localhost:5173`
4. Login with `admin` / `admin`
5. Start using the app!
