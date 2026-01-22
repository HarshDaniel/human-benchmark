import { useState } from 'react';
import { getToken, removeToken } from './utils';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Users from './components/Users';
import './index.css';

type Page = 'dashboard' | 'users';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!getToken());
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');

  const handleLogout = () => {
    removeToken();
    setIsAuthenticated(false);
    setCurrentPage('dashboard');
  };

  if (!isAuthenticated) {
    return <Login onLogin={() => setIsAuthenticated(true)} />;
  }

  switch (currentPage) {
    case 'users':
      return <Users onBack={() => setCurrentPage('dashboard')} onLogout={handleLogout} />;
    default:
      return <Dashboard onNavigate={(page) => setCurrentPage(page as Page)} onLogout={handleLogout} />;
  }
}
