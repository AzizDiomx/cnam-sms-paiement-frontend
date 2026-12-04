import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  Save,
  RotateCcw,
  ShieldCheck,
  Calculator,
  Coins,
  History,
  Lock,
  RefreshCw,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  FormField,
  Input,
  Switch,
  cn,
} from '../../design-system';

interface SystemSetting {
  id: string;
  key: string;
  value: string;
  type: string;
  category: string;
  label: string;
  description?: string;
  updatedBy?: string | null;
  updatedAt: string;
}

export const PaymentSettingsTab: React.FC = () => {
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [simulatedAmount, setSimulatedAmount] = useState<number>(12000);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await api.get('/settings');
      const list: SystemSetting[] = res.data || [];

      const map: Record<string, any> = {};
      list.forEach((item) => {
        if (item.type === 'number') {
          map[item.key] = Number(item.value);
        } else if (item.type === 'boolean') {
          map[item.key] = item.value === 'true' || item.value === '1';
        } else {
          map[item.key] = item.value;
        }
      });
      setSettings(map);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(
        err.response?.data?.message ||
          'Impossible de charger les paramètres système. Vérifiez vos habilitations.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleChange = (key: string, val: any) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
    setSuccessMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const sanitizedSettings = {
        ...settings,
        MIN_PARTIAL_AMOUNT: Number(settings.MIN_PARTIAL_AMOUNT ?? 2500),
        MIN_PARTIAL_PERCENTAGE: Number(settings.MIN_PARTIAL_PERCENTAGE ?? 20),
        PARTIAL_ROUNDING_STEP: Number(settings.PARTIAL_ROUNDING_STEP ?? 0),
        SANDBOX_TEST_THRESHOLD: Number(settings.SANDBOX_TEST_THRESHOLD ?? 200),
        LINK_VALIDITY_DAYS: Math.max(1, Number(settings.LINK_VALIDITY_DAYS ?? 7)),
        MAX_OTP_ATTEMPTS: Math.max(1, Number(settings.MAX_OTP_ATTEMPTS ?? 3)),
      };
      await api.put('/settings', { settings: sanitizedSettings });
      setSuccessMsg('Paramètres de paiement enregistrés et appliqués avec succès.');
      await fetchSettings();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Erreur lors de la sauvegarde des paramètres.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (
      !window.confirm(
        'Voulez-vous rétablir les règles de gestion standard CNAM CMU (RG-02) ?'
      )
    ) {
      return;
    }
    setSettings({
      MIN_PARTIAL_AMOUNT: 2500,
      MIN_PARTIAL_PERCENTAGE: 20,
      PARTIAL_ROUNDING_STEP: 500,
      ENABLE_PARTIAL_PAYMENT: true,
      ENABLE_ARREARS_PAYMENT: true,
      SANDBOX_TEST_THRESHOLD: 200,
      LINK_VALIDITY_DAYS: 7,
      MAX_OTP_ATTEMPTS: 3,
    });
  };

  // Interactive RG-02 simulator computation
  const currentMinBase = Number(settings.MIN_PARTIAL_AMOUNT ?? 2500);
  const currentPercent = Number(settings.MIN_PARTIAL_PERCENTAGE ?? 20);
  const currentStep = Number(settings.PARTIAL_ROUNDING_STEP ?? 0);
  const currentSandbox = Number(settings.SANDBOX_TEST_THRESHOLD ?? 200);

  const rawPercent = simulatedAmount * (currentPercent / 100);
  const simPercentValue =
    currentStep > 1
      ? Math.round(rawPercent / currentStep) * currentStep
      : Math.round(rawPercent);
  const simCalculatedMin =
    simulatedAmount <= currentSandbox ? 1 : Math.max(currentMinBase, simPercentValue);

  if (loading) {
    return (
      <Card padding="lg" className="text-center text-cnps-muted">
        <RefreshCw className="w-5 h-5 animate-spin text-cnps-blue mx-auto mb-2.5" />
        <p className="text-xs font-medium">Chargement des règles de paiement...</p>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {successMsg && (
        <Alert variant="success" onDismiss={() => setSuccessMsg(null)}>
          {successMsg}
        </Alert>
      )}

      {errorMsg && (
        <Alert variant="error" onDismiss={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Settings Sections (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Section 1: Partial payment */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cnps-blue-soft text-cnps-blue flex items-center justify-center shrink-0">
                  <Coins className="w-4 h-4" />
                </div>
                <div>
                  <CardTitle>Paiement partiel & acompte (RG-02)</CardTitle>
                  <CardDescription>
                    Contrôle des montants planchers, pourcentages exigibles et arrondis.
                  </CardDescription>
                </div>
              </div>
              <Switch
                checked={Boolean(settings.ENABLE_PARTIAL_PAYMENT)}
                onChange={(val) => handleChange('ENABLE_PARTIAL_PAYMENT', val)}
                label={settings.ENABLE_PARTIAL_PAYMENT ? 'Actif' : 'Désactivé'}
              />
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  label="Montant plancher minimum"
                  hint="Seuil plancher imposé pour tout acompte (défaut : 2 500 FCFA)."
                >
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    value={
                      settings.MIN_PARTIAL_AMOUNT !== undefined
                        ? settings.MIN_PARTIAL_AMOUNT
                        : 2500
                    }
                    onChange={(e) =>
                      handleChange(
                        'MIN_PARTIAL_AMOUNT',
                        e.target.value === '' ? '' : Number(e.target.value)
                      )
                    }
                    rightAddon="FCFA"
                    className="tabular-nums font-semibold"
                  />
                </FormField>

                <FormField
                  label="Pourcentage minimum de cotisation"
                  hint="Part minimale de la cotisation exigée (défaut : 20%)."
                >
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={
                      settings.MIN_PARTIAL_PERCENTAGE !== undefined
                        ? settings.MIN_PARTIAL_PERCENTAGE
                        : 20
                    }
                    onChange={(e) =>
                      handleChange(
                        'MIN_PARTIAL_PERCENTAGE',
                        e.target.value === '' ? '' : Number(e.target.value)
                      )
                    }
                    rightAddon="%"
                    className="tabular-nums font-semibold"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-cnps-border-light">
                <FormField
                  label="Pas d'arrondi des paliers"
                  hint="Multiple d'arrondi (ex : 500 pour arrondir à 500 F près, ou 0 / 1 pour aucun arrondi)."
                >
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    placeholder="Ex : 500 (ou 0 pour aucun arrondi)"
                    value={
                      settings.PARTIAL_ROUNDING_STEP !== undefined
                        ? settings.PARTIAL_ROUNDING_STEP
                        : 500
                    }
                    onChange={(e) =>
                      handleChange(
                        'PARTIAL_ROUNDING_STEP',
                        e.target.value === '' ? '' : Number(e.target.value)
                      )
                    }
                    rightAddon="FCFA"
                    className="tabular-nums font-semibold"
                  />
                </FormField>

                <FormField
                  label="Seuil de test Sandbox"
                  hint="Sous ce seuil, l'acompte minimal est ramené à 1 FCFA pour les tests."
                >
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    value={
                      settings.SANDBOX_TEST_THRESHOLD !== undefined
                        ? settings.SANDBOX_TEST_THRESHOLD
                        : 200
                    }
                    onChange={(e) =>
                      handleChange(
                        'SANDBOX_TEST_THRESHOLD',
                        e.target.value === '' ? '' : Number(e.target.value)
                      )
                    }
                    rightAddon="FCFA"
                    className="tabular-nums font-semibold"
                  />
                </FormField>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Arrears */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <History className="w-4 h-4" />
                </div>
                <div>
                  <CardTitle>Régularisation des arriérés</CardTitle>
                  <CardDescription>
                    Autoriser ou masquer le règlement des échéances antérieures impayées.
                  </CardDescription>
                </div>
              </div>
              <Switch
                checked={Boolean(settings.ENABLE_ARREARS_PAYMENT)}
                onChange={(val) => handleChange('ENABLE_ARREARS_PAYMENT', val)}
                label={settings.ENABLE_ARREARS_PAYMENT ? 'Actif' : 'Désactivé'}
              />
            </CardHeader>
            <CardContent>
              <p className="text-xs text-cnps-secondary leading-relaxed">
                Lorsque cette option est activée, l'assuré ayant des cotisations antérieures impayées
                voit apparaître l'option <strong className="text-cnps-ink font-semibold">« Régulariser les arriérés »</strong> sur
                son lien de paiement.
              </p>
            </CardContent>
          </Card>

          {/* Section 3: Link validity & OTP */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 text-cnps-secondary flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <CardTitle>Validité des liens & sécurité OTP</CardTitle>
                  <CardDescription>
                    Durée d'expiration des liens SMS et protection anti-bruteforce.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="Validité par défaut du lien SMS"
                hint="Prolongée automatiquement jusqu'à l'échéance si postérieure."
              >
                <Input
                  type="number"
                  min={1}
                  max={365}
                  step={1}
                  value={
                    settings.LINK_VALIDITY_DAYS !== undefined ? settings.LINK_VALIDITY_DAYS : 7
                  }
                  onChange={(e) =>
                    handleChange(
                      'LINK_VALIDITY_DAYS',
                      e.target.value === '' ? '' : Number(e.target.value)
                    )
                  }
                  rightAddon="jours"
                  className="tabular-nums font-semibold"
                />
              </FormField>

              <FormField
                label="Tentatives OTP maximales"
                hint="Saisies incorrectes avant verrouillage temporaire de 30 minutes."
              >
                <Input
                  type="number"
                  min={1}
                  max={20}
                  step={1}
                  value={
                    settings.MAX_OTP_ATTEMPTS !== undefined ? settings.MAX_OTP_ATTEMPTS : 3
                  }
                  onChange={(e) =>
                    handleChange(
                      'MAX_OTP_ATTEMPTS',
                      e.target.value === '' ? '' : Number(e.target.value)
                    )
                  }
                  rightAddon="essais"
                  className="tabular-nums font-semibold"
                />
              </FormField>
            </CardContent>
          </Card>

          {/* Save Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <Button
              variant="secondary"
              size="md"
              onClick={handleResetDefaults}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              className="w-full sm:w-auto"
            >
              Rétablir les valeurs par défaut
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={saving}
              leftIcon={<Save className="w-3.5 h-3.5" />}
              className="w-full sm:w-auto px-6"
            >
              Enregistrer les paramètres
            </Button>
          </div>
        </div>

        {/* Right: Live RG-02 Simulator (4 cols) */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-6">
          <Card variant="elevated" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-cnps-border-light bg-cnps-surface-subtle flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-cnps-blue" />
                <span className="text-xs font-semibold text-cnps-ink">Simulateur RG-02</span>
              </div>
              <Badge variant="brand">Temps réel</Badge>
            </div>

            <div className="p-5 space-y-4">
              <FormField label="Cotisation testée">
                <Input
                  type="number"
                  step={500}
                  value={simulatedAmount}
                  onChange={(e) => setSimulatedAmount(Math.max(1, Number(e.target.value)))}
                  rightAddon="FCFA"
                  className="tabular-nums font-semibold"
                />
              </FormField>

              <div className="flex flex-wrap gap-1.5">
                {[1, 5000, 12000, 25000, 50000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSimulatedAmount(amt)}
                    className={cn(
                      'px-2.5 py-1 rounded-md text-[11px] font-medium tabular-nums transition cursor-pointer border',
                      simulatedAmount === amt
                        ? 'bg-cnps-blue text-white border-cnps-blue'
                        : 'bg-cnps-surface-subtle text-cnps-secondary border-cnps-border hover:border-cnps-border-strong'
                    )}
                  >
                    {amt.toLocaleString('fr-FR')} F
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-cnps-surface-subtle border border-cnps-border-light p-3.5 space-y-2.5 text-xs tabular-nums">
                <div className="flex justify-between items-center text-cnps-secondary">
                  <span>Part ({currentPercent}%)</span>
                  <span className="font-mono font-medium text-cnps-ink">
                    {simPercentValue.toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
                <div className="flex justify-between items-center text-cnps-secondary">
                  <span>Plancher minimum</span>
                  <span className="font-mono font-medium text-cnps-ink">
                    {currentMinBase.toLocaleString('fr-FR')} FCFA
                  </span>
                </div>

                {simulatedAmount <= currentSandbox && (
                  <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200/80 text-[11px] text-cnps-green font-medium">
                    Mode test sandbox actif (≤ {currentSandbox} FCFA) : acompte ramené à 1 FCFA.
                  </div>
                )}

                <div className="pt-2.5 border-t border-cnps-border flex justify-between items-center">
                  <span className="font-semibold text-cnps-ink">Acompte minimal imposé</span>
                  <span className="font-mono text-sm font-semibold text-cnps-blue">
                    {simCalculatedMin.toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#0F172A] text-slate-200 font-mono text-[11px] space-y-1">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-sans">
                  Formule appliquée
                </div>
                <div className="text-emerald-300">
                  max({currentMinBase.toLocaleString('fr-FR')} F, {currentPercent}% cotis.){' '}
                  {currentStep > 1
                    ? `[arrondi ${currentStep.toLocaleString('fr-FR')} F]`
                    : '[sans arrondi]'}
                </div>
              </div>
            </div>
          </Card>

          <Card padding="sm" variant="subtle">
            <div className="flex items-start gap-2.5 text-xs">
              <ShieldCheck className="w-4 h-4 text-cnps-green shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-cnps-ink">Traçabilité ARTCI</div>
                <p className="text-[11px] text-cnps-muted mt-0.5 leading-relaxed">
                  Chaque modification est journalisée et horodatée avec l'identifiant administrateur.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
};
