import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { OfficialReceiptCard } from './OfficialReceiptCard';
import cnamLogo from '@/assets/cnam-logo.png';
import {
  XCircle,
  ShieldCheck,
  ArrowLeft,
  RefreshCw,
  Clock,
  Lock,
} from 'lucide-react';
import { Alert, Badge, Button } from '../design-system';

export const PaymentCallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const orderId = searchParams.get('order_id') || '';
  const statusId = searchParams.get('status_id') || '';
  const transactionId = searchParams.get('transaction_id') || '';
  const transactionAmount =
    searchParams.get('transaction_amount') ||
    searchParams.get('paid_transaction_amount') ||
    '';
  const wallet = searchParams.get('wallet') || searchParams.get('wallet_alias') || '';

  const [paymentStatus, setPaymentStatus] = useState<
    'CHECKING' | 'SUCCESS' | 'FAILED' | 'PENDING_TIMEOUT'
  >('CHECKING');
  const [paymentDetails, setPaymentDetails] = useState<any>(null);
  const [, setPollCount] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const pollIntervalRef = useRef<any>(null);
  const MAX_POLLS = 15;

  const checkStatus = async (currentPoll: number) => {
    if (!orderId) {
      setPaymentStatus('FAILED');
      setErrorMessage('Référence de commande manquante dans la requête.');
      return;
    }

    try {
      const res = await api.get(`/public/pay/order/${encodeURIComponent(orderId)}/status`);
      const data = res.data;

      if (data?.hasPayment) {
        setPaymentDetails(data);

        if (data.status === 'SUCCESS') {
          setPaymentStatus('SUCCESS');
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          return;
        }

        if (data.status === 'FAILED') {
          setPaymentStatus('FAILED');
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          return;
        }
      }

      if (statusId === '0' || statusId === '2' || statusId === '5' || statusId === '6') {
        setPaymentStatus('FAILED');
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        return;
      }

      if (currentPoll >= MAX_POLLS) {
        setPaymentStatus(statusId === '1' ? 'SUCCESS' : 'PENDING_TIMEOUT');
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      }
    } catch (err: any) {
      console.warn('Erreur lors de la vérification de statut:', err);
      if (currentPoll >= MAX_POLLS) {
        setPaymentStatus(statusId === '1' ? 'SUCCESS' : 'PENDING_TIMEOUT');
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      }
    }
  };

  useEffect(() => {
    if (!orderId) {
      setPaymentStatus('FAILED');
      setErrorMessage('Numéro de commande introuvable.');
      return;
    }

    let currentAttempt = 0;
    checkStatus(currentAttempt);

    pollIntervalRef.current = setInterval(() => {
      currentAttempt += 1;
      setPollCount(currentAttempt);
      checkStatus(currentAttempt);
    }, 2500);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [orderId]);

  const handleManualRefresh = () => {
    setPaymentStatus('CHECKING');
    setPollCount(0);
    checkStatus(0);
  };

  const displayAmount =
    paymentDetails?.amount != null
      ? Number(paymentDetails.amount).toLocaleString('fr-FR')
      : transactionAmount
      ? Number(transactionAmount).toLocaleString('fr-FR')
      : '—';

  return (
    <div className="min-h-screen bg-cnam-bg flex flex-col justify-between font-sans text-cnam-ink antialiased">
      <div className="h-[3px] w-full flex print:hidden">
        <div className="flex-1 bg-[#009DE0]" />
        <div className="w-20 bg-[#EF7F01]" />
        <div className="w-20 bg-[#009A44]" />
      </div>

      <header className="bg-white/95 backdrop-blur-sm border-b border-cnam-border/80 sticky top-0 z-40 print:hidden">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={cnamLogo} alt="CNAM CMU" className="h-9 w-auto object-contain shrink-0" />
            <div className="min-w-0 border-l border-cnam-border pl-2.5">
              <div className="font-display text-sm font-bold text-cnam-blue tracking-wide truncate leading-none">
                CNAM · CMU
              </div>
              <div className="text-[10px] text-cnam-muted truncate mt-0.5">
                Confirmation de règlement
              </div>
            </div>
          </div>
          <Badge variant="success" className="text-[10px] shrink-0">
            <Lock className="w-2.5 h-2.5" />
            Sécurisé
          </Badge>
        </div>
      </header>

      <main className="w-full max-w-xl mx-auto px-4 py-8 flex-1 flex flex-col justify-center">
        {paymentStatus === 'SUCCESS' ? (
          <OfficialReceiptCard
            orderId={orderId || paymentDetails?.orderId || 'ORD_CMU'}
            transactionId={paymentDetails?.transactionId || transactionId}
            amount={
              paymentDetails?.amount != null
                ? Number(paymentDetails.amount)
                : transactionAmount
                ? parseInt(transactionAmount, 10)
                : 1
            }
            period={paymentDetails?.period}
            clientName={paymentDetails?.clientName}
            cnpsNumber={paymentDetails?.cnpsNumber}
            paymentMethod={paymentDetails?.method || wallet}
            paidAt={paymentDetails?.date}
            totalAmount={paymentDetails?.totalAmount}
            totalPaid={paymentDetails?.totalPaid}
            remainingAmount={paymentDetails?.remainingAmount}
            isPartial={paymentDetails?.isPartial}
            onFinish={() => navigate('/')}
          />
        ) : (
          <div className="w-full max-w-md mx-auto bg-white rounded-2xl border border-cnam-border shadow-card overflow-hidden">
            {paymentStatus === 'CHECKING' && (
              <div className="p-6 sm:p-8 text-center space-y-5">
                <div className="w-12 h-12 rounded-xl bg-cnam-blue-soft text-cnam-blue flex items-center justify-center mx-auto">
                  <RefreshCw className="w-6 h-6 animate-spin" />
                </div>

                <div>
                  <h2 className="font-display text-lg font-bold text-cnam-ink tracking-wide uppercase">
                    Vérification de votre paiement...
                  </h2>
                  <p className="text-xs text-cnam-muted mt-1.5 leading-relaxed">
                    Nous confirmons le débit auprès de la passerelle monétique pour éditer votre quittance CMU officielle.
                  </p>
                </div>

                <div className="bg-cnam-surface-subtle rounded-xl p-4 border border-cnam-border-light text-xs text-left space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-cnam-muted">Référence commande</span>
                    <span className="font-mono font-semibold text-cnam-ink">
                      {orderId || 'En cours...'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-cnam-muted">Contrôle sécurité</span>
                    <span className="text-cnam-green font-medium inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Passerelle certifiée
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-cnam-subtle">
                  Veuillez ne pas fermer cette page pendant le traitement.
                </p>
              </div>
            )}

            {paymentStatus === 'PENDING_TIMEOUT' && (
              <div className="p-6 space-y-5">
                <div className="text-center space-y-2">
                  <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#EF7F01] border border-amber-200/80 flex items-center justify-center mx-auto">
                    <Clock className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-cnam-ink tracking-wide uppercase">
                    Traitement en cours
                  </h2>
                  <p className="text-xs text-cnam-muted leading-relaxed">
                    La transaction est en cours de validation par votre opérateur mobile.
                  </p>
                </div>

                <Alert variant="warning" title="Confirmation en attente">
                  Si vous avez saisi votre code secret, votre règlement sera confirmé automatiquement par SMS sous quelques minutes.
                </Alert>

                <div className="bg-cnam-surface-subtle rounded-xl p-4 border border-cnam-border-light space-y-2 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-cnam-muted">Référence commande</span>
                    <span className="font-mono font-semibold text-cnam-ink">{orderId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-cnam-muted">Montant</span>
                    <span className="font-semibold text-cnam-blue">{displayAmount} FCFA</span>
                  </div>
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={handleManualRefresh}
                  leftIcon={<RefreshCw className="w-4 h-4" />}
                >
                  Actualiser le statut
                </Button>
              </div>
            )}

            {paymentStatus === 'FAILED' && (
              <div className="p-6 space-y-5">
                <div className="text-center space-y-2">
                  <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 border border-rose-200/80 flex items-center justify-center mx-auto">
                    <XCircle className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-cnam-ink tracking-wide uppercase">
                    {statusId === '2' ? 'Solde insuffisant' : 'Transaction non aboutie'}
                  </h2>
                  <p className="text-xs text-cnam-muted leading-relaxed">
                    {statusId === '2'
                      ? 'Le solde de votre compte Mobile Money est insuffisant pour finaliser cette cotisation.'
                      : errorMessage ||
                        'La transaction a été refusée ou interrompue par la passerelle de paiement.'}
                  </p>
                </div>

                <div className="bg-cnam-surface-subtle rounded-xl p-4 border border-cnam-border-light space-y-2 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-cnam-muted">Réf. commande</span>
                    <span className="font-mono font-semibold text-cnam-ink">{orderId || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-cnam-muted">Montant</span>
                    <span className="font-semibold text-rose-600">{displayAmount} FCFA</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-cnam-border-light text-[11px] text-cnam-muted leading-relaxed">
                  Aucun montant n'a été prélevé. Si un débit a eu lieu, la régularisation s'effectue automatiquement sous 15 minutes.
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => window.history.back()}
                  leftIcon={<ArrowLeft className="w-4 h-4" />}
                >
                  Réessayer le règlement
                </Button>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="text-center py-4 text-[11px] text-cnam-muted border-t border-cnam-border-light bg-white print:hidden">
        Centre de Relation Client CNAM : <strong className="text-cnam-ink">1395</strong> (Gratuit)
      </footer>
    </div>
  );
};
