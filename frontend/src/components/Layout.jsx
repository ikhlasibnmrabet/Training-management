  import React, { useState } from 'react';
  import { Link, useLocation, useNavigate } from 'react-router-dom';
  import { useAuth } from '../contexts/AuthContext';
  import {
    LayoutDashboard,
    FileText,
    BookOpen,
    BarChart3,
    UserPlus,
    GitCompare,
    LogOut,
    Menu,
    X,
  } from 'lucide-react';

  export default function Layout ({ children }) {
    
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);


    const basePath = user?.role === 'admin' ? '/admin' : '/user';

    const navigation = [
      {
        name: 'Dashboard',
        href: user?.role === 'admin' ? `${basePath}` : `${basePath}/dashboardUser`,
        icon: LayoutDashboard,
      },
      { name: 'Evaluations', href: `${basePath}/reports`, icon: FileText },
        { name: 'Données', href: `${basePath}/ExcelUploader`, icon: BookOpen },
      // only for admin
    ...(user?.role === 'admin'
      ? [{ name: 'Comparison', href: `${basePath}/comparison`, icon: GitCompare },
        {name: 'Ajout User',href: `${basePath}/addUser`,icon: UserPlus}
      ]
      : []),
    ];

    const handleLogout = () => {
    logout();
    navigate('/login');
    };

    return (
      <div className="min-vh-100 bg-light d-flex">
        {/* Mobile Sidebar Overlay */}
        <div
          className={`position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 zindex-1030 d-md-none ${
            sidebarOpen ? 'd-block' : 'd-none'
          }`}
          onClick={() => setSidebarOpen(false)}
        ></div>

        {/* Mobile Sidebar */}
        <div
          className={`position-fixed top-0 start-0 bg-white vh-100 border-end zindex-1040 d-md-none p-3 transition ${
            sidebarOpen ? 'translate-none' : 'translate-n100'
          }`}
          style={{ width: '250px' }}
        >
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h1 className="h5 fw-bold text-dark mb-0">TrainingEval</h1>
            <button
              className="btn btn-sm btn-outline-secondary"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={20} />
            </button>
          </div>
          <nav className="nav flex-column">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`nav-link d-flex align-items-center mb-2 ${
                    isActive ? 'bg-primary text-white rounded' : 'text-dark'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon className="me-2" size={18} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Desktop Sidebar */}
        <div className="d-none d-md-flex flex-column border-end bg-white" style={{ width: '250px' }}>
          <div className="p-4 border-bottom">
            <h1 className="h5 fw-bold text-dark">TrainingEval</h1>
          </div>
          <nav className="nav flex-column p-3">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`nav-link d-flex align-items-center mb-2 ${
                    isActive ? 'bg-primary text-white rounded' : 'text-dark'
                  }`}
                >
                  <Icon className="me-2" size={18} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Main content */}
        <div className="flex-grow-1 d-flex flex-column">
          {/* Top bar for mobile */}
          <div className="d-md-none bg-light border-bottom p-3">
            <button
              className="btn btn-outline-secondary"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>
          </div>

          {/* Header */}
          <div className="bg-white border-bottom p-3 d-flex justify-content-between align-items-center">
            <h2 className="h6 mb-0 d-none d-md-block">Welcome back, {user?.prenom}</h2>
            <button
              onClick={handleLogout}
              className="btn btn-outline-secondary btn-sm d-flex align-items-center"
            >
              <LogOut size={16} className="me-2" />
              Logout
            </button>
          </div>

          {/* Page content */}
          <main className="p-4 bg-light flex-grow-1">
            <div className="container-fluid">{children}</div>
          </main>
        </div>
      </div>
    );
  };
