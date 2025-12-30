import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth';
import { locationAPI, Location } from '../api';
import LoginPage from '../components/Login';

const LocationPage: React.FC = () => {
    const { isAuthenticated, user } = useAuth();
    const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
    const [history, setHistory] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        latitude: '',
        longitude: '',
        accuracy: ''
    });

    useEffect(() => {
        if (isAuthenticated && user) {
            fetchCurrentLocation();
            fetchLocationHistory();
        }
    }, [isAuthenticated, user]);

    const fetchCurrentLocation = async () => {
        try {
            const response = await locationAPI.getCurrent(user!.id);
            setCurrentLocation(response.data.data);
        } catch (err) {
            console.error('Failed to load current location', err);
        }
    };

    const fetchLocationHistory = async () => {
        try {
            setLoading(true);
            const response = await locationAPI.getHistory(user!.id, 50, 0);
            setHistory(response.data.data);
            setError('');
        } catch (err) {
            setError('Failed to load location history');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (locationId: number) => {
        if (window.confirm('Delete location?')) {
            try {
                await locationAPI.delete(locationId);
                setHistory(history.filter(l => l.id !== locationId));
                if (currentLocation?.id === locationId) {
                    fetchCurrentLocation();
                }
            } catch (err) {
                setError('Failed to delete location');
                console.error(err);
            }
        }
    };

    const fetchCurrentMobileLocation = () => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser');
            return;
        }

        setLoading(true);
        setError('');

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude, accuracy } = position.coords;
                    
                    const response = await locationAPI.add(user!.id, {
                        latitude,
                        longitude,
                        accuracy,
                        timestamp: new Date().toISOString()
                    });

                    setHistory([response.data.data, ...history]);
                    setCurrentLocation(response.data.data);
                    setLoading(false);
                } catch (err) {
                    setError('Failed to save location');
                    setLoading(false);
                    console.error(err);
                }
            },
            (error) => {
                setError(`Error getting location: ${error.message}`);
                setLoading(false);
                console.error('Geolocation error:', error);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    };

    const handleAddLocation = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const lat = parseFloat(formData.latitude);
            const lng = parseFloat(formData.longitude);
            const acc = formData.accuracy ? parseFloat(formData.accuracy) : undefined;

            if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
                setError('Invalid coordinates');
                return;
            }

            const response = await locationAPI.add(user!.id, {
                latitude: lat,
                longitude: lng,
                accuracy: acc,
                timestamp: new Date().toISOString()
            });

            setHistory([response.data.data, ...history]);
            setCurrentLocation(response.data.data);
            setFormData({ latitude: '', longitude: '', accuracy: '' });
            setShowForm(false);
        } catch (err) {
            setError('Failed to add location');
            console.error(err);
        }
    };

    if (!isAuthenticated) return <LoginPage />;

    return (
        <div className="page-container">
            <div className="header">
                <h1>📍 Location</h1>
                <p style={{ fontSize: '0.85rem', opacity: 0.9, marginTop: '4px' }}>History: {history.length}</p>
            </div>

            {error && (
                <div style={{ background: '#fff3cd', color: '#856404', padding: '12px 16px', borderBottom: '1px solid #ffc107' }}>
                    {error}
                </div>
            )}

            {currentLocation && (
                <div style={{ padding: '16px', background: 'linear-gradient(135deg, #25d366 0%, #075e54 100%)', color: 'white' }}>
                    <h3 style={{ marginBottom: '12px' }}>📍 Current Location</h3>
                    <div className="location-info">
                        <div className="location-info-item">
                            <span className="location-info-label">Latitude</span>
                            <span className="location-info-value" style={{ color: 'white' }}>
                                {currentLocation.latitude.toFixed(6)}
                            </span>
                        </div>
                        <div className="location-info-item">
                            <span className="location-info-label">Longitude</span>
                            <span className="location-info-value" style={{ color: 'white' }}>
                                {currentLocation.longitude.toFixed(6)}
                            </span>
                        </div>
                        {currentLocation.accuracy && (
                            <div className="location-info-item">
                                <span className="location-info-label">Accuracy</span>
                                <span className="location-info-value" style={{ color: 'white' }}>
                                    ±{currentLocation.accuracy}m
                                </span>
                            </div>
                        )}
                        <div className="location-info-item">
                            <span className="location-info-label">Time</span>
                            <span className="location-info-value" style={{ color: 'white' }}>
                                {new Date(currentLocation.timestamp).toLocaleString()}
                            </span>
                        </div>
                    </div>
                    <button
                        onClick={() => window.open(
                            `https://maps.google.com/?q=${currentLocation.latitude},${currentLocation.longitude}`,
                            '_blank'
                        )}
                        className="btn btn-secondary"
                        style={{ marginTop: '12px', background: 'rgba(255,255,255,0.2)', color: 'white' }}
                    >
                        Open in Maps
                    </button>
                </div>
            )}

            <div style={{ padding: '12px 16px', borderBottom: '1px solid #e0e0e0', display: 'flex', gap: '8px' }}>
                <button
                    onClick={fetchCurrentMobileLocation}
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={loading}
                >
                    {loading ? '📡 Getting Location...' : '📍 Get Current Location'}
                </button>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                >
                    {showForm ? 'Cancel' : '+ Add Manually'}
                </button>
            </div>

            {showForm && (
                <div style={{ padding: '16px', background: '#f5f5f5', borderBottom: '1px solid #e0e0e0' }}>
                    <form onSubmit={handleAddLocation}>
                        <div className="form-group">
                            <label>Latitude (-90 to 90)</label>
                            <input
                                type="number"
                                step="0.000001"
                                value={formData.latitude}
                                onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                                placeholder="40.7128"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Longitude (-180 to 180)</label>
                            <input
                                type="number"
                                step="0.000001"
                                value={formData.longitude}
                                onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                                placeholder="-74.0060"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Accuracy (meters, optional)</label>
                            <input
                                type="number"
                                step="0.01"
                                value={formData.accuracy}
                                onChange={(e) => setFormData({ ...formData, accuracy: e.target.value })}
                                placeholder="10"
                            />
                        </div>
                        <button type="submit" className="btn btn-primary">
                            Add
                        </button>
                    </form>
                </div>
            )}

            <div className="list-container">
                <h3 style={{ padding: '16px 16px 12px 16px', fontSize: '1rem', fontWeight: '600' }}>📜 History</h3>
                {loading ? (
                    <div className="empty-state">
                        <div className="spinner" />
                    </div>
                ) : history.length === 0 ? (
                    <div className="empty-state">
                        <p>📭 No location history</p>
                    </div>
                ) : (
                    history.map((loc) => (
                        <div key={loc.id} className="item-card">
                            <div className="item-card-content">
                                <div className="item-card-title">
                                    {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                                </div>
                                <div className="item-card-subtitle">
                                    {loc.accuracy ? `±${loc.accuracy}m accuracy` : 'Accuracy unknown'}
                                </div>
                                <div className="item-card-meta">{new Date(loc.timestamp).toLocaleString()}</div>
                            </div>
                            <div className="item-card-actions" style={{ flexDirection: 'column', gap: '8px' }}>
                                <button
                                    onClick={() => window.open(
                                        `https://maps.google.com/?q=${loc.latitude},${loc.longitude}`,
                                        '_blank'
                                    )}
                                    className="btn-delete"
                                    style={{ background: '#0066cc', marginBottom: '0' }}
                                >
                                    Map
                                </button>
                                <button
                                    className="btn-delete"
                                    onClick={() => handleDelete(loc.id)}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default LocationPage;
