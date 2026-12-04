import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  History,
  Search,
  RotateCcw,
  Download,
  Eye,
  RefreshCw,
  CreditCard,
} from 'lucide-react';
import { Pagination } from '../components/Pagination';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  PageHeader,
  Select,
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

export const HistoryPage: React.FC = () => {
  const [messages, setMessages] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [originFilter, setOriginFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedMessage, setSelectedMessage] = useState<any>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      let url = `/sms?page=${page}&limit=${pageSize}`;
      if (statusFilter) url += `&status=${statusFilter}`;
      if (originFilter) url += `&origin=${originFilter}`;
      if (paymentStatusFilter) url += `&paymentStatus=${paymentStatusFilter}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;

      const res = await api.get(url);
      setMessages(res.data.items || []);
      setTotal(res.data.total || 0);
      setTotalPages(res.data.totalPages || Math.ceil((res.data.total || 0) / pageSize) || 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [page, pageSize, statusFilter, originFilter, paymentStatusFilter, search]);

  const handleRetry = async (id: string) => {
    setRetryingId(id);
    try {
      await api.post(`/sms/${id}/retry`);
      fetchHistory();
    } catch (err: any) {
      alert(`Échec de relance : ${err.response?.data?.message || err.message}`);
    } finally {
      setRetryingId(null);
    }
  };

  const renderDlrBadge = (status: string) => {
    if (status === 'DELIVERED' || status === 'SENT') {
      return (
        <Badge variant="success" dot>
          {status}
        </Badge>
      );
    }
    if (status === 'FAILED' || status === 'UNDELIVERED') {
      return (
        <Badge variant="danger" dot>
          {status}
        </Badge>
      );
    }
    return (
      <Badge variant="warning" dot>
        {status}
      </Badge>
    );
  };

  const renderPaymentBadge = (payment?: any) => {
    const status = payment?.status || 'NONE';
    if (status === 'PAID') {
      return (
        <div className="flex flex-col gap-0.5">
          <Badge variant="success" dot className="w-fit">
            Payé
          </Badge>
          {payment?.amount && (
            <span className="text-[11px] text-cnps-green font-medium tabular-nums">
              {payment.amount.toLocaleString('fr-FR')} FCFA
              {payment.method ? ` · ${payment.method}` : ''}
            </span>
          )}
        </div>
      );
    }
    if (status === 'PENDING') {
      return (
        <div className="flex flex-col gap-0.5">
          <Badge variant="brand" dot className="w-fit">
            En attente
          </Badge>
          {payment?.amount && (
            <span className="text-[11px] text-cnps-muted tabular-nums">
              {payment.amount.toLocaleString('fr-FR')} FCFA
            </span>
          )}
        </div>
      );
    }
    if (status === 'FAILED') {
      return (
        <Badge variant="danger" dot className="w-fit">
          Échoué
        </Badge>
      );
    }
    if (status === 'EXPIRED') {
      return <Badge variant="neutral" className="w-fit">Expiré</Badge>;
    }
    if (status === 'LOCKED') {
      return (
        <Badge variant="warning" dot className="w-fit">
          Bloqué
        </Badge>
      );
    }
    return <Badge variant="neutral" className="w-fit">Sans lien</Badge>;
  };

  const exportCsv = () => {
    const headers = [
      'ID',
      'Origine',
      'Destinataire',
      'Message',
      'Statut DLR',
      'Statut Paiement',
      'Montant Cotisation',
      'Date Règlement',
      'Mode Paiement',
      'Date Création',
      'ID Passerelle',
    ];
    const rows = messages.map((m) => [
      m.id,
      m.origin,
      m.recipientMask,
      `"${m.body.replace(/"/g, '""')}"`,
      m.status,
      m.payment?.status || 'N/A',
      m.payment?.amount || '',
      m.payment?.paidAt || '',
      m.payment?.method || '',
      m.createdAt,
      m.providerMsgId || '',
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `historique_sms_cnam_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Historique des SMS"
        description="Traçabilité complète des envois, accusés de réception opérateurs (DLR) et suivi des règlements associés."
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={fetchHistory}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Actualiser
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={exportCsv}
              disabled={messages.length === 0}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Exporter CSV
            </Button>
          </>
        }
      />

      {/* Filter Bar */}
      <Card variant="default" padding="sm">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="flex-1 min-w-[200px]">
              <Input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Rechercher par numéro masqué (+225...)"
                leftIcon={<Search className="w-3.5 h-3.5" />}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Tous statuts DLR</option>
                <option value="SENT">SENT (Envoyé)</option>
                <option value="DELIVERED">DELIVERED (Reçu)</option>
                <option value="FAILED">FAILED (Échec)</option>
                <option value="QUEUED">QUEUED (En file)</option>
              </Select>

              <Select
                value={originFilter}
                onChange={(e) => {
                  setOriginFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Toutes origines</option>
                <option value="MANUAL">MANUAL (Unitaire)</option>
                <option value="BULK">BULK (Campagne)</option>
                <option value="SCHEDULED_J7">SCHEDULED_J7</option>
                <option value="PAYMENT_CONFIRMATION">CONFIRMATION</option>
                <option value="OTP">OTP</option>
              </Select>

              <Select
                value={paymentStatusFilter}
                onChange={(e) => {
                  setPaymentStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Tous statuts paiement</option>
                <option value="PAID">Payé</option>
                <option value="PENDING">En attente</option>
                <option value="FAILED">Échec paiement</option>
                <option value="EXPIRED">Lien expiré</option>
                <option value="NONE">Sans lien</option>
              </Select>
            </div>
          </div>

          <div className="text-xs text-cnps-muted tabular-nums shrink-0">
            <strong className="font-semibold text-cnps-ink">{total.toLocaleString('fr-FR')}</strong>{' '}
            message{total > 1 ? 's' : ''}
          </div>
        </div>
      </Card>

      {/* History Table */}
      <TableContainer>
        <TableScroll>
          <Table>
            <Thead>
              <tr>
                <Th>Destinataire</Th>
                <Th>Origine</Th>
                <Th>Message</Th>
                <Th>Statut DLR</Th>
                <Th>Paiement</Th>
                <Th>Horodatage</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </Thead>
            <Tbody>
              {messages.map((m) => (
                <Tr key={m.id}>
                  <Td className="font-mono text-[11px] font-medium text-cnps-ink whitespace-nowrap">
                    {m.recipientMask}
                  </Td>
                  <Td>
                    <Badge variant="neutral" className="text-[10px]">
                      {m.origin}
                    </Badge>
                  </Td>
                  <Td className="text-cnps-secondary max-w-xs truncate">{m.body}</Td>
                  <Td>{renderDlrBadge(m.status)}</Td>
                  <Td>{renderPaymentBadge(m.payment)}</Td>
                  <Td className="text-cnps-muted whitespace-nowrap tabular-nums">
                    {new Date(m.createdAt).toLocaleString('fr-FR')}
                  </Td>
                  <Td className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={() => setSelectedMessage(m)}
                        title="Détails & traçabilité paiement"
                        className="px-2"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      {m.status === 'FAILED' && (
                        <Button
                          variant="danger-subtle"
                          size="xs"
                          onClick={() => handleRetry(m.id)}
                          loading={retryingId === m.id}
                          title="Relancer le SMS"
                          className="px-2"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </Td>
                </Tr>
              ))}
              {messages.length === 0 && !loading && (
                <TableEmpty
                  colSpan={7}
                  icon={<History className="w-5 h-5" />}
                  title="Aucun SMS trouvé"
                  description="Aucun message ne correspond aux filtres sélectionnés."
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
        />
      </TableContainer>

      {/* Detail Modal */}
      <Modal
        open={Boolean(selectedMessage)}
        onClose={() => setSelectedMessage(null)}
        title="Détail & traçabilité de l'envoi"
        description="Acheminement SMS opérateur et chronologie des tentatives de règlement."
        maxWidth="lg"
        footer={
          <Button variant="secondary" size="md" onClick={() => setSelectedMessage(null)}>
            Fermer
          </Button>
        }
      >
        {selectedMessage && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-cnps-surface-subtle border border-cnps-border-light text-xs space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-cnps-muted">Destinataire</span>
                <span className="font-mono font-semibold text-cnps-ink">
                  {selectedMessage.recipientMask}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-cnps-muted">Origine</span>
                <Badge variant="neutral">{selectedMessage.origin}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-cnps-muted">ID Passerelle SMS</span>
                <span className="font-mono text-cnps-blue">
                  {selectedMessage.providerMsgId || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-cnps-muted">Statut DLR</span>
                {renderDlrBadge(selectedMessage.status)}
              </div>
              <div className="pt-2 border-t border-cnps-border-light">
                <span className="text-[11px] text-cnps-muted block mb-1.5">
                  Message expédié
                </span>
                <p className="p-3 bg-white rounded-lg border border-cnps-border text-cnps-ink text-[11px] leading-relaxed break-words font-mono">
                  {selectedMessage.body}
                </p>
              </div>
            </div>

            {selectedMessage.payment && selectedMessage.payment.hasLink && (
              <div className="p-4 rounded-xl bg-cnps-surface-subtle border border-cnps-border-light space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-cnps-border-light">
                  <span className="text-xs font-semibold text-cnps-ink flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-cnps-blue" />
                    Suivi du paiement
                  </span>
                  {renderPaymentBadge(selectedMessage.payment)}
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[11px] text-cnps-muted block">Montant cotisation</span>
                    <span className="font-semibold text-cnps-ink tabular-nums">
                      {selectedMessage.payment.amount
                        ? `${selectedMessage.payment.amount.toLocaleString('fr-FR')} FCFA`
                        : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-cnps-muted block">Période</span>
                    <span className="font-medium text-cnps-ink">
                      {selectedMessage.payment.period || 'Cotisation CMU'}
                    </span>
                  </div>
                </div>

                {selectedMessage.payment.status === 'PAID' && (
                  <div className="p-3 bg-emerald-50/80 rounded-lg border border-emerald-200/80 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-emerald-800">Date de règlement</span>
                      <span className="font-semibold text-emerald-950 tabular-nums">
                        {selectedMessage.payment.paidAt
                          ? new Date(selectedMessage.payment.paidAt).toLocaleString('fr-FR')
                          : 'Confirmé'}
                      </span>
                    </div>
                    {selectedMessage.payment.method && (
                      <div className="flex justify-between">
                        <span className="text-emerald-800">Moyen</span>
                        <span className="font-semibold text-emerald-950 uppercase">
                          {selectedMessage.payment.method}
                        </span>
                      </div>
                    )}
                    {selectedMessage.payment.transactionId && (
                      <div className="flex justify-between">
                        <span className="text-emerald-800">Transaction</span>
                        <span className="font-mono text-emerald-950">
                          {selectedMessage.payment.transactionId}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <span className="text-[11px] font-medium text-cnps-ink block">
                    Tentatives sur ce lien ({selectedMessage.payment.attemptsCount || 0})
                  </span>

                  {selectedMessage.payment.history && selectedMessage.payment.history.length > 0 ? (
                    <div className="space-y-1.5">
                      {selectedMessage.payment.history.map((att: any, idx: number) => (
                        <div
                          key={att.id || idx}
                          className="p-2.5 bg-white rounded-lg border border-cnps-border-light flex items-center justify-between text-[11px]"
                        >
                          <div>
                            <div className="font-medium text-cnps-ink flex items-center gap-1.5 tabular-nums">
                              <Badge variant="neutral" className="text-[10px]">
                                {att.method || 'GATEWAY'}
                              </Badge>
                              <span>{att.amount?.toLocaleString('fr-FR')} FCFA</span>
                            </div>
                            <div className="text-[10px] text-cnps-muted font-mono mt-0.5">
                              {att.orderId}
                              {att.transactionId ? ` · ${att.transactionId}` : ''}
                            </div>
                          </div>
                          <div className="text-right space-y-0.5">
                            <Badge
                              variant={
                                att.status === 'SUCCESS'
                                  ? 'success'
                                  : att.status === 'FAILED'
                                  ? 'danger'
                                  : 'warning'
                              }
                            >
                              {att.status}
                            </Badge>
                            <div className="text-[10px] text-cnps-muted tabular-nums">
                              {new Date(att.createdAt).toLocaleTimeString('fr-FR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-cnps-muted p-2.5 bg-white rounded-lg border border-cnps-border-light">
                      Aucune tentative de règlement initiée sur la passerelle.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
