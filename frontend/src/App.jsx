import { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {Login} from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import Reports from './pages/Reports';
import { useAuth } from './contexts/AuthContext';
import DashboardReports from './pages/DashboardReports';  
import DashboardUser from './pages/DashboardUser';
import Layout from './components/Layout'; 
import Comparison from './pages/Comparison';
import AddUser from './components/AjoutUser';
import ExcelUploader from './pages/ExcelUploader';

function PrivateRoute({ children, role }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (role && user?.role !== role) {
    return <Navigate to="/" replace />; // ou une page "403 - interdit"
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Page de connexion */}
      <Route path="/login" element={<Login />} />

      {/* Routes ADMIN */}
      <Route
        path="/admin"
        element={
          <PrivateRoute role="admin">
            <Layout>
              <Dashboard />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <PrivateRoute role="admin">
            <Layout>
              <Reports />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/comparison"
        element={
          <PrivateRoute role="admin">
            <Layout>
              <Comparison />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/addUser"
        element={
          <PrivateRoute role="admin">
            <Layout>
              <AddUser />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/ExcelUploader"
        element={
          <PrivateRoute role="admin">
            <Layout>
              <ExcelUploader />
            </Layout>
          </PrivateRoute>
        }
      />
      {/* Routes UTILISATEUR */}
      <Route
        path="/user/dashboardUser"
        element={
          <PrivateRoute role="user">
            <Layout>
              <DashboardUser />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/user/reports"
        element={
          <PrivateRoute role="user">
            <Layout>
              <Reports />
            </Layout>
          </PrivateRoute>
        }
      />
      <Route
        path="/user/ExcelUploader"
        element={
          <PrivateRoute role="user">
            <Layout>
              <ExcelUploader />
            </Layout>
          </PrivateRoute>
        }
      />

      {/* Redirection générale */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}