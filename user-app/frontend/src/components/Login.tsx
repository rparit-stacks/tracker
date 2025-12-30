import React, { useState } from 'react';
import { useAuth } from '../auth';

const LoginPage: React.FC = () => {
    const { login } = useAuth();
    const [username, setUsername] = useState('admin');
    const [password, setPassword] = useState('admin');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            login(username, password);
            window.location.href = '/notifications';
        } catch (err) {
            setError('Invalid credentials');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(135deg, #25d366 0%, #075e54 100%)' }}>
            <div style={{ background: 'white', borderRadius: '12px', padding: '24px', width: '100%', maxWidth: '400px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
                <h1 style={{ textAlign: 'center', color: '#075e54', marginBottom: '8px', fontSize: '1.8rem' }}>Tracker</h1>
                <p style={{ textAlign: 'center', color: '#999', marginBottom: '24px' }}>Monitor your activity</p>

                <form onSubmit={handleLogin}>
                    <div className="form-group">
                        <label>Username</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            disabled={loading}
                        />
                    </div>

                    <div className="form-group">
                        <label>Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={loading}
                        />
                    </div>

                    {error && <p style={{ color: '#ff4444', marginBottom: '12px', fontSize: '0.9rem' }}>❌ {error}</p>}

                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? 'Logging in...' : 'Login'}
                    </button>

                    <p style={{ textAlign: 'center', fontSize: '0.85rem', color: '#999', marginTop: '16px' }}>
                        Demo: admin / admin
                    </p>
                </form>
            </div>
        </div>
    );
};

export default LoginPage;
