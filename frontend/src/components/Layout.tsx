import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Home,
  List,
  Key,
  Users,
  DollarSign,
  FileText,
  BarChart3,
  Settings as SettingsIcon,
  UserCheck,
  LogOut,
  Sun,
  Moon,
  Menu
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [theme, setTheme] = useState<string>('light');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Dashboard Overview';
    if (path === '/categories') return 'House Categories';
    if (path === '/houses') return 'Houses Inventory';
    if (path === '/tenants') return 'Tenants Records';
    if (path === '/payments') return 'Payments Registry';
    if (path === '/invoices') return 'Transactions & Invoices';
    if (path === '/reports') return 'System Reports';
    if (path === '/users') return 'User Accounts';
    if (path === '/settings') return 'System Settings';
    return 'Property Management';
  };

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <img
            src="https://img.freepik.com/premium-vector/natures-rest-stop_1107076-468.jpg?semt=ais_items_boosted&w=740"
            alt="Logo"
          />
          <span>HomeRent Pro</span>
        </div>
        <ul className="sidebar-menu">
          <li className="sidebar-menu-item">
            <NavLink to="/" className={({ active }) => `sidebar-link ${active ? 'active' : ''}`} end>
              <Home size={18} />
              <span>Dashboard</span>
            </NavLink>
          </li>
          <li className="sidebar-menu-item">
            <NavLink to="/categories" className={({ active }) => `sidebar-link ${active ? 'active' : ''}`}>
              <List size={18} />
              <span>House Types</span>
            </NavLink>
          </li>
          <li className="sidebar-menu-item">
            <NavLink to="/houses" className={({ active }) => `sidebar-link ${active ? 'active' : ''}`}>
              <Key size={18} />
              <span>Houses</span>
            </NavLink>
          </li>
          <li className="sidebar-menu-item">
            <NavLink to="/tenants" className={({ active }) => `sidebar-link ${active ? 'active' : ''}`}>
              <Users size={18} />
              <span>Tenants</span>
            </NavLink>
          </li>
          <li className="sidebar-menu-item">
            <NavLink to="/payments" className={({ active }) => `sidebar-link ${active ? 'active' : ''}`}>
              <DollarSign size={18} />
              <span>Payments</span>
            </NavLink>
          </li>
          <li className="sidebar-menu-item">
            <NavLink to="/invoices" className={({ active }) => `sidebar-link ${active ? 'active' : ''}`}>
              <FileText size={18} />
              <span>Invoices Log</span>
            </NavLink>
          </li>
          <li className="sidebar-menu-item">
            <NavLink to="/reports" className={({ active }) => `sidebar-link ${active ? 'active' : ''}`}>
              <BarChart3 size={18} />
              <span>Reports</span>
            </NavLink>
          </li>
          {isAdmin && (
            <li className="sidebar-menu-item">
              <NavLink to="/users" className={({ active }) => `sidebar-link ${active ? 'active' : ''}`}>
                <UserCheck size={18} />
                <span>Users</span>
              </NavLink>
            </li>
          )}
          <li className="sidebar-menu-item">
            <NavLink to="/settings" className={({ active }) => `sidebar-link ${active ? 'active' : ''}`}>
              <SettingsIcon size={18} />
              <span>Settings</span>
            </NavLink>
          </li>
        </ul>
      </aside>

      {/* Main Content */}
      <div className="main-wrapper">
        <header className="topbar">
          <h2 className="topbar-title">{getPageTitle()}</h2>
          <div className="user-profile-menu">
            <button className="theme-toggle-btn" onClick={toggleTheme} title="Toggle Theme">
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <div className="user-badge">
              <span className="user-badge-name">{user?.name}</span>
              <span className="user-badge-role">{user?.type === 1 ? 'Admin' : 'Staff'}</span>
            </div>
            <button className="btn btn-secondary" onClick={handleLogout} style={{ padding: '8px 12px' }}>
              <LogOut size={16} />
              <span className="no-print">Logout</span>
            </button>
          </div>
        </header>

        <main className="content-container">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
