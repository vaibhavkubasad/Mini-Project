import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import RoleSelect from './components/RoleSelect';
import Phase1Workspace from './components/Phase1/Phase1Workspace';
import AdminWorkspace from './components/Admin/AdminWorkspace';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  // If not logged in, redirect to login/role select
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <main>
          <Routes>
            {/* Role selection & Login screen */}
            <Route path="/" element={<RoleSelect />} />
            <Route path="/signin" element={<RoleSelect />} />
            <Route path="/usertype" element={<RoleSelect />} />
            <Route path="/login/:role" element={<RoleSelect />} />

            {/* Admin Governance & Oversight Workspace */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminWorkspace />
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
        </main>
      </BrowserRouter>
    </AuthProvider>
  );
}
