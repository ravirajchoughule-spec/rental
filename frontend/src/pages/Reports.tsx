import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { BarChart3, FileText, Printer, Calendar, AlertCircle } from 'lucide-react';

interface BalanceRow {
  id: number;
  name: string;
  house_no: string;
  price: number;
  months: number;
  payable: number;
  paid: number;
  outstanding: number;
  last_payment: string;
}

interface PaymentRow {
  id: number;
  tenant_id: number;
  amount: number;
  invoice: string;
  date_created: string;
  name?: string;
  house_no?: string;
}

const Reports: React.FC = () => {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState<'balance' | 'payments'>('balance');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  // Balance Report States
  const [balances, setBalances] = useState<BalanceRow[]>([]);

  // Payment Report States
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [monthOf, setMonthOf] = useState<string>(() => {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${d.getFullYear()}-${mm}`;
  });

  const fetchBalanceReport = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:5000/api/reports/balance', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch balance report');
      const data = await response.json();
      setBalances(data);
    } catch (err) {
      console.error(err);
      setError('Could not generate outstanding balances ledger.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPaymentsReport = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`http://localhost:5000/api/reports/payments?month_of=${monthOf}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch payments report');
      const data = await response.json();
      setPayments(data);
    } catch (err) {
      console.error(err);
      setError('Could not compile payment transactions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      if (activeTab === 'balance') {
        fetchBalanceReport();
      } else {
        fetchPaymentsReport();
      }
    }
  }, [activeTab, monthOf, token]);

  const handlePrint = (reportType: 'balance' | 'payments') => {
    const printContent = document.getElementById(reportType === 'balance' ? 'balance-report-div' : 'payments-report-div');
    if (!printContent) return;

    const printWindow = window.open('about:blank', '_blank', 'width=800,height=700');
    if (!printWindow) return;

    const title = reportType === 'balance' ? 'Rental Balances Report' : 'Monthly Payments Report';
    const subtitle = reportType === 'balance' 
      ? `As of ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`
      : `For the Month of ${new Date(monthOf + '-15').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;

    printWindow.document.write(`
      <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: sans-serif; padding: 30px; color: #333; }
            h2, h3 { text-align: center; margin: 5px 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 25px; }
            th, td { border: 1px solid #ccc; padding: 10px; text-align: left; font-size: 0.9rem; }
            th { background-color: #f1f5f9; font-weight: bold; }
            .text-right { text-align: right; }
            .bold { font-weight: bold; }
            .footer-msg { text-align: center; margin-top: 40px; font-size: 0.8rem; color: #666; }
          </style>
        </head>
        <body>
          <h2>${title}</h2>
          <h3>${subtitle}</h3>
          ${printContent.innerHTML}
          <div class="footer-msg">
            <p>Generated dynamically by HomeRent Pro Property Management System</p>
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

  const totalPaymentsAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>Financial Reports</h1>
        <p style={{ color: 'var(--text-muted)' }}>Generate outstanding balance lists and monitor monthly cash flow charts.</p>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', borderRadius: '8px', color: 'var(--danger)', marginBottom: '20px', display: 'flex', gap: '8px', fontSize: '0.9rem' }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs Menu */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          borderBottom: '1px solid var(--border-color)',
          marginBottom: '28px',
          paddingBottom: '1px'
        }}
      >
        <button
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'balance' ? '3px solid var(--primary)' : '3px solid transparent',
            color: activeTab === 'balance' ? 'var(--primary)' : 'var(--text-muted)',
            fontWeight: 600,
            fontSize: '1rem',
            padding: '10px 16px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'var(--transition)'
          }}
          onClick={() => setActiveTab('balance')}
        >
          <BarChart3 size={18} />
          <span>Balances Ledger</span>
        </button>
        <button
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'payments' ? '3px solid var(--primary)' : '3px solid transparent',
            color: activeTab === 'payments' ? 'var(--primary)' : 'var(--text-muted)',
            fontWeight: 600,
            fontSize: '1rem',
            padding: '10px 16px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'var(--transition)'
          }}
          onClick={() => setActiveTab('payments')}
        >
          <FileText size={18} />
          <span>Monthly Collection</span>
        </button>
      </div>

      {/* Report Container */}
      <div className="card">
        {activeTab === 'balance' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '1.25rem' }}>Outstanding Balances Statement</h3>
              <button className="btn btn-primary" onClick={() => handlePrint('balance')} disabled={loading || balances.length === 0}>
                <Printer size={16} />
                <span>Print Ledger</span>
              </button>
            </div>

            {loading ? (
              <div style={{ color: 'var(--text-muted)' }}>Generating statement...</div>
            ) : balances.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>No tenant balance data found.</div>
            ) : (
              <div id="balance-report-div" className="table-responsive">
                <table className="app-table">
                  <thead>
                    <tr>
                      <th>Tenant Name</th>
                      <th>House #</th>
                      <th className="text-right">Rate / Month</th>
                      <th className="text-right">Billed Months</th>
                      <th className="text-right">Total Payable</th>
                      <th className="text-right">Total Paid</th>
                      <th className="text-right">Balance Due</th>
                      <th>Last Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances.map((row) => (
                      <tr key={row.id}>
                        <td style={{ fontWeight: 600 }}>{row.name}</td>
                        <td>House #{row.house_no}</td>
                        <td className="text-right">${Number(row.price).toLocaleString()}</td>
                        <td className="text-right">{row.months} mo/s</td>
                        <td className="text-right">${Number(row.payable).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right" style={{ color: 'var(--success)', fontWeight: 600 }}>
                          ${Number(row.paid).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="text-right" style={{ color: row.outstanding > 0 ? 'var(--danger)' : 'var(--success)', fontWeight: 700 }}>
                          ${Number(row.outstanding).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td>{row.last_payment}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'payments' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>Select Month:</span>
                <input
                  type="month"
                  className="form-input"
                  value={monthOf}
                  onChange={(e) => setMonthOf(e.target.value)}
                  style={{ padding: '6px 12px', width: 'auto' }}
                />
              </div>
              <button className="btn btn-primary" onClick={() => handlePrint('payments')} disabled={loading || payments.length === 0}>
                <Printer size={16} />
                <span>Print Statement</span>
              </button>
            </div>

            {loading ? (
              <div style={{ color: 'var(--text-muted)' }}>Compiling monthly records...</div>
            ) : payments.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
                No payment collection transactions recorded in {new Date(monthOf + '-15').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}.
              </div>
            ) : (
              <div id="payments-report-div" className="table-responsive">
                <table className="app-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Tenant Name</th>
                      <th>House #</th>
                      <th>Invoice Ref</th>
                      <th className="text-right">Amount Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((row) => (
                      <tr key={row.id}>
                        <td>{new Date(row.date_created).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                        <td style={{ fontWeight: 600 }}>{row.name}</td>
                        <td>House #{row.house_no}</td>
                        <td style={{ fontFamily: 'monospace' }}>{row.invoice}</td>
                        <td className="text-right" style={{ color: 'var(--success)', fontWeight: 700 }}>
                          ${Number(row.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ borderTop: '2px solid var(--text-main)', fontWeight: 700, fontSize: '1.05rem' }}>
                      <td colSpan={4} style={{ padding: '16px 24px' }}>Monthly Total Collection</td>
                      <td className="text-right" style={{ padding: '16px 24px', color: 'var(--success)' }}>
                        ${Number(totalPaymentsAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;
