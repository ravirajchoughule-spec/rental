import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Home, Users, DollarSign, List, UserCheck, Activity, TrendingUp } from 'lucide-react';

interface Stats {
  totalHouses: number;
  totalTenants: number;
  totalCategories: number;
  totalUsers: number;
  paymentsToday: number;
  paymentsThisMonth: number;
}

interface Trend {
  category: string;
  bookings: number;
}

const Dashboard: React.FC = () => {
  const { user, token } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [trend, setTrend] = useState<Trend[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/dashboard/stats', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch dashboard stats');
        }

        const data = await response.json();
        setStats(data.stats);
        setTrend(data.trend);
      } catch (err) {
        console.error(err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchStats();
    }
  }, [token]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>Loading dashboard analytics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card" style={{ borderLeft: '4px solid var(--danger)', margin: '20px 0' }}>
        <div style={{ color: 'var(--danger)', fontWeight: 600 }}>Error</div>
        <div style={{ color: 'var(--text-muted)', marginTop: '8px' }}>{error}</div>
      </div>
    );
  }

  // Calculate coordinates for SVG Donut/Pie Chart
  const totalBookings = trend.reduce((sum, item) => sum + Number(item.bookings), 0);
  let cumulativePercentage = 0;

  const getCoordinatesForPercent = (percent: number) => {
    const x = Math.cos(2 * Math.PI * percent);
    const y = Math.sin(2 * Math.PI * percent);
    return [x, y];
  };

  const colors = [
    'var(--primary)',
    'var(--secondary)',
    'var(--success)',
    'var(--warning)',
    'var(--info)',
    '#a855f7',
    '#ec4899'
  ];

  return (
    <div>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '8px' }}>
          Welcome back, {user?.name}!
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Here is what's happening with your rental properties today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid-stats">
        <div className="card">
          <div className="card-stat">
            <div className="stat-info">
              <span className="stat-label">Total Houses</span>
              <span className="stat-value">{stats?.totalHouses}</span>
            </div>
            <div className="stat-icon">
              <Home size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-stat warning">
            <div className="stat-info">
              <span className="stat-label">Active Tenants</span>
              <span className="stat-value">{stats?.totalTenants}</span>
            </div>
            <div className="stat-icon">
              <Users size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-stat success">
            <div className="stat-info">
              <span className="stat-label">Collected Today</span>
              <span className="stat-value">
                ${Number(stats?.paymentsToday).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="stat-icon">
              <DollarSign size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-stat info">
            <div className="stat-info">
              <span className="stat-label">This Month</span>
              <span className="stat-value">
                ${Number(stats?.paymentsThisMonth).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="stat-icon">
              <TrendingUp size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Charts and Details Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '32px' }}>
        {/* Occupancy Chart */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Activity size={20} color="var(--primary)" />
            <span>Booking Distribution Trend</span>
          </h3>

          <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', gap: '40px', flexWrap: 'wrap' }}>
            {totalBookings > 0 ? (
              <>
                <svg viewBox="-1 -1 2 2" style={{ transform: 'rotate(-90deg)', width: '180px', height: '180px' }}>
                  {trend.map((item, index) => {
                    const percent = Number(item.bookings) / totalBookings;
                    const [startX, startY] = getCoordinatesForPercent(cumulativePercentage);
                    cumulativePercentage += percent;
                    const [endX, endY] = getCoordinatesForPercent(cumulativePercentage);
                    const largeArcFlag = percent > 0.5 ? 1 : 0;
                    const pathData = `M 0 0 L ${startX} ${startY} A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY} Z`;

                    return (
                      <path
                        key={index}
                        d={pathData}
                        fill={colors[index % colors.length]}
                        stroke="var(--bg-card)"
                        strokeWidth="0.02"
                        style={{ transition: 'var(--transition)', cursor: 'pointer' }}
                        title={`${item.category}: ${item.bookings} bookings`}
                      />
                    );
                  })}
                  <circle cx="0" cy="0" r="0.5" fill="var(--bg-card)" />
                </svg>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {trend.map((item, index) => (
                    <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem' }}>
                      <span
                        style={{
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          backgroundColor: colors[index % colors.length],
                          display: 'inline-block'
                        }}
                      />
                      <span style={{ fontWeight: 600 }}>{item.category}:</span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        {item.bookings} ({((Number(item.bookings) / totalBookings) * 100).toFixed(0)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                No active bookings recorded to render trend charts.
              </div>
            )}
          </div>
        </div>

        {/* Quick Info & Developer Details */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>System Operational Overview</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '20px', lineHeight: '1.6' }}>
              HomeRent Pro handles all operations including managing properties (houses), renting configurations, tracking tenant records, and processing monthly rent collection logs.
            </p>
          </div>

          <div
            style={{
              background: 'linear-gradient(135deg, var(--primary-light), rgba(99, 102, 241, 0.05))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '20px',
              fontSize: '0.9rem'
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: '8px', color: 'var(--primary)' }}>Quick System Config:</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text-muted)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>House Categories:</span>
                <strong style={{ color: 'var(--text-main)' }}>{stats?.totalCategories} Types</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>System Accounts:</span>
                <strong style={{ color: 'var(--text-main)' }}>{stats?.totalUsers} Users</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
