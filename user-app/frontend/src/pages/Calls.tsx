import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth';
import { callsAPI, CallLog } from '../api';
import CallItem from '../components/CallItem';
import LoginPage from '../components/Login';

interface CallStats {
    totalCalls: number;
    totalDuration: number;
    incomingCalls: number;
    outgoingCalls: number;
    missedCalls: number;
}

const CallsPage: React.FC = () => {
    const { isAuthenticated, user } = useAuth();
    const [calls, setCalls] = useState<CallLog[]>([]);
    const [stats, setStats] = useState<CallStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [filter, setFilter] = useState('');
    const [formData, setFormData] = useState({
        phoneNumber: '',
        contactName: '',
        callType: 'incoming' as 'incoming' | 'outgoing' | 'missed',
        duration: ''
    });

    useEffect(() => {
        if (isAuthenticated && user) {
            fetchCalls();
            fetchStats();
        }
    }, [isAuthenticated, user]);

    const fetchCalls = async () => {
        try {
            setLoading(true);
            const response = await callsAPI.getByUser(user!.id, filter || undefined, 50, 0);
            setCalls(response.data.data);
            setError('');
        } catch (err) {
            setError('Failed to load calls');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await callsAPI.getStats(user!.id);
            setStats(response.data.data);
        } catch (err) {
            console.error('Failed to load stats', err);
        }
    };

    useEffect(() => {
        if (isAuthenticated && user) {
            fetchCalls();
        }
    }, [filter, isAuthenticated, user]);

    const handleDelete = async (callId: number) => {
        if (window.confirm('Delete call log?')) {
            try {
                await callsAPI.delete(callId);
                setCalls(calls.filter(c => c.id !== callId));
                fetchStats();
            } catch (err) {
                setError('Failed to delete call');
                console.error(err);
            }
        }
    };

    const handleAddCall = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const response = await callsAPI.add(user!.id, {
                phoneNumber: formData.phoneNumber,
                contactName: formData.contactName || undefined,
                callType: formData.callType,
                duration: parseInt(formData.duration) || 0,
                timestamp: new Date().toISOString()
            });
            setCalls([response.data.data, ...calls]);
            setFormData({ phoneNumber: '', contactName: '', callType: 'incoming', duration: '' });
            setShowForm(false);
            fetchStats();
        } catch (err) {
            setError('Failed to add call');
            console.error(err);
        }
    };

    const formatDuration = (seconds: number) => {
        const hours = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        if (hours > 0) return `${hours}h ${mins}m`;
        if (mins > 0) return `${mins}m ${secs}s`;
        return `${secs}s`;
    };

    if (!isAuthenticated) return <LoginPage />;

    return (
        <div className="page-container">
            <div className="header">
                <h1>📞 Call Logs</h1>
                <p style={{ fontSize: '0.85rem', opacity: 0.9, marginTop: '4px' }}>Total: {calls.length}</p>
            </div>

            {error && (
                <div style={{ background: '#fff3cd', color: '#856404', padding: '12px 16px', borderBottom: '1px solid #ffc107' }}>
                    {error}
                </div>
            )}

            {stats && (
                <div style={{ padding: '16px', background: 'linear-gradient(135deg, #25d366 0%, #075e54 100%)', color: 'white' }}>
                    <div className="stats-grid" style={{ color: 'white' }}>
                        <div className="stat-card" style={{ background: 'rgba(255,255,255,0.1)' }}>
                            <div className="label">Total Calls</div>
                            <div className="value" style={{ color: 'white' }}>{stats.totalCalls}</div>
                        </div>
                        <div className="stat-card" style={{ background: 'rgba(255,255,255,0.1)' }}>
                            <div className="label">Duration</div>
                            <div className="value" style={{ color: 'white', fontSize: '1rem' }}>
                                {formatDuration(stats.totalDuration)}
                            </div>
                        </div>
                        <div className="stat-card" style={{ background: 'rgba(255,255,255,0.1)' }}>
                            <div className="label">Incoming</div>
                            <div className="value" style={{ color: 'white' }}>{stats.incomingCalls}</div>
                        </div>
                        <div className="stat-card" style={{ background: 'rgba(255,255,255,0.1)' }}>
                            <div className="label">Outgoing</div>
                            <div className="value" style={{ color: 'white' }}>{stats.outgoingCalls}</div>
                        </div>
                    </div>
                    {stats.missedCalls > 0 && (
                        <div style={{ marginTop: '12px', padding: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '8px', textAlign: 'center' }}>
                            <span style={{ fontSize: '0.9rem' }}>📴 Missed: {stats.missedCalls}</span>
                        </div>
                    )}
                </div>
            )}

            <div style={{ padding: '12px 16px', display: 'flex', gap: '8px', borderBottom: '1px solid #e0e0e0' }}>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                >
                    {showForm ? 'Cancel' : '+ Add Call'}
                </button>
                <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    style={{ flex: 1, padding: '8px', border: '1px solid #ccc', borderRadius: '4px' }}
                >
                    <option value="">All</option>
                    <option value="incoming">Incoming</option>
                    <option value="outgoing">Outgoing</option>
                    <option value="missed">Missed</option>
                </select>
            </div>

            {showForm && (
                <div style={{ padding: '16px', background: '#f5f5f5', borderBottom: '1px solid #e0e0e0' }}>
                    <form onSubmit={handleAddCall}>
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
                            <label>Contact Name (optional)</label>
                            <input
                                type="text"
                                value={formData.contactName}
                                onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                                placeholder="John Doe"
                            />
                        </div>
                        <div className="form-group">
                            <label>Call Type</label>
                            <select
                                value={formData.callType}
                                onChange={(e) => setFormData({ ...formData, callType: e.target.value as 'incoming' | 'outgoing' | 'missed' })}
                            >
                                <option value="incoming">Incoming</option>
                                <option value="outgoing">Outgoing</option>
                                <option value="missed">Missed</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Duration (seconds)</label>
                            <input
                                type="number"
                                value={formData.duration}
                                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                                placeholder="300"
                                min="0"
                            />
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
                ) : calls.length === 0 ? (
                    <div className="empty-state">
                        <p>📭 No calls yet</p>
                    </div>
                ) : (
                    calls.map((call) => (
                        <CallItem
                            key={call.id}
                            {...call}
                            onDelete={() => handleDelete(call.id)}
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default CallsPage;
