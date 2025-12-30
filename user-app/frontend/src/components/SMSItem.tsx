import React from 'react';
import { SMS as SMSType } from '../api';

interface SMSItemProps extends SMSType {
    onDelete: () => void;
}

const SMSItem: React.FC<SMSItemProps> = ({
    id,
    phone_number,
    message_content,
    direction,
    timestamp,
    onDelete
}) => {
    const formatTime = (timestamp: string) => {
        return new Date(timestamp).toLocaleString();
    };

    return (
        <div className="item-card">
            <div className="item-card-content">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <div className="item-card-title">{phone_number}</div>
                    <span className={`badge ${direction === 'incoming' ? 'badge-incoming' : 'badge-outgoing'}`}>
                        {direction === 'incoming' ? '📥' : '📤'} {direction}
                    </span>
                </div>
                <div className="item-card-subtitle">{message_content.substring(0, 60)}...</div>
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

export default SMSItem;
