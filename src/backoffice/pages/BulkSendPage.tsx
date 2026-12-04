import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Layers, Send, RefreshCw } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  FormField,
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
  Tabs,
  cn,
} from '../../design-system';

export const BulkSendPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'echeances' | 'direct'>('echeances');

  const [echeances, setEcheances] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [echRes, tplRes] = await Promise.all([
        api.get('/echeances?status=UNPAID&limit=50'),
        api.get('/templates'),
      ]);
      setEcheances(echRes.data.items || []);
      setTemplates(tplRes.data || []);
      if (tplRes.data.length > 0) {
        setSelectedTemplate(tplRes.data[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const toggleSelectAll = () => {
    if (selectedIds.length === echeances.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(echeances.map((e) => e.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const getBasePaymentUrl = () => {
    if (typeof window === 'undefined') return 'https://preprod.ngser.com/cnam-push-frontend/pay';
    const origin = window.location.origin;
    const isSubpath = window.location.pathname.startsWith('/cnam-push-frontend');
    return isSubpath ? `${origin}/cnam-push-frontend/pay` : `${origin}/pay`;
  };

  const handleBulkSend = async () => {
    if (selectedIds.length === 0 || !selectedTemplate) return;

    setSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const res = await api.post('/sms/bulk', {
        echeanceIds: selectedIds,
        templateId: selectedTemplate,
        basePaymentUrl: getBasePaymentUrl(),
      });
      setResult(res.data);
      setSelectedIds([]);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi groupé.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Envoi groupé & campagnes"
        description="Diffusion par lots de SMS de relance CMU avec génération automatique d'un lien de paiement cryptographique par assuré."
        actions={
          <Button
            variant="secondary"
            size="md"
            onClick={fetchData}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Actualiser
          </Button>
        }
      />

      <Tabs
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as 'echeances' | 'direct')}
        items={[
          {
            id: 'echeances',
            label: 'Campagnes par échéances',
            icon: <Layers className="w-3.5 h-3.5" />,
            count: echeances.length,
          },
        ]}
      />

      {activeTab === 'echeances' && (
        <div className="space-y-5">
          {result && (
            <Alert
              variant="success"
              title="Campagne placée en file d'attente Redis"
              onDismiss={() => setResult(null)}
            >
              Total ciblés : <strong className="tabular-nums">{result.totalRequested}</strong> · Mis en file :{' '}
              <strong className="tabular-nums">{result.totalQueued}</strong>
            </Alert>
          )}

          {error && (
            <Alert variant="error" onDismiss={() => setError(null)}>
              {error}
            </Alert>
          )}

          {/* Campaign Configuration Bar */}
          <Card variant="default" padding="md">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-5">
                <FormField label="Modèle de relance avec lien personnalisé">
                  <Select
                    value={selectedTemplate}
                    onChange={(e) => setSelectedTemplate(e.target.value)}
                  >
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <div className="md:col-span-4">
                <div className="px-3.5 py-2 rounded-lg bg-cnps-surface-subtle border border-cnps-border-light flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-medium uppercase tracking-wider text-cnps-muted">
                      Sélection active
                    </div>
                    <div className="text-xs font-semibold text-cnps-ink tabular-nums mt-0.5">
                      {selectedIds.length} cotisation{selectedIds.length > 1 ? 's' : ''}
                    </div>
                  </div>
                  <Badge variant={selectedIds.length > 0 ? 'brand' : 'neutral'}>
                    Lien 128-bit
                  </Badge>
                </div>
              </div>

              <div className="md:col-span-3">
                <Button
                  variant="primary"
                  size="md"
                  fullWidth
                  onClick={handleBulkSend}
                  disabled={selectedIds.length === 0}
                  loading={submitting}
                  leftIcon={<Send className="w-3.5 h-3.5" />}
                >
                  Lancer la vague ({selectedIds.length})
                </Button>
              </div>
            </div>
          </Card>

          {/* Selectable Table */}
          <TableContainer>
            <div className="px-4 py-3 border-b border-cnps-border-light flex items-center justify-between">
              <span className="text-xs font-semibold text-cnps-ink">
                Cotisations CMU impayées éligibles
              </span>
              <button
                type="button"
                onClick={toggleSelectAll}
                className="text-xs text-cnps-blue hover:text-cnps-blue-dark font-medium transition cursor-pointer"
              >
                {selectedIds.length === echeances.length && echeances.length > 0
                  ? 'Tout désélectionner'
                  : 'Tout sélectionner'}
              </button>
            </div>

            <TableScroll>
              <Table>
                <Thead>
                  <tr>
                    <Th className="w-10 text-center">
                      <input
                        type="checkbox"
                        checked={echeances.length > 0 && selectedIds.length === echeances.length}
                        onChange={toggleSelectAll}
                        className="rounded border-cnps-border-strong text-cnps-blue focus:ring-cnps-blue/30 cursor-pointer"
                      />
                    </Th>
                    <Th>Assuré(e)</Th>
                    <Th>N° CMU</Th>
                    <Th>Téléphone</Th>
                    <Th>Période</Th>
                    <Th className="text-right">Montant</Th>
                    <Th className="text-right">Échéance</Th>
                  </tr>
                </Thead>
                <Tbody>
                  {echeances.map((ech) => {
                    const isSelected = selectedIds.includes(ech.id);
                    return (
                      <Tr
                        key={ech.id}
                        onClick={() => toggleSelect(ech.id)}
                        className={cn(
                          'cursor-pointer',
                          isSelected && 'bg-cnps-blue/[0.04] hover:bg-cnps-blue/[0.06]'
                        )}
                      >
                        <Td className="text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(ech.id)}
                            className="rounded border-cnps-border-strong text-cnps-blue focus:ring-cnps-blue/30 cursor-pointer"
                          />
                        </Td>
                        <Td className="font-medium text-cnps-ink">{ech.fullName}</Td>
                        <Td className="font-mono text-[11px] text-cnps-secondary">{ech.cnpsNumber}</Td>
                        <Td className="font-mono text-[11px] text-cnps-muted">{ech.phoneMasked}</Td>
                        <Td className="text-cnps-secondary">{ech.period}</Td>
                        <Td className="text-right font-semibold text-cnps-ink tabular-nums">
                          {ech.amount.toLocaleString('fr-FR')} FCFA
                        </Td>
                        <Td className="text-right text-cnps-muted tabular-nums">
                          {new Date(ech.dueDate).toLocaleDateString('fr-FR')}
                        </Td>
                      </Tr>
                    );
                  })}
                  {echeances.length === 0 && !loading && (
                    <TableEmpty
                      colSpan={7}
                      icon={<Layers className="w-5 h-5" />}
                      title="Aucune cotisation impayée"
                      description="Toutes les échéances enregistrées ont déjà été soldées."
                    />
                  )}
                </Tbody>
              </Table>
            </TableScroll>
          </TableContainer>
        </div>
      )}
    </div>
  );
};
