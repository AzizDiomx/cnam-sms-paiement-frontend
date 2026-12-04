import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Lock, Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import cnamLogo from '@/assets/cnam-logo.png';
import { Alert, Button, FormField, Input } from '../../design-system';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Identifiants invalides');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cnam-bg flex flex-col justify-between px-4 py-8 font-sans text-cnam-ink antialiased">
      {/* Accent tri-bande CNAM subtil */}
      <div className="fixed top-0 inset-x-0 h-[3px] flex">
        <div className="flex-1 bg-[#009DE0]" />
        <div className="w-24 bg-[#EF7F01]" />
        <div className="w-24 bg-[#009A44]" />
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-[400px] space-y-6">
          {/* Logo & Title */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center bg-white px-6 py-3.5 rounded-xl border border-cnam-border shadow-xs">
              <img src={cnamLogo} alt="Logo CNAM" className="h-14 w-auto object-contain" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-cnam-ink tracking-wide uppercase">
                Portail Recouvrement CMU
              </h1>
              <p className="text-xs text-cnam-muted mt-1">
                Connectez-vous à votre espace sécurisé agents CNAM
              </p>
            </div>
          </div>

          {/* Auth Card */}
          <div className="bg-white rounded-2xl border border-cnam-border shadow-card p-6 sm:p-7 space-y-5">
            {error && (
              <Alert variant="error" onDismiss={() => setError(null)}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label="Identifiant professionnel" required>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="agent@cnam.ci"
                  leftIcon={<Mail className="w-4 h-4" />}
                  className="h-10 text-sm"
                  required
                  autoFocus
                />
              </FormField>

              <FormField label="Mot de passe" required>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  leftIcon={<Lock className="w-4 h-4" />}
                  className="h-10 text-sm"
                  required
                />
              </FormField>

              <div className="pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={loading}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Se connecter
                </Button>
              </div>
            </form>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-cnam-muted">
            <ShieldCheck className="w-3.5 h-3.5 text-cnam-green" />
            <span>Accès protégé · Chiffrement AES-256 & traçabilité ARTCI</span>
          </div>
        </div>
      </div>

      <footer className="text-center text-[11px] text-cnam-subtle pt-6">
        Caisse Nationale d'Assurance Maladie (CNAM) — Couverture Maladie Universelle (CMU)
      </footer>
    </div>
  );
};
