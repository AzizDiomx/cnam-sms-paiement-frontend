import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  AlertOctagon,
  Search,
  RefreshCw,
  Trash2,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  AlertTriangle,
  ServerCrash,
  Clock,
  Terminal,
} from 'lucide-react';
import { Pagination } from '../components/Pagination';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  StatCard,
  Switch,
  TableContainer,
  TableScroll,
  Table,
  Thead,
  Th,
  Tbody,
  Tr,
  Td,
  TableEmpty,
  cn,
} from '../../design-system';

export const LogsViewerPage: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [loading, setLoading] = useState(true);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      let url = `/error-logs?page=${page}&limit=${pageSize}`;
      if (levelFilter) url += `&level=${levelFilter}`;
      if (statusFilter) url += `&statusCode=${statusFilter}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;

      const [logsRes, statsRes] = await Promise.all([api.get(url), api.get('/error-logs/stats')]);
      setLogs(logsRes.data.items || []);
      setTotal(logsRes.data.total || 0);
      setTotalPages(logsRes.data.totalPages || Math.ceil((logsRes.data.total || 0) / pageSize) || 1);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Erreur chargement logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, pageSize, levelFilter, statusFilter, search]);

  useEffect(() => {
    let interval: any;
    if (autoRefresh) {
      interval = setInterval(fetchLogs, 5000);
    }
    return () => clearInterval(interval);
  }, [autoRefresh, page, pageSize, levelFilter, statusFilter, search]);

  const handleClearLogs = async () => {
    if (!window.confirm('Êtes-vous sûr de vouloir vider le journal des erreurs système ?')) return;
    try {
      await api.delete('/error-logs');
      fetchLogs();
    } catch (err: any) {
      alert(`Erreur: ${err.message}`);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Journal des erreurs système"
        description="Surveillance technique en temps réel des exceptions HTTP, erreurs passerelles et traces d'exécution."
        actions={
          <>
            <div className="px-3 py-1.5 bg-white border border-cnps-border rounded-lg">
              <Switch
                checked={autoRefresh}
                onChange={setAutoRefresh}
                label="Auto (5s)"
              />
            </div>
            <Button
              variant="secondary"
              size="md"
              onClick={fetchLogs}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Actualiser
            </Button>
            <Button
              variant="danger-subtle"
              size="md"
              onClick={handleClearLogs}
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            >
              Purger
            </Button>
          </>
        }
      />

      {/* Error KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total erreurs"
          value={stats?.total ?? 0}
          icon={<AlertOctagon className="w-3.5 h-3.5" />}
          meta="Enregistrées dans le tampon"
        />
        <StatCard
          label="Erreurs serveur (5xx)"
          value={stats?.errors5xx ?? 0}
          icon={<ServerCrash className="w-3.5 h-3.5" />}
          tone="danger"
          meta="Exceptions critiques"
        />
        <StatCard
          label="Erreurs requête (4xx)"
          value={stats?.errors4xx ?? 0}
          icon={<AlertTriangle className="w-3.5 h-3.5" />}
          tone="warning"
          meta="Validation, auth, introuvable"
        />
        <StatCard
          label="Dernier événement"
          value={
            <span className="text-base font-semibold text-cnps-ink font-mono">
              {stats?.latestTimestamp
                ? new Date(stats.latestTimestamp).toLocaleTimeString('fr-FR')
                : 'Aucun'}
            </span>
          }
          icon={<Clock className="w-3.5 h-3.5" />}
          tone="brand"
          meta={
            stats?.latestTimestamp
              ? new Date(stats.latestTimestamp).toLocaleDateString('fr-FR')
              : 'Système nominal'
          }
        />
      </div>

      {/* Filters */}
      <Card variant="default" padding="sm">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
            <div className="flex-1 min-w-[220px]">
              <Input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Rechercher par message, URL ou trace..."
                leftIcon={<Search className="w-3.5 h-3.5" />}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:w-auto">
              <Select
                value={levelFilter}
                onChange={(e) => {
                  setLevelFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Tous niveaux</option>
                <option value="ERROR">ERROR</option>
                <option value="WARN">WARN</option>
                <option value="FATAL">FATAL</option>
              </Select>

              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Tous codes</option>
                <option value="500">500 Internal</option>
                <option value="502">502 Gateway</option>
                <option value="400">400 Bad Request</option>
                <option value="401">401 Unauthorized</option>
                <option value="403">403 Forbidden</option>
                <option value="404">404 Not Found</option>
                <option value="409">409 Conflict</option>
                <option value="410">410 Expired</option>
                <option value="423">423 Locked</option>
              </Select>
            </div>
          </div>

          <div className="text-xs text-cnps-muted tabular-nums shrink-0">
            <strong className="font-semibold text-cnps-ink">{total}</strong> entrée(s)
          </div>
        </div>
      </Card>

      {/* Expandable Logs Table */}
      <TableContainer>
        <TableScroll>
          <Table>
            <Thead>
              <tr>
                <Th className="w-9" />
                <Th>Heure</Th>
                <Th>Niveau</Th>
                <Th>Code</Th>
                <Th>Route API</Th>
                <Th>Message</Th>
                <Th>IP</Th>
              </tr>
            </Thead>
            <Tbody>
              {logs.map((log) => {
                const isExpanded = expandedId === log.id;
                const is5xx = log.statusCode >= 500;
                return (
                  <React.Fragment key={log.id}>
                    <Tr
                      onClick={() => setExpandedId(isExpanded ? null : log.id)}
                      className={cn('cursor-pointer', isExpanded && 'bg-slate-50')}
                    >
                      <Td className="text-cnps-subtle">
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </Td>
                      <Td className="font-mono text-[11px] text-cnps-muted whitespace-nowrap tabular-nums">
                        {new Date(log.timestamp).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </Td>
                      <Td>
                        <Badge
                          variant={
                            log.level === 'ERROR'
                              ? 'danger'
                              : log.level === 'FATAL'
                              ? 'purple'
                              : 'warning'
                          }
                        >
                          {log.level}
                        </Badge>
                      </Td>
                      <Td>
                        <Badge variant={is5xx ? 'danger' : 'warning'} mono>
                          {log.statusCode}
                        </Badge>
                      </Td>
                      <Td className="font-mono text-[11px] font-medium text-cnps-ink whitespace-nowrap">
                        <span className="text-cnps-muted mr-1.5">{log.method}</span>
                        <span>{log.path}</span>
                      </Td>
                      <Td className="text-cnps-secondary max-w-md truncate">{log.message}</Td>
                      <Td className="font-mono text-[11px] text-cnps-muted">
                        {log.ip || '127.0.0.1'}
                      </Td>
                    </Tr>

                    {isExpanded && (
                      <tr className="bg-[#0F172A] text-slate-100">
                        <td colSpan={7} className="p-5 space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <div className="flex items-center gap-2 font-mono text-xs text-slate-300">
                              <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Trace détaillée · {log.id}</span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                copyToClipboard(log.stack || log.message, log.id);
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded-md text-[11px] font-medium text-slate-200 transition cursor-pointer"
                            >
                              {copiedId === log.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  <span className="text-emerald-400">Copié</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copier la trace</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="space-y-3 font-mono text-[11px]">
                            <div>
                              <span className="text-slate-400 text-[10px] uppercase tracking-wider font-sans block mb-1">
                                Message complet
                              </span>
                              <div className="p-3 bg-slate-950/70 rounded-lg text-rose-300 border border-slate-800">
                                {log.message}
                              </div>
                            </div>

                            {log.stack && (
                              <div>
                                <span className="text-slate-400 text-[10px] uppercase tracking-wider font-sans block mb-1">
                                  Stack trace
                                </span>
                                <pre className="p-3 bg-slate-950/70 rounded-lg text-slate-300 overflow-x-auto whitespace-pre-wrap max-h-60 border border-slate-800 leading-relaxed">
                                  {log.stack}
                                </pre>
                              </div>
                            )}

                            {log.context && (
                              <div>
                                <span className="text-slate-400 text-[10px] uppercase tracking-wider font-sans block mb-1">
                                  Contexte requête (sanitisé)
                                </span>
                                <pre className="p-3 bg-slate-950/70 rounded-lg text-emerald-300 overflow-x-auto border border-slate-800">
                                  {JSON.stringify(log.context, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}

              {logs.length === 0 && !loading && (
                <TableEmpty
                  colSpan={7}
                  icon={<Check className="w-5 h-5 text-cnps-green" />}
                  title="Aucune erreur système enregistrée"
                  description="La plateforme fonctionne de manière nominale."
                />
              )}
            </Tbody>
          </Table>
        </TableScroll>

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[15, 25, 50, 100]}
        />
      </TableContainer>
    </div>
  );
};
