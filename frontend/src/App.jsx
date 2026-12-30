import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import Layout from './components/Layout';
import Login from './pages/Login';
import Contig from './pages/Contig';
import Paging from './pages/Paging';
import Replace from './pages/Replace';
import History from './pages/History';
import Traces from './pages/Traces';

// Only logged-in users see the app; everyone else is sent to /login.
function Private({ children }) {
  const { token } = useAuth();
  const location = useLocation();
  // Remember the page, so a share link still opens after logging in.
  return token ? children : <Navigate to="/login" replace state={{ from: location }} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Private><Layout /></Private>}>
        <Route path="/" element={<Navigate to="/replace" replace />} />
        <Route path="/contig" element={<Contig />} />
        <Route path="/paging" element={<Paging />} />
        <Route path="/replace" element={<Replace />} />
        <Route path="/history" element={<History />} />
        <Route path="/traces" element={<Traces />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
