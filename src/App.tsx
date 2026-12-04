import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { BackOfficeLayout } from './backoffice/components/Layout';
import { LoginPage } from './backoffice/pages/LoginPage';
import { DashboardPage } from './backoffice/pages/DashboardPage';
import { SendUnitPage } from './backoffice/pages/SendUnitPage';
import { BulkSendPage } from './backoffice/pages/BulkSendPage';
import { ClientsPage } from './backoffice/pages/ClientsPage';
import { HistoryPage } from './backoffice/pages/HistoryPage';
import { SchedulerPage } from './backoffice/pages/SchedulerPage';
import { TemplatesPage } from './backoffice/pages/TemplatesPage';
import { AdminPage } from './backoffice/pages/AdminPage';
import { LogsViewerPage } from './backoffice/pages/LogsViewerPage';
import { PublicPaymentPage } from './public-pay/PublicPaymentPage';
import { PaymentCallbackPage } from './public-pay/PaymentCallbackPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-cnps-bg text-cnps-ink gap-3">
        <div className="w-9 h-9 rounded-xl bg-white border border-cnps-border shadow-xs flex items-center justify-center text-cnps-blue">
          <RefreshCw className="w-4 h-4 animate-spin" />
        </div>
        <span className="text-xs font-medium text-cnps-muted">
          Chargement de la session CNAM...
        </span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <BackOfficeLayout>{children}</BackOfficeLayout>;
};

export const App: React.FC = () => {
  return (
    <Routes>
      {/* Parcours Public de Paiement Client (Mobile First) */}
      <Route path="/pay/:token" element={<PublicPaymentPage />} />
      {/* Redirection post-paiement Gateway Monétique NGSER (PDT) */}
      <Route path="/pay/callback" element={<PaymentCallbackPage />} />

      {/* Authentification Back-Office */}
      <Route path="/login" element={<LoginPage />} />

      {/* Journal des logs sécurisé */}
      <Route
        path="/logs"
        element={
          <ProtectedRoute>
            <LogsViewerPage />
          </ProtectedRoute>
        }
      />

      {/* Pages Back-Office Protégées */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/send"
        element={
          <ProtectedRoute>
            <SendUnitPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bulk-send"
        element={
          <ProtectedRoute>
            <BulkSendPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/clients"
        element={
          <ProtectedRoute>
            <ClientsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/history"
        element={
          <ProtectedRoute>
            <HistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/scheduler"
        element={
          <ProtectedRoute>
            <SchedulerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/templates"
        element={
          <ProtectedRoute>
            <TemplatesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminPage />
          </ProtectedRoute>
        }
      />

      {/* Route de secours */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};
