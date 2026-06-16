import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Save, Edit2, Trash2, X, AlertCircle } from 'lucide-react';

interface House {
  id: number;
  house_no: string;
  category_id: number;
  description: string;
  price: number;
  category_name?: string;
}

interface Category {
  id: number;
  name: string;
}

const Houses: React.FC = () => {
  const { token } = useAuth();
  const [houses, setHouses] = useState<House[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  // Form States
  const [houseNo, setHouseNo] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [price, setPrice] = useState<string>('');
  const [editingId, setEditingId] = useState<number | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const fetchData = async () => {
    try {
      // Fetch houses
      const housesRes = await fetch('http://localhost:5000/api/houses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!housesRes.ok) throw new Error('Failed to load houses');
      const housesData = await housesRes.json();
      setHouses(housesData);

      // Fetch categories
      const catRes = await fetch('http://localhost:5000/api/categories', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!catRes.ok) throw new Error('Failed to load categories');
      const catData = await catRes.json();
      setCategories(catData);
    } catch (err) {
      console.error(err);
      setError('Could not sync with houses/categories databases.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!houseNo.trim() || !categoryId || !description.trim() || !price) {
      setError('Please fill in all fields');
      return;
    }

    try {
      const body: any = {
        house_no: houseNo,
        category_id: Number(categoryId),
        description,
        price: Number(price)
      };
      if (editingId) body.id = editingId;

      const response = await fetch('http://localhost:5000/api/houses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save house');

      setSuccess(editingId ? 'House info updated successfully!' : 'New house registered successfully!');
      resetForm();
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Server error occurred');
    }
  };

  const resetForm = () => {
    setHouseNo('');
    setCategoryId('');
    setDescription('');
    setPrice('');
    setEditingId(null);
  };

  const handleEdit = (house: House) => {
    setHouseNo(house.house_no);
    setCategoryId(String(house.category_id));
    setDescription(house.description);
    setPrice(String(house.price));
    setEditingId(house.id);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this house? This operation is permanent.')) {
      return;
    }

    setError('');
    setSuccess('');

    try {
      const response = await fetch(`http://localhost:5000/api/houses/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to delete house');

      setSuccess('House record deleted successfully!');
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Server error occurred');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Houses & Units Directory</h1>
        <p style={{ color: 'var(--text-muted)' }}>Manage properties, configure rental prices, and view descriptions.</p>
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        {/* Form Panel */}
        <div className="card" style={{ height: 'fit-content' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '20px' }}>
            {editingId ? 'Edit House Details' : 'Register New House'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="house_no">House Number</label>
              <input
                id="house_no"
                type="text"
                className="form-input"
                placeholder="e.g. Unit 101, Villa A"
                value={houseNo}
                onChange={(e) => setHouseNo(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="category_select">Category / House Type</label>
              <select
                id="category_select"
                className="form-input"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
              >
                <option value="">-- Select Type --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="house_desc">Description</label>
              <textarea
                id="house_desc"
                className="form-input"
                placeholder="e.g. 2-bedroom unit with parking..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="house_price">Monthly Price ($)</label>
              <input
                id="house_price"
                type="number"
                step="any"
                className="form-input"
                placeholder="e.g. 1500"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                <Save size={16} />
                <span>Save</span>
              </button>
              {(editingId || houseNo || categoryId || description || price) && (
                <button type="button" className="btn btn-secondary" onClick={resetForm}>
                  <X size={16} />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Directory List */}
        <div className="card" style={{ flex: 2 }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '20px' }}>Registered Properties</h3>
          {loading ? (
            <div style={{ color: 'var(--text-muted)' }}>Syncing directory...</div>
          ) : houses.length === 0 ? (
            <div style={{ color: 'var(--text-muted)' }}>No houses registered yet.</div>
          ) : (
            <div className="table-responsive">
              <table className="app-table">
                <thead>
                  <tr>
                    <th>House Info</th>
                    <th style={{ textAlign: 'right' }}>Monthly Rate</th>
                    <th style={{ textAlign: 'center', width: '120px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {houses.map((house) => (
                    <tr key={house.id}>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-main)' }}>
                          House #{house.house_no}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600, marginTop: '2px' }}>
                          Type: {house.category_name}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.4' }}>
                          {house.description}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, fontSize: '1.05rem' }}>
                        ${Number(house.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                          <button
                            className="btn btn-secondary"
                            onClick={() => handleEdit(house)}
                            style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                            title="Edit"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            className="btn btn-danger"
                            onClick={() => handleDelete(house.id)}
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
      </div>
    </div>
  );
};

export default Houses;
