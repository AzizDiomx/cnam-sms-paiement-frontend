import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { OfficialReceiptCard } from './OfficialReceiptCard';
import cnamLogo from '@/assets/cnam-logo.png';
import {
  Lock,
  Phone,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { Alert, Badge, Button, Modal, cn } from '../design-system';

interface InsuredClient {
  fullName: string;
  lastName: string;
  firstName: string;
  cnpsNumber?: string;
  maskedCnpsNumber: string;
  contacts?: string;
  agency?: string;
  csp?: string;
  regime: string;
  maskedPhone?: string;
  avatarUrl?: string;
}

interface ArrearItem {
  id: string;
  period: string;
  totalAmount: number;
  alreadyPaid: number;
  remainingAmount: number;
  dueDate: string;
}

interface EcheanceInfo {
  period: string;
  amount: number;
  totalAmount?: number;
  alreadyPaid?: number;
  remainingAmount?: number;
  isPartialAllowed?: boolean;
  minPartialAmount?: number;
  dueDate?: string;
  paidUntil: string;
  paymentsHistory?: Array<any>;
  currentPeriod?: {
    period: string;
    totalAmount: number;
    alreadyPaid: number;
    remainingAmount: number;
    dueDate?: string;
  };
  arrears?: ArrearItem[];
  totalArrearsAmount?: number;
}

export const PublicPaymentPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [clientData, setClientData] = useState<InsuredClient | null>(null);
  const [echeanceData, setEcheanceData] = useState<EcheanceInfo | null>(null);

  const [paymentOption, setPaymentOption] = useState<'CURRENT_TOTAL' | 'CURRENT_PARTIAL' | 'ARREARS'>(
    'CURRENT_TOTAL'
  );
  const [customPartialAmount, setCustomPartialAmount] = useState<string>('');

  const [verificationInput, setVerificationInput] = useState<string>('');
  const [useCnpsFallback, setUseCnpsFallback] = useState<boolean>(false);
  const [remainingAttempts, setRemainingAttempts] = useState<number>(3);

  const [confirmRejectModal, setConfirmRejectModal] = useState<boolean>(false);
  const [rejectSuccessMessage, setRejectSuccessMessage] = useState<string | null>(null);

  const [paymentResult, setPaymentResult] = useState<any>(null);

  useEffect(() => {
    if (!token) {
      setError('Lien de paiement invalide ou manquant.');
      setLoading(false);
      return;
    }

    const checkLink = async () => {
      try {
        setLoading(true);
        try {
          const statusRes = await api.get(`/public/pay/${token}/status`);
          if (statusRes.data?.hasPayment && statusRes.data?.status === 'SUCCESS') {
            setPaymentResult(statusRes.data);
            setStep(5);
            setLoading(false);
            return;
          }
        } catch {
          // Continuer si pas encore de paiement final
        }

        await api.get(`/public/pay/${token}`);
        setStep(2);
      } catch (err: any) {
        setError(
          err.response?.data?.message ||
            'Ce lien de paiement est invalide, a expiré ou a déjà été réglé.'
        );
      } finally {
        setLoading(false);
      }
    };

    checkLink();
  }, [token]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationInput.trim()) return;

    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post(`/public/pay/${token}/identify`, {
        verificationInput: verificationInput.trim(),
      });

      setSessionToken(res.data.sessionToken);
      setClientData(res.data.client);
      setEcheanceData(res.data.echeance);
      setStep(2.5);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Information de vérification incorrecte.';
      setError(msg);
      if (err.response?.status === 401) {
        setRemainingAttempts((prev) => Math.max(0, prev - 1));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmIsMe = async () => {
    if (!sessionToken) return;
    setError(null);
    setSubmitting(true);
    try {
      const sumRes = await api.get(`/public/pay/${token}/summary`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (sumRes.data) {
        const rem = sumRes.data.remainingAmount ?? sumRes.data.amount;
        const total = sumRes.data.totalAmount ?? sumRes.data.amount;
        const already = sumRes.data.alreadyPaid ?? 0;
        const minP = sumRes.data.minPartialAmount || (total <= 200 ? 1 : 2500);

        setEcheanceData({
          period: sumRes.data.period,
          amount: rem,
          totalAmount: total,
          alreadyPaid: already,
          remainingAmount: rem,
          isPartialAllowed: sumRes.data.isPartialAllowed,
          minPartialAmount: minP,
          dueDate: sumRes.data.dueDate,
          paidUntil: echeanceData?.paidUntil || 'août 2026',
          paymentsHistory: sumRes.data.paymentsHistory,
          currentPeriod: sumRes.data.currentPeriod || {
            period: sumRes.data.period,
            totalAmount: total,
            alreadyPaid: already,
            remainingAmount: rem,
            dueDate: sumRes.data.dueDate,
          },
          arrears: sumRes.data.arrears || [],
          totalArrearsAmount: sumRes.data.totalArrearsAmount || 0,
        });

        if (sumRes.data.client) {
          setClientData((prev) => ({
            ...(prev || {}),
            ...sumRes.data.client,
          }));
        }

        const defaultPartial = Math.min(rem, Math.max(minP, Math.round((rem * 0.5) / 500) * 500));
        setCustomPartialAmount(String(defaultPartial));
        setPaymentOption('CURRENT_TOTAL');
      }
      setStep(3);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors du chargement de la cotisation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectNotMe = async () => {
    setSubmitting(true);
    try {
      const res = await api.post(`/public/pay/${token}/reject-identity`);
      setRejectSuccessMessage(
        res.data?.message ||
          'Le lien est désactivé, la CNAM a été alertée et le numéro a été signalé pour mise à jour.'
      );
      setConfirmRejectModal(false);
      setStep(99);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Impossible de signaler ce lien.');
      setConfirmRejectModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePay = async () => {
    if (!sessionToken || !echeanceData) return;
    setError(null);

    const isPartial = paymentOption === 'CURRENT_PARTIAL';
    const isArrears = paymentOption === 'ARREARS';

    const currentRem =
      echeanceData.currentPeriod?.remainingAmount ??
      echeanceData.remainingAmount ??
      echeanceData.amount;
    const arrearsTotal = echeanceData.totalArrearsAmount || 0;

    let payAmount = currentRem;

    if (isArrears) {
      if (arrearsTotal <= 0) {
        setError('Aucun arriéré restant à régler.');
        return;
      }
      payAmount = arrearsTotal;
    } else if (isPartial) {
      const parsed = parseInt(String(customPartialAmount).replace(/\D/g, ''), 10);
      const minP = echeanceData.minPartialAmount || (currentRem <= 200 ? 1 : 2500);
      if (isNaN(parsed) || parsed < minP) {
        setError(`Le montant minimum d'un acompte est de ${minP.toLocaleString('fr-FR')} FCFA.`);
        return;
      }
      if (parsed > currentRem) {
        setError(
          `Le montant saisi (${parsed.toLocaleString('fr-FR')} FCFA) dépasse le solde restant dû (${currentRem.toLocaleString('fr-FR')} FCFA).`
        );
        return;
      }
      payAmount = parsed;
    } else {
      payAmount = currentRem;
    }

    setSubmitting(true);
    try {
      try {
        await api.post(
          `/public/pay/${token}/confirm-amount`,
          { confirmed: true, amount: payAmount },
          { headers: { Authorization: `Bearer ${sessionToken}` } }
        );
      } catch {
        // Poursuivre même si déjà confirmé
      }

      const res = await api.post(
        `/public/pay/${token}/initiate`,
        {
          paymentMethod: 'GATEWAY',
          amount: payAmount,
          isPartial,
          paymentOption,
        },
        { headers: { Authorization: `Bearer ${sessionToken}` } }
      );

      if (res.data?.paymentUrl) {
        window.location.href = res.data.paymentUrl;
      } else {
        throw new Error('Lien de session non retourné par la passerelle.');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'La passerelle de paiement est momentanément indisponible. Veuillez réessayer.'
      );
      setSubmitting(false);
    }
  };

  const formatPeriodFrench = (p?: string) => {
    if (!p) return 'Septembre 2026';
    if (p.includes('-')) {
      const [year, month] = p.split('-');
      const months = [
        'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
        'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
      ];
      const mIdx = parseInt(month, 10) - 1;
      return `${months[mIdx] || month} ${year}`;
    }
    return p;
  };

  const activeProgressStep = step === 2 ? 1 : step === 2.5 ? 2 : step === 3 ? 3 : 0;

  return (
    <div className="min-h-screen bg-cnam-bg flex flex-col justify-between font-sans text-cnam-ink antialiased">
      {/* Liseré institutionnel CNAM */}
      <div className="h-[3px] w-full flex print:hidden">
        <div className="flex-1 bg-[#009DE0]" />
        <div className="w-20 bg-[#EF7F01]" />
        <div className="w-20 bg-[#009A44]" />
      </div>

      {/* Minimalist Topbar */}
      <header className="bg-white/95 backdrop-blur-sm border-b border-cnam-border/80 sticky top-0 z-40 print:hidden">
        <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={cnamLogo} alt="CNAM" className="h-9 w-auto object-contain shrink-0" />
            <div className="min-w-0 border-l border-cnam-border pl-2.5">
              <div className="font-display text-sm font-bold text-cnam-blue tracking-wide truncate leading-none">
                CNAM · CMU
              </div>
              <div className="text-[10px] text-cnam-muted truncate mt-0.5">
                Paiement de cotisation
              </div>
            </div>
          </div>

          <Badge variant="success" className="text-[10px] shrink-0">
            <Lock className="w-2.5 h-2.5" />
            Sécurisé
          </Badge>
        </div>
      </header>

      {/* Main Mobile-First Container */}
      <main
        className={cn(
          'w-full mx-auto px-4 py-6 sm:py-8 flex-1 flex flex-col justify-center',
          !loading && step === 5 ? 'max-w-xl' : 'max-w-md'
        )}
      >
        {!loading && step === 5 ? (
          <OfficialReceiptCard
            orderId={paymentResult?.orderId || 'ORD_CMU'}
            transactionId={paymentResult?.transactionId}
            amount={paymentResult?.amount || echeanceData?.amount || 1}
            period={paymentResult?.period || echeanceData?.period}
            clientName={
              paymentResult?.clientName ||
              clientData?.fullName ||
              (clientData ? `${clientData.firstName} ${clientData.lastName}` : undefined)
            }
            cnpsNumber={paymentResult?.cnpsNumber || clientData?.maskedCnpsNumber}
            paymentMethod={paymentResult?.method}
            paidAt={paymentResult?.date}
            onFinish={() => navigate('/')}
          />
        ) : (
          <div className="space-y-4">
            {/* Step Progress Pill Bar */}
            {!loading && activeProgressStep > 0 && (
              <div className="flex items-center justify-between px-1">
                {[
                  { idx: 1, label: 'Vérification' },
                  { idx: 2, label: 'Identité' },
                  { idx: 3, label: 'Paiement' },
                ].map((s, i) => {
                  const isDone = activeProgressStep > s.idx;
                  const isCurrent = activeProgressStep === s.idx;
                  return (
                    <React.Fragment key={s.idx}>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            'w-5 h-5 rounded-full text-[10px] font-semibold flex items-center justify-center transition-colors tabular-nums',
                            isCurrent
                              ? 'bg-cnam-blue text-white'
                              : isDone
                              ? 'bg-cnam-green text-white'
                              : 'bg-slate-200/80 text-cnam-muted'
                          )}
                        >
                          {s.idx}
                        </span>
                        <span
                          className={cn(
                            'text-[11px] font-medium',
                            isCurrent
                              ? 'text-cnam-ink font-semibold'
                              : isDone
                              ? 'text-cnam-green'
                              : 'text-cnam-subtle'
                          )}
                        >
                          {s.label}
                        </span>
                      </div>
                      {i < 2 && (
                        <div
                          className={cn(
                            'flex-1 h-px mx-2.5 transition-colors',
                            activeProgressStep > s.idx ? 'bg-cnam-green/50' : 'bg-cnam-border'
                          )}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Main Checkout Card */}
            <div className="bg-white rounded-2xl border border-cnam-border shadow-card overflow-hidden">
              <div className="p-5 sm:p-6">
                {error && step !== 1 && (
                  <Alert variant="error" onDismiss={() => setError(null)} className="mb-5">
                    {error}
                  </Alert>
                )}

                {/* STEP 1: LOADING */}
                {loading && (
                  <div className="py-14 text-center space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-cnam-blue-soft text-cnam-blue flex items-center justify-center mx-auto">
                      <RefreshCw className="w-5 h-5 animate-spin" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-cnam-ink">
                        Ouverture du lien sécurisé...
                      </h3>
                      <p className="text-xs text-cnam-muted mt-1">
                        Vérification de votre session CNAM
                      </p>
                    </div>
                  </div>
                )}

                {/* STEP 1: ERROR / EXPIRED */}
                {!loading && error && step === 1 && (
                  <div className="py-4 text-center space-y-5">
                    <div className="w-11 h-11 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mx-auto border border-rose-200/80">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-cnam-ink tracking-wide uppercase">
                        Lien inaccessible
                      </h3>
                      <p className="text-xs text-cnam-muted mt-1.5 leading-relaxed">{error}</p>
                    </div>
                    <div className="bg-cnam-surface-subtle p-4 rounded-xl border border-cnam-border-light text-left text-xs text-cnam-secondary space-y-1.5">
                      <p className="font-semibold text-cnam-ink">Recommandations CNAM</p>
                      <ul className="list-disc pl-4 space-y-1 text-[11px] leading-relaxed">
                        <li>Ouvrez le lien SMS le plus récent reçu sur votre mobile.</li>
                        <li>Si votre cotisation CMU est déjà payée, aucune action n'est requise.</li>
                        <li>Pour toute assistance, appelez gratuitement le 1395.</li>
                      </ul>
                    </div>
                    <a
                      href="tel:1395"
                      className="w-full h-11 px-4 bg-cnam-blue hover:bg-cnam-blue-hover text-white rounded-xl text-xs font-medium shadow-button flex items-center justify-center gap-2 transition"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Joindre le service client CNAM (1395)</span>
                    </a>
                  </div>
                )}

                {/* STEP 2: IDENTITY VERIFICATION */}
                {!loading && step === 2 && (
                  <div className="space-y-6">
                    <div className="text-center space-y-1.5">
                      <h2 className="font-display text-xl font-bold text-cnam-ink tracking-wide uppercase">
                        Vérification d'identité
                      </h2>
                      <p className="text-xs text-cnam-muted leading-relaxed">
                        Pour protéger vos données personnelles, saisissez votre{' '}
                        {useCnpsFallback ? "numéro d'assuré CMU" : 'année de naissance'}.
                      </p>
                    </div>

                    <form onSubmit={handleVerify} className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-cnam-ink mb-2">
                          {useCnpsFallback ? "Numéro d'assuré CMU" : 'Année de naissance'}
                        </label>
                        <input
                          type={useCnpsFallback ? 'text' : 'tel'}
                          maxLength={useCnpsFallback ? 20 : 4}
                          value={verificationInput}
                          onChange={(e) => setVerificationInput(e.target.value)}
                          placeholder={useCnpsFallback ? 'Ex: CMU-0098765432' : 'Ex: 1985'}
                          className="w-full h-12 px-4 rounded-xl border border-cnam-border bg-white text-center text-lg font-semibold tracking-wider text-cnam-ink placeholder:text-cnam-subtle placeholder:font-normal placeholder:text-sm focus:border-cnam-blue focus:ring-2 focus:ring-cnam-blue/15 outline-none transition tabular-nums"
                          required
                          autoFocus
                        />
                      </div>

                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        fullWidth
                        loading={submitting}
                        rightIcon={<ArrowRight className="w-4 h-4" />}
                      >
                        Continuer
                      </Button>

                      <div className="flex flex-col items-center gap-2 pt-1">
                        <span className="text-[11px] text-cnam-subtle tabular-nums">
                          {remainingAttempts} essai{remainingAttempts > 1 ? 's' : ''} restant
                          {remainingAttempts > 1 ? 's' : ''}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setUseCnpsFallback(!useCnpsFallback);
                            setVerificationInput('');
                            setError(null);
                          }}
                          className="text-xs text-cnam-blue hover:text-cnam-blue-dark font-medium transition cursor-pointer"
                        >
                          {useCnpsFallback
                            ? '← Utiliser mon année de naissance'
                            : 'Utiliser plutôt mon numéro CMU'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* STEP 2.5: OFFICIAL CNAM CMU INSURED CARD */}
                {!loading && step === 2.5 && clientData && (
                  <div className="space-y-5">
                    <div className="text-center space-y-1">
                      <h2 className="font-display text-xl font-bold text-cnam-ink tracking-wide uppercase">
                        Est-ce bien vous ?
                      </h2>
                      <p className="text-xs text-cnam-muted">
                        Vérifiez les informations de votre carte d'assuré CMU avant de poursuivre.
                      </p>
                    </div>

                    {/* Carte d'Assuré CMU CNAM */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-4 sm:p-5 relative overflow-hidden text-left">
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-6 opacity-[0.04] pointer-events-none">
                        <img src={cnamLogo} alt="" className="w-56 h-56 object-contain" />
                      </div>

                      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 mb-3.5 relative z-10">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 bg-white rounded-lg p-1 border border-slate-200 flex items-center justify-center shrink-0">
                            <img src={cnamLogo} alt="CNAM" className="h-full w-auto object-contain" />
                          </div>
                          <div className="leading-tight">
                            <div className="font-display text-xs font-bold text-[#009DE0] tracking-wide">
                              COUVERTURE MALADIE
                            </div>
                            <div className="text-[9px] font-bold text-[#EF7F01] tracking-tight">
                              UNIVERSELLE (CMU)
                            </div>
                          </div>
                        </div>
                        <span className="font-display text-xs font-bold text-[#005F8C] tracking-wider uppercase">
                          CARTE D’ASSURÉ
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3 relative z-10">
                        <div className="flex-1 min-w-0 space-y-1.5 text-xs text-[#0F172A]">
                          <div className="pb-0.5">
                            <span className="text-[10px] text-slate-500 font-medium block">Nom :</span>
                            <div className="font-display text-xl sm:text-2xl font-bold text-[#005F8C] tracking-wide uppercase leading-tight truncate">
                              {clientData.lastName}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-1">
                            <span className="text-[11px] text-slate-500">Prénoms :</span>
                            <span className="text-xs font-semibold text-[#0F172A] uppercase truncate">
                              {clientData.firstName || '—'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-1">
                            <span className="text-[11px] text-slate-500">N° Sécurité Sociale (CMU) :</span>
                            <span className="text-xs font-mono font-semibold text-[#009DE0]">
                              {clientData.cnpsNumber || clientData.maskedCnpsNumber}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-1">
                            <span className="text-[11px] text-slate-500">Contacts :</span>
                            <span className="text-xs font-semibold text-[#0F172A] tabular-nums">
                              {clientData.contacts || clientData.maskedPhone || '07 00 00 00 00'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-1">
                            <span className="text-[11px] text-slate-500">Agence CNAM :</span>
                            <span className="text-xs font-semibold text-[#0F172A]">
                              {clientData.agency || 'AGENCE CNAM ABIDJAN'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-1">
                            <span className="text-[11px] text-slate-500">Régime :</span>
                            <span className="text-xs font-semibold text-[#0F172A]">
                              {clientData.regime || 'CMU'} — Régime Général de Base
                            </span>
                          </div>

                          <div className="pt-1.5 text-[9.5px] font-semibold text-[#009A44] truncate">
                            Soins : Consultations · Médicaments · Examens · Hospitalisation
                          </div>
                        </div>

                        <div className="w-20 h-28 sm:w-24 sm:h-32 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center shrink-0 p-2 text-center">
                          <UserCheck className="w-9 h-9 text-cnam-blue mb-1" />
                          <span className="text-[8px] font-semibold text-[#005F8C] uppercase tracking-wider">
                            PHOTO
                          </span>
                          <span className="text-[7px] font-semibold text-[#009A44] bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.5 rounded-full mt-1">
                            OFFICIEL
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-100 text-[8.5px] text-slate-500 relative z-10 flex flex-wrap items-center justify-between gap-1">
                        <span className="font-medium text-slate-700">
                          ASSISTANCE CNAM (GRATUIT) :{' '}
                          <span className="bg-[#009A44] text-white font-semibold px-1.5 py-0.5 rounded text-[8px]">
                            1395
                          </span>
                        </span>
                        <span className="text-[8px] text-[#009DE0] font-semibold">
                          www.ipscnam.ci
                        </span>
                      </div>

                      {/* Double vague CNAM (Orange + Bleu CNAM) */}
                      <div className="mt-2.5 -mx-4 -mb-5 sm:-mx-5 sm:-mb-5 h-5 overflow-hidden">
                        <svg viewBox="0 0 500 50" preserveAspectRatio="none" className="w-full h-full">
                          <path d="M0,25 C150,5 300,45 500,20 L500,50 L0,50 Z" fill="#EF7F01" />
                          <path d="M0,33 C180,18 320,48 500,28 L500,50 L0,50 Z" fill="#009DE0" />
                        </svg>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <Button
                        variant="primary"
                        size="lg"
                        fullWidth
                        loading={submitting}
                        onClick={handleConfirmIsMe}
                        rightIcon={<ArrowRight className="w-4 h-4" />}
                      >
                        Oui, c’est moi
                      </Button>

                      <Button
                        variant="secondary"
                        size="md"
                        fullWidth
                        onClick={() => setConfirmRejectModal(true)}
                        className="text-cnam-muted hover:text-rose-600"
                      >
                        Ce n’est pas moi
                      </Button>
                    </div>
                  </div>
                )}

                {/* STEP 3: CONTRIBUTION SUMMARY & PAYMENT OPTIONS */}
                {!loading &&
                  step === 3 &&
                  echeanceData &&
                  (() => {
                    const currentPeriod = echeanceData.currentPeriod || {
                      period: echeanceData.period,
                      totalAmount: echeanceData.totalAmount ?? echeanceData.amount,
                      alreadyPaid: echeanceData.alreadyPaid ?? 0,
                      remainingAmount: echeanceData.remainingAmount ?? echeanceData.amount,
                      dueDate: echeanceData.dueDate,
                    };

                    const currentRem = currentPeriod.remainingAmount;
                    const currentTotal = currentPeriod.totalAmount;
                    const currentPaid = currentPeriod.alreadyPaid;

                    const arrearsList = echeanceData.arrears || [];
                    const arrearsTotal = echeanceData.totalArrearsAmount || 0;

                    const minP = echeanceData.minPartialAmount || (currentTotal <= 200 ? 1 : 2500);
                    const parsedCustom = parseInt(String(customPartialAmount).replace(/\D/g, ''), 10);
                    const customPartialValid = !isNaN(parsedCustom) ? parsedCustom : minP;

                    let activeAmount = currentRem;
                    if (paymentOption === 'CURRENT_TOTAL') activeAmount = currentRem;
                    else if (paymentOption === 'CURRENT_PARTIAL') activeAmount = customPartialValid;
                    else if (paymentOption === 'ARREARS') activeAmount = arrearsTotal;

                    const balanceAfterPartial = Math.max(0, currentRem - activeAmount);

                    return (
                      <div className="space-y-5 text-left">
                        <div className="text-center space-y-0.5">
                          <h2 className="font-display text-xl font-bold text-cnam-ink tracking-wide uppercase">
                            Cotisation CMU
                          </h2>
                          <p className="text-xs text-cnam-muted">
                            Période de {formatPeriodFrench(currentPeriod.period)}
                          </p>
                        </div>

                        <div className="bg-cnam-surface-subtle rounded-xl p-4 border border-cnam-border-light space-y-3 tabular-nums">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="text-xs font-medium text-cnam-ink block">
                                Période en cours
                              </span>
                              <span className="text-[11px] text-cnam-muted block mt-0.5">
                                {currentPaid > 0
                                  ? `Déjà versé : ${currentPaid.toLocaleString('fr-FR')} / ${currentTotal.toLocaleString('fr-FR')} F`
                                  : formatPeriodFrench(currentPeriod.period)}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-lg font-semibold text-cnam-ink tracking-[-0.02em] block">
                                {currentRem.toLocaleString('fr-FR')} FCFA
                              </span>
                              <span className="text-[10px] text-cnam-muted">Reste à régler</span>
                            </div>
                          </div>

                          {arrearsTotal > 0 && (
                            <div className="pt-3 border-t border-cnam-border flex items-center justify-between gap-3">
                              <div>
                                <span className="text-xs font-medium text-amber-900 block">
                                  Arriérés antérieurs ({arrearsList.length} période
                                  {arrearsList.length > 1 ? 's' : ''})
                                </span>
                                <span className="text-[11px] text-cnam-muted">
                                  Cotisations précédentes impayées
                                </span>
                              </div>
                              <span className="text-sm font-semibold text-[#EF7F01]">
                                {arrearsTotal.toLocaleString('fr-FR')} FCFA
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="space-y-2.5">
                          <span className="block text-xs font-medium text-cnam-ink">
                            Montant à régler
                          </span>

                          {/* Option 1: Total */}
                          <button
                            type="button"
                            onClick={() => setPaymentOption('CURRENT_TOTAL')}
                            className={cn(
                              'w-full p-3.5 rounded-xl text-left border transition-all cursor-pointer flex items-center justify-between gap-3',
                              paymentOption === 'CURRENT_TOTAL'
                                ? 'border-cnam-blue bg-cnam-blue/[0.05] ring-2 ring-cnam-blue/15'
                                : 'border-cnam-border bg-white hover:border-cnam-border-strong'
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={cn(
                                  'w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors',
                                  paymentOption === 'CURRENT_TOTAL'
                                    ? 'border-cnam-blue bg-cnam-blue'
                                    : 'border-cnam-border-strong bg-white'
                                )}
                              >
                                {paymentOption === 'CURRENT_TOTAL' && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                )}
                              </span>
                              <div>
                                <div className="text-xs font-semibold text-cnam-ink">
                                  Totalité de la période
                                </div>
                                <div className="text-[11px] text-cnam-muted">Solde intégral</div>
                              </div>
                            </div>
                            <span className="text-sm font-semibold text-cnam-blue tabular-nums shrink-0">
                              {currentRem.toLocaleString('fr-FR')} FCFA
                            </span>
                          </button>

                          {/* Option 2: Partial */}
                          <button
                            type="button"
                            onClick={() => setPaymentOption('CURRENT_PARTIAL')}
                            className={cn(
                              'w-full p-3.5 rounded-xl text-left border transition-all cursor-pointer flex items-center justify-between gap-3',
                              paymentOption === 'CURRENT_PARTIAL'
                                ? 'border-cnam-blue bg-cnam-blue/[0.05] ring-2 ring-cnam-blue/15'
                                : 'border-cnam-border bg-white hover:border-cnam-border-strong'
                            )}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={cn(
                                  'w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors',
                                  paymentOption === 'CURRENT_PARTIAL'
                                    ? 'border-cnam-blue bg-cnam-blue'
                                    : 'border-cnam-border-strong bg-white'
                                )}
                              >
                                {paymentOption === 'CURRENT_PARTIAL' && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                )}
                              </span>
                              <div>
                                <div className="text-xs font-semibold text-cnam-ink">
                                  Payer un acompte
                                </div>
                                <div className="text-[11px] text-cnam-muted">
                                  Versement partiel échelonné
                                </div>
                              </div>
                            </div>
                            <span className="text-xs font-medium text-cnam-secondary tabular-nums shrink-0">
                              {paymentOption === 'CURRENT_PARTIAL'
                                ? `${activeAmount.toLocaleString('fr-FR')} FCFA`
                                : `Dès ${minP.toLocaleString('fr-FR')} F`}
                            </span>
                          </button>

                          {paymentOption === 'CURRENT_PARTIAL' && (
                            <div className="p-3.5 bg-cnam-surface-subtle rounded-xl border border-cnam-border space-y-3">
                              <div className="grid grid-cols-3 gap-2">
                                {[0.25, 0.5, 0.75].map((ratio) => {
                                  const calculated = Math.min(
                                    currentRem,
                                    Math.max(minP, Math.round((currentRem * ratio) / 500) * 500)
                                  );
                                  const isSelected = activeAmount === calculated;
                                  return (
                                    <button
                                      key={ratio}
                                      type="button"
                                      onClick={() => setCustomPartialAmount(String(calculated))}
                                      className={cn(
                                        'py-2 px-1 rounded-lg text-xs font-medium border transition text-center cursor-pointer tabular-nums',
                                        isSelected
                                          ? 'bg-cnam-blue text-white border-cnam-blue shadow-xs'
                                          : 'bg-white text-cnam-ink border-cnam-border hover:border-cnam-border-strong'
                                      )}
                                    >
                                      <div className="font-semibold">{ratio * 100}%</div>
                                      <div className="text-[10px] opacity-80">
                                        {calculated.toLocaleString('fr-FR')} F
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="relative">
                                <input
                                  type="number"
                                  min={minP}
                                  max={currentRem}
                                  step="500"
                                  value={customPartialAmount}
                                  onChange={(e) => setCustomPartialAmount(e.target.value)}
                                  placeholder={`Montant (min. ${minP.toLocaleString('fr-FR')} F)`}
                                  className="w-full h-10 px-3 pr-14 rounded-lg border border-cnam-border bg-white text-xs font-semibold text-cnam-ink focus:border-cnam-blue focus:ring-2 focus:ring-cnam-blue/15 outline-none tabular-nums"
                                />
                                <span className="absolute right-3 top-2.5 text-xs font-medium text-cnam-muted">
                                  FCFA
                                </span>
                              </div>

                              {balanceAfterPartial > 0 && (
                                <div className="text-[11px] text-cnam-muted flex justify-between tabular-nums">
                                  <span>Solde restant après acompte</span>
                                  <span className="font-semibold text-cnam-ink">
                                    {balanceAfterPartial.toLocaleString('fr-FR')} FCFA
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Option 3: Arrears */}
                          {arrearsTotal > 0 && (
                            <button
                              type="button"
                              onClick={() => setPaymentOption('ARREARS')}
                              className={cn(
                                'w-full p-3.5 rounded-xl text-left border transition-all cursor-pointer flex items-center justify-between gap-3',
                                paymentOption === 'ARREARS'
                                  ? 'border-[#EF7F01] bg-amber-50/50 ring-2 ring-[#EF7F01]/15'
                                  : 'border-cnam-border bg-white hover:border-cnam-border-strong'
                              )}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={cn(
                                    'w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors',
                                    paymentOption === 'ARREARS'
                                      ? 'border-[#EF7F01] bg-[#EF7F01]'
                                      : 'border-cnam-border-strong bg-white'
                                  )}
                                >
                                  {paymentOption === 'ARREARS' && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                  )}
                                </span>
                                <div>
                                  <div className="text-xs font-semibold text-cnam-ink">
                                    Régulariser les arriérés
                                  </div>
                                  <div className="text-[11px] text-cnam-muted">
                                    Cotisations antérieures impayées
                                  </div>
                                </div>
                              </div>
                              <span className="text-sm font-semibold text-[#EF7F01] tabular-nums shrink-0">
                                {arrearsTotal.toLocaleString('fr-FR')} FCFA
                              </span>
                            </button>
                          )}
                        </div>

                        <div className="pt-1 space-y-3">
                          <Button
                            variant="primary"
                            size="lg"
                            fullWidth
                            loading={submitting}
                            onClick={handlePay}
                            rightIcon={<ArrowRight className="w-4 h-4" />}
                            className="tabular-nums"
                          >
                            {submitting
                              ? 'Redirection sécurisée...'
                              : `Payer ${activeAmount.toLocaleString('fr-FR')} FCFA`}
                          </Button>

                          <div className="flex items-center justify-between text-[11px] text-cnam-muted px-0.5">
                            <span className="inline-flex items-center gap-1 text-cnam-green font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Frais : 0 FCFA
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Lock className="w-3 h-3 text-cnam-subtle" /> Passerelle CNAM
                            </span>
                          </div>

                          <div className="text-[10px] text-cnam-subtle text-center">
                            Wave · Orange Money · MTN MoMo · Moov Money
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                {/* STEP 99: REJECTED LINK */}
                {!loading && step === 99 && (
                  <div className="py-4 text-center space-y-5">
                    <div className="w-11 h-11 bg-amber-50 text-[#EF7F01] rounded-xl flex items-center justify-center mx-auto border border-amber-200/80">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-cnam-ink tracking-wide uppercase">
                        Lien désactivé
                      </h3>
                      <p className="text-xs text-cnam-muted mt-1.5 leading-relaxed">
                        {rejectSuccessMessage ||
                          'Le lien est désactivé, la CNAM a été alertée et ce numéro a été signalé pour mise à jour.'}
                      </p>
                    </div>
                    <div className="bg-cnam-surface-subtle p-4 rounded-xl border border-cnam-border-light text-left text-xs text-cnam-secondary space-y-1">
                      <p className="font-semibold text-cnam-ink">Mesure de sécurité appliquée</p>
                      <p className="text-[11px] leading-relaxed">
                        Aucun paiement ne peut être effectué via ce lien. Pour toute assistance, contactez le centre de relation client CNAM.
                      </p>
                    </div>
                    <a
                      href="tel:1395"
                      className="w-full h-11 px-4 bg-cnam-blue hover:bg-cnam-blue-hover text-white rounded-xl text-xs font-medium shadow-button flex items-center justify-center gap-2 transition"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Assistance CNAM (1395)</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Reject Identity Confirmation Modal */}
        <Modal
          open={confirmRejectModal}
          onClose={() => setConfirmRejectModal(false)}
          title="Confirmer le signalement"
          description="Ce lien sera immédiatement désactivé et la CNAM sera alertée."
          maxWidth="sm"
          footer={
            <>
              <Button variant="secondary" size="md" onClick={() => setConfirmRejectModal(false)}>
                Annuler
              </Button>
              <Button
                variant="danger"
                size="md"
                loading={submitting}
                onClick={handleRejectNotMe}
              >
                Confirmer
              </Button>
            </>
          }
        >
          <p className="text-xs text-cnam-secondary leading-relaxed">
            En confirmant, ce numéro de téléphone sera signalé au référentiel CNAM pour vérification et mise à jour. Aucun paiement ne pourra être réalisé via ce lien.
          </p>
        </Modal>
      </main>

      <footer className="text-center py-4 text-[11px] text-cnam-muted border-t border-cnam-border-light bg-white print:hidden">
        <div className="max-w-md mx-auto px-4">
          Caisse Nationale d'Assurance Maladie (CNAM) · Assistance <strong className="text-cnam-ink">1395</strong>
        </div>
      </footer>
    </div>
  );
};
