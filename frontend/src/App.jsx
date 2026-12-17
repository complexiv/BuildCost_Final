import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import PublicLayout from './components/PublicLayout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Landing from './pages/Landing.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import NotFound from './pages/NotFound.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Calculator from './pages/Calculator.jsx';
import Materials from './pages/Materials.jsx';
import CompareProjects from './pages/CompareProjects.jsx';
import Suppliers from './pages/Suppliers.jsx';
import History from './pages/History.jsx';
import ProjectHistoryDetail from './pages/ProjectHistoryDetail.jsx';
import Guides from './pages/Guides.jsx';
import GuideDetail from './pages/GuideDetail.jsx';
import Account from './pages/Account.jsx';
import Admin from './pages/Admin.jsx';
import { Alert } from './components/ui.jsx';

function Protected({ children, admin }) {
  const { user, loading, authError } = useAuth();
  if (authError) return <div className="center-screen"><Alert>{authError}</Alert></div>;
  if (loading) return <div className="center-screen">Đang tải...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { authError } = useAuth();
  return (
    <>
      {authError && <Alert>{authError}</Alert>}
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/suppliers" element={<Suppliers />} />
          <Route path="/construction" element={<Calculator type="construction" />} />
          <Route path="/renovation" element={<Calculator type="renovation" />} />
          <Route path="/materials" element={<Protected><Materials /></Protected>} />
          <Route path="/history" element={<Protected><History /></Protected>} />
          <Route path="/history/:id" element={<Protected><ProjectHistoryDetail /></Protected>} />
          <Route path="/account" element={<Protected><Account /></Protected>} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<Protected><Layout /></Protected>}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="compare" element={<CompareProjects />} />
          <Route path="guides" element={<Guides />} />
          <Route path="guides/:id" element={<GuideDetail />} />
          <Route path="admin" element={<Protected admin><Admin /></Protected>} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
