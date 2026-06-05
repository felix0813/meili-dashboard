import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMeili } from '../context/MeiliContext';

export default function Connection() {
  const { config, connect, connected, disconnect, error, loading } = useMeili();
  const navigate = useNavigate();
  const [host, setHost] = useState(config.host);
  const [apiKey, setApiKey] = useState(config.apiKey);

  useEffect(() => {
    if (connected) {
      navigate('/dashboard');
    }
  }, [connected, navigate]);

  const handleConnect = (e) => {
    e.preventDefault();
    connect(host, apiKey);
  };

  return (
    <div className="connection-page">
      <div className="connection-card">
        <div className="logo">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <rect width="48" height="48" rx="12" fill="#FF5CAA"/>
            <path d="M14 14h20v4H14zm0 8h20v4H14zm0 8h14v4H14z" fill="white"/>
          </svg>
          <h1>Meili Dashboard</h1>
        </div>

        {connected ? (
          <div className="connected-state">
            <div className="status-badge connected">
              <span className="dot" /> Connected
            </div>
            <p className="connection-url">{config.host}</p>
            <button className="btn btn-outline" onClick={disconnect}>
              Disconnect
            </button>
          </div>
        ) : (
          <form onSubmit={handleConnect}>
            <div className="form-group">
              <label htmlFor="host">Meilisearch Host</label>
              <input
                id="host"
                type="text"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="http://localhost:7700"
              />
            </div>
            <div className="form-group">
              <label htmlFor="apiKey">API Key</label>
              <input
                id="apiKey"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="masterKey or API key"
              />
            </div>
            {error && <div className="error-msg">{error}</div>}
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Connecting...' : 'Connect'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
