import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Chat from './pages/Chat.jsx';
import Screening from './pages/Screening.jsx';
import ScreeningTool from './pages/ScreeningTool.jsx';
import Resources from './pages/Resources.jsx';
import ResourceDetail from './pages/ResourceDetail.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        {/* Public on purpose: the backend supports guest chat, so a student in
            distress can talk to Mitra without signing up first. */}
        <Route path="chat" element={<Chat />} />
        {/* Instruments are public (the API serves them unauthenticated) so a
            student can read exactly what they'd be asked before signing up;
            scoring is what requires an account. */}
        <Route path="screening" element={<Screening />} />
        <Route path="screening/:tool" element={<ScreeningTool />} />
        {/* Public: there is no good reason to put coping skills behind a signup. */}
        <Route path="resources" element={<Resources />} />
        <Route path="resources/:id" element={<ResourceDetail />} />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
