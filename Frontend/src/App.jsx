import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingPage from './components/LandingPage';
import RoleSelect from './components/RoleSelect';
import Phase1Workspace from './components/Phase1/Phase1Workspace';
import AdminWorkspace from './components/Admin/AdminWorkspace';
import SupervisorWorkspace from './components/Supervisor/SupervisorWorkspace';
import SalesWorkspace from './components/Sales/SalesWorkspace';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  // If not logged in, redirect to login/role select
  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Main Landing Page as the system entry point */}
          <Route path="/" element={<LandingPage />} />

          {/* Role selection & Login screen */}
          <Route path="/signin" element={<RoleSelect />} />
          <Route path="/login" element={<RoleSelect />} />
          <Route path="/usertype" element={<RoleSelect />} />
          <Route path="/login/:role" element={<RoleSelect />} />

          {/* Production Supervisor Floor Operations Terminal */}
          <Route
            path="/supervisor"
            element={
              <ProtectedRoute>
                <SupervisorWorkspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/floor"
            element={
              <ProtectedRoute>
                <SupervisorWorkspace />
              </ProtectedRoute>
            }
          />

          {/* Admin Governance & Oversight Workspace */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminWorkspace />
              </ProtectedRoute>
            }
          />

          {/* Sales Manager & Wholesale Dispatch Workspace */}
          <Route
            path="/sales"
            element={
              <ProtectedRoute>
                <SalesWorkspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sales-manager"
            element={
              <ProtectedRoute>
                <SalesWorkspace />
              </ProtectedRoute>
            }
          />

          {/* Phase 1 General Manager & Procurement Workspace */}
          <Route
            path="/workspace"
            element={
              <ProtectedRoute>
                <Phase1Workspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/gm"
            element={
              <ProtectedRoute>
                <Phase1Workspace />
              </ProtectedRoute>
            }
          />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
