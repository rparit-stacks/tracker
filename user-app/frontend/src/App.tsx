import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import NotificationsPage from './pages/Notifications';
import SmsPage from './pages/Sms';
import CallsPage from './pages/Calls';
import LocationPage from './pages/Location';
import BottomNav from './components/BottomNav';
import { AuthProvider } from './auth';

const App: React.FC = () => {
    return (
        <AuthProvider>
            <div style={{ paddingBottom: '56px' /* space for bottom nav */ }}>
                <Routes>
                    <Route path="/" element={<Navigate to="/notifications" replace />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/sms" element={<SmsPage />} />
                    <Route path="/calls" element={<CallsPage />} />
                    <Route path="/location" element={<LocationPage />} />
                </Routes>
            </div>
            <BottomNav />
        </AuthProvider>
    );
};

export default App;
