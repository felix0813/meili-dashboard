import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { Meilisearch } from 'meilisearch';

const MeiliContext = createContext(null);

export function MeiliProvider({ children }) {
  const [client, setClient] = useState(null);
  const [config, setConfig] = useState(() => {
    const saved = localStorage.getItem('meili-config');
    return saved ? JSON.parse(saved) : { host: 'http://localhost:7700', apiKey: '' };
  });
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);

  const connect = useCallback(async (host, apiKey) => {
    setLoading(true);
    setError(null);
    try {
      const c = new Meilisearch({ host, apiKey });
      const health = await c.health();
      if (health.status === 'available') {
        setClient(c);
        setConfig({ host, apiKey });
        setConnected(true);
        localStorage.setItem('meili-config', JSON.stringify({ host, apiKey }));
      } else {
        setError('Meilisearch instance is not available');
      }
    } catch (e) {
      setError(e.message || 'Failed to connect');
    } finally {
      setLoading(false);
      setInitializing(false);
    }
  }, []);

  // Auto-connect on startup if we have saved config
  useEffect(() => {
    const savedConfig = localStorage.getItem('meili-config');
    if (savedConfig) {
      const { host, apiKey } = JSON.parse(savedConfig);
      if (host) {
        connect(host, apiKey);
      } else {
        setInitializing(false);
      }
    } else {
      setInitializing(false);
    }
  }, [connect]);

  const disconnect = useCallback(() => {
    setClient(null);
    setConnected(false);
    localStorage.removeItem('meili-config');
  }, []);

  return (
    <MeiliContext.Provider value={{ client, config, connected, error, loading, initializing, connect, disconnect }}>
      {children}
    </MeiliContext.Provider>
  );
}

export function useMeili() {
  const ctx = useContext(MeiliContext);
  if (!ctx) throw new Error('useMeili must be used within MeiliProvider');
  return ctx;
}
