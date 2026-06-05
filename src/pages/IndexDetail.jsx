import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMeili } from '../context/MeiliContext';

export default function IndexDetail() {
  const { uid } = useParams();
  const { client, connected } = useMeili();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search / pagination state
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [hitsPerPage] = useState(20);

  // Add document modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDocJson, setNewDocJson] = useState('{\n  "id": 1\n}');
  const [addingDoc, setAddingDoc] = useState(false);

  // Edit document modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [editDocJson, setEditDocJson] = useState('');
  const [savingDoc, setSavingDoc] = useState(false);

  // Batch import modal
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchDocJson, setBatchDocJson] = useState('[\n  { "id": 1 },\n  { "id": 2 }\n]');
  const [importingDocs, setImportingDocs] = useState(false);

  useEffect(() => {
    if (!connected) { navigate('/'); return; }
    loadData();
  }, [connected, uid]);

  useEffect(() => {
    searchDocuments();
  }, [query, page]);

  async function loadData() {
    try {
      const s = await client.index(uid).getStats();
      setStats(s);
    } catch (e) {
      setError(e.message);
    }
  }

  async function searchDocuments() {
    setLoading(true);
    setError(null);
    try {
      const idx = client.index(uid);
      if (query.trim()) {
        const result = await idx.search(query, {
          offset: page * hitsPerPage,
          limit: hitsPerPage,
        });
        setDocuments(result.hits);
        setTotal(result.estimatedTotalHits);
      } else {
        const result = await idx.getDocuments({
          offset: page * hitsPerPage,
          limit: hitsPerPage,
        });
        setDocuments(result.results);
        setTotal(result.total);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddDocument(e) {
    e.preventDefault();
    setAddingDoc(true);
    setError(null);
    try {
      const doc = JSON.parse(newDocJson);
      const idx = client.index(uid);
      await idx.addDocuments([doc]);
      setShowAddModal(false);
      setNewDocJson('{\n  "id": 1\n}');
      loadData();
      searchDocuments();
    } catch (e) {
      setError(e.message);
    } finally {
      setAddingDoc(false);
    }
  }

  async function handleDeleteDocument(docId) {
    if (!window.confirm(`Are you sure you want to delete document "${docId}"?`)) {
      return;
    }
    try {
      const idx = client.index(uid);
      await idx.deleteDocument(docId);
      loadData();
      searchDocuments();
    } catch (e) {
      setError(e.message);
    }
  }

  function handleEditDocument(doc) {
    setEditingDoc(doc);
    setEditDocJson(JSON.stringify(doc, null, 2));
    setShowEditModal(true);
  }

  async function handleSaveDocument(e) {
    e.preventDefault();
    setSavingDoc(true);
    setError(null);
    try {
      const doc = JSON.parse(editDocJson);
      const idx = client.index(uid);
      await idx.addDocuments([doc]);
      setShowEditModal(false);
      setEditingDoc(null);
      loadData();
      searchDocuments();
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingDoc(false);
    }
  }

  function handleDuplicateDocument(doc) {
    const { id, ...docWithoutId } = doc;
    setNewDocJson(JSON.stringify(docWithoutId, null, 2));
    setShowAddModal(true);
  }

  async function handleBatchImport(e) {
    e.preventDefault();
    setImportingDocs(true);
    setError(null);
    try {
      const docs = JSON.parse(batchDocJson);
      if (!Array.isArray(docs)) {
        throw new Error('Please provide a JSON array of documents');
      }
      const idx = client.index(uid);
      await idx.addDocuments(docs);
      setShowBatchModal(false);
      setBatchDocJson('[\n  { "id": 1 },\n  { "id": 2 }\n]');
      loadData();
      searchDocuments();
    } catch (e) {
      setError(e.message);
    } finally {
      setImportingDocs(false);
    }
  }

  const totalPages = Math.ceil(total / hitsPerPage);

  return (
    <div className="index-detail">
      <div className="page-header">
        <button className="btn btn-ghost" onClick={() => navigate('/dashboard')}>
          ← Back
        </button>
        <h2>{uid}</h2>
        <div className="header-actions">
          <button className="btn btn-primary btn-sm" onClick={() => setShowAddModal(true)}>
            + Add Document
          </button>
          <button className="btn btn-sm" onClick={() => setShowBatchModal(true)}>
            Batch Import
          </button>
        </div>
      </div>

      {stats && (
        <div className="stats-row">
          <div className="stat-card">
            <span className="stat-value">{stats.numberOfDocuments}</span>
            <span className="stat-label">Documents</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.isIndexing ? 'Indexing...' : 'Ready'}</span>
            <span className="stat-label">Status</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{formatBytes(stats.size || 0)}</span>
            <span className="stat-label">Size</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{Object.keys(stats.fieldDistribution || {}).length}</span>
            <span className="stat-label">Fields</span>
          </div>
        </div>
      )}

      <div className="section">
        <div className="search-bar">
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(0); }}
            placeholder={`Search ${uid}...`}
          />
          {query && (
            <button className="btn-ghost" onClick={() => setQuery('')}>Clear</button>
          )}
        </div>

        {error && <div className="error-msg">{error}</div>}

        {loading ? (
          <div className="page-loading">Loading documents...</div>
        ) : (
          <>
            <p className="result-count">
              {query ? `${total} results for "${query}"` : `${total} documents total`}
            </p>
            <div className="doc-list">
              {documents.map((doc, i) => (
                <div key={doc.id ?? i} className="doc-card">
                  <pre className="doc-json">{JSON.stringify(doc, null, 2)}</pre>
                  <div className="doc-actions">
                    <button
                      className="btn btn-sm"
                      onClick={() => handleEditDocument(doc)}
                      disabled={doc.id === undefined}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => handleDuplicateDocument(doc)}
                    >
                      Duplicate
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDeleteDocument(doc.id)}
                      disabled={doc.id === undefined}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {documents.length === 0 && (
                <p className="empty">No documents found.</p>
              )}
            </div>

            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="btn btn-sm"
                  disabled={page === 0}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <span>Page {page + 1} of {totalPages}</span>
                <button
                  className="btn btn-sm"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Document</h3>
              <button className="btn-ghost" onClick={() => setShowAddModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleAddDocument} className="modal-body">
              <div className="form-group">
                <label>Document JSON</label>
                <textarea
                  value={newDocJson}
                  onChange={(e) => setNewDocJson(e.target.value)}
                  rows={10}
                  placeholder='{ "id": 1, "title": "Example" }'
                />
              </div>
              {error && <div className="error-msg">{error}</div>}
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={addingDoc}
                >
                  {addingDoc ? 'Adding...' : 'Add Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Document</h3>
              <button className="btn-ghost" onClick={() => setShowEditModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSaveDocument} className="modal-body">
              <div className="form-group">
                <label>Document JSON</label>
                <textarea
                  value={editDocJson}
                  onChange={(e) => setEditDocJson(e.target.value)}
                  rows={15}
                />
              </div>
              {error && <div className="error-msg">{error}</div>}
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingDoc}
                >
                  {savingDoc ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBatchModal && (
        <div className="modal-overlay" onClick={() => setShowBatchModal(false)}>
          <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Batch Import Documents</h3>
              <button className="btn-ghost" onClick={() => setShowBatchModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleBatchImport} className="modal-body">
              <div className="form-group">
                <label>Documents JSON Array</label>
                <textarea
                  value={batchDocJson}
                  onChange={(e) => setBatchDocJson(e.target.value)}
                  rows={15}
                  placeholder='[ { "id": 1 }, { "id": 2 } ]'
                />
              </div>
              {error && <div className="error-msg">{error}</div>}
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowBatchModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={importingDocs}
                >
                  {importingDocs ? 'Importing...' : 'Import Documents'}
                </button>
              </div>
            </form>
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
