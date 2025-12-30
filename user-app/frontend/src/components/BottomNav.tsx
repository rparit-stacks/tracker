import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth';

const BottomNav: React.FC = () => {
    const location = useLocation();
    const { logout } = useAuth();

    const isActive = (path: string) => location.pathname === path;

    const handleLogout = () => {
        if (window.confirm('Logout?')) {
            logout();
            window.location.href = '/login';
        }
    };

    return (
        <div className="bottom-nav">
            <Link
                to="/notifications"
                className={`nav-item ${isActive('/notifications') ? 'active' : ''}`}
            >
                <svg fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
                </svg>
                <span>Alerts</span>
            </Link>

            <Link to="/sms" className={`nav-item ${isActive('/sms') ? 'active' : ''}`}>
                <svg fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z" />
                </svg>
                <span>SMS</span>
            </Link>

            <Link to="/calls" className={`nav-item ${isActive('/calls') ? 'active' : ''}`}>
                <svg fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17 10.5V7c0 .55.45 1 1 1h.5c.55 0 1-.45 1-1v-4c0-.55-.45-1-1-1h-.5c-.55 0-1 .45-1 1v3.5H4V3c0-.55-.45-1-1-1h-.5c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1h.5c.55 0 1-.45 1-1v3.5c0 3.07 2.38 5.69 5.35 5.93.58 3.45 3.54 6.07 7.15 6.07 3.99 0 7.25-3.26 7.25-7.25 0-2.77-1.56-5.16-3.85-6.42zm-14 2c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z" />
                </svg>
                <span>Calls</span>
            </Link>

            <Link
                to="/location"
                className={`nav-item ${isActive('/location') ? 'active' : ''}`}
            >
                <svg fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5z" />
                </svg>
                <span>Location</span>
            </Link>

            <button className="nav-item" onClick={handleLogout} style={{ background: 'none' }}>
                <svg fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
                </svg>
                <span>Logout</span>
            </button>
        </div>
    );
};

export default BottomNav;
