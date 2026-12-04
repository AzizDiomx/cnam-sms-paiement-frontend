import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import { Shield, Users, RefreshCw, Sliders, UserPlus } from 'lucide-react';
import { Pagination } from '../components/Pagination';
import { PaymentSettingsTab } from '../components/PaymentSettingsTab';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  FormField,
  Input,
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
} from '../../design-system';

export const AdminPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab') as 'users' | 'settings' | 'audit' | null;
  const [tab, setTab] = useState<'users' | 'settings' | 'audit'>(urlTab || 'settings');

  useEffect(() => {
    if (urlTab && ['users', 'settings', 'audit'].includes(urlTab)) {
      setTab(urlTab);
    }
  }, [urlTab]);

  const handleTabChange = (newTab: 'users' | 'settings' | 'audit') => {
    setTab(newTab);
    setSearchParams({ tab: newTab });
  };

  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPageSize, setUsersPageSize] = useState(10);
  const [auditPage, setAuditPage] = useState(1);
  const [auditPageSize, setAuditPageSize] = useState(15);
  const [loading, setLoading] = useState(true);

  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'OPERATOR' | 'SUPERVISOR' | 'ADMIN'>('OPERATOR');
  const [newPass, setNewPass] = useState('Cnam@2026!');
  const [creating, setCreating] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [uRes, aRes] = await Promise.all([api.get('/users'), api.get('/audit')]);
      setUsers(uRes.data || []);
      setAuditLogs(aRes.data.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setSuccess(null);

    try {
      await api.post('/users', {
        email: newEmail,
        fullName: newName,
        role: newRole,
        password: newPass,
      });
      setSuccess(`Utilisateur ${newEmail} créé avec succès.`);
      setNewEmail('');
      setNewName('');
      fetchData();
    } catch (err: any) {
      alert(`Erreur : ${err.response?.data?.message || err.message}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administration & audit"
        description="Paramétrage des règles de paiement, gestion des habilitations agents CNAM et traçabilité réglementaire ARTCI."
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

      {success && (
        <Alert variant="success" onDismiss={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <Tabs
        activeId={tab}
        onChange={(id) => handleTabChange(id as 'users' | 'settings' | 'audit')}
        items={[
          {
            id: 'settings',
            label: 'Règles de paiement & acomptes',
            icon: <Sliders className="w-3.5 h-3.5" />,
          },
          {
            id: 'users',
            label: 'Comptes utilisateurs',
            icon: <Users className="w-3.5 h-3.5" />,
            count: users.length,
          },
          {
            id: 'audit',
            label: "Journal d'audit ARTCI",
            icon: <Shield className="w-3.5 h-3.5" />,
            count: auditLogs.length,
          },
        ]}
      />

      {tab === 'settings' ? (
        <PaymentSettingsTab />
      ) : tab === 'users' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Users Table */}
          <div className="lg:col-span-8">
            <TableContainer>
              <div className="px-4 py-3 border-b border-cnps-border-light flex items-center justify-between">
                <span className="text-xs font-semibold text-cnps-ink">
                  Utilisateurs CNAM habilités
                </span>
                <span className="text-[11px] text-cnps-muted tabular-nums">
                  {users.length} compte{users.length > 1 ? 's' : ''}
                </span>
              </div>

              <TableScroll>
                <Table>
                  <Thead>
                    <tr>
                      <Th>Nom & prénoms</Th>
                      <Th>Email officiel</Th>
                      <Th>Rôle</Th>
                      <Th>Statut</Th>
                      <Th className="text-right">Création</Th>
                    </tr>
                  </Thead>
                  <Tbody>
                    {users
                      .slice((usersPage - 1) * usersPageSize, usersPage * usersPageSize)
                      .map((u) => (
                        <Tr key={u.id}>
                          <Td className="font-medium text-cnps-ink">{u.fullName || '—'}</Td>
                          <Td className="font-mono text-[11px] text-cnps-secondary">{u.email}</Td>
                          <Td>
                            <Badge
                              variant={
                                u.role === 'ADMIN'
                                  ? 'purple'
                                  : u.role === 'SUPERVISOR'
                                  ? 'brand'
                                  : 'success'
                              }
                            >
                              {u.role}
                            </Badge>
                          </Td>
                          <Td>
                            <Badge variant={u.isActive ? 'success' : 'danger'} dot>
                              {u.isActive ? 'Actif' : 'Inactif'}
                            </Badge>
                          </Td>
                          <Td className="text-right text-cnps-muted tabular-nums">
                            {new Date(u.createdAt).toLocaleDateString('fr-FR')}
                          </Td>
                        </Tr>
                      ))}
                  </Tbody>
                </Table>
              </TableScroll>

              <Pagination
                currentPage={usersPage}
                totalPages={Math.ceil(users.length / usersPageSize) || 1}
                totalItems={users.length}
                pageSize={usersPageSize}
                onPageChange={setUsersPage}
                onPageSizeChange={setUsersPageSize}
                pageSizeOptions={[5, 10, 20]}
              />
            </TableContainer>
          </div>

          {/* New User Form */}
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-cnps-blue" />
                <span>Nouveau compte</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <FormField label="Nom complet" required>
                  <Input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ex: Jean-Marc Kouamé"
                    required
                  />
                </FormField>

                <FormField label="Email professionnel" required>
                  <Input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="agent@cnam.ci"
                    required
                  />
                </FormField>

                <FormField label="Rôle applicatif">
                  <Select
                    value={newRole}
                    onChange={(e: any) => setNewRole(e.target.value)}
                  >
                    <option value="OPERATOR">OPERATOR (Agent)</option>
                    <option value="SUPERVISOR">SUPERVISOR (Superviseur)</option>
                    <option value="ADMIN">ADMIN (Administrateur)</option>
                  </Select>
                </FormField>

                <FormField label="Mot de passe temporaire" required>
                  <Input
                    type="text"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    className="font-mono"
                    required
                  />
                </FormField>

                <Button type="submit" variant="primary" size="md" fullWidth loading={creating}>
                  Créer le compte
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : (
        <TableContainer>
          <div className="px-4 py-3 border-b border-cnps-border-light flex items-center justify-between">
            <span className="text-xs font-semibold text-cnps-ink">
              Traçabilité des opérations sensibles (Loi n° 2013-450 ARTCI)
            </span>
          </div>

          <TableScroll>
            <Table>
              <Thead>
                <tr>
                  <Th>Action</Th>
                  <Th>Entité</Th>
                  <Th>Métadonnées</Th>
                  <Th>Adresse IP</Th>
                  <Th className="text-right">Horodatage</Th>
                </tr>
              </Thead>
              <Tbody>
                {auditLogs
                  .slice((auditPage - 1) * auditPageSize, auditPage * auditPageSize)
                  .map((log) => (
                    <Tr key={log.id}>
                      <Td>
                        <Badge variant="brand" mono>
                          {log.action}
                        </Badge>
                      </Td>
                      <Td className="font-medium text-cnps-ink">{log.entity}</Td>
                      <Td className="text-cnps-muted font-mono text-[11px] max-w-sm truncate">
                        {JSON.stringify(log.meta)}
                      </Td>
                      <Td className="font-mono text-[11px] text-cnps-muted">
                        {log.ip || '127.0.0.1'}
                      </Td>
                      <Td className="text-right text-cnps-muted whitespace-nowrap tabular-nums">
                        {new Date(log.createdAt).toLocaleString('fr-FR')}
                      </Td>
                    </Tr>
                  ))}
                {auditLogs.length === 0 && (
                  <TableEmpty
                    colSpan={5}
                    icon={<Shield className="w-5 h-5" />}
                    title="Aucun événement d'audit"
                    description="Les opérations sensibles seront automatiquement journalisées ici."
                  />
                )}
              </Tbody>
            </Table>
          </TableScroll>

          <Pagination
            currentPage={auditPage}
            totalPages={Math.ceil(auditLogs.length / auditPageSize) || 1}
            totalItems={auditLogs.length}
            pageSize={auditPageSize}
            onPageChange={setAuditPage}
            onPageSizeChange={setAuditPageSize}
            pageSizeOptions={[10, 15, 25, 50]}
          />
        </TableContainer>
      )}
    </div>
  );
};
