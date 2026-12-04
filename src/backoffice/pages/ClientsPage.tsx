import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import {
  Users,
  Search,
  Upload,
  FileSpreadsheet,
  RefreshCw,
  Eye,
  FileText,
  Send,
  Download,
} from 'lucide-react';
import { Pagination } from '../components/Pagination';
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  Modal,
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

export const ClientsPage: React.FC = () => {
  const [clients, setClients] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [downloadingTemplate, setDownloadingTemplate] = useState<string | null>(null);
  const navigate = useNavigate();

  // Import Modal
  const [importModal, setImportModal] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState<any>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Client Detail Modal
  const [selectedClient, setSelectedClient] = useState<any>(null);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const res = await api.get(
        `/clients?search=${encodeURIComponent(search)}&page=${page}&limit=${pageSize}`
      );
      setClients(res.data.items || []);
      setTotal(res.data.total || 0);
      setTotalPages(res.data.totalPages || Math.ceil((res.data.total || 0) / pageSize) || 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [page, pageSize, search]);

  const downloadTemplate = async (format: 'xlsx' | 'csv') => {
    try {
      setDownloadingTemplate(format);
      const res = await api.get(`/clients/template?format=${format}`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], {
        type:
          format === 'csv'
            ? 'text/csv;charset=utf-8;'
            : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `modele_import_assures_cnam.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(`Erreur lors du téléchargement du modèle : ${err.response?.data?.message || err.message}`);
    } finally {
      setDownloadingTemplate(null);
    }
  };

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setImporting(true);
    setImportError(null);
    setImportReport(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/clients/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImportReport(res.data);
      fetchClients();
    } catch (err: any) {
      setImportError(err.response?.data?.message || "Erreur lors de l'import du fichier.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assurés & échéances"
        description="Référentiel des assurés CMU, numéros de téléphone chiffrés et intégration de fichiers SI CNAM."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={() => setImportModal(true)}
            leftIcon={<Upload className="w-3.5 h-3.5" />}
          >
            Importer un fichier SI
          </Button>
        }
      />

      {/* Search bar */}
      <Card variant="default" padding="sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 max-w-md">
            <Input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Rechercher par numéro CMU ou nom de l'assuré..."
              leftIcon={<Search className="w-3.5 h-3.5" />}
            />
          </div>
          <div className="text-xs text-cnps-muted tabular-nums">
            <strong className="font-semibold text-cnps-ink">{total.toLocaleString('fr-FR')}</strong>{' '}
            assuré{total > 1 ? 's' : ''} enregistré{total > 1 ? 's' : ''}
          </div>
        </div>
      </Card>

      {/* Clients Table */}
      <TableContainer>
        <TableScroll>
          <Table>
            <Thead>
              <tr>
                <Th>N° CMU</Th>
                <Th>Nom & prénoms</Th>
                <Th>Téléphone</Th>
                <Th>Régime</Th>
                <Th>Échéances</Th>
                <Th>Immatriculation</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </Thead>
            <Tbody>
              {clients.map((c) => (
                <Tr key={c.id}>
                  <Td className="font-mono text-[11px] font-medium text-cnps-ink">{c.cnpsNumber}</Td>
                  <Td className="font-medium text-cnps-ink">{c.fullName}</Td>
                  <Td className="font-mono text-[11px] text-cnps-muted">{c.phoneMasked}</Td>
                  <Td>
                    <Badge variant="brand">{c.regime}</Badge>
                  </Td>
                  <Td className="text-cnps-secondary tabular-nums">
                    {c.echeancesCount} cotisation{c.echeancesCount > 1 ? 's' : ''}
                  </Td>
                  <Td className="text-cnps-muted tabular-nums">
                    {new Date(c.createdAt).toLocaleDateString('fr-FR')}
                  </Td>
                  <Td className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant="subtle"
                        size="xs"
                        onClick={() => navigate('/send', { state: { client: c } })}
                        leftIcon={<Send className="w-3 h-3" />}
                        title="Envoyer un SMS unitaire"
                      >
                        SMS
                      </Button>
                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={() => setSelectedClient(c)}
                        title="Consulter le dossier"
                        className="px-2"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </Td>
                </Tr>
              ))}
              {clients.length === 0 && !loading && (
                <TableEmpty
                  colSpan={7}
                  icon={<Users className="w-5 h-5" />}
                  title="Aucun cotisant trouvé"
                  description="Essayez de modifier votre critère de recherche ou importez un fichier SI."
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

      {/* Import Modal */}
      <Modal
        open={importModal}
        onClose={() => setImportModal(false)}
        title="Importer le fichier des assurés"
        description="Intégration par lots depuis un export CSV ou Excel du SI CNAM."
        icon={<FileSpreadsheet className="w-4 h-4" />}
        maxWidth="lg"
      >
        <div className="space-y-4">
          {importError && (
            <Alert variant="error" onDismiss={() => setImportError(null)}>
              {importError}
            </Alert>
          )}

          {importReport ? (
            <div className="space-y-4">
              <div className="p-4 bg-cnps-surface-subtle rounded-xl border border-cnps-border-light text-xs space-y-2 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-cnps-muted">Fichier traité</span>
                  <span className="font-semibold text-cnps-ink">{importReport.fileName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-cnps-muted">Lignes analysées</span>
                  <span className="font-medium text-cnps-ink">{importReport.rowsTotal}</span>
                </div>
                <div className="flex justify-between text-cnps-green font-medium">
                  <span>Lignes intégrées</span>
                  <span>{importReport.rowsOk}</span>
                </div>
                <div className="flex justify-between text-rose-600 font-medium">
                  <span>Lignes rejetées</span>
                  <span>{importReport.rowsError}</span>
                </div>
              </div>

              {importReport.errors && importReport.errors.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-medium text-cnps-ink block">
                    Détail des rejets ligne par ligne
                  </span>
                  <div className="max-h-48 overflow-y-auto space-y-1.5 p-2.5 bg-rose-50/50 rounded-xl border border-rose-100 text-[11px]">
                    {importReport.errors.map((err: any, idx: number) => (
                      <div key={idx} className="p-2 bg-white rounded-lg border border-rose-200/70 text-rose-800">
                        <strong className="font-semibold">Ligne {err.line} :</strong> {err.error}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button
                variant="primary"
                size="md"
                fullWidth
                onClick={() => {
                  setImportReport(null);
                  setImportModal(false);
                }}
              >
                Terminer
              </Button>
            </div>
          ) : (
            <form onSubmit={handleFileUpload} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-cnps-surface-subtle border border-cnps-border-light space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-cnps-ink flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5 text-cnps-blue" />
                    Modèles officiels prêts à remplir
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => downloadTemplate('xlsx')}
                    loading={downloadingTemplate === 'xlsx'}
                    leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-cnps-green" />}
                  >
                    Excel (.xlsx)
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => downloadTemplate('csv')}
                    loading={downloadingTemplate === 'csv'}
                    leftIcon={<FileText className="w-3.5 h-3.5 text-cnps-blue" />}
                  >
                    CSV (.csv)
                  </Button>
                </div>
              </div>

              <div className="border border-dashed border-cnps-border-strong rounded-xl p-6 text-center hover:border-cnps-blue transition-colors bg-cnps-surface-subtle/40">
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-cnps-secondary file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-cnps-blue-soft file:text-cnps-blue hover:file:bg-cnps-blue-soft/80 cursor-pointer"
                  required
                />
                <p className="text-[11px] text-cnps-muted mt-3 leading-relaxed">
                  Formats acceptés : <strong className="text-cnps-ink">.xlsx, .xls, .csv</strong>
                  <br />
                  Colonnes : <span className="font-mono text-[10px]">cnps_number, nom, telephone, periode, montant, echeance</span>
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" size="md" onClick={() => setImportModal(false)}>
                  Annuler
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={!file}
                  loading={importing}
                  leftIcon={<Upload className="w-3.5 h-3.5" />}
                >
                  Démarrer l'import
                </Button>
              </div>
            </form>
          )}
        </div>
      </Modal>

      {/* Client Detail Modal */}
      <Modal
        open={Boolean(selectedClient)}
        onClose={() => setSelectedClient(null)}
        title={selectedClient?.fullName}
        description="Dossier assuré et historique des cotisations CMU."
        maxWidth="md"
        footer={
          <>
            <Button variant="secondary" size="md" onClick={() => setSelectedClient(null)}>
              Fermer
            </Button>
            <Button
              variant="primary"
              size="md"
              leftIcon={<Send className="w-3.5 h-3.5" />}
              onClick={() => {
                const client = selectedClient;
                setSelectedClient(null);
                navigate('/send', { state: { client } });
              }}
            >
              Envoyer un SMS
            </Button>
          </>
        }
      >
        {selectedClient && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-cnps-surface-subtle border border-cnps-border-light text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-cnps-muted">Numéro CMU</span>
                <span className="font-mono font-semibold text-cnps-ink">{selectedClient.cnpsNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-cnps-muted">Téléphone mobile</span>
                <span className="font-mono text-cnps-ink">{selectedClient.phoneMasked}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-cnps-muted">Régime</span>
                <Badge variant="brand">{selectedClient.regime}</Badge>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-cnps-ink">Échéances CMU</h4>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {selectedClient.echeances?.map((ech: any) => (
                  <div
                    key={ech.id}
                    className="p-3 bg-white border border-cnps-border-light rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-medium text-cnps-ink">{ech.period}</div>
                      <div className="text-[11px] text-cnps-muted mt-0.5 tabular-nums">
                        Échéance : {new Date(ech.dueDate).toLocaleDateString('fr-FR')}
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="font-semibold text-cnps-ink tabular-nums">
                        {ech.amount.toLocaleString('fr-FR')} FCFA
                      </div>
                      <Badge variant={ech.paidAt ? 'success' : 'warning'} dot>
                        {ech.paidAt ? 'Réglée' : 'En attente'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
