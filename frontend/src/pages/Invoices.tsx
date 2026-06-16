import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Calendar, FileText, Printer, Trash2, Edit2, AlertCircle, Save, X } from 'lucide-react';

interface InvoiceTransaction {
  id: number;
  tenant_id: number;
  amount: number;
  invoice: string;
  date_created: string;
  name?: string;
  house_no?: string;
}

interface Tenant {
  id: number;
  name: string;
}

const Invoices: React.FC = () => {
  const { token } = useAuth();
  const [invoices, setInvoices] = useState<InvoiceTransaction[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  // Editing Modal State
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [editTenantId, setEditTenantId] = useState<string>('');
  const [editAmount, setEditAmount] = useState<string>('');
  const [editInvoiceCode, setEditInvoiceCode] = useState<string>('');
  const [savingEdit, setSavingEdit] = useState<boolean>(false);

  // Printing Slip State
  const [isPrintOpen, setIsPrintOpen] = useState<boolean>(false);
  const [printInvoice, setPrintInvoice] = useState<InvoiceTransaction | null>(null);

  const fetchData = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/payments', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to load invoices');
      const data = await response.json();
      setInvoices(data);

      const tenantsRes = await fetch('http://localhost:5000/api/tenants', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (tenantsRes.ok) {
        const tenantsData = await tenantsRes.json();
        setTenants(tenantsData);
      }
    } catch (err) {
      console.error(err);
      setError('Could not sync with payments ledger.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  const handleOpenEdit = (tx: InvoiceTransaction) => {
    setEditId(tx.id);
    setEditTenantId(String(tx.tenant_id));
    setEditAmount(String(tx.amount));
    setEditInvoiceCode(tx.invoice);
    setError('');
    setIsEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!editTenantId || !editAmount || !editInvoiceCode) {
      setError('Please fill in all fields');
      return;
    }

    setSavingEdit(true);

    try {
      const response = await fetch('http://localhost:5000/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          id: editId,
          tenant_id: Number(editTenantId),
          amount: Number(editAmount),
          invoice: editInvoiceCode
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to update transaction');

      setSuccess('Transaction updated successfully!');
      setIsEditOpen(false);
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Server error occurred');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this payment record? This will alter the tenant outstanding balance.')) {
      return;
    }

    setError('');
    setSuccess('');

    try {
      const response = await fetch(`http://localhost:5000/api/payments/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to delete payment');

      setSuccess('Payment record deleted successfully!');
      fetchData();
    } catch (err: any) {
      setError(err.message || 'Server error occurred');
    }
  };

  const handleOpenPrint = (tx: InvoiceTransaction) => {
    setPrintInvoice(tx);
    setIsPrintOpen(true);
  };

  const handlePrint = () => {
    const printContent = document.getElementById('invoice-slip-print');
    if (!printContent) return;

    const windowUrl = 'about:blank';
    const uniqueName = new Date().getTime();
    const windowName = 'PrintWindow_' + uniqueName;
    const printWindow = window.open(windowUrl, windowName, 'left=50,top=50,width=600,height=600');
    
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt Invoice - #${printInvoice?.invoice}</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #333; line-height: 1.6; }
            .receipt-header { text-align: center; border-bottom: 2px dashed #ccc; padding-bottom: 20px; margin-bottom: 20px; }
            .receipt-row { display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 1.1rem; }
            .total-row { border-top: 2px solid #333; margin-top: 20px; padding-top: 10px; font-weight: bold; font-size: 1.3rem; }
            .footer-msg { text-align: center; margin-top: 50px; font-size: 0.9rem; color: #777; border-top: 1px solid #eee; padding-top: 15px; }
          </style>
        </head>
        <body>
          <div class="receipt-header">
            <h2>RECEIPT INVOICE</h2>
            <p>HomeRent Pro Property Management</p>
          </div>
          <div class="receipt-row">
            <span>Date:</span>
            <strong>${new Date(printInvoice?.date_created || '').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</strong>
          </div>
          <div class="receipt-row">
            <span>Invoice No:</span>
            <strong style="font-family: monospace;">${printInvoice?.invoice}</strong>
          </div>
          <div class="receipt-row">
            <span>Tenant:</span>
            <strong>${printInvoice?.name}</strong>
          </div>
          <div class="receipt-row">
            <span>Renting Unit:</span>
            <strong>House #${printInvoice?.house_no}</strong>
          </div>
          <div class="receipt-row total-row">
            <span>Amount Paid:</span>
            <span>$${Number(printInvoice?.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <div class="footer-msg">
            <p>Thank you for your payment!</p>
            <p>Generated by HomeRent Pro Management</p>
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Invoices & Transaction Ledger</h1>
        <p style={{ color: 'var(--text-muted)' }}>Audit payments, modify receipts, and print invoice transaction slips.</p>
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
        <h3 style={{ fontSize: '1.1rem', marginBottom: '20px' }}>Transaction Log</h3>
        {loading ? (
          <div style={{ color: 'var(--text-muted)' }}>Loading payments log...</div>
        ) : invoices.length === 0 ? (
          <div style={{ color: 'var(--text-muted)' }}>No invoices registered yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="app-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Tenant Details</th>
                  <th>Invoice Code</th>
                  <th style={{ textAlign: 'right' }}>Amount Paid</th>
                  <th style={{ textAlign: 'center', width: '180px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((tx) => (
                  <tr key={tx.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}>
                        <Calendar size={14} color="var(--text-muted)" />
                        <span>{new Date(tx.date_created).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{tx.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>House #{tx.house_no}</div>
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
                    <td>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                        <button
                          className="btn btn-secondary"
                          onClick={() => handleOpenPrint(tx)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          title="Print Receipt"
                        >
                          <Printer size={12} />
                        </button>
                        <button
                          className="btn btn-secondary"
                          onClick={() => handleOpenEdit(tx)}
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          title="Edit"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDelete(tx.id)}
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

      {/* Edit Modal */}
      {isEditOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Edit Transaction</h3>
              <button className="theme-toggle-btn" onClick={() => setIsEditOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Tenant</label>
                  <select
                    className="form-input"
                    value={editTenantId}
                    onChange={(e) => setEditTenantId(e.target.value)}
                    required
                  >
                    <option value="">-- Select Tenant --</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Invoice Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editInvoiceCode}
                    onChange={(e) => setEditInvoiceCode(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Amount Paid ($)</label>
                  <input
                    type="number"
                    step="any"
                    className="form-input"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsEditOpen(false)}>
                  Close
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingEdit}>
                  <Save size={16} />
                  <span>Update</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Print Viewer Modal */}
      {isPrintOpen && printInvoice && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Receipt Details</h3>
              <button className="theme-toggle-btn" onClick={() => setIsPrintOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div
                id="invoice-slip-print"
                style={{
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '24px',
                  backgroundColor: 'var(--border-light)'
                }}
              >
                <div style={{ textAlign: 'center', borderBottom: '2px dashed var(--border-color)', paddingBottom: '16px', marginBottom: '16px' }}>
                  <h4 style={{ fontSize: '1.2rem', fontWeight: 700 }}>RECEIPT SLIP</h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>HomeRent Pro Property Management</p>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.9rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Date Created:</span>
                    <strong style={{ color: 'var(--text-main)' }}>
                      {new Date(printInvoice.date_created).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Invoice No:</span>
                    <strong style={{ color: 'var(--text-main)', fontFamily: 'monospace' }}>{printInvoice.invoice}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Tenant Name:</span>
                    <strong style={{ color: 'var(--text-main)' }}>{printInvoice.name}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Renting Unit:</span>
                    <strong style={{ color: 'var(--text-main)' }}>House #{printInvoice.house_no}</strong>
                  </div>
                  
                  <div style={{ height: '1px', backgroundColor: 'var(--border-color)', margin: '8px 0' }} />
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 700 }}>
                    <span style={{ color: 'var(--primary)' }}>Amount Paid:</span>
                    <span style={{ color: 'var(--success)' }}>
                      ${Number(printInvoice.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setIsPrintOpen(false)}>
                Close
              </button>
              <button type="button" className="btn btn-primary" onClick={handlePrint}>
                <Printer size={16} />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Invoices;
