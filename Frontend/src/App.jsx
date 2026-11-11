import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import RoleSelect from './components/RoleSelect';

export default function App() {
  return (
    <BrowserRouter>
      <main>
        <Routes>
          {/* Direct route to role selection screen */}
          <Route path="/" element={<RoleSelect />} />
          <Route path="/signin" element={<RoleSelect />} />
          <Route path="/usertype" element={<RoleSelect />} />
          <Route path="/login/:role" element={<RoleSelect />} />
          {/* Fallback route */}
          <Route path="*" element={<RoleSelect />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
