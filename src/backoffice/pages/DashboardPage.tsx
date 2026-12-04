import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import {
  Send,
  CheckCircle2,
  TrendingUp,
  CreditCard,
  Users,
  ArrowUpRight,
  RefreshCw,
  Clock,
  ShieldCheck,
  Layers,
} from 'lucide-react';
import { Alert, Badge, Button, Card, PageHeader, StatCard } from '../../design-system';

export const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.get('/stats/overview');
      setStats(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tableau de bord"
        description="Suivi en temps réel des relances SMS CMU et des encaissements sur comptes marchands CNAM."
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={fetchStats}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Actualiser
            </Button>
            <Link to="/send">
              <Button variant="primary" size="md" leftIcon={<Send className="w-3.5 h-3.5" />}>
                Nouvel envoi
              </Button>
            </Link>
          </>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="SMS expédiés"
          value={(stats?.sms?.total ?? 0).toLocaleString('fr-FR')}
          icon={<Send className="w-3.5 h-3.5" />}
          tone="brand"
          meta={
            <span className="inline-flex items-center gap-1 text-cnps-green font-medium">
              <CheckCircle2 className="w-3 h-3" />
              Livraison DLR : {stats?.sms?.deliveryRate ?? 100}%
            </span>
          }
        />

        <StatCard
          label="Cotisations encaissées"
          value={
            <span>
              {(stats?.payments?.totalCollected ?? 0).toLocaleString('fr-FR')}{' '}
              <span className="text-sm font-medium text-cnps-muted">FCFA</span>
            </span>
          }
          icon={<CreditCard className="w-3.5 h-3.5" />}
          tone="success"
          meta={<span>{stats?.payments?.successCount ?? 0} paiements validés</span>}
        />

        <StatCard
          label="Taux de conversion"
          value={`${stats?.payments?.conversionRate ?? 0}%`}
          icon={<TrendingUp className="w-3.5 h-3.5" />}
          tone="warning"
          meta={<span>Assurés ayant réglé via lien SMS</span>}
        />

        <StatCard
          label="Planificateur J-7"
          value={<span className="text-base font-semibold text-cnps-ink">Tous les jours · 08:00</span>}
          icon={<Clock className="w-3.5 h-3.5" />}
          tone="brand"
          meta={
            <Badge variant="brand" dot pulse className="text-[10px]">
              Actif · Africa/Abidjan
            </Badge>
          }
        />
      </div>

      {/* Operational alerts */}
      {stats?.alerts && stats.alerts.length > 0 && (
        <Alert variant="warning" title="Points d'attention opérationnels">
          <ul className="list-disc pl-4 space-y-0.5 mt-1">
            {stats.alerts.map((a: any, i: number) => (
              <li key={i}>{a.message}</li>
            ))}
          </ul>
        </Alert>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card variant="default" padding="md" className="flex flex-col justify-between hover:shadow-card transition-shadow">
          <div>
            <div className="w-9 h-9 rounded-lg bg-cnps-blue-soft text-cnps-blue flex items-center justify-center mb-4">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-cnps-ink">Assurés & échéances</h3>
            <p className="text-xs text-cnps-muted mt-1.5 leading-relaxed">
              Importez des fichiers Excel/CSV du SI CNAM pour actualiser les cotisations CMU et préparer vos vagues.
            </p>
            <div className="mt-4 pt-3 border-t border-cnps-border-light flex items-center justify-between text-xs">
              <span className="text-cnps-muted">Cotisants enregistrés</span>
              <span className="font-semibold text-cnps-ink tabular-nums">
                {(stats?.clients?.total ?? 0).toLocaleString('fr-FR')}
              </span>
            </div>
          </div>
          <Link to="/clients" className="mt-4">
            <Button variant="secondary" size="sm" fullWidth rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}>
              Gérer le référentiel
            </Button>
          </Link>
        </Card>

        <Card variant="default" padding="md" className="flex flex-col justify-between hover:shadow-card transition-shadow">
          <div>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-cnps-green flex items-center justify-center mb-4">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-cnps-ink">Historique & accusés DLR</h3>
            <p className="text-xs text-cnps-muted mt-1.5 leading-relaxed">
              Suivez l'acheminement opérateur et les règlements en temps réel avec horodatage certifié ARTCI.
            </p>
            <div className="mt-4 pt-3 border-t border-cnps-border-light flex items-center justify-between text-xs">
              <span className="text-cnps-muted">SMS expédiés ce mois</span>
              <span className="font-semibold text-cnps-green tabular-nums">
                {(stats?.sms?.thisMonth ?? 0).toLocaleString('fr-FR')}
              </span>
            </div>
          </div>
          <Link to="/history" className="mt-4">
            <Button variant="secondary" size="sm" fullWidth rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}>
              Consulter l'historique
            </Button>
          </Link>
        </Card>

        <Card variant="default" padding="md" className="flex flex-col justify-between hover:shadow-card transition-shadow">
          <div>
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-cnps-secondary flex items-center justify-center mb-4">
              <Layers className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-cnps-ink">Campagnes par lots</h3>
            <p className="text-xs text-cnps-muted mt-1.5 leading-relaxed">
              Sélectionnez les cotisations impayées et déclenchez une vague de relances avec liens uniques chiffrés.
            </p>
            <div className="mt-4 pt-3 border-t border-cnps-border-light flex items-center justify-between text-xs">
              <span className="text-cnps-muted">Sécurité des liens</span>
              <span className="font-mono text-[11px] font-medium text-cnps-blue">128-bit Token</span>
            </div>
          </div>
          <Link to="/bulk-send" className="mt-4">
            <Button variant="secondary" size="sm" fullWidth rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}>
              Lancer une campagne
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
};
