import React from 'react';
import { CallLog } from '../api';

interface CallItemProps extends CallLog {
    onDelete: () => void;
}

const CallItem: React.FC<CallItemProps> = ({
    id,
    phone_number,
    contact_name,
    call_type,
    duration,
    timestamp,
    onDelete
}) => {
    const formatTime = (timestamp: string) => {
        return new Date(timestamp).toLocaleString();
    };

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const getBadgeClass = () => {
        switch (call_type) {
            case 'incoming':
                return 'badge-incoming';
            case 'outgoing':
                return 'badge-outgoing';
            case 'missed':
                return 'badge-missed';
            default:
                return 'badge-info';
        }
    };

    return (
        <div className="item-card">
            <div className="item-card-content">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <div className="item-card-title">{contact_name || phone_number}</div>
                    <span className={`badge ${getBadgeClass()}`}>
                        {call_type === 'incoming' ? '📲' : '📞'} {call_type}
                    </span>
                </div>
                {contact_name && <div className="item-card-subtitle">{phone_number}</div>}
                <div className="item-card-meta">
                    {call_type !== 'missed' && `${formatDuration(duration)} • `}
                    {formatTime(timestamp)}
                </div>
            </div>
            <div className="item-card-actions">
                <button className="btn-delete" onClick={onDelete}>
                    Delete
                </button>
            </div>
        </div>
    );
};

export default CallItem;
