import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth';
import { notificationsAPI, Notification } from '../api';
import NotificationItem from '../components/NotificationItem';
import LoginPage from '../components/Login';

const NotificationsPage: React.FC = () => {
    const { isAuthenticated, user } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        message: '',
        type: 'alert'
    });

    useEffect(() => {
        if (isAuthenticated && user) {
            fetchNotifications();
        }
    }, [isAuthenticated, user]);

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const response = await notificationsAPI.getByUser(user!.id, 50, 0);
            setNotifications(response.data.data);
            setError('');
        } catch (err) {
            setError('Failed to load notifications');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (notificationId: number) => {
        if (window.confirm('Delete notification?')) {
            try {
                await notificationsAPI.delete(notificationId);
                setNotifications(notifications.filter(n => n.id !== notificationId));
            } catch (err) {
                setError('Failed to delete notification');
                console.error(err);
            }
        }
    };

    const handleAddNotification = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const response = await notificationsAPI.add(user!.id, {
                title: formData.title,
                message: formData.message,
                type: formData.type,
                timestamp: new Date().toISOString(),
                read: false
            });
            setNotifications([response.data.data, ...notifications]);
            setFormData({ title: '', message: '', type: 'alert' });
            setShowForm(false);
        } catch (err) {
            setError('Failed to add notification');
            console.error(err);
        }
    };

    if (!isAuthenticated) return <LoginPage />;

    return (
        <div className="page-container">
            <div className="header">
                <h1>🔔 Notifications</h1>
                <p style={{ fontSize: '0.85rem', opacity: 0.9, marginTop: '4px' }}>Total: {notifications.length}</p>
            </div>

            {error && (
                <div style={{ background: '#fff3cd', color: '#856404', padding: '12px 16px', borderBottom: '1px solid #ffc107' }}>
                    {error}
                </div>
            )}

            <button
                onClick={() => setShowForm(!showForm)}
                className="btn btn-primary"
                style={{ margin: '12px' }}
            >
                {showForm ? 'Cancel' : '+ Add Notification'}
            </button>

            {showForm && (
                <div style={{ padding: '16px', background: '#f5f5f5', borderBottom: '1px solid #e0e0e0' }}>
                    <form onSubmit={handleAddNotification}>
                        <div className="form-group">
                            <label>Title</label>
                            <input
                                type="text"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                placeholder="e.g., Alert"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Message</label>
                            <textarea
                                value={formData.message}
                                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                placeholder="Notification message..."
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Type</label>
                            <select
                                value={formData.type}
                                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                            >
                                <option value="alert">Alert</option>
                                <option value="info">Info</option>
                                <option value="warning">Warning</option>
                            </select>
                        </div>
                        <button type="submit" className="btn btn-primary">
                            Add
                        </button>
                    </form>
                </div>
            )}

            <div className="list-container">
                {loading ? (
                    <div className="empty-state">
                        <div className="spinner" />
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="empty-state">
                        <p>📭 No notifications yet</p>
                    </div>
                ) : (
                    notifications.map((notif) => (
                        <NotificationItem
                            key={notif.id}
                            {...notif}
                            onDelete={() => handleDelete(notif.id)}
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default NotificationsPage;
