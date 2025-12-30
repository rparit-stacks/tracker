import React from 'react';

interface NotificationItemProps {
    title: string;
    message: string;
    type: string;
    timestamp: string;
    read: boolean;
    onDelete: () => void;
}

const NotificationItem: React.FC<NotificationItemProps> = ({
    title,
    message,
    type,
    timestamp,
    read,
    onDelete
}) => {
    const getBadgeClass = () => {
        switch (type.toLowerCase()) {
            case 'alert':
                return 'badge-alert';
            case 'info':
                return 'badge-info';
            case 'warning':
                return 'badge-warning';
            default:
                return 'badge-info';
        }
    };

    const formatTime = (timestamp: string) => {
        return new Date(timestamp).toLocaleString();
    };

    return (
        <div className="item-card">
            <div className="item-card-content">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <div className="item-card-title">{title}</div>
                    <span className={`badge ${getBadgeClass()}`}>{type}</span>
                    {!read && <span className="badge badge-unread">New</span>}
                </div>
                <div className="item-card-subtitle">{message}</div>
                <div className="item-card-meta">{formatTime(timestamp)}</div>
            </div>
            <div className="item-card-actions">
                <button className="btn-delete" onClick={onDelete}>
                    Delete
                </button>
            </div>
        </div>
    );
};

export default NotificationItem;
