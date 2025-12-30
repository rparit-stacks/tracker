import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth';
import { smsAPI, SMS } from '../api';
import SMSItem from '../components/SMSItem';
import LoginPage from '../components/Login';

const SmsPage: React.FC = () => {
    const { isAuthenticated, user } = useAuth();
    const [smsList, setSmsList] = useState<SMS[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [filter, setFilter] = useState('');
    const [formData, setFormData] = useState({
        phoneNumber: '',
        messageContent: '',
        direction: 'incoming' as 'incoming' | 'outgoing'
    });

    useEffect(() => {
        if (isAuthenticated && user) {
            fetchSms();
        }
    }, [isAuthenticated, user]);

    const fetchSms = async () => {
        try {
            setLoading(true);
            const response = await smsAPI.getByUser(user!.id, filter || undefined, 50, 0);
            setSmsList(response.data.data);
            setError('');
        } catch (err) {
            setError('Failed to load SMS');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isAuthenticated && user) {
            fetchSms();
        }
    }, [filter, isAuthenticated, user]);

    const handleDelete = async (smsId: number) => {
        if (window.confirm('Delete SMS?')) {
            try {
                await smsAPI.delete(smsId);
                setSmsList(smsList.filter(s => s.id !== smsId));
            } catch (err) {
                setError('Failed to delete SMS');
                console.error(err);
            }
        }
    };

    const handleAddSms = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const response = await smsAPI.add(user!.id, {
                phoneNumber: formData.phoneNumber,
                messageContent: formData.messageContent,
                direction: formData.direction,
                timestamp: new Date().toISOString()
            });
            setSmsList([response.data.data, ...smsList]);
            setFormData({ phoneNumber: '', messageContent: '', direction: 'incoming' });
            setShowForm(false);
        } catch (err) {
            setError('Failed to add SMS');
            console.error(err);
        }
    };

    if (!isAuthenticated) return <LoginPage />;

    return (
        <div className="page-container">
            <div className="header">
                <h1>💬 SMS Messages</h1>
                <p style={{ fontSize: '0.85rem', opacity: 0.9, marginTop: '4px' }}>Total: {smsList.length}</p>
            </div>

            {error && (
                <div style={{ background: '#fff3cd', color: '#856404', padding: '12px 16px', borderBottom: '1px solid #ffc107' }}>
                    {error}
                </div>
            )}

            <div style={{ padding: '12px 16px', display: 'flex', gap: '8px', borderBottom: '1px solid #e0e0e0' }}>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                >
                    {showForm ? 'Cancel' : '+ Add SMS'}
                </button>
                <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    style={{ flex: 1, padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }}
                >
                    <option value="">All</option>
                    <option value="incoming">Incoming</option>
                    <option value="outgoing">Outgoing</option>
                </select>
            </div>

            {showForm && (
                <div style={{ padding: '16px', background: '#f5f5f5', borderBottom: '1px solid #e0e0e0' }}>
                    <form onSubmit={handleAddSms}>
                        <div className="form-group">
                            <label>Phone Number</label>
                            <input
                                type="tel"
                                value={formData.phoneNumber}
                                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                                placeholder="+1234567890"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Message</label>
                            <textarea
                                value={formData.messageContent}
                                onChange={(e) => setFormData({ ...formData, messageContent: e.target.value })}
                                placeholder="Message content..."
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Direction</label>
                            <select
                                value={formData.direction}
                                onChange={(e) => setFormData({ ...formData, direction: e.target.value as 'incoming' | 'outgoing' })}
                            >
                                <option value="incoming">Incoming</option>
                                <option value="outgoing">Outgoing</option>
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
                ) : smsList.length === 0 ? (
                    <div className="empty-state">
                        <p>📭 No messages yet</p>
                    </div>
                ) : (
                    smsList.map((sms) => (
                        <SMSItem
                            key={sms.id}
                            {...sms}
                            onDelete={() => handleDelete(sms.id)}
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default SmsPage;
