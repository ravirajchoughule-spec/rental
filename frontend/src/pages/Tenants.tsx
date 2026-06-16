import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Save, Edit2, Trash2, X, Plus, AlertCircle, Calendar, User } from 'lucide-react';

interface Tenant {
  id: number;
  firstname: string;
  lastname: string;
  middlename: string;
  email: string;
  contact: string;
  house_id: number;
  date_in: string;
  house_no?: string;
  price?: number;
  name?: string;
}

interface House {
  id: number;
  house_no: string;
  price: number;
}

const Tenants: React.FC = () => {
  const { token } = useAuth();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [houses, setHouses] = useState<House[]>([]);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form States
  const [firstname, setFirstname] = useState<string>('');
  const [lastname, setLastname] = useState<string>('');
  const [middlename, setMiddlename] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [contact, setContact] = useState<string>('');
  const [houseId, setHouseId] = useState<string>('');
  const [dateIn, setDateIn] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const fetchData = async () => {
    try {
      // Fetch active tenants
      const tenantsRes = await fetch('http://localhost:5000/api/tenants', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!tenantsRes.ok) throw new Error('Failed to load tenants');
      const tenantsData = await tenantsRes.json();
      setTenants(tenantsData);

      // Fetch houses
      const housesRes = await fetch('http://localhost:5000/api/houses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!housesRes.ok) throw new Error('Failed to load houses');
      const housesData = await housesRes.json();
      setHouses(housesData);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch data from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  const handleOpenCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (tenant: Tenant) => {
    setFirstname(tenant.firstname);
    setLastname(tenant.lastname);
    setMiddlename(tenant.middlename);
    setEmail(tenant.email);
    setContact(tenant.contact);
    setHouseId(String(tenant.house_id));
    
    // Format YYYY-MM-DD for date input
    const formattedDate = tenant.date_in ? tenant.date_in.substring(0, 10) : '';
    setDateIn(formattedDate);
    
    setEditingId(tenant.id);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setFirstname('');
    setLastname('');
    setMiddlename('');
    setEmail('');
    setContact('');
    setHouseId('');
    setDateIn('');
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!firstname.trim() || !lastname.trim() || !contact.trim() || !houseId || !dateIn) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      const body: any = {
        firstname,
        lastname,
        middlename,
        email,
        contact,
        house_id: Number(houseId),
        date_in: dateIn
      };
      if (editingId) body.id = editingId;

      const response = await fetch('http://localhost:5000/api/tenants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save tenant');

      setSuccess(editingId ? 'Tenant details updated successfully!' : 'Tenant onboarded successfully!');
      handleCloseModal();
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Server error occurred');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to remove this tenant? They will be marked as inactive.')) {
      return;
    }

    setError('');
    setSuccess('');

    try {
      const response = await fetch(`http://localhost:5000/api/tenants/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to delete tenant');

      setSuccess('Tenant status updated to inactive.');
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Server error occurred');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Tenant Records</h1>
          <p style={{ color: 'var(--text-muted)' }}>Onboard new tenants, assign properties, and view rent entry logs.</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreateModal}>
          <Plus size={16} />
          <span>New Tenant</span>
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
        <h3 style={{ fontSize: '1.1rem', marginBottom: '20px' }}>Active Tenants List</h3>
        {loading ? (
          <div style={{ color: 'var(--text-muted)' }}>Loading tenant database...</div>
        ) : tenants.length === 0 ? (
          <div style={{ color: 'var(--text-muted)' }}>No active tenants found.</div>
        ) : (
          <div className="table-responsive">
            <table className="app-table">
              <thead>
                <tr>
                  <th>Tenant Details</th>
                  <th>Assigned Unit</th>
                  <th>Contact Info</th>
                  <th>Lease Start</th>
                  <th style={{ textAlign: 'center', width: '120px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tenants.map((tenant) => (
                  <tr key={tenant.id}>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <User size={16} color="var(--primary)" />
                        <span>{tenant.name}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>House #{tenant.house_no}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Monthly rate: ${Number(tenant.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.9rem' }}>{tenant.contact}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{tenant.email}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={14} color="var(--text-muted)" />
                        <span>{new Date(tenant.date_in).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button
                          className="btn btn-secondary"
                          onClick={() => handleOpenEditModal(tenant)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          title="Edit"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDelete(tenant.id)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          title="Set Inactive"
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

      {/* Onboarding Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                {editingId ? 'Edit Tenant Profile' : 'Onboard New Tenant'}
              </h3>
              <button className="theme-toggle-btn" onClick={handleCloseModal}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group" style={{ gridColumn: 'span 1' }}>
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={firstname}
                    onChange={(e) => setFirstname(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ gridColumn: 'span 1' }}>
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={lastname}
                    onChange={(e) => setLastname(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ gridColumn: 'span 1' }}>
                  <label className="form-label">Middle Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={middlename}
                    onChange={(e) => setMiddlename(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ gridColumn: 'span 1' }}>
                  <label className="form-label">Contact / Phone *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ gridColumn: 'span 1' }}>
                  <label className="form-label">Assign House *</label>
                  <select
                    className="form-input"
                    value={houseId}
                    onChange={(e) => setHouseId(e.target.value)}
                    required
                  >
                    <option value="">-- Select House --</option>
                    {houses.map((house) => (
                      <option key={house.id} value={house.id}>
                        House #{house.house_no} (${Number(house.price).toLocaleString()}/mo)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: 'span 1' }}>
                  <label className="form-label">Rent Started Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={dateIn}
                    onChange={(e) => setDateIn(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Save size={16} />
                  <span>Onboard</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tenants;
