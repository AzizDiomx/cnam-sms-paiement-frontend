import React from 'react';
import cnamLogo from '@/assets/cnam-logo.png';
import { Printer, ShieldCheck, Share2, Check } from 'lucide-react';
import { Badge, Button } from '../design-system';

export interface OfficialReceiptProps {
  orderId: string;
  transactionId?: string;
  amount: number;
  period?: string;
  clientName?: string;
  cnpsNumber?: string;
  paymentMethod?: string;
  paidAt?: string | Date;
  totalAmount?: number;
  totalPaid?: number;
  remainingAmount?: number;
  isPartial?: boolean;
  onFinish?: () => void;
  showFinishButton?: boolean;
}

function formatPeriodText(period?: string): string {
  if (!period) return 'Cotisation CMU';
  if (period.includes('-')) {
    const parts = period.split('-');
    if (parts.length >= 2) {
      const year = parts[0];
      const month = parts[1];
      const months = [
        'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
        'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
      ];
      const monthName = months[parseInt(month, 10) - 1] || month;
      return `${monthName} ${year}`;
    }
  }
  return period;
}

export const OfficialReceiptCard: React.FC<OfficialReceiptProps> = ({
  orderId,
  transactionId,
  amount,
  period,
  clientName,
  cnpsNumber,
  paymentMethod,
  paidAt,
  totalAmount,
  totalPaid,
  remainingAmount,
  isPartial,
}) => {
  const formattedDate = paidAt
    ? new Date(paidAt).toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  const receiptNumber = `CNAM-CMU-${(orderId || 'REC').slice(-8).toUpperCase()}`;

  const operatorName = (() => {
    const m = (paymentMethod || '').toLowerCase();
    if (m.includes('orange') || m === 'om') return 'Orange Money';
    if (m.includes('mtn') || m === 'momo') return 'MTN MoMo';
    if (m.includes('moov')) return 'Moov Money';
    if (m.includes('wave')) return 'Wave';
    if (m.includes('card') || m.includes('cb')) return 'Carte Bancaire';
    return paymentMethod || 'Passerelle Monétique';
  })();

  const handlePrint = () => window.print();

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Quittance Officielle CNAM CMU',
          text: `Quittance de paiement de cotisation CMU n° ${receiptNumber} d'un montant de ${amount?.toLocaleString('fr-FR')} FCFA pour ${clientName || 'Assuré CMU'}.`,
          url: window.location.href,
        });
      } catch {
        // Ignorer si annulé
      }
    } else {
      navigator.clipboard?.writeText(window.location.href);
      alert('Lien de la quittance copié dans le presse-papier.');
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto">
      <div
        id="cnam-official-receipt"
        className="bg-white rounded-2xl border border-cnam-border shadow-card overflow-hidden print:border-none print:shadow-none print:rounded-none"
      >
        {/* Liseré officiel aux couleurs CNAM (Bleu / Orange / Vert) */}
        <div className="h-1.5 w-full flex">
          <div className="flex-1 bg-[#009DE0]" />
          <div className="flex-1 bg-[#EF7F01]" />
          <div className="flex-1 bg-[#009A44]" />
        </div>

        {/* Receipt Header */}
        <div className="p-5 sm:p-6 border-b border-cnam-border-light space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-12 px-2.5 bg-white rounded-xl border border-cnam-border flex items-center justify-center shrink-0">
                <img src={cnamLogo} alt="CNAM CMU" className="h-8 w-auto object-contain" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-base font-bold text-cnam-ink tracking-wide uppercase leading-tight">
                  Caisse Nationale d'Assurance Maladie
                </h1>
                <p className="text-[11px] text-cnam-blue font-medium mt-0.5">
                  Couverture Maladie Universelle (CMU)
                </p>
              </div>
            </div>

            <div className="self-start sm:text-right shrink-0">
              {isPartial ? (
                <Badge variant="warning" dot>
                  Acompte reçu
                </Badge>
              ) : (
                <Badge variant="success" dot>
                  Acquitté · Soldé
                </Badge>
              )}
              <div className="text-[10px] text-cnam-subtle mt-1">Certifié conforme CNAM</div>
            </div>
          </div>

          <div className="pt-4 border-t border-dashed border-cnam-border flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-medium uppercase tracking-wider text-cnam-muted block">
                {isPartial ? 'Quittance de paiement partiel' : 'Quittance de règlement électronique'}
              </span>
              <div className="text-xl font-semibold text-cnam-ink tracking-[-0.02em] tabular-nums mt-0.5">
                {(amount || 0).toLocaleString('fr-FR')}{' '}
                <span className="text-sm font-medium text-cnam-muted">FCFA</span>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-[10px] text-cnam-muted block">N° Quittance</span>
              <Badge variant="brand" mono className="mt-0.5">
                {receiptNumber}
              </Badge>
            </div>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Insured Info */}
          <div className="bg-cnam-surface-subtle rounded-xl p-4 border border-cnam-border-light space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-cnam-border-light">
              <span className="text-xs font-semibold text-cnam-ink">Assuré bénéficiaire</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-cnam-green">
                <Check className="w-3 h-3" /> Droits CMU ouverts
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[11px] text-cnam-muted block">Nom complet</span>
                <span className="font-semibold text-cnam-ink uppercase mt-0.5 block">
                  {clientName || 'Assuré CMU'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-cnam-muted block">N° Sécurité Sociale (CMU)</span>
                <span className="font-mono font-medium text-cnam-blue mt-0.5 block">
                  {cnpsNumber || 'CMU-EN-COURS'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-cnam-muted block">Régime d'affiliation</span>
                <span className="font-medium text-cnam-ink mt-0.5 block">
                  CMU (Couverture Maladie Universelle)
                </span>
              </div>
              <div>
                <span className="text-[11px] text-cnam-muted block">Prestations couvertes</span>
                <span className="font-medium text-cnam-green mt-0.5 block">
                  Consultations · Médicaments · Examens · Hospitalisation
                </span>
              </div>
            </div>
          </div>

          {/* Transaction Ledger */}
          <div className="rounded-xl border border-cnam-border-light overflow-hidden text-xs">
            <div className="bg-cnam-surface-subtle px-4 py-2.5 flex justify-between items-center border-b border-cnam-border-light">
              <span className="font-semibold text-cnam-ink">Détails de l'encaissement</span>
              <span className="text-[10px] text-cnam-muted flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-cnam-green" /> Valeur probante
              </span>
            </div>

            <div className="divide-y divide-cnam-border-light bg-white tabular-nums">
              <div className="px-4 py-2.5 flex justify-between items-center">
                <span className="text-cnam-muted">Période de cotisation</span>
                <span className="font-semibold text-cnam-ink">{formatPeriodText(period)}</span>
              </div>

              <div className="px-4 py-2.5 flex justify-between items-center">
                <span className="text-cnam-muted">
                  {isPartial ? "Montant de l'acompte" : 'Montant réglé'}
                </span>
                <span className="font-semibold text-cnam-ink">
                  {(amount || 0).toLocaleString('fr-FR')} FCFA
                </span>
              </div>

              {isPartial && typeof remainingAmount === 'number' && (
                <>
                  <div className="px-4 py-2.5 flex justify-between items-center bg-amber-50/40">
                    <span className="text-amber-900">Cumul réglé</span>
                    <span className="font-medium text-amber-950">
                      {((totalPaid ?? amount) || 0).toLocaleString('fr-FR')} /{' '}
                      {((totalAmount ?? amount + (remainingAmount || 0)) || 0).toLocaleString('fr-FR')}{' '}
                      FCFA
                    </span>
                  </div>
                  <div className="px-4 py-2.5 flex justify-between items-center bg-amber-50/60">
                    <span className="text-amber-900 font-medium">Reste à solder</span>
                    <span className="font-semibold text-rose-600">
                      {remainingAmount.toLocaleString('fr-FR')} FCFA
                    </span>
                  </div>
                </>
              )}

              <div className="px-4 py-2.5 flex justify-between items-center">
                <span className="text-cnam-muted">Moyen de règlement</span>
                <Badge variant="neutral">{operatorName}</Badge>
              </div>

              <div className="px-4 py-2.5 flex justify-between items-center">
                <span className="text-cnam-muted">Réf. commande CNAM</span>
                <span className="font-mono font-medium text-cnam-ink">{orderId || '—'}</span>
              </div>

              {transactionId && (
                <div className="px-4 py-2.5 flex justify-between items-center">
                  <span className="text-cnam-muted">Réf. transaction</span>
                  <span className="font-mono text-cnam-secondary">{transactionId}</span>
                </div>
              )}

              <div className="px-4 py-2.5 flex justify-between items-center">
                <span className="text-cnam-muted">Date & heure</span>
                <span className="font-medium text-cnam-ink">{formattedDate}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Receipt Footer */}
        <div className="px-6 py-4 bg-cnam-surface-subtle border-t border-cnam-border-light text-center text-[10px] text-cnam-muted space-y-0.5">
          <p className="font-medium text-cnam-ink">
            Caisse Nationale d'Assurance Maladie (CNAM) · Centre de Contact : 1395 (Numéro Gratuit)
          </p>
          <p>Abidjan, Côte d'Ivoire · www.ipscnam.ci</p>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-5 space-y-3 print:hidden">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <Button
            variant="primary"
            size="lg"
            onClick={handlePrint}
            leftIcon={<Printer className="w-4 h-4" />}
            className="flex-1"
          >
            Imprimer / Enregistrer en PDF
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={handleShare}
            leftIcon={<Share2 className="w-4 h-4" />}
          >
            Partager
          </Button>
        </div>

        <p className="text-[11px] text-cnam-muted text-center">
          Un SMS de confirmation a également été envoyé sur votre mobile.
        </p>
      </div>
    </div>
  );
};
