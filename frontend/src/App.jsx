import { Routes, Route, Navigate } from 'react-router-dom';
import RootRedirect from './pages/RootRedirect.jsx';
import VotingPage from './pages/Voting.jsx';
import HasilPage from './pages/Hasil.jsx';
import AdminPage from './pages/Admin.jsx';
import AdminEvent from './pages/AdminEvent.jsx';

export default function App() {
  return (
    <Routes>
      {/* Homepage langsung ke halaman pemilih event aktif */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="/v/:slug" element={<VotingPage />} />
      <Route path="/v/:slug/hasil" element={<HasilPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/admin/e/:id" element={<AdminEvent />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
