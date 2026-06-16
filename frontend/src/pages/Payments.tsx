import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Plus, X, Search, DollarSign, Calendar, FileText, AlertCircle, Eye } from 'lucide-react';

interface PaymentSummary {
  id: number;
  name: string;
  house_no: string;
  price: number;
  date_in: string;
}

interface TenantDetails {
  id: number;
  name: string;
  house_no: string;
  price: number;
  date_in: string;
  rent_started: string;
  months: number;
  payable: number;
  paid: number;
  outstanding: number;
  last_payment: string;
}

interface PaymentTransaction {
  id: number;
  tenant_id: number;
  amount: number;
  invoice: string;
  date_created: string;
}

const Payments: React.FC = () => {
  const { token } = useAuth();
  const [tenants, setTenants] = useState<PaymentSummary[]>([]);
  const [tenantStats, setTenantStats] = useState<Record<number, any>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Recording Payment Modal State
  const [isRecordModalOpen, setIsRecordModalOpen] = useState<boolean>(false);
  const [selectedTenantId, setSelectedTenantId] = useState<string>('');
  const [selectedDetails, setSelectedDetails] = useState<TenantDetails | null>(null);
  const [invoice, setInvoice] = useState<string>('');
  const [amountPaid, setAmountPaid] = useState<string>('');
  const [savingPayment, setSavingPayment] = useState<boolean>(false);

  // History Modal State
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState<boolean>(false);
  const [historyTenant, setHistoryTenant] = useState<PaymentSummary | null>(null);
  const [historyTransactions, setHistoryTransactions] = useState<PaymentTransaction[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);

  const fetchSummary = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/tenants', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to load tenants');
      const data = await response.json();
      setTenants(data);

      // Fetch financial details for each tenant asynchronously to display summaries
      const statsObj: Record<number, any> = {};
      for (const t of data) {
        const detailsRes = await fetch(`http://localhost:5000/api/tenants/${t.id}/details`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (detailsRes.ok) {
          statsObj[t.id] = await detailsRes.json();
        }
      }
      setTenantStats(statsObj);
    } catch (err) {
      console.error(err);
      setError('Could not fetch billing parameters.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchSummary();
  }, [token]);

  // Load selected tenant details in the Payment Recorder
  useEffect(() => {
    const fetchSelectedDetails = async () => {
      if (!selectedTenantId) {
        setSelectedDetails(null);
        return;
      }

      try {
        const response = await fetch(`http://localhost:5000/api/tenants/${selectedTenantId}/details`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!response.ok) throw new Error('Failed to load tenant details');
        const data = await response.json();
        setSelectedDetails(data);
        // Pre-fill amount paid with outstanding if it's positive, else empty
        setAmountPaid(data.outstanding > 0 ? String(data.outstanding) : '');
      } catch (err) {
        console.error(err);
        setError('Failed to fetch details for selected tenant');
      }
    };

    fetchSelectedDetails();
  }, [selectedTenantId, token]);

  const handleOpenRecordModal = () => {
    setSelectedTenantId('');
    setSelectedDetails(null);
    setInvoice(String(Math.floor(100000 + Math.random() * 900000))); // Random 6 digit invoice
    setAmountPaid('');
    setError('');
    setIsRecordModalOpen(true);
  };

  const handleOpenHistoryModal = async (tenant: PaymentSummary) => {
    setHistoryTenant(tenant);
    setLoadingHistory(true);
    setIsHistoryModalOpen(true);

    try {
      const response = await fetch(`http://localhost:5000/api/payments/tenant/${tenant.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to load payment transactions');
      const data = await response.json();
      setHistoryTransactions(data);
    } catch (err) {
      console.error(err);
      setError('Failed to load transactions history');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedTenantId || !amountPaid || !invoice) {
      setError('Please fill in all details');
      return;
    }

    setSavingPayment(true);

    try {
      const response = await fetch('http://localhost:5000/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          tenant_id: Number(selectedTenantId),
          amount: Number(amountPaid),
          invoice
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save payment record');

      setSuccess('Payment transaction recorded successfully!');
      setIsRecordModalOpen(false);
      fetchSummary();
    } catch (err: any) {
      setError(err.message || 'Server error occurred');
    } finally {
      setSavingPayment(false);
    }
  };

  const filteredTenants = tenants.filter((t) =>
    t.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.house_no?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Payments & Balances</h1>
          <p style={{ color: 'var(--text-muted)' }}>Calculate outstanding payments, view balances, and register transactions.</p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenRecordModal}>
          <Plus size={16} />
          <span>New Entry</span>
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

      {/* Search Bar */}
      <div className="card" style={{ padding: '16px 20px', marginBottom: '24px' }}>
        <div style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
            <Search size={18} />
          </span>
          <input
            type="text"
            className="form-input"
            placeholder="Search tenant name or house number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '40px', width: '100%', maxWidth: '400px' }}
          />
        </div>
      </div>

      {/* Main Billing Table */}
      <div className="card">
        <h3 style={{ fontSize: '1.1rem', marginBottom: '20px' }}>Rent Balances Overview</h3>
        {loading ? (
          <div style={{ color: 'var(--text-muted)' }}>Calculating balances...</div>
        ) : filteredTenants.length === 0 ? (
          <div style={{ color: 'var(--text-muted)' }}>No records found.</div>
        ) : (
          <div className="table-responsive">
            <table className="app-table">
              <thead>
                <tr>
                  <th>Tenant</th>
                  <th>House #</th>
                  <th style={{ textAlign: 'right' }}>Monthly Rate</th>
                  <th style={{ textAlign: 'right' }}>Outstanding Balance</th>
                  <th>Last Payment Date</th>
                  <th style={{ textAlign: 'center', width: '120px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTenants.map((tenant) => {
                  const stats = tenantStats[tenant.id];
                  const outstanding = stats ? stats.outstanding : 0;
                  const lastPayment = stats ? stats.last_payment : 'N/A';
                  
                  return (
                    <tr key={tenant.id}>
                      <td style={{ fontWeight: 600 }}>{tenant.name}</td>
                      <td>House #{tenant.house_no}</td>
                      <td style={{ textAlign: 'right' }}>
                        ${Number(tenant.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: outstanding > 0 ? 'var(--danger)' : 'var(--success)' }}>
                        ${Number(outstanding).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td>{lastPayment}</td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          <button
                            className="btn btn-secondary"
                            onClick={() => handleOpenHistoryModal(tenant)}
                            style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                          >
                            <Eye size={14} />
                            <span>View Payments</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      {isRecordModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Record Tenant Payment</h3>
              <button className="theme-toggle-btn" onClick={() => setIsRecordModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSavePayment}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Select Tenant *</label>
                  <select
                    className="form-input"
                    value={selectedTenantId}
                    onChange={(e) => setSelectedTenantId(e.target.value)}
                    required
                  >
                    <option value="">-- Choose Tenant --</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} (House #{t.house_no})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selected Tenant Details Display */}
                {selectedDetails && (
                  <div
                    style={{
                      backgroundColor: 'var(--border-light)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '16px 20px',
                      fontSize: '0.85rem',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '12px'
                    }}
                  >
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Lease Started:</span>{' '}
                      <strong style={{ color: 'var(--text-main)' }}>{selectedDetails.rent_started}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Monthly Rent Rate:</span>{' '}
                      <strong style={{ color: 'var(--text-main)' }}>${Number(selectedDetails.price).toLocaleString()}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Months Billed:</span>{' '}
                      <strong style={{ color: 'var(--text-main)' }}>{selectedDetails.months} mo/s</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Last Payment:</span>{' '}
                      <strong style={{ color: 'var(--text-main)' }}>{selectedDetails.last_payment}</strong>
                    </div>
                    <div style={{ gridColumn: 'span 2', height: '1px', backgroundColor: 'var(--border-color)', margin: '4px 0' }} />
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Total Paid to Date:</span>{' '}
                      <strong style={{ color: 'var(--success)' }}>${Number(selectedDetails.paid).toLocaleString()}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Outstanding Due:</span>{' '}
                      <strong style={{ color: selectedDetails.outstanding > 0 ? 'var(--danger)' : 'var(--success)' }}>
                        ${Number(selectedDetails.outstanding).toLocaleString()}
                      </strong>
                    </div>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Invoice / Reference Code *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={invoice}
                      onChange={(e) => setInvoice(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Amount Paid ($) *</label>
                    <input
                      type="number"
                      step="any"
                      className="form-input"
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsRecordModalOpen(false)}>
                  Close
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingPayment}>
                  {savingPayment ? 'Saving...' : 'Register Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {isHistoryModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '680px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                Payments History: {historyTenant?.name}
              </h3>
              <button className="theme-toggle-btn" onClick={() => setIsHistoryModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              {loadingHistory ? (
                <div style={{ color: 'var(--text-muted)' }}>Loading payment history...</div>
              ) : historyTransactions.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
                  No payment transactions recorded for this tenant yet.
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="app-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Invoice</th>
                        <th style={{ textAlign: 'right' }}>Amount Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyTransactions.map((tx) => (
                        <tr key={tx.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
                              <Calendar size={14} color="var(--text-muted)" />
                              <span>{new Date(tx.date_created).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                            </div>
                          </td>
                          <td style={{ fontWeight: 600, fontFamily: 'monospace' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <FileText size={14} color="var(--text-muted)" />
                              <span>{tx.invoice}</span>
                            </div>
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--success)' }}>
                            ${Number(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setIsHistoryModalOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payments;
