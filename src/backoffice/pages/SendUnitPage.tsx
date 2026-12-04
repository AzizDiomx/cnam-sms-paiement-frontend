import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../../services/api';
import cnamLogo from '@/assets/cnam-logo.png';
import {
  Send,
  RefreshCw,
  User,
  Lock,
  UserCheck,
  Check,
  Phone,
  Search,
  Users,
  X,
  ChevronDown,
  Calendar,
  UserPlus,
  AlertTriangle,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  FormField,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
  cn,
} from '../../design-system';

export const SendUnitPage: React.FC = () => {
  const location = useLocation();

  const [clientList, setClientList] = useState<any[]>([]);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<any | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedEcheanceId, setSelectedEcheanceId] = useState<string | null>(null);
  const [loadingClients, setLoadingClients] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [phone, setPhone] = useState('+2250708091011');
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [messageText, setMessageText] = useState(
    'CNAM: {nom}, régularisez votre cotisation CMU. Lien sécurisé: {lien}'
  );
  const [includePaymentLink, setIncludePaymentLink] = useState(true);

  const [phoneCheckStatus, setPhoneCheckStatus] = useState<'idle' | 'checking' | 'exists' | 'new'>('idle');
  const [existingClientFound, setExistingClientFound] = useState<any | null>(null);

  const [varNom, setVarNom] = useState('KOUAME Jean-Marc');
  const [varMontant, setVarMontant] = useState('1');
  const [varPeriode, setVarPeriode] = useState('Octobre 2026');
  const [varAnneeNaissance, setVarAnneeNaissance] = useState('1982');
  const [varCnpsNumber, setVarCnpsNumber] = useState('');
  const [varRegime, setVarRegime] = useState('CMU');

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [previewTab, setPreviewTab] = useState<'sms' | 'verif' | 'card' | 'montant' | 'operator' | 'recu'>('sms');

  const [calc, setCalc] = useState<any>({
    charCount: 0,
    encoding: 'GSM-7',
    charsPerSegment: 160,
    remainingInCurrentSegment: 160,
    hasUnicodeChars: false,
  });

  const [confirmModal, setConfirmModal] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchClients = async (searchQuery = '') => {
    setLoadingClients(true);
    try {
      const res = await api.get(`/clients?search=${encodeURIComponent(searchQuery)}&limit=25`);
      setClientList(res.data.items || []);
    } catch (err) {
      console.error('Erreur chargement clients:', err);
    } finally {
      setLoadingClients(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClients(clientSearch);
    }, 250);
    return () => clearTimeout(timer);
  }, [clientSearch]);

  useEffect(() => {
    const cleanPhone = phone.replace(/\s+/g, '');
    if (cleanPhone.length < 8) {
      setPhoneCheckStatus('idle');
      setExistingClientFound(null);
      return;
    }

    setPhoneCheckStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/clients/check-phone/${encodeURIComponent(cleanPhone)}`);
        if (res.data.exists && res.data.client) {
          setPhoneCheckStatus('exists');
          setExistingClientFound(res.data.client);
        } else {
          setPhoneCheckStatus('new');
          setExistingClientFound(null);
        }
      } catch {
        setPhoneCheckStatus('idle');
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [phone]);

  useEffect(() => {
    if (location.state && (location.state as any).client) {
      selectClient((location.state as any).client);
    }
  }, [location.state]);

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const res = await api.get('/templates');
        setTemplates(res.data);
        if (res.data.length > 0) {
          const tpl =
            res.data.find((t: any) => t.name === 'tpl_cmu_j7') ||
            res.data.find((t: any) => t.name === 'tpl_rsti_j7') ||
            res.data[0];
          setSelectedTemplate(tpl.id);
          setMessageText(tpl.body);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchTemplates();
  }, []);

  const selectClient = (client: any) => {
    setSelectedClient(client);
    setSelectedClientId(client.id);

    if (client.phoneRaw) setPhone(client.phoneRaw);
    else if (client.phoneMasked) setPhone(client.phoneMasked);

    if (client.fullName) setVarNom(client.fullName);
    if (client.birthYear) setVarAnneeNaissance(String(client.birthYear));
    if (client.cnpsNumber) setVarCnpsNumber(client.cnpsNumber);
    if (client.regime) setVarRegime(client.regime);

    const unpaid = client.echeances?.find((e: any) => !e.paidAt);
    if (unpaid) {
      setSelectedEcheanceId(unpaid.id);
      if (unpaid.amount) setVarMontant(String(unpaid.amount));
      if (unpaid.period) setVarPeriode(unpaid.period);
    } else if (client.echeances && client.echeances.length > 0) {
      const latest = client.echeances[0];
      setSelectedEcheanceId(latest.id);
      if (latest.amount) setVarMontant(String(latest.amount));
      if (latest.period) setVarPeriode(latest.period);
    } else {
      setSelectedEcheanceId(null);
      setVarMontant('1');
    }

    setFormErrors({});
    setIsDropdownOpen(false);
  };

  const clearSelectedClient = () => {
    setSelectedClient(null);
    setSelectedClientId(null);
    setSelectedEcheanceId(null);
    setVarCnpsNumber('');
  };

  const getBasePaymentUrl = () => {
    if (typeof window === 'undefined') return 'https://preprod.ngser.com/cnam-push-frontend/pay';
    const origin = window.location.origin;
    const isSubpath = window.location.pathname.startsWith('/cnam-push-frontend');
    return isSubpath ? `${origin}/cnam-push-frontend/pay` : `${origin}/pay`;
  };

  useEffect(() => {
    let finalBody = messageText;
    finalBody = finalBody.replace(/\{nom\}/g, varNom);
    finalBody = finalBody.replace(/\{montant\}/g, varMontant);
    finalBody = finalBody.replace(/\{periode\}/g, varPeriode);
    const previewUrl = `${getBasePaymentUrl()}/8K2Q`;
    if (includePaymentLink && !finalBody.includes('{lien}')) {
      finalBody += ` ${previewUrl}`;
    } else if (finalBody.includes('{lien}')) {
      finalBody = finalBody.replace(/\{lien\}/g, previewUrl);
    }

    const calcSegments = async () => {
      try {
        const res = await api.post('/sms/calculate', { text: finalBody });
        setCalc(res.data);
      } catch {
        // Fallback local
      }
    };

    calcSegments();
  }, [messageText, varNom, varMontant, varPeriode, includePaymentLink]);

  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const tplId = e.target.value;
    setSelectedTemplate(tplId);
    const found = templates.find((t) => t.id === tplId);
    if (found) setMessageText(found.body);
  };

  const computeFinalPreview = () => {
    let final = messageText;
    final = final.replace(/\{nom\}/g, varNom);
    final = final.replace(/\{montant\}/g, varMontant);
    final = final.replace(/\{periode\}/g, varPeriode);
    const previewUrl = `${getBasePaymentUrl()}/8K2Q`;
    if (includePaymentLink && !final.includes('{lien}')) {
      final += ` ${previewUrl}`;
    } else if (final.includes('{lien}')) {
      final = final.replace(/\{lien\}/g, previewUrl);
    }
    return final;
  };

  const validateBusinessRules = () => {
    const errors: Record<string, string> = {};

    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      errors.phone = 'Numéro mobile requis (au moins 10 chiffres, format +225).';
    }
    if (!varNom || varNom.trim().length < 2) {
      errors.nom = 'Le nom et les prénoms sont obligatoires (min. 2 caractères).';
    }
    const birthNum = parseInt(varAnneeNaissance, 10);
    const currentYear = new Date().getFullYear();
    if (!varAnneeNaissance || isNaN(birthNum) || birthNum < 1920 || birthNum > currentYear - 15) {
      errors.anneeNaissance = `Année valide à 4 chiffres requise (1920–${currentYear - 15}).`;
    }
    const amt = Number(varMontant);
    if (!varMontant || isNaN(amt) || amt <= 0) {
      errors.montant = 'Le montant doit être supérieur à 0 FCFA.';
    }
    if (!varPeriode || varPeriode.trim() === '') {
      errors.periode = 'La période est obligatoire (ex: Octobre 2026).';
    }
    if (!messageText || messageText.trim() === '') {
      errors.message = 'Le contenu du message SMS ne peut pas être vide.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleOpenConfirm = () => {
    setError(null);
    if (!validateBusinessRules()) {
      setError("Veuillez corriger les champs en erreur avant de valider l'envoi.");
      return;
    }
    setConfirmModal(true);
  };

  const handleSend = async () => {
    setSending(true);
    setError(null);
    setSendResult(null);

    try {
      const res = await api.post('/sms/send', {
        phone,
        message: messageText,
        clientId: selectedClientId || undefined,
        echeanceId: selectedEcheanceId || undefined,
        basePaymentUrl: getBasePaymentUrl(),
        variables: {
          nom: varNom.trim(),
          montant: varMontant.trim(),
          periode: varPeriode.trim(),
          anneeNaissance: varAnneeNaissance.trim(),
          cnpsNumber: varCnpsNumber.trim(),
          regime: varRegime,
        },
        includePaymentLink,
      });

      setSendResult(res.data);
      setConfirmModal(false);

      if (res.data.isNewClient) {
        fetchClients();
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Erreur lors de l'envoi du SMS.");
      setConfirmModal(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Envoi unitaire de SMS"
        description="Expédition immédiate avec contrôle d'unicité de l'assuré CMU, lien de paiement sécurisé et simulateur du parcours mobile."
      />

      {sendResult && (
        <Alert
          variant="success"
          title="SMS expédié avec succès"
          onDismiss={() => setSendResult(null)}
        >
          <div className="space-y-1.5 mt-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={sendResult.isNewClient ? 'success' : 'brand'}>
                {sendResult.isNewClient ? 'Nouvel assuré enregistré' : 'Assuré existant rattaché'}
              </Badge>
              <span>
                Destinataire : <strong className="font-mono">{sendResult.recipientMask}</strong>
              </span>
              {sendResult.cnpsNumber && (
                <span>
                  · N° CMU : <strong className="font-mono">{sendResult.cnpsNumber}</strong>
                </span>
              )}
              {sendResult.providerMsgId && (
                <span>
                  · Réf : <strong className="font-mono">{sendResult.providerMsgId}</strong>
                </span>
              )}
            </div>
            {sendResult.paymentUrl && (
              <div className="break-all">
                Lien généré :{' '}
                <a
                  href={sendResult.paymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono font-semibold text-cnam-blue hover:underline"
                >
                  {sendResult.paymentUrl}
                </a>
              </div>
            )}
          </div>
        </Alert>
      )}

      {error && (
        <Alert variant="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Form (7 cols) */}
        <Card padding="md" className="lg:col-span-7 space-y-5">
          {/* Client selector */}
          <div
            className="p-4 bg-cnam-surface-subtle rounded-xl border border-cnam-border-light space-y-3"
            ref={dropdownRef}
          >
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-cnam-ink flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-cnam-blue" />
                <span>Référentiel des assurés CNAM (CMU)</span>
              </label>
              {selectedClient ? (
                <button
                  type="button"
                  onClick={clearSelectedClient}
                  className="text-[11px] font-medium text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>Nouvel assuré</span>
                </button>
              ) : (
                <span className="text-[11px] text-cnam-muted">Pré-remplit la fiche</span>
              )}
            </div>

            {selectedClient ? (
              <div className="p-3.5 bg-white rounded-xl border border-emerald-200/90 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-cnam-green flex items-center justify-center shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-cnam-ink flex items-center gap-1.5 flex-wrap">
                        <span className="truncate">{selectedClient.fullName}</span>
                        <Badge variant="brand" mono>
                          {selectedClient.cnpsNumber}
                        </Badge>
                        <Badge variant="neutral">{selectedClient.regime}</Badge>
                      </div>
                      <div className="text-[11px] text-cnam-muted mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums">
                        <span className="font-mono">
                          {selectedClient.phoneRaw || selectedClient.phoneMasked}
                        </span>
                        {selectedClient.birthYear && <span>Né(e) en {selectedClient.birthYear}</span>}
                        <span>{selectedClient.echeances?.length || 0} échéance(s)</span>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => setIsDropdownOpen(true)}
                  >
                    Changer
                  </Button>
                </div>

                {selectedClient.echeances && selectedClient.echeances.length > 0 && (
                  <div className="pt-2.5 border-t border-cnam-border-light flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-cnam-blue shrink-0" />
                    <span className="text-[11px] font-medium text-cnam-secondary whitespace-nowrap">
                      Échéance :
                    </span>
                    <Select
                      value={selectedEcheanceId || ''}
                      onChange={(e) => {
                        const echId = e.target.value;
                        setSelectedEcheanceId(echId);
                        const found = selectedClient.echeances?.find((x: any) => x.id === echId);
                        if (found) {
                          setVarMontant(String(found.amount));
                          setVarPeriode(found.period);
                        }
                      }}
                      className="h-8 text-[11px]"
                    >
                      {selectedClient.echeances.map((ech: any) => (
                        <option key={ech.id} value={ech.id}>
                          {ech.period} — {ech.amount.toLocaleString('fr-FR')} FCFA (
                          {ech.paidAt ? 'Payée' : 'En attente'})
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
              </div>
            ) : (
              <div className="relative">
                <div className="relative">
                  <Input
                    type="text"
                    value={clientSearch}
                    onChange={(e) => {
                      setClientSearch(e.target.value);
                      setIsDropdownOpen(true);
                    }}
                    onFocus={() => setIsDropdownOpen(true)}
                    placeholder="Rechercher par nom, n° CMU ou téléphone..."
                    leftIcon={<Search className="w-3.5 h-3.5" />}
                    className="pr-9"
                  />
                  <div className="absolute right-3 top-2.5 text-cnam-subtle">
                    {loadingClients ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-cnam-blue" />
                    ) : (
                      <ChevronDown
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        className="w-4 h-4 cursor-pointer hover:text-cnam-ink"
                      />
                    )}
                  </div>
                </div>

                {isDropdownOpen && (
                  <div className="absolute z-20 left-0 right-0 mt-1.5 bg-white rounded-xl border border-cnam-border shadow-elevated max-h-64 overflow-y-auto divide-y divide-cnam-border-light">
                    {clientList.length > 0 ? (
                      clientList.map((c) => {
                        const unpaidEch = c.echeances?.find((e: any) => !e.paidAt);
                        return (
                          <div
                            key={c.id}
                            onClick={() => selectClient(c)}
                            className="p-3 hover:bg-cnam-surface-subtle cursor-pointer transition flex items-center justify-between gap-3 group"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="text-xs font-semibold text-cnam-ink group-hover:text-cnam-blue flex items-center gap-1.5">
                                <span className="truncate">{c.fullName}</span>
                                <Badge variant="brand" mono>
                                  {c.cnpsNumber}
                                </Badge>
                              </div>
                              <div className="text-[11px] text-cnam-muted flex items-center gap-2 font-mono">
                                <span>{c.phoneRaw || c.phoneMasked}</span>
                                <span className="font-sans">· {c.regime}</span>
                                {c.birthYear && (
                                  <span className="font-sans">· Né(e) {c.birthYear}</span>
                                )}
                              </div>
                              {unpaidEch ? (
                                <div className="text-[11px] text-[#EF7F01] font-medium tabular-nums">
                                  En attente : {unpaidEch.period} ({unpaidEch.amount.toLocaleString('fr-FR')} F)
                                </div>
                              ) : (
                                <div className="text-[11px] text-cnam-green font-medium">
                                  À jour ({c.echeancesCount} cotisation{c.echeancesCount > 1 ? 's' : ''})
                                </div>
                              )}
                            </div>
                            <span className="text-[11px] font-medium text-cnam-blue bg-cnam-blue-soft group-hover:bg-cnam-blue group-hover:text-white px-2.5 py-1 rounded-md transition shrink-0">
                              Choisir
                            </span>
                          </div>
                        );
                      })
                    ) : (
                      <div className="p-4 text-center text-xs text-cnam-muted">
                        {loadingClients ? 'Recherche en cours...' : 'Aucun assuré trouvé'}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Phone + Real-time Check */}
          <div className="space-y-2">
            <FormField
              label="Numéro mobile (+225)"
              required
              error={formErrors.phone}
              labelRight={
                phoneCheckStatus === 'checking' ? (
                  <span className="inline-flex items-center gap-1 text-cnam-blue">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Vérification...
                  </span>
                ) : null
              }
            >
              <Input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+225 07 01 02 03 04"
                leftIcon={<Phone className="w-3.5 h-3.5" />}
                hasError={Boolean(formErrors.phone)}
                className="h-10 font-mono text-sm"
                required
              />
            </FormField>

            {phoneCheckStatus === 'exists' &&
              existingClientFound &&
              (!selectedClient || selectedClient.id !== existingClientFound.id) && (
                <div className="px-3.5 py-2.5 rounded-xl bg-amber-50/90 border border-amber-200 flex items-center justify-between gap-2 text-xs text-amber-900">
                  <div className="flex items-center gap-2 font-medium">
                    <AlertTriangle className="w-4 h-4 text-[#EF7F01] shrink-0" />
                    <span>Numéro déjà attribué à un assuré enregistré</span>
                  </div>
                  <Badge variant="warning">Assuré identifié</Badge>
                </div>
              )}

            {phoneCheckStatus === 'new' && !selectedClient && (
              <div className="px-3.5 py-2.5 rounded-xl bg-cnam-blue-soft/60 border border-cnam-blue/20 text-xs text-cnam-blue-dark space-y-0.5">
                <div className="flex items-center gap-1.5 font-semibold">
                  <UserPlus className="w-3.5 h-3.5 text-cnam-blue" />
                  <span>Nouvel assuré non répertorié</span>
                </div>
                <p className="text-[11px] text-cnam-secondary">
                  Un nouveau dossier assuré sera automatiquement immatriculé dans le référentiel CNAM lors de l'envoi.
                </p>
              </div>
            )}
          </div>

          {/* Template selector */}
          <FormField label="Modèle de message pré-configuré">
            <Select value={selectedTemplate} onChange={handleTemplateChange}>
              <option value="">Message libre personnalisé</option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name}
                </option>
              ))}
            </Select>
          </FormField>

          {/* Insured Parameters */}
          <div className="p-4 bg-cnam-surface-subtle rounded-xl border border-cnam-border-light space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-cnam-ink flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-cnam-blue" />
                Paramètres de l'assuré CMU
              </span>
              <span className="text-[11px] text-cnam-muted">
                {selectedClient ? 'Fiche liée' : 'Création automatique'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <FormField label="Nom & prénoms" required error={formErrors.nom}>
                  <Input
                    type="text"
                    value={varNom}
                    onChange={(e) => setVarNom(e.target.value)}
                    placeholder="KOUAME Jean-Marc"
                    hasError={Boolean(formErrors.nom)}
                    required
                  />
                </FormField>
              </div>

              <div>
                <FormField label="Année naiss." required error={formErrors.anneeNaissance}>
                  <Input
                    type="text"
                    maxLength={4}
                    value={varAnneeNaissance}
                    onChange={(e) => setVarAnneeNaissance(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="1982"
                    hasError={Boolean(formErrors.anneeNaissance)}
                    className="tabular-nums"
                    required
                  />
                </FormField>
              </div>

              <div>
                <FormField label="N° CMU">
                  <Input
                    type="text"
                    value={varCnpsNumber}
                    onChange={(e) => setVarCnpsNumber(e.target.value)}
                    placeholder="Auto-généré"
                    className="font-mono"
                  />
                </FormField>
              </div>

              <div>
                <FormField label="Montant" required error={formErrors.montant}>
                  <Input
                    type="text"
                    value={varMontant}
                    onChange={(e) => setVarMontant(e.target.value.replace(/[^0-9]/g, ''))}
                    rightAddon="FCFA"
                    hasError={Boolean(formErrors.montant)}
                    className="tabular-nums font-semibold"
                    required
                  />
                </FormField>
              </div>

              <div>
                <FormField label="Période" required error={formErrors.periode}>
                  <Input
                    type="text"
                    value={varPeriode}
                    onChange={(e) => setVarPeriode(e.target.value)}
                    placeholder="Octobre 2026"
                    hasError={Boolean(formErrors.periode)}
                    required
                  />
                </FormField>
              </div>

              <div className="sm:col-span-2 flex flex-col justify-end">
                <span className="text-xs font-medium text-cnam-ink mb-1.5">Régime</span>
                <div className="h-9 px-3 rounded-lg bg-white border border-cnam-border-light flex items-center gap-2">
                  <Badge variant="brand" mono>
                    {varRegime}
                  </Badge>
                  <span className="text-[11px] text-cnam-muted truncate">
                    Couverture Maladie Universelle
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Message Body */}
          <FormField label="Contenu du message SMS" required error={formErrors.message}>
            <Textarea
              rows={4}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              hasError={Boolean(formErrors.message)}
              required
            />
          </FormField>

          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includePaymentLink}
              onChange={(e) => setIncludePaymentLink(e.target.checked)}
              className="w-4 h-4 text-cnam-blue rounded border-cnam-border-strong focus:ring-cnam-blue/30"
            />
            <span className="text-xs font-medium text-cnam-ink">
              Générer et inclure un lien de paiement sécurisé unique ({'{lien}'})
            </span>
          </label>

          <div className="px-4 py-3 rounded-xl bg-cnam-surface-subtle border border-cnam-border-light flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <div className="flex items-center gap-2">
              <span className="text-cnam-muted">Longueur :</span>
              <span className="font-semibold text-cnam-ink">{calc.charCount} car.</span>
              <Badge variant={calc.charCount <= 160 ? 'success' : 'warning'}>
                {calc.charCount <= 160 ? 'Conforme ≤ 160' : `> 160 car.`}
              </Badge>
            </div>
            <div>
              <span className="text-cnam-muted">Facturation : </span>
              <span className="font-semibold text-cnam-blue">{calc.segments || 1} segment(s)</span>
            </div>
          </div>

          {calc.hasUnicodeChars && (
            <Alert variant="warning">
              Caractères accentués détectés : encodage Unicode actif (70 car./segment).
            </Alert>
          )}

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleOpenConfirm}
            leftIcon={<Send className="w-4 h-4" />}
          >
            Vérifier et valider l'envoi
          </Button>
        </Card>

        {/* Right: Smartphone Simulator (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center w-full lg:sticky lg:top-6">
          <div className="w-full max-w-[330px] mb-3 bg-white p-1 rounded-xl border border-cnam-border shadow-xs flex overflow-x-auto text-[11px] font-medium gap-0.5">
            {[
              { id: 'sms', label: 'SMS' },
              { id: 'verif', label: 'Vérif' },
              { id: 'card', label: 'Carte' },
              { id: 'montant', label: 'Dû' },
              { id: 'operator', label: 'Pay' },
              { id: 'recu', label: 'Reçu' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPreviewTab(t.id as any)}
                className={cn(
                  'flex-1 py-1.5 px-1.5 rounded-lg transition text-center whitespace-nowrap cursor-pointer',
                  previewTab === t.id
                    ? 'bg-cnam-blue text-white shadow-xs'
                    : 'text-cnam-muted hover:text-cnam-ink hover:bg-slate-50'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="w-full max-w-[330px] h-[590px] rounded-[36px] border-[8px] border-[#0F172A] overflow-hidden shadow-elevated bg-white flex flex-col justify-between">
            <div className="bg-[#0F172A] text-white px-5 py-1.5 text-[10px] flex justify-between items-center font-medium">
              <span>08:00</span>
              <div className="flex items-center gap-1.5 text-[9px] text-slate-300">
                <span>4G</span>
                <span>100%</span>
              </div>
            </div>

            {previewTab !== 'sms' && (
              <div className="bg-white px-3 py-1.5 border-b border-cnam-border-light flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[10px] text-cnam-ink font-mono bg-cnam-surface-subtle px-2.5 py-0.5 rounded-full border border-cnam-border">
                  <Lock className="w-2.5 h-2.5 text-cnam-green" />
                  <span>cnam.ci/p/8K2Q</span>
                </div>
                <span className="text-[9px] text-cnam-green font-semibold">HTTPS</span>
              </div>
            )}

            <div className="flex-1 p-3.5 overflow-y-auto bg-cnam-bg">
              {previewTab === 'sms' && (
                <div className="space-y-3 pt-2">
                  <div className="text-center pb-2.5 border-b border-cnam-border-light">
                    <div className="w-11 h-11 rounded-xl bg-white p-1.5 border border-cnam-border flex items-center justify-center mx-auto mb-1.5 shadow-xs">
                      <img src={cnamLogo} alt="CNAM" className="h-full w-auto object-contain" />
                    </div>
                    <div className="font-display text-sm font-bold text-cnam-blue tracking-wide">CNAM</div>
                    <div className="text-[10px] text-cnam-muted">Expéditeur officiel</div>
                  </div>
                  <div className="bg-white rounded-2xl rounded-tl-sm p-3.5 shadow-xs border border-cnam-border text-xs text-cnam-ink leading-relaxed">
                    <p>{computeFinalPreview()}</p>
                    <span className="block text-[9px] text-cnam-subtle text-right mt-2 font-mono">
                      08:00
                    </span>
                  </div>
                </div>
              )}

              {previewTab === 'verif' && (
                <div className="bg-white rounded-xl p-4 border border-cnam-border shadow-xs text-center space-y-3 mt-4">
                  <h3 className="font-display text-base font-bold text-cnam-ink tracking-wide uppercase">
                    Vérification
                  </h3>
                  <p className="text-[11px] text-cnam-muted leading-relaxed">
                    Pour protéger vos données, indiquez votre année de naissance.
                  </p>
                  <input
                    type="text"
                    disabled
                    value={varAnneeNaissance || '1982'}
                    className="w-full text-center py-2 border border-cnam-border rounded-lg font-semibold text-sm bg-cnam-surface-subtle text-cnam-ink tabular-nums"
                  />
                  <div className="w-full py-2 bg-cnam-blue text-white text-xs font-medium rounded-lg">
                    Valider
                  </div>
                  <span className="block text-[10px] text-cnam-subtle">3 essais au maximum</span>
                </div>
              )}

              {previewTab === 'card' && (
                <div className="space-y-3">
                  <div className="text-center font-semibold text-xs text-cnam-ink">
                    Est-ce bien vous ?
                  </div>

                  {/* Carte d'Assuré CMU CNAM Mini Preview */}
                  <div className="bg-white rounded-xl p-3 shadow-card border border-slate-200 relative overflow-hidden text-left">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-200 mb-2">
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded bg-white p-0.5 border border-slate-200 flex items-center justify-center">
                          <img src={cnamLogo} alt="CNAM" className="h-full w-auto object-contain" />
                        </div>
                        <div className="leading-none">
                          <div className="text-[7.5px] font-bold text-[#009DE0]">COUVERTURE MALADIE</div>
                          <div className="text-[6.5px] font-bold text-[#EF7F01]">
                            UNIVERSELLE (CMU)
                          </div>
                        </div>
                      </div>
                      <span className="text-[8px] font-bold text-[#005F8C] uppercase">
                        CARTE D’ASSURÉ
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div className="text-left text-[#0F172A] leading-tight space-y-1 flex-1 min-w-0">
                        <div>
                          <span className="text-[8px] text-slate-500 block">Nom :</span>
                          <div className="text-xs font-extrabold uppercase text-[#005F8C] truncate">
                            {varNom.split(' ')[0]?.toUpperCase() || 'KOUASSI'}
                          </div>
                        </div>
                        <div>
                          <span className="text-[8px] text-slate-500">Prénoms : </span>
                          <span className="text-[9px] font-semibold text-[#0F172A] uppercase truncate">
                            {varNom.split(' ').slice(1).join(' ') || 'Yao Jean'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[8px] text-slate-500">N° CMU : </span>
                          <span className="text-[8.5px] font-mono font-semibold text-[#009DE0]">
                            {selectedClient?.cnpsNumber || varCnpsNumber || 'CMU-0012345678'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[8px] text-slate-500">Centre : </span>
                          <span className="text-[8.5px] font-semibold text-[#0F172A]">
                            AGENCE CNAM ABIDJAN
                          </span>
                        </div>
                        <div className="pt-0.5 text-[7px] text-[#009A44] font-semibold truncate">
                          Soins : Consultations · Médicaments · Examens
                        </div>
                      </div>

                      <div className="w-14 h-20 rounded-lg border border-slate-200 bg-slate-50 flex flex-col items-center justify-center shrink-0">
                        <UserCheck className="w-5 h-5 text-cnam-blue" />
                        <span className="text-[6px] font-semibold text-[#005F8C] mt-0.5">PHOTO</span>
                      </div>
                    </div>

                    <div className="mt-2 pt-1 border-t border-slate-100 text-[6.5px] text-slate-500 flex justify-between items-center">
                      <span>
                        ASSISTANCE CNAM :{' '}
                        <span className="bg-[#009A44] text-white px-1 rounded font-semibold">1395</span>
                      </span>
                      <span className="font-semibold text-[#009DE0]">CMU</span>
                    </div>

                    <div className="mt-1 -mx-3 -mb-3 h-3 overflow-hidden">
                      <svg viewBox="0 0 500 50" preserveAspectRatio="none" className="w-full h-full">
                        <path d="M0,25 C150,5 300,45 500,20 L500,50 L0,50 Z" fill="#EF7F01" />
                        <path d="M0,33 C180,18 320,48 500,28 L500,50 L0,50 Z" fill="#009DE0" />
                      </svg>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="w-full py-2 bg-cnam-blue text-white text-xs font-medium rounded-lg text-center">
                      Oui, c’est moi
                    </div>
                    <div className="w-full py-1.5 bg-white border border-cnam-border text-cnam-muted text-[10px] font-medium rounded-lg text-center">
                      Ce n’est pas moi
                    </div>
                  </div>
                </div>
              )}

              {previewTab === 'montant' && (
                <div className="bg-white rounded-xl p-3.5 border border-cnam-border shadow-xs space-y-2.5 text-left">
                  <div className="text-center">
                    <div className="font-display text-sm font-bold text-cnam-ink tracking-wide uppercase">
                      Cotisation CMU
                    </div>
                    <div className="text-[10px] text-cnam-muted">{varPeriode}</div>
                  </div>

                  <div className="bg-cnam-surface-subtle p-2.5 rounded-lg border border-cnam-border-light space-y-1.5 text-xs tabular-nums">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-cnam-muted">Période en cours</span>
                      <span className="font-semibold text-cnam-ink">
                        {Number(varMontant || 1).toLocaleString('fr-FR')} FCFA
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-1 border-t border-cnam-border-light">
                      <span className="text-[10px] text-amber-800">Arriérés</span>
                      <span className="font-semibold text-[#EF7F01]">
                        {Number(varMontant || 1).toLocaleString('fr-FR')} FCFA
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="p-2 rounded-lg border border-cnam-blue bg-cnam-blue/[0.06] text-[10px] flex justify-between items-center">
                      <div>
                        <span className="font-semibold text-cnam-ink block">Total en cours</span>
                        <span className="text-[9px] text-cnam-muted">Solde intégral</span>
                      </div>
                      <span className="font-semibold text-cnam-blue tabular-nums">
                        {Number(varMontant || 1).toLocaleString('fr-FR')} F
                      </span>
                    </div>
                    <div className="p-2 rounded-lg border border-cnam-border text-[10px] flex justify-between items-center">
                      <div>
                        <span className="font-medium text-cnam-ink block">Acompte</span>
                        <span className="text-[9px] text-cnam-muted">Échelonné</span>
                      </div>
                      <span className="text-cnam-muted">Dès 2 500 F</span>
                    </div>
                    <div className="p-2 rounded-lg border border-cnam-border text-[10px] flex justify-between items-center">
                      <div>
                        <span className="font-medium text-cnam-ink block">Arriérés</span>
                        <span className="text-[9px] text-cnam-muted">Impayés</span>
                      </div>
                      <span className="font-semibold text-[#EF7F01] tabular-nums">
                        {Number(varMontant || 1).toLocaleString('fr-FR')} F
                      </span>
                    </div>
                  </div>

                  <div className="w-full py-2 bg-cnam-blue text-white text-xs font-medium rounded-lg text-center tabular-nums">
                    Payer {Number(varMontant || 1).toLocaleString('fr-FR')} FCFA
                  </div>

                  <div className="flex justify-between text-[9px] text-cnam-subtle px-0.5">
                    <span className="text-cnam-green font-medium">Frais : 0 FCFA</span>
                    <span>Sécurisé CNAM</span>
                  </div>
                </div>
              )}

              {previewTab === 'operator' && (
                <div className="bg-white rounded-xl p-3.5 border border-cnam-border shadow-xs space-y-2.5">
                  <div className="text-center font-semibold text-xs text-cnam-ink">Payer avec</div>

                  <div className="p-2.5 rounded-lg border border-cnam-border flex items-center justify-between text-[11px] font-medium">
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-[#EF7F01] text-white text-[8px] font-bold flex items-center justify-center">
                        OM
                      </span>
                      Orange Money
                    </span>
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-300" />
                  </div>

                  <div className="p-2.5 rounded-lg border border-cnam-border flex items-center justify-between text-[11px] font-medium">
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-[#FFCB05] text-cnam-ink text-[8px] font-bold flex items-center justify-center">
                        MTN
                      </span>
                      MTN MoMo
                    </span>
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-300" />
                  </div>

                  <div className="p-2.5 rounded-lg border border-[#009DE0] bg-[#009DE0]/[0.06] flex items-center justify-between text-[11px] font-semibold">
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-[#009DE0] text-white text-[8px] font-bold flex items-center justify-center">
                        W
                      </span>
                      Wave
                    </span>
                    <span className="w-4 h-4 rounded-full bg-[#009DE0] text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  </div>

                  <div className="p-2 bg-cnam-surface-subtle rounded-lg border border-cnam-border-light text-[9px] text-cnam-muted text-center">
                    Le code secret se saisit uniquement chez l'opérateur.
                  </div>

                  <div className="w-full py-2 bg-cnam-blue text-white text-xs font-medium rounded-lg text-center tabular-nums">
                    Payer {Number(varMontant || 1).toLocaleString('fr-FR')} FCFA
                  </div>
                </div>
              )}

              {previewTab === 'recu' && (
                <div className="bg-white rounded-xl p-4 border border-cnam-border shadow-xs text-center space-y-3 mt-4">
                  <div className="w-9 h-9 rounded-full bg-emerald-50 text-cnam-green flex items-center justify-center mx-auto border border-emerald-200">
                    <Check className="w-5 h-5" />
                  </div>
                  <div className="font-semibold text-xs text-cnam-ink">Paiement confirmé</div>
                  <div className="bg-cnam-surface-subtle p-3 rounded-lg border border-cnam-border-light text-left text-[10px] space-y-1 tabular-nums">
                    <div className="font-semibold text-cnam-ink">
                      {Number(varMontant || 1).toLocaleString('fr-FR')} FCFA · Wave
                    </div>
                    <div className="text-cnam-muted">Cotisation CMU de {varPeriode}</div>
                    <div className="font-mono text-cnam-blue font-medium">
                      Reçu n° {selectedClient?.cnpsNumber || varCnpsNumber || 'CMU-0926-4521'}
                    </div>
                  </div>
                  <div className="text-[9px] text-cnam-subtle">
                    SMS d'accusé envoyé sur votre mobile.
                  </div>
                </div>
              )}
            </div>

            <div className="h-4 bg-[#0F172A] flex justify-center items-center">
              <div className="w-20 h-1 bg-white/25 rounded-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Anti-Error Confirmation Modal */}
      <Modal
        open={confirmModal}
        onClose={() => setConfirmModal(false)}
        title="Validation de l'envoi SMS"
        description="Contrôle préalable avant acheminement vers la passerelle opérateur."
        icon={<Send className="w-4 h-4" />}
        maxWidth="md"
        footer={
          <>
            <Button variant="secondary" size="md" onClick={() => setConfirmModal(false)}>
              Modifier
            </Button>
            <Button
              variant="primary"
              size="md"
              loading={sending}
              onClick={handleSend}
              leftIcon={<Send className="w-3.5 h-3.5" />}
            >
              Confirmer l'envoi
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-3 rounded-xl text-xs font-medium flex items-center gap-2 bg-cnam-surface-subtle border border-cnam-border-light">
            {selectedClient ? (
              <>
                <UserCheck className="w-4 h-4 text-cnam-green shrink-0" />
                <span>
                  Rattachement à l'assuré existant : <strong>{selectedClient.fullName}</strong>
                </span>
              </>
            ) : phoneCheckStatus === 'exists' && existingClientFound ? (
              <>
                <AlertTriangle className="w-4 h-4 text-[#EF7F01] shrink-0" />
                <span className="text-amber-900">
                  Numéro existant : rattachement à <strong>{existingClientFound.fullName}</strong>
                </span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4 text-cnam-blue shrink-0" />
                <span className="text-cnam-blue-dark">
                  Immatriculation d'un <strong>nouvel assuré</strong> au référentiel CNAM
                </span>
              </>
            )}
          </div>

          <div className="space-y-2.5 text-xs bg-cnam-surface-subtle p-4 rounded-xl border border-cnam-border-light tabular-nums">
            <div className="flex justify-between">
              <span className="text-cnam-muted">Destinataire</span>
              <span className="font-mono font-semibold text-cnam-ink">{phone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-cnam-muted">Assuré(e)</span>
              <span className="font-medium text-cnam-ink">
                {varNom}{' '}
                {selectedClient
                  ? `(${selectedClient.cnpsNumber})`
                  : varCnpsNumber
                  ? `(${varCnpsNumber})`
                  : ''}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-cnam-muted">Année de naissance</span>
              <span className="font-medium text-cnam-ink">{varAnneeNaissance}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-cnam-muted">Cotisation CMU</span>
              <span className="font-semibold text-cnam-blue">
                {varPeriode} · {Number(varMontant || 1).toLocaleString('fr-FR')} FCFA
              </span>
            </div>
            <div className="pt-2 border-t border-cnam-border-light">
              <span className="text-[11px] text-cnam-muted block mb-1.5">Message définitif</span>
              <p className="bg-white p-3 rounded-lg border border-cnam-border text-cnam-ink text-[11px] leading-relaxed">
                {computeFinalPreview()}
              </p>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
