import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Plus, Search, Edit2, Trash2, BookOpen, AlertCircle, 
  Eye, FileText, CheckCircle, Clock 
} from 'lucide-react';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [onlyMine, setOnlyMine] = useState(user?.role === 'Editor');
  
  // Pagination states
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });

  // Load posts whenever filters, search, or pagination changes
  useEffect(() => {
    fetchPosts();
  }, [searchTerm, statusFilter, onlyMine, page]);

  const fetchPosts = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit: 10,
        search: searchTerm || undefined,
        status: statusFilter || undefined,
        onlyMine: onlyMine ? 'true' : undefined
      };

      const response = await axios.get('/api/posts', { params });
      if (response.data && response.data.success) {
        setPosts(response.data.data);
        setPagination(response.data.pagination);
      }
    } catch (err) {
      console.error('[Dashboard fetch error]', err);
      setError(err.response?.data?.message || 'Failed to retrieve article posts from the API.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (postId, postTitle) => {
    if (!window.confirm(`Are you sure you want to delete the post: "${postTitle}"?`)) {
      return;
    }

    try {
      const response = await axios.delete(`/api/posts/${postId}`);
      if (response.data && response.data.success) {
        // Remove from list without reloading
        setPosts((prevPosts) => prevPosts.filter((post) => post._id !== postId));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error occurred while deleting post.');
    }
  };

  // Helper to check if user has edit/delete permission for a specific post
  const canModify = (post) => {
    if (user?.role === 'Admin') return true;
    if (user?.role === 'Editor' && post.author?._id === user?._id) return true;
    return false;
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-container">
      {/* Header / Navbar */}
      <header className="navbar">
        <div className="navbar-inner">
          <div className="nav-logo">
            <BookOpen size={24} style={{ color: 'var(--primary)' }} />
            <span>AuraCMS</span>
          </div>
          <div className="nav-links">
            <span className="badge badge-role">{user?.username} ({user?.role})</span>
            <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="main-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '2.2rem', fontFamily: 'var(--font-display)', marginBottom: '0.25rem' }}>Content Dashboard</h1>
            <p style={{ color: 'var(--text-secondary)' }}>Manage and publish articles to AuraCMS platform</p>
          </div>
          
          {/* CTA: Create Post. Viewers cannot create posts. */}
          {user?.role !== 'Viewer' && (
            <Link to="/editor" className="btn btn-primary">
              <Plus size={18} />
              <span>Create New Post</span>
            </Link>
          )}
        </div>

        {error && (
          <div className="alert alert-danger">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Filters and Search Bar */}
        <div className="card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            
            {/* Search Input */}
            <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
              <input
                type="text"
                placeholder="Search posts by title or tags..."
                className="form-input"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                style={{ paddingLeft: '2.5rem' }}
              />
              <Search 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  left: '0.9rem', 
                  top: '50%', 
                  transform: 'translateY(-50%)', 
                  color: 'var(--text-muted)' 
                }} 
              />
            </div>

            {/* Status Dropdown */}
            <div style={{ width: '160px' }}>
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              >
                <option value="">All Statuses</option>
                <option value="Published">Published</option>
                <option value="Draft">Drafts</option>
              </select>
            </div>

            {/* Editor-specific toggle */}
            {user?.role === 'Editor' && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={onlyMine}
                  onChange={(e) => { setOnlyMine(e.target.checked); setPage(1); }}
                  style={{ accentColor: 'var(--primary)' }}
                />
                Show only my posts
              </label>
            )}
          </div>
        </div>

        {/* Loading Spinner */}
        {loading ? (
          <div className="spinner-container">
            <div className="spinner"></div>
          </div>
        ) : posts.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <FileText size={48} style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', opacity: 0.5 }} />
            <h3 style={{ marginBottom: '0.5rem' }}>No Posts Found</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', maxWidth: '400px', margin: '0 auto' }}>
              We couldn't find any articles matching your search filters. Go ahead and publish your first article!
            </p>
            {user?.role !== 'Viewer' && (
              <Link to="/editor" className="btn btn-secondary">
                <Plus size={16} /> Write Post
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Posts Grid / Table */}
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Article Title</th>
                    <th>Author</th>
                    <th>Status</th>
                    <th>Tags</th>
                    <th>Updated At</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {posts.map((post) => (
                    <tr key={post._id}>
                      <td style={{ fontWeight: 600, maxWidth: '300px' }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {post.title}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: '0.2rem' }}>
                          /{post.slug}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.9rem' }}>
                          {post.author?.username || 'System Admin'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${post.status === 'Published' ? 'badge-published' : 'badge-draft'}`}>
                          {post.status === 'Published' ? (
                            <>
                              <CheckCircle size={10} style={{ marginRight: '0.25rem' }} /> Published
                            </>
                          ) : (
                            <>
                              <Clock size={10} style={{ marginRight: '0.25rem' }} /> Draft
                            </>
                          )}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', maxWidth: '200px' }}>
                          {post.tags.slice(0, 3).map((tag, idx) => (
                            <span key={idx} style={{ fontSize: '0.75rem', background: 'var(--bg-surface-elevated)', padding: '0.1rem 0.4rem', borderRadius: '4px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                              #{tag}
                            </span>
                          ))}
                          {post.tags.length > 3 && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>+{post.tags.length - 3}</span>
                          )}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {new Date(post.updatedAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                          {canModify(post) ? (
                            <>
                              <Link 
                                to={`/editor/${post._id}`} 
                                className="btn btn-secondary" 
                                style={{ padding: '0.4rem 0.6rem', borderRadius: 'var(--radius-sm)' }}
                                title="Edit Post"
                              >
                                <Edit2 size={14} />
                              </Link>
                              <button 
                                onClick={() => handleDelete(post._id, post.title)} 
                                className="btn btn-danger" 
                                style={{ padding: '0.4rem 0.6rem', borderRadius: 'var(--radius-sm)' }}
                                title="Delete Post"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          ) : (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Eye size={12} /> Read-only
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {pagination.pages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '1.5rem' }}>
                <button
                  className="btn btn-secondary"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  style={{ padding: '0.4rem 0.8rem' }}
                >
                  Prev
                </button>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  Page <strong>{page}</strong> of {pagination.pages}
                </span>
                <button
                  className="btn btn-secondary"
                  disabled={page === pagination.pages}
                  onClick={() => setPage(page + 1)}
                  style={{ padding: '0.4rem 0.8rem' }}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
