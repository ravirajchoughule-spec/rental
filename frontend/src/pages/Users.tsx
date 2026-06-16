import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Plus, Edit2, Trash2, X, Save, AlertCircle, ShieldAlert } from 'lucide-react';

interface UserRow {
  id: number;
  name: string;
  username: string;
  type: number;
}

const Users: React.FC = () => {
  const { token, isAdmin } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form States
  const [name, setName] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [type, setType] = useState<string>('2'); // 2 = Staff default

  const fetchUsers = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch users list');
      const data = await response.json();
      setUsers(data);
    } catch (err) {
      console.error(err);
      setError('Could not retrieve user accounts directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token && isAdmin) {
      fetchUsers();
    }
  }, [token, isAdmin]);

  if (!isAdmin) {
    return (
      <div className="card" style={{ borderLeft: '4px solid var(--danger)', textAlign: 'center', padding: '40px 24px' }}>
        <ShieldAlert size={48} color="var(--danger)" style={{ marginBottom: '16px' }} />
        <h3 style={{ fontSize: '1.25rem', color: 'var(--text-main)', marginBottom: '8px' }}>Unauthorized Access</h3>
        <p style={{ color: 'var(--text-muted)' }}>You do not have administrative privileges to access this panel.</p>
      </div>
    );
  }

  const handleOpenCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (usr: UserRow) => {
    setName(usr.name);
    setUsername(usr.username);
    setPassword(''); // Leave password blank on edit unless modifying
    setType(String(usr.type));
    setEditingId(usr.id);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setName('');
    setUsername('');
    setPassword('');
    setType('2');
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim() || !username.trim() || (!editingId && !password) || !type) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      const body: any = {
        name,
        username,
        type: Number(type)
      };
      if (editingId) body.id = editingId;
      if (password) body.password = password;

      const response = await fetch('http://localhost:5000/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save user account');

      setSuccess(editingId ? 'User account updated successfully!' : 'User account created successfully!');
      handleCloseModal();
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Server error occurred');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to permanently delete this user account?')) {
      return;
    }

    setError('');
    setSuccess('');

    try {
      const response = await fetch(`http://localhost:5000/api/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to delete user');

      setSuccess('User account deleted successfully!');
      fetchUsers();
    } catch (err: any) {
      setError(err.message || 'Server error occurred');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>User Accounts Directory</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage system access credentials for Admins and Staff members.</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreateModal}>
          <Plus size={16} />
          <span>New User</span>
        </button>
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

      <div className="card">
        <h3 style={{ fontSize: '1.1rem', marginBottom: '20px' }}>Active User Accounts</h3>
        {loading ? (
          <div style={{ color: 'var(--text-muted)' }}>Loading accounts directory...</div>
        ) : users.length === 0 ? (
          <div style={{ color: 'var(--text-muted)' }}>No users registered.</div>
        ) : (
          <div className="table-responsive">
            <table className="app-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th style={{ textAlign: 'center', width: '120px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((usr) => (
                  <tr key={usr.id}>
                    <td style={{ fontWeight: 600 }}>{usr.name}</td>
                    <td style={{ fontFamily: 'monospace' }}>{usr.username}</td>
                    <td>
                      <span className={`badge ${usr.type === 1 ? 'badge-success' : 'badge-info'}`}>
                        {usr.type === 1 ? 'Administrator' : 'Staff'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button
                          className="btn btn-secondary"
                          onClick={() => handleOpenEditModal(usr)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          title="Edit"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDelete(usr.id)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          title="Delete"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User Management Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                {editingId ? 'Modify User Account' : 'Register New User'}
              </h3>
              <button className="theme-toggle-btn" onClick={handleCloseModal}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Username *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Password {editingId ? '(Leave blank to keep current)' : '*'}</label>
                  <input
                    type="password"
                    className="form-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required={!editingId}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Role Type *</label>
                  <select
                    className="form-input"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    required
                  >
                    <option value="2">Staff Member</option>
                    <option value="1">Administrator</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Save size={16} />
                  <span>Save Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
