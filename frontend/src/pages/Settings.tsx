import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Save, AlertCircle, Image as ImageIcon } from 'lucide-react';

const Settings: React.FC = () => {
  const { token } = useAuth();
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [contact, setContact] = useState<string>('');
  const [about, setAbout] = useState<string>('');
  const [imgFile, setImgFile] = useState<File | null>(null);
  const [imgPreview, setImgPreview] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/settings');
        if (!response.ok) throw new Error('Failed to load settings');
        const data = await response.json();
        setName(data.name || '');
        setEmail(data.email || '');
        setContact(data.contact || '');
        setAbout(data.about_content || '');
        if (data.cover_img) {
          setImgPreview(`http://localhost:5000/uploads/${data.cover_img}`);
        }
      } catch (err) {
        console.error(err);
        setError('Could not sync with system settings.');
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImgFile(file);
      setImgPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name || !email || !contact) {
      setError('System Name, Email, and Contact are required fields');
      return;
    }

    setSaving(true);

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('contact', contact);
      formData.append('about', about);
      if (imgFile) {
        formData.append('img', imgFile);
      }

      const response = await fetch('http://localhost:5000/api/settings', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save settings');

      setSuccess('System settings updated successfully!');
    } catch (err: any) {
      setError(err.message || 'Server error occurred');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>Loading system settings...</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>System Configuration</h1>
        <p style={{ color: 'var(--text-muted)' }}>Modify website details, about information, and upload banners.</p>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', borderRadius: '8px', color: 'var(--danger)', marginBottom: '20px', display: 'flex', gap: '8px', fontSize: '0.9rem' }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div style={{ padding: '12px 16px', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--success)', borderRadius: '8px', color: 'var(--success)', marginBottom: '20px', fontSize: '0.9rem' }}>
          {success}
        </div>
      )}

      <div className="card" style={{ maxWidth: '720px' }}>
        <h3 style={{ fontSize: '1.1rem', marginBottom: '24px' }}>Global Settings</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="sys_name">System Name *</label>
            <input
              id="sys_name"
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="sys_email">Contact Email *</label>
              <input
                id="sys_email"
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="sys_contact">Contact Phone *</label>
              <input
                id="sys_contact"
                type="text"
                className="form-input"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sys_about">About Us Description</label>
            <textarea
              id="sys_about"
              className="form-input"
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              rows={5}
              placeholder="Tell tenants about your property management company..."
            />
          </div>

          <div className="form-group" style={{ marginBottom: '24px' }}>
            <label className="form-label">System Banner Image</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
              <label
                className="btn btn-secondary"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: 'var(--border-light)',
                  border: '1px dashed var(--text-light)',
                  padding: '12px 20px',
                  cursor: 'pointer'
                }}
              >
                <ImageIcon size={18} />
                <span>Upload New Banner</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
              </label>
              
              {imgPreview && (
                <div
                  style={{
                    width: '120px',
                    height: '60px',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <img
                    src={imgPreview}
                    alt="Preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
              )}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ padding: '12px 24px' }} disabled={saving}>
            <Save size={16} />
            <span>{saving ? 'Saving...' : 'Save Config'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default Settings;
