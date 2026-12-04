import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  Edit3,
  RefreshCw,
  Plus,
  Save,
  Trash2,
  Check,
  Smartphone,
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
  Textarea,
} from '../../design-system';

export const TemplatesPage: React.FC = () => {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [editBody, setEditBody] = useState('');
  const [saving, setSaving] = useState(false);

  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBody, setNewBody] = useState('');
  const [creating, setCreating] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const res = await api.get('/templates');
      setTemplates(res.data || []);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const openEdit = (tpl: any) => {
    setEditingTemplate(tpl);
    setEditBody(tpl.body);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate) return;

    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      await api.patch(`/templates/${editingTemplate.id}`, { body: editBody });
      setSuccessMsg('Modèle mis à jour avec succès.');
      setEditingTemplate(null);
      fetchTemplates();
    } catch (err: any) {
      setErrorMsg(`Erreur : ${err.response?.data?.message || err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newBody.trim()) {
      setErrorMsg('Veuillez renseigner le nom et le texte du modèle.');
      return;
    }

    setCreating(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      await api.post('/templates', {
        name: newName.trim().toUpperCase().replace(/\s+/g, '_'),
        body: newBody.trim(),
        active: true,
      });
      setSuccessMsg(`Modèle "${newName.trim().toUpperCase()}" créé avec succès.`);
      setIsCreating(false);
      setNewName('');
      setNewBody('');
      fetchTemplates();
    } catch (err: any) {
      setErrorMsg(`Erreur lors de la création : ${err.response?.data?.message || err.message}`);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Confirmez-vous la suppression définitive du modèle "${name}" ?`)) {
      return;
    }

    setDeletingId(id);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      await api.delete(`/templates/${id}`);
      setSuccessMsg(`Modèle "${name}" supprimé.`);
      fetchTemplates();
    } catch (err: any) {
      setErrorMsg(`Erreur lors de la suppression : ${err.response?.data?.message || err.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  const computePreview = (text: string) => {
    if (!text) return 'Votre aperçu SMS apparaîtra ici...';
    return text
      .replace(/{nom}/g, 'TIEHOULE Gautier')
      .replace(/{montant}/g, '1 000')
      .replace(/{periode}/g, 'octobre 2026')
      .replace(/{echeance}/g, '15/10/2026')
      .replace(/{lien}/g, 'https://cnam.ci/p/8K2Q')
      .replace(/{reference}/g, 'CMU-1026-4521')
      .replace(/{date}/g, '14/10/2026');
  };

  const isSystemTemplate = (name: string) =>
    ['RAPPEL_ECHEANCE_J7', 'CONFIRMATION_PAIEMENT'].includes(name);

  const availableVariables = [
    { key: 'nom', desc: 'Nom' },
    { key: 'montant', desc: 'Montant' },
    { key: 'periode', desc: 'Période' },
    { key: 'echeance', desc: 'Échéance' },
    { key: 'lien', desc: 'Lien' },
    { key: 'reference', desc: 'Quittance' },
    { key: 'date', desc: 'Date' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Modèles de messages SMS"
        description="Textes officiels approuvés CNAM avec injection sécurisée des variables dynamiques ({nom}, {montant}, {lien})."
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={fetchTemplates}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Actualiser
            </Button>
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => {
                setIsCreating(true);
                setNewName('');
                setNewBody(
                  'Bonjour M/Mme {nom}, votre cotisation CNAM CMU de {periode} ({montant} FCFA) arrive a echeance le {echeance}. Payez en 1 clic : {lien}'
                );
              }}
            >
              Nouveau modèle
            </Button>
          </>
        }
      />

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

      {/* Template Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {templates.map((tpl) => {
          const isSys = isSystemTemplate(tpl.name);
          const charCount = tpl.body.length;
          const segments = Math.ceil(charCount / 160) || 1;

          return (
            <Card key={tpl.id} variant="default" padding="md" className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-cnps-ink">
                    {tpl.name}
                  </span>
                  <Badge variant={isSys ? 'brand' : 'success'}>
                    {isSys ? 'Système CNAM' : 'Personnalisé'}
                  </Badge>
                </div>

                <p className="text-xs text-cnps-secondary leading-relaxed bg-cnps-surface-subtle p-3.5 rounded-lg border border-cnps-border-light">
                  {tpl.body}
                </p>

                <div className="flex items-center justify-between text-[11px] text-cnps-muted tabular-nums">
                  <span>
                    {charCount} caractères · {segments} segment{segments > 1 ? 's' : ''}
                  </span>
                  <Badge variant="success" dot>
                    Actif
                  </Badge>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-cnps-border-light">
                <div>
                  {!isSys && (
                    <Button
                      variant="danger-subtle"
                      size="xs"
                      onClick={() => handleDelete(tpl.id, tpl.name)}
                      loading={deletingId === tpl.id}
                      leftIcon={<Trash2 className="w-3 h-3" />}
                    >
                      Supprimer
                    </Button>
                  )}
                </div>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => openEdit(tpl)}
                  leftIcon={<Edit3 className="w-3 h-3" />}
                >
                  Modifier
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Create Modal */}
      <Modal
        open={isCreating}
        onClose={() => setIsCreating(false)}
        title="Nouveau modèle SMS"
        description="Disponible immédiatement pour les envois unitaires et les campagnes."
        icon={<Plus className="w-4 h-4" />}
        maxWidth="2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField
            label="Identifiant du modèle"
            required
            hint="En majuscules et sans espaces (ex: RELANCE_COMMERCANTS_J3)."
          >
            <Input
              type="text"
              placeholder="RAPPEL_J3_COMMERCANTS"
              value={newName}
              onChange={(e) => setNewName(e.target.value.toUpperCase().replace(/\s+/g, '_'))}
              className="font-mono text-cnps-blue"
              required
            />
          </FormField>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-cnps-ink">
              Variables dynamiques (cliquer pour insérer)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {availableVariables.map((v) => (
                <button
                  type="button"
                  key={v.key}
                  onClick={() => setNewBody((prev) => `${prev} {${v.key}}`)}
                  className="px-2 py-1 bg-cnps-blue-soft/70 text-cnps-blue hover:bg-cnps-blue-soft rounded-md font-mono text-[11px] font-medium transition border border-cnps-blue/15 cursor-pointer"
                >
                  +{'{' + v.key + '}'} <span className="font-sans text-[10px] opacity-70">({v.desc})</span>
                </button>
              ))}
            </div>
          </div>

          <FormField
            label="Texte du SMS"
            required
            labelRight={
              <span className="font-mono tabular-nums">
                {newBody.length} car. · {Math.ceil(newBody.length / 160) || 1} seg.
              </span>
            }
          >
            <Textarea
              rows={4}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Saisissez le texte du message..."
              required
            />
          </FormField>

          <div className="p-3.5 rounded-xl bg-cnps-surface-subtle border border-cnps-border-light space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-cnps-muted">
              <Smartphone className="w-3.5 h-3.5 text-cnps-blue" />
              Aperçu final pour l'assuré
            </div>
            <div className="bg-white p-3 rounded-lg border border-cnps-border-light text-xs text-cnps-ink leading-relaxed">
              {computePreview(newBody)}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="md" onClick={() => setIsCreating(false)}>
              Annuler
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={creating}
              leftIcon={<Check className="w-3.5 h-3.5" />}
            >
              Enregistrer et activer
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        open={Boolean(editingTemplate)}
        onClose={() => setEditingTemplate(null)}
        title={
          <span>
            Modifier <span className="font-mono text-cnps-blue">{editingTemplate?.name}</span>
          </span>
        }
        description="Les modifications s'appliqueront immédiatement aux futurs envois."
        maxWidth="xl"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-cnps-ink">
              Variables autorisées
            </span>
            <div className="flex flex-wrap gap-1.5">
              {availableVariables.map((v) => (
                <button
                  type="button"
                  key={v.key}
                  onClick={() => setEditBody((prev) => `${prev} {${v.key}}`)}
                  className="px-2 py-1 bg-cnps-blue-soft/70 text-cnps-blue hover:bg-cnps-blue-soft rounded-md font-mono text-[11px] font-medium transition border border-cnps-blue/15 cursor-pointer"
                >
                  +{'{' + v.key + '}'}
                </button>
              ))}
            </div>
          </div>

          <FormField
            label="Corps du SMS"
            required
            labelRight={
              <span className="font-mono tabular-nums">
                {editBody.length} car. · {Math.ceil(editBody.length / 160) || 1} seg.
              </span>
            }
          >
            <Textarea
              rows={5}
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              required
            />
          </FormField>

          <div className="p-3.5 rounded-xl bg-cnps-surface-subtle border border-cnps-border-light space-y-1">
            <span className="text-[11px] font-medium text-cnps-muted block">Aperçu en direct</span>
            <p className="text-xs text-cnps-ink leading-relaxed">{computePreview(editBody)}</p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="md" onClick={() => setEditingTemplate(null)}>
              Annuler
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={saving}
              leftIcon={<Save className="w-3.5 h-3.5" />}
            >
              Enregistrer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
