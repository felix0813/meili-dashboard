import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMeili } from '../context/MeiliContext';

export default function Dashboard() {
  const { client, connected } = useMeili();
  const navigate = useNavigate();
  const [indexes, setIndexes] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newIndexUid, setNewIndexUid] = useState('');
  const [newPrimaryKey, setNewPrimaryKey] = useState('');
  const [creating, setCreating] = useState(false);
  const [showIndexModal, setShowIndexModal] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [indexDetails, setIndexDetails] = useState(null);
  const [loadingIndexDetails, setLoadingIndexDetails] = useState(false);

  useEffect(() => {
    if (!connected) {
      navigate('/');
      return;
    }
    loadData();
  }, [connected, client]);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [idxList, allStats] = await Promise.all([
        client.getIndexes(),
        client.getStats(),
      ]);

      const enriched = await Promise.all(
        idxList.results.map(async (idx) => {
          const stats = await client.index(idx.uid).getStats();
          return { ...idx, stats };
        })
      );

      setIndexes(enriched);
      setStats(allStats);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateIndex(e) {
    e.preventDefault();
    if (!newIndexUid.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const options = {};
      if (newPrimaryKey.trim()) {
        options.primaryKey = newPrimaryKey.trim();
      }
      await client.createIndex(newIndexUid.trim(), options);
      setShowCreateModal(false);
      setNewIndexUid('');
      setNewPrimaryKey('');
      loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteIndex(uid) {
    if (!window.confirm(`Are you sure you want to delete index "${uid}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await client.deleteIndex(uid);
      loadData();
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleViewIndexDetails(uid) {
    setSelectedIndex(uid);
    setShowIndexModal(true);
    setLoadingIndexDetails(true);
    setError(null);
    try {
      const idx = client.index(uid);
      const [info, stats, tasks] = await Promise.all([
        idx.getRawInfo(),
        idx.getStats(),
        idx.getTasks(),
      ]);
      setIndexDetails({ info, stats, tasks });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingIndexDetails(false);
    }
  }

  async function handleClearIndex(uid) {
    if (!window.confirm(`Are you sure you want to clear all documents from index "${uid}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await client.index(uid).deleteAllDocuments();
      loadData();
    } catch (e) {
      setError(e.message);
    }
  }

  if (loading) return <div className="page-loading">Loading dashboard...</div>;
  if (error) return <div className="page-error">Error: {error}</div>;

  return (
    <div className="dashboard">
      <div className="page-header">
        <h2>Dashboard</h2>
        <div className="header-actions">
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreateModal(true)}>
            + Create Index
          </button>
          <button className="btn btn-sm" onClick={loadData}>Refresh</button>
        </div>
      </div>

      {stats && (
        <div className="stats-row">
          <div className="stat-card">
            <span className="stat-value">{stats.databaseSize ? formatBytes(stats.databaseSize) : '—'}</span>
            <span className="stat-label">Database Size</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.lastUpdate ? formatDate(stats.lastUpdate) : '—'}</span>
            <span className="stat-label">Last Update</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{indexes.length}</span>
            <span className="stat-label">Indexes</span>
          </div>
        </div>
      )}

      <div className="section">
        <h3>Indexes</h3>
        {indexes.length === 0 ? (
          <p className="empty">No indexes found.</p>
        ) : (
          <div className="index-grid">
            {indexes.map((idx) => (
              <div
                key={idx.uid}
                className="index-card"
              >
                <div
                  className="index-card-content"
                  onClick={() => navigate(`/index/${idx.uid}`)}
                >
                  <div className="index-card-header">
                    <h4>{idx.uid}</h4>
                    <span className="badge">{idx.primaryKey || 'no pk'}</span>
                  </div>
                  <div className="index-card-stats">
                    <div className="mini-stat">
                      <span className="mini-value">{idx.stats?.numberOfDocuments ?? '—'}</span>
                      <span className="mini-label">Documents</span>
                    </div>
                    <div className="mini-stat">
                      <span className="mini-value">{formatBytes(idx.stats?.size || 0)}</span>
                      <span className="mini-label">Size</span>
                    </div>
                    <div className="mini-stat">
                      <span className="mini-value">{formatDate(idx.createdAt)}</span>
                      <span className="mini-label">Created</span>
                    </div>
                  </div>
                </div>
                <div className="index-card-actions">
                  <button
                    className="btn btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewIndexDetails(idx.uid);
                    }}
                  >
                    Info
                  </button>
                  <button
                    className="btn btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearIndex(idx.uid);
                    }}
                  >
                    Clear
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteIndex(idx.uid);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create New Index</h3>
              <button className="btn-ghost" onClick={() => setShowCreateModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleCreateIndex} className="modal-body">
              <div className="form-group">
                <label htmlFor="uid">Index UID</label>
                <input
                  id="uid"
                  type="text"
                  value={newIndexUid}
                  onChange={(e) => setNewIndexUid(e.target.value)}
                  placeholder="e.g., products"
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label htmlFor="primaryKey">Primary Key (optional)</label>
                <input
                  id="primaryKey"
                  type="text"
                  value={newPrimaryKey}
                  onChange={(e) => setNewPrimaryKey(e.target.value)}
                  placeholder="e.g., id"
                />
              </div>
              {error && <div className="error-msg">{error}</div>}
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={creating || !newIndexUid.trim()}
                >
                  {creating ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showIndexModal && (
        <div className="modal-overlay" onClick={() => setShowIndexModal(false)}>
          <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Index Details: {selectedIndex}</h3>
              <button className="btn-ghost" onClick={() => setShowIndexModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              {loadingIndexDetails ? (
                <div className="page-loading">Loading index details...</div>
              ) : indexDetails ? (
                <div className="index-details-content">
                  <div className="detail-section">
                    <h4>Index Information</h4>
                    <pre className="detail-json">{JSON.stringify(indexDetails.info, null, 2)}</pre>
                  </div>
                  <div className="detail-section">
                    <h4>Statistics</h4>
                    <pre className="detail-json">{JSON.stringify(indexDetails.stats, null, 2)}</pre>
                  </div>
                  <div className="detail-section">
                    <h4>Recent Tasks</h4>
                    <pre className="detail-json">{JSON.stringify(indexDetails.tasks, null, 2)}</pre>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function formatDate(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}
