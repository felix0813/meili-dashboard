import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMeili } from '../context/MeiliContext';

export default function Search() {
  const { client, connected } = useMeili();
  const navigate = useNavigate();
  const [indexes, setIndexes] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [loadingIndexes, setLoadingIndexes] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loadingResults, setLoadingResults] = useState(false);
  const [totalHits, setTotalHits] = useState(0);
  const [error, setError] = useState(null);
  
  const [selectedFields, setSelectedFields] = useState([]);
  const [availableFields, setAvailableFields] = useState([]);
  const [sortField, setSortField] = useState(null);
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(0);
  const hitsPerPage = 20;

  useEffect(() => {
    if (!connected) {
      navigate('/');
      return;
    }
    loadIndexes();
  }, [connected]);

  const loadIndexes = async () => {
    try {
      const response = await client.getIndexes();
      setIndexes(response.results);
      if (response.results.length > 0) {
        setSelectedIndex(response.results[0].uid);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingIndexes(false);
    }
  };

  useEffect(() => {
    if (selectedIndex) {
      loadIndexFields();
      searchDocuments();
    }
  }, [selectedIndex]);

  const loadIndexFields = async () => {
    try {
      const idx = client.index(selectedIndex);
      const stats = await idx.getStats();
      const fields = Object.keys(stats.fieldDistribution || {});
      setAvailableFields(fields);
      if (fields.length > 0 && selectedFields.length === 0) {
        setSelectedFields(fields.slice(0, 5));
      }
    } catch (e) {
      console.error('Failed to load index fields:', e);
    }
  };

  const searchDocuments = async () => {
    if (!selectedIndex) return;
    
    setLoadingResults(true);
    setError(null);
    
    try {
      const idx = client.index(selectedIndex);
      const options = {
        offset: page * hitsPerPage,
        limit: hitsPerPage,
      };
      
      if (sortField) {
        options.sort = [`${sortField}:${sortOrder}`];
      }
      
      const response = await idx.search(searchQuery, options);
      setSearchResults(response.hits);
      setTotalHits(response.estimatedTotalHits || 0);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingResults(false);
    }
  };

  useEffect(() => {
    searchDocuments();
  }, [searchQuery, page, sortField, sortOrder, selectedIndex]);

  const toggleField = (field) => {
    setSelectedFields(prev => 
      prev.includes(field) 
        ? prev.filter(f => f !== field)
        : [...prev, field]
    );
  };

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const formatValue = (value) => {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  };

  const totalPages = Math.ceil(totalHits / hitsPerPage);

  if (loadingIndexes) {
    return <div className="page-loading">Loading indexes...</div>;
  }

  return (
    <div className="search-page">
      <div className="page-header">
        <button className="btn btn-ghost" onClick={() => navigate('/dashboard')}>
          ← Back
        </button>
        <h2>Search</h2>
      </div>

      <div className="search-controls">
        <div className="index-selector">
          <label>Index</label>
          <select 
            value={selectedIndex || ''} 
            onChange={(e) => setSelectedIndex(e.target.value)}
            className="index-select"
          >
            <option value="">Select an index...</option>
            {indexes.map(idx => (
              <option key={idx.uid} value={idx.uid}>{idx.uid}</option>
            ))}
          </select>
        </div>

        <div className="search-bar-large">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }}
            placeholder="Search in documents..."
            className="search-input-large"
          />
          <button className="btn btn-primary" onClick={searchDocuments}>
            Search
          </button>
        </div>
      </div>

      {selectedIndex && (
        <div className="search-layout">
          <aside className="field-sidebar">
            <h3>Fields</h3>
            <div className="field-list">
              {availableFields.map(field => (
                <label key={field} className="field-item">
                  <input
                    type="checkbox"
                    checked={selectedFields.includes(field)}
                    onChange={() => toggleField(field)}
                  />
                  <span>{field}</span>
                </label>
              ))}
            </div>
          </aside>

          <main className="search-results-area">
            {error && <div className="error-msg">{error}</div>}
            
            <div className="results-info">
              <span>{totalHits} hits</span>
            </div>

            {loadingResults ? (
              <div className="page-loading">Searching...</div>
            ) : (
              <>
                {searchResults.length > 0 ? (
                  <>
                    <div className="results-table-container">
                      <table className="results-table">
                        <thead>
                          <tr>
                            {selectedFields.map(field => (
                              <th 
                                key={field}
                                onClick={() => toggleSort(field)}
                                className={sortField === field ? 'sorted' : ''}
                              >
                                {field}
                                {sortField === field && (
                                  <span className="sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                                )}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {searchResults.map((doc, idx) => (
                            <tr key={doc.id || idx}>
                              {selectedFields.map(field => (
                                <td key={field}>
                                  <div className="cell-content">
                                    {formatValue(doc[field])}
                                  </div>
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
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
                ) : (
                  <p className="empty">No documents found</p>
                )}
              </>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
