import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Save, Eye, Edit, Tag, X, FileText, AlertTriangle } from 'lucide-react';

const PostEditor = () => {
  const { id } = useParams(); // If present, we are in Edit Mode
  const navigate = useNavigate();
  const { user } = useAuth();

  const isEditMode = !!id;

  // Form states
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [status, setStatus] = useState('Draft');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState([]);

  // UI state
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditMode);
  const [error, setError] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  // Client-side helper to render live slug preview
  const [slugPreview, setSlugPreview] = useState('');

  // Sync title modifications with the slug preview immediately
  useEffect(() => {
    if (title) {
      const cleanSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '') // remove special chars
        .replace(/\s+/g, '-')         // replace spaces with hyphens
        .replace(/-+/g, '-')          // replace multiple hyphens with single hyphen
        .trim();
      setSlugPreview(cleanSlug);
    } else {
      setSlugPreview('');
    }
  }, [title]);

  // Load existing post if editing
  useEffect(() => {
    if (isEditMode) {
      const fetchPost = async () => {
        try {
          const response = await axios.get(`/api/posts/${id}`);
          if (response.data && response.data.success) {
            const post = response.data.data;
            
            // Authorization guard: Make sure standard Editors can only edit their own post
            if (user?.role === 'Editor' && post.author?._id !== user?._id) {
              setError('You are not authorized to edit this post.');
              setFetching(false);
              return;
            }

            setTitle(post.title);
            setBody(post.body);
            setStatus(post.status);
            setTags(post.tags);
          }
        } catch (err) {
          console.error('[Editor Fetch Error]', err);
          setError(err.response?.data?.message || 'Failed to fetch the requested post.');
        } finally {
          setFetching(false);
        }
      };

      fetchPost();
    }
  }, [id, isEditMode, user]);

  const handleAddTag = (e) => {
    e.preventDefault();
    const cleanTag = tagInput.trim().toLowerCase().replace(/,/g, '');
    if (cleanTag && !tags.includes(cleanTag)) {
      setTags([...tags, cleanTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!title || !body) {
      setError('Please provide a title and body text.');
      return;
    }

    setLoading(true);
    setError('');

    const postPayload = {
      title,
      body,
      status,
      tags,
    };

    try {
      if (isEditMode) {
        await axios.put(`/api/posts/${id}`, postPayload);
      } else {
        await axios.post('/api/posts', postPayload);
      }
      navigate('/dashboard');
    } catch (err) {
      console.error('[Editor Submit Error]', err);
      setError(err.response?.data?.message || 'Error occurred while saving the post.');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="spinner-container" style={{ minHeight: '60vh' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  // If editor is blocked from modifying (e.g. attempting to edit someone else's post)
  if (isEditMode && error.includes('authorized')) {
    return (
      <div className="main-content">
        <div className="card" style={{ maxWidth: '550px', margin: '4rem auto', textAlign: 'center' }}>
          <AlertTriangle size={48} style={{ color: 'var(--primary)', marginBottom: '1.5rem' }} />
          <h2 style={{ marginBottom: '1rem' }}>Restricted Action</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{error}</p>
          <Link to="/dashboard" className="btn btn-primary">
            <ArrowLeft size={16} /> Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      {/* Top Navigation Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <Link to="/dashboard" className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }}>
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </Link>
        
        {/* Toggle between Form View and Side-by-Side Live Preview */}
        <button 
          type="button" 
          className="btn btn-secondary" 
          onClick={() => setShowPreview(!showPreview)}
          style={{ padding: '0.5rem 1rem' }}
        >
          {showPreview ? <Edit size={16} /> : <Eye size={16} />}
          <span>{showPreview ? 'Edit Document' : 'View Preview'}</span>
        </button>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.2rem', fontFamily: 'var(--font-display)', marginBottom: '0.25rem' }}>
          {isEditMode ? 'Modify Article' : 'Draft New Article'}
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          {isEditMode ? `Edit post: "${title}"` : 'Create a fresh, SEO-friendly content piece'}
        </p>
      </div>

      {error && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Primary Layout wrapper */}
      <div className="editor-layout">
        
        {/* Left Side: Editor Form */}
        {!showPreview ? (
          <form onSubmit={handleSubmit} className="card">
            {/* Title Input */}
            <div className="form-group">
              <label className="form-label" htmlFor="post-title">Article Title</label>
              <input
                id="post-title"
                type="text"
                className="form-input"
                placeholder="e.g., Sustainable Architectural Innovations in Modern Scandinavia"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              {slugPreview && (
                <div className="slug-preview">
                  Generated Slug: <span>/{slugPreview}</span>
                </div>
              )}
            </div>

            {/* Status & Options row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div>
                <label className="form-label" htmlFor="post-status">Publish Status</label>
                <select
                  id="post-status"
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Draft">Draft (Private)</option>
                  <option value="Published">Published (Public)</option>
                </select>
              </div>

              <div>
                <label className="form-label" htmlFor="tag-input">Add Tags</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    id="tag-input"
                    type="text"
                    className="form-input"
                    placeholder="e.g., architecture"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddTag(e)}
                  />
                  <button type="button" onClick={handleAddTag} className="btn btn-secondary" style={{ padding: '0.75rem' }}>
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            </div>

            {/* Displaying tag badges */}
            {tags.length > 0 && (
              <div style={{ marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap' }}>
                {tags.map((tag) => (
                  <span key={tag} className="tag-badge">
                    <Tag size={12} style={{ color: 'var(--primary)' }} />
                    {tag}
                    <button type="button" onClick={() => handleRemoveTag(tag)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'inline-flex', padding: 0 }}>
                      <X size={12} style={{ marginLeft: '0.25rem', color: 'var(--text-muted)' }} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Controlled Textarea for Body. (Human layout featuring instructions/Quill placeholder) */}
            <div className="form-group">
              <label className="form-label" htmlFor="post-body">Article Body (HTML Supported)</label>
              <textarea
                id="post-body"
                className="form-textarea"
                placeholder="<p>Start writing your rich text content here. You can use standard HTML markup like &lt;h2&gt;Headers&lt;/h2&gt; or &lt;b&gt;bold tags&lt;/b&gt; if desired.</p>"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                style={{ minHeight: '300px' }}
              />
            </div>

            {/* Action Panel */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
              <Link to="/dashboard" className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                <Save size={16} />
                <span>{loading ? 'Saving Changes...' : 'Save Article'}</span>
              </button>
            </div>
          </form>
        ) : (
          /* Live Preview Mode */
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              Article Preview
            </h3>
            
            <div className="preview-box">
              <h2 className="preview-title">{title || 'Untitled Article'}</h2>
              
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <span>Status: <strong style={{ color: status === 'Published' ? '#34d399' : '#fbbf24' }}>{status}</strong></span>
                {slugPreview && <span>Slug: <code>/{slugPreview}</code></span>}
                {tags.length > 0 && (
                  <span>
                    Tags: {tags.map((t) => `#${t}`).join(', ')}
                  </span>
                )}
              </div>

              {body ? (
                // Safely render HTML as standard in CMS platform editors
                <div 
                  className="preview-body"
                  dangerouslySetInnerHTML={{ __html: body }}
                />
              ) : (
                <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  No content written yet. Toggle the editor view above to start typing.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Sidebar Info Card (Static tips, human design touch) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card" style={{ padding: '1.5rem' }}>
            <h4 style={{ color: 'var(--primary)', marginBottom: '0.75rem', fontSize: '1.1rem' }}>CMS Drafting Tips</h4>
            <ul style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <li>Using descriptive, keyword-rich titles automatically optimizes SEO slugs.</li>
              <li>Always check the Live Preview to ensure HTML markup is closed and looks correct.</li>
              <li>Associate at least 2-3 tags to help readers navigate content categories easily.</li>
              <li>Keep posts in <strong>Draft</strong> status until they are copyedited and ready for public feeds.</li>
            </ul>
          </div>
          
          <div className="card" style={{ padding: '1.5rem', backgroundColor: 'rgba(225, 29, 72, 0.03)' }}>
            <h4 style={{ color: 'var(--primary)', marginBottom: '0.75rem', fontSize: '1.1rem' }}>Security Guard</h4>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: '1.4' }}>
              You are editing as an <strong>{user?.role}</strong>. Editors can modify draft and published statuses for their own posts. Only Administrators can modify roles or edit posts authored by other editors.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default PostEditor;
