import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Shell } from './components/Shell';
import { LoadingRows } from './components/StateViews';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { LookEditorPage } from './pages/LookEditorPage';
import { LooksPage } from './pages/LooksPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { UserDetailPage } from './pages/UserDetailPage';
import { UsersPage } from './pages/UsersPage';
import { VoiceEditorPage } from './pages/VoiceEditorPage';
import { VoicesPage } from './pages/VoicesPage';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="page-main">
        <LoadingRows count={4} />
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Shell>{children}</Shell>;
}

function PublicLoginRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="login-page">
        <div className="login-card">
          <LoadingRows count={2} />
        </div>
      </main>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <LoginPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<PublicLoginRoute />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/looks"
            element={
              <ProtectedRoute>
                <LooksPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/looks/:id"
            element={
              <ProtectedRoute>
                <LookEditorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/voices"
            element={
              <ProtectedRoute>
                <VoicesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/voices/:id"
            element={
              <ProtectedRoute>
                <VoiceEditorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute>
                <UsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/:id"
            element={
              <ProtectedRoute>
                <UserDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/playground"
            element={
              <ProtectedRoute>
                <PlaygroundPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
