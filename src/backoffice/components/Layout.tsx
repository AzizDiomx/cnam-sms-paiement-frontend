import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import cnpsLogo from '@/assets/cnam-logo.png';
import { Badge, cn } from '../../design-system';
import {
  LayoutDashboard,
  Send,
  Users,
  History,
  MessageSquareText,
  Shield,
  LogOut,
  Layers,
  Terminal,
  Menu,
  X,
  Sliders,
} from 'lucide-react';

interface NavGroup {
  title: string;
  items: {
    label: string;
    path: string;
    icon: React.FC<{ className?: string }>;
  }[];
}

export const BackOfficeLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navGroups: NavGroup[] = [
    {
      title: 'Recouvrement',
      items: [
        { label: 'Tableau de bord', path: '/dashboard', icon: LayoutDashboard },
        { label: 'Envoi unitaire', path: '/send', icon: Send },
        { label: 'Envoi groupé', path: '/bulk-send', icon: Layers },
      ],
    },
    {
      title: 'Référentiel & Suivi',
      items: [
        { label: 'Assurés & échéances', path: '/clients', icon: Users },
        { label: 'Historique SMS', path: '/history', icon: History },
        { label: 'Modèles de messages', path: '/templates', icon: MessageSquareText },
      ],
    },
    ...(user?.role === 'ADMIN' || user?.role === 'SUPERVISOR'
      ? [
          {
            title: 'Administration',
            items: [
              { label: 'Journal des erreurs', path: '/logs', icon: Terminal },
              ...(user?.role === 'ADMIN'
                ? [
                    { label: 'Règles de paiement', path: '/admin?tab=settings', icon: Sliders },
                    { label: 'Comptes & audit', path: '/admin?tab=users', icon: Shield },
                  ]
                : []),
            ],
          },
        ]
      : []),
  ];

  const isRouteActive = (path: string) => {
    const [itemPathOnly, itemQueryPart] = path.split('?');
    if (itemQueryPart) {
      return location.pathname === itemPathOnly && location.search === `?${itemQueryPart}`;
    }
    return location.pathname === itemPathOnly && (!location.search || location.pathname !== '/admin');
  };

  const userInitials = (user?.fullName || 'CN')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div className="h-16 px-4 border-b border-cnps-border-light flex items-center justify-between shrink-0">
        <Link to="/dashboard" className="flex items-center gap-3 min-w-0">
          <img
            src={cnpsLogo}
            alt="CNAM"
            className="h-9 w-auto object-contain shrink-0"
          />
          <div className="min-w-0 border-l border-cnps-border pl-3">
            <div className="font-display text-base font-bold text-cnam-blue tracking-wide truncate leading-none">
              CNAM CMU
            </div>
            <div className="text-[10px] text-cnps-muted truncate mt-0.5">
              Portail Recouvrement
            </div>
          </div>
        </Link>
        {isMobile && (
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 text-cnps-muted hover:text-cnps-ink hover:bg-slate-100 rounded-lg transition cursor-pointer"
            aria-label="Fermer le menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Grouped navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.title}>
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-cnps-subtle">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => isMobile && setMobileMenuOpen(false)}
                    className={cn(
                      'group flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors relative',
                      active
                        ? 'bg-cnps-blue/[0.08] text-cnps-blue font-semibold'
                        : 'text-cnps-secondary hover:text-cnps-ink hover:bg-slate-100/80'
                    )}
                  >
                    <Icon
                      className={cn(
                        'w-4 h-4 shrink-0 transition-colors',
                        active ? 'text-cnps-blue' : 'text-cnps-subtle group-hover:text-cnps-secondary'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User account footer */}
      <div className="p-3 border-t border-cnps-border-light bg-cnps-surface-subtle/60 shrink-0 space-y-2.5">
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-8 h-8 rounded-lg bg-cnps-blue-soft text-cnps-blue border border-cnps-blue/15 flex items-center justify-center text-[11px] font-semibold shrink-0">
            {userInitials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-cnps-ink truncate leading-tight">
              {user?.fullName || 'Agent CNAM'}
            </div>
            <div className="text-[10px] text-cnps-muted truncate mt-0.5">
              {user?.email}
            </div>
          </div>
          <Badge
            variant={
              user?.role === 'ADMIN'
                ? 'purple'
                : user?.role === 'SUPERVISOR'
                ? 'brand'
                : 'success'
            }
            className="text-[9px] px-1.5"
          >
            {user?.role}
          </Badge>
        </div>

        <button
          onClick={handleLogout}
          className="w-full h-8 flex items-center justify-center gap-1.5 px-3 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-cnps-secondary rounded-lg text-xs font-medium transition border border-cnps-border cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Déconnexion</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-screen w-screen overflow-hidden bg-cnps-bg flex font-sans text-cnps-ink antialiased">
      {/* Backdrop mobile */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px] z-40 lg:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Drawer mobile */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 w-64 max-w-[85vw] bg-white border-r border-cnps-border select-none z-50 transform transition-transform duration-200 ease-out lg:hidden shadow-elevated',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {renderSidebarContent(true)}
      </aside>

      {/* Sidebar desktop */}
      <aside className="hidden lg:flex w-60 h-full bg-white border-r border-cnps-border/90 flex-col shrink-0 select-none z-20">
        {renderSidebarContent(false)}
      </aside>

      {/* Main workspace */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
        <header className="h-16 bg-white/90 backdrop-blur-sm border-b border-cnps-border/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between shrink-0 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 text-cnps-secondary hover:text-cnps-ink hover:bg-slate-100 rounded-lg transition lg:hidden cursor-pointer"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs text-cnps-muted truncate">
              <span className="font-medium text-cnps-ink truncate">
                Couverture Maladie Universelle (CMU)
              </span>
              <span className="hidden md:inline text-cnps-border-strong">/</span>
              <span className="hidden md:inline text-cnps-muted truncate">
                Push Paiement SMS CNAM
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="success" dot pulse className="hidden sm:inline-flex">
              Service opérationnel
            </Badge>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
