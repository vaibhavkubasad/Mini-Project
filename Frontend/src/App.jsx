
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingPage from './components/LandingPage';
import RoleSelect from './components/RoleSelect';
import Phase1Workspace from './components/Phase1/Phase1Workspace';
import AdminWorkspace from './components/Admin/AdminWorkspace';
import SupervisorWorkspace from './components/Supervisor/SupervisorWorkspace';
import QCWorkspace from './components/QC/QCWorkspace';
import SalesWorkspace from './components/Sales/SalesWorkspace';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();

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
          <Route path="/" element={<LandingPage />} />

          <Route path="/signin" element={<RoleSelect />} />
          <Route path="/login" element={<RoleSelect />} />
          <Route path="/usertype" element={<RoleSelect />} />
          <Route path="/login/:role" element={<RoleSelect />} />

          {/* Production Supervisor */}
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

          {/* Quality Inspector */}
          <Route
            path="/qc"
            element={
              <ProtectedRoute>
                <QCWorkspace />
              </ProtectedRoute>
            }
          />

          {/* Sales Manager */}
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

          {/* Admin */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminWorkspace />
              </ProtectedRoute>
            }
          />

          {/* General Manager */}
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

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
