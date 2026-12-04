import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Play, RefreshCw, Clock, Calendar } from 'lucide-react';
import { Pagination } from '../components/Pagination';
import {
  Alert,
  Badge,
  Button,
  Card,
  FormField,
  Input,
  PageHeader,
  TableContainer,
  TableScroll,
  Table,
  Thead,
  Th,
  Tbody,
  Tr,
  Td,
  TableEmpty,
} from '../../design-system';

export const SchedulerPage: React.FC = () => {
  const { user } = useAuth();
  const [runs, setRuns] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [targetDate, setTargetDate] = useState('');
  const [catchup, setCatchup] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchRuns = async () => {
    try {
      setLoading(true);
      const res = await api.get('/scheduler/runs');
      setRuns(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRuns();
  }, []);

  const handleManualRun = async () => {
    setTriggering(true);
    setError(null);
    setLastResult(null);

    try {
      const res = await api.post('/scheduler/run', {
        targetDate: targetDate || undefined,
        catchup,
      });
      setLastResult(res.data);
      fetchRuns();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors du déclenchement du planificateur.');
    } finally {
      setTriggering(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Planificateur automatique J-7"
        description="Détection quotidienne des cotisations CMU dues dans 7 jours et expédition automatique des liens SMS."
        actions={
          <Button
            variant="secondary"
            size="md"
            onClick={fetchRuns}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Actualiser
          </Button>
        }
      />

      {lastResult && (
        <Alert
          variant="success"
          title="Exécution J-7 terminée avec succès"
          onDismiss={() => setLastResult(null)}
        >
          Date cible : <strong>{lastResult.targetDate}</strong> · Sélectionnés :{' '}
          <strong className="tabular-nums">{lastResult.selectedCount}</strong> · Envoyés :{' '}
          <strong className="tabular-nums">{lastResult.sentCount}</strong> · Ignorés :{' '}
          <strong className="tabular-nums">{lastResult.skippedCount}</strong>
        </Alert>
      )}

      {error && (
        <Alert variant="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Status & Trigger Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card padding="md" className="flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-cnps-blue-soft text-cnps-blue flex items-center justify-center mb-3.5">
              <Clock className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-cnps-ink">Fréquence Cron</h3>
            <p className="text-xs text-cnps-muted mt-1.5 leading-relaxed">
              Exécution quotidienne programmée à <strong className="text-cnps-ink">08:00</strong> heure locale (Africa/Abidjan).
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-cnps-border-light">
            <Badge variant="brand" dot pulse mono>
              0 8 * * * · Actif
            </Badge>
          </div>
        </Card>

        <Card padding="md" className="flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-cnps-secondary flex items-center justify-center mb-3.5">
              <Calendar className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-cnps-ink">Règle métier J-7</h3>
            <p className="text-xs text-cnps-muted mt-1.5 leading-relaxed">
              Filtre <code className="font-mono text-[11px] text-cnps-blue">dueDate = J + 7</code>, cotisation non payée, idempotence stricte anti-doublon.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-cnps-border-light flex items-center justify-between text-xs">
            <span className="text-cnps-muted">Modèle</span>
            <span className="font-mono text-[11px] font-medium text-cnps-ink">tpl_cmu_j7</span>
          </div>
        </Card>

        <Card padding="md" variant="elevated" className="flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-cnps-ink">Déclenchement manuel</h3>
              <Badge variant="warning">Supervision</Badge>
            </div>

            <FormField label="Date cible (optionnel)">
              <Input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </FormField>

            <label className="flex items-center gap-2 text-xs text-cnps-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={catchup}
                onChange={(e) => setCatchup(e.target.checked)}
                className="rounded border-cnps-border-strong text-cnps-blue focus:ring-cnps-blue/30"
              />
              <span>Mode rattrapage (échéances omises)</span>
            </label>
          </div>

          <Button
            variant="primary"
            size="md"
            fullWidth
            onClick={handleManualRun}
            disabled={user?.role !== 'ADMIN'}
            loading={triggering}
            leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
            className="mt-4"
          >
            Exécuter maintenant
          </Button>
        </Card>
      </div>

      {/* Runs Table */}
      <TableContainer>
        <div className="px-4 py-3 border-b border-cnps-border-light flex items-center justify-between">
          <span className="text-xs font-semibold text-cnps-ink">
            Historique des exécutions
          </span>
          <span className="text-[11px] text-cnps-muted tabular-nums">
            {runs.length} exécution(s)
          </span>
        </div>

        <TableScroll>
          <Table>
            <Thead>
              <tr>
                <Th>ID Exécution</Th>
                <Th>Date cible</Th>
                <Th className="text-right">Sélectionnés</Th>
                <Th className="text-right">Envoyés</Th>
                <Th className="text-right">Échecs</Th>
                <Th className="text-right">Ignorés</Th>
                <Th className="text-right">Horodatage</Th>
              </tr>
            </Thead>
            <Tbody>
              {runs
                .slice((page - 1) * pageSize, page * pageSize)
                .map((r) => (
                  <Tr key={r.runId}>
                    <Td className="font-mono text-[11px] font-medium text-cnps-ink">{r.runId}</Td>
                    <Td className="font-medium text-cnps-blue tabular-nums">{r.targetDate}</Td>
                    <Td className="text-right font-medium text-cnps-ink tabular-nums">{r.selectedCount}</Td>
                    <Td className="text-right font-semibold text-cnps-green tabular-nums">{r.sentCount}</Td>
                    <Td className="text-right font-medium text-rose-600 tabular-nums">{r.failedCount}</Td>
                    <Td className="text-right font-medium text-amber-600 tabular-nums">{r.skippedCount}</Td>
                    <Td className="text-right text-cnps-muted tabular-nums">
                      {new Date(r.executedAt).toLocaleString('fr-FR')}
                    </Td>
                  </Tr>
                ))}
              {runs.length === 0 && !loading && (
                <TableEmpty
                  colSpan={7}
                  icon={<Clock className="w-5 h-5" />}
                  title="Aucune exécution journalisée"
                  description="Les lancements quotidiens et manuels du planificateur apparaîtront ici."
                />
              )}
            </Tbody>
          </Table>
        </TableScroll>

        <Pagination
          currentPage={page}
          totalPages={Math.ceil(runs.length / pageSize) || 1}
          totalItems={runs.length}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[5, 10, 20]}
        />
      </TableContainer>
    </div>
  );
};
