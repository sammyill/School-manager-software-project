import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  IdentityApiError,
  type IdentityApiClient,
  type InstitutionMemberView,
  type InstitutionMembershipRequestView,
  type InstitutionRoleKey,
  type MembershipRequestStatus,
  type MembershipStatus,
  type MembershipView,
} from '@school-manager/api-client';
import { useI18n } from '@school-manager/i18n';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  InputField,
  Modal,
  SelectField,
} from '@school-manager/ui';

const ALL_INSTITUTION_ROLES: readonly InstitutionRoleKey[] = [
  'student',
  'teacher',
  'institution_admin',
];

function statusTone(
  status: MembershipRequestStatus,
): 'warn' | 'success' | 'danger' | 'neutral' {
  if (status === 'PENDING') return 'warn';
  if (status === 'APPROVED') return 'success';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function InstitutionAdminSection({
  api,
  membership,
  onRefreshProfile,
}: {
  api: IdentityApiClient;
  membership: MembershipView;
  onRefreshProfile: () => Promise<void>;
}) {
  const { t, tError, tRole, tStatus } = useI18n();
  const institutionId = membership.institution.id;

  const [subTab, setSubTab] = useState<'members' | 'requests'>('members');
  const [members, setMembers] = useState<InstitutionMemberView[]>([]);
  const [requests, setRequests] = useState<InstitutionMembershipRequestView[]>([]);
  const [requestStatusFilter, setRequestStatusFilter] = useState<
    MembershipRequestStatus | 'ALL'
  >('PENDING');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add member form
  const [addEmail, setAddEmail] = useState('');
  const [addAlias, setAddAlias] = useState('');
  const [addDisplayName, setAddDisplayName] = useState('');
  const [addInitialPassword, setAddInitialPassword] = useState('');
  const [addRoles, setAddRoles] = useState<InstitutionRoleKey[]>(['student']);
  const [adding, setAdding] = useState(false);

  // Edit member modal
  const [editingMember, setEditingMember] =
    useState<InstitutionMemberView | null>(null);
  const [editAlias, setEditAlias] = useState('');
  const [editStatus, setEditStatus] = useState<MembershipStatus>('ACTIVE');
  const [editRoles, setEditRoles] = useState<InstitutionRoleKey[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [memberList, reqList] = await Promise.all([
        api.institutionAdmin.listMembers(institutionId),
        api.institutionAdmin.listRequests(
          institutionId,
          requestStatusFilter === 'ALL' ? undefined : requestStatusFilter,
        ),
      ]);
      setMembers(memberList);
      setRequests(reqList);
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setLoading(false);
    }
  }, [api, institutionId, requestStatusFilter, tError]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleRoleInList = (
    list: InstitutionRoleKey[],
    role: InstitutionRoleKey,
  ): InstitutionRoleKey[] => {
    if (list.includes(role)) {
      return list.length > 1 ? list.filter((r) => r !== role) : list;
    }
    return [...list, role];
  };

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    setAdding(true);
    setError(null);
    setNotice(null);
    try {
      await api.institutionAdmin.addMember(institutionId, {
        email: addEmail,
        roles: addRoles,
        localAlias: addAlias.trim() || null,
        ...(addDisplayName.trim() ? { displayName: addDisplayName.trim() } : {}),
        ...(addInitialPassword ? { initialPassword: addInitialPassword } : {}),
      });
      setAddEmail('');
      setAddAlias('');
      setAddDisplayName('');
      setAddInitialPassword('');
      setAddRoles(['student']);
      setNotice(t('web.instAdmin.memberAdded'));
      await loadData();
      await onRefreshProfile();
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setAdding(false);
    }
  };

  const openEditModal = (member: InstitutionMemberView) => {
    setEditingMember(member);
    setEditAlias(member.localAlias ?? '');
    setEditStatus(member.status);
    setEditRoles(member.roles.length > 0 ? [...member.roles] : ['student']);
    setModalError(null);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSavingEdit(true);
    setModalError(null);
    try {
      await api.institutionAdmin.updateMember(
        institutionId,
        editingMember.membershipId,
        {
          localAlias: editAlias.trim() || null,
          status: editStatus,
          roles: editRoles,
        },
      );
      setEditingMember(null);
      setNotice(t('web.instAdmin.memberUpdated'));
      await loadData();
      await onRefreshProfile();
    } catch (err) {
      setModalError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleApprove = async (requestId: string) => {
    setError(null);
    setNotice(null);
    try {
      await api.institutionAdmin.approveRequest(institutionId, requestId);
      setNotice(t('web.instAdmin.requestApproved'));
      await loadData();
      await onRefreshProfile();
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    }
  };

  const handleReject = async (requestId: string) => {
    const reason = window.prompt(t('web.instAdmin.rejectPrompt')) ?? null;
    setError(null);
    setNotice(null);
    try {
      await api.institutionAdmin.rejectRequest(institutionId, requestId, reason);
      setNotice(t('web.instAdmin.requestRejected'));
      await loadData();
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    }
  };

  return (
    <div className="sm-stack">
      <Card
        title={`${t('web.instAdmin.title')} — ${membership.institution.name}`}
        subtitle={t('web.instAdmin.subtitle')}
        actions={
          <div className="sm-tabs-inline" role="tablist">
            <button
              type="button"
              role="tab"
              className="sm-tab-pill"
              aria-selected={subTab === 'members'}
              onClick={() => setSubTab('members')}
            >
              {t('web.instAdmin.membersTab')} ({members.length})
            </button>
            <button
              type="button"
              role="tab"
              className="sm-tab-pill"
              aria-selected={subTab === 'requests'}
              onClick={() => setSubTab('requests')}
            >
              {t('web.instAdmin.requestsTab')} ({requests.length})
            </button>
          </div>
        }
      >
        {error && <Alert tone="error">{error}</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
      </Card>

      {subTab === 'members' && (
        <>
          <Card
            title={t('web.instAdmin.addMemberTitle')}
            subtitle={t('web.instAdmin.addMemberHelp')}
          >
            <form onSubmit={handleAddMember} className="sm-stack">
              <div className="sm-grid-2">
                <InputField
                  id="inst-add-email"
                  type="email"
                  label={t('common.email')}
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  required
                />
                <InputField
                  id="inst-add-alias"
                  label={t('common.localAliasOptional')}
                  value={addAlias}
                  onChange={(e) => setAddAlias(e.target.value)}
                />
              </div>

              <div className="sm-grid-2">
                <InputField
                  id="inst-add-name"
                  label={t('web.instAdmin.displayNameOptional')}
                  value={addDisplayName}
                  onChange={(e) => setAddDisplayName(e.target.value)}
                />
                <InputField
                  id="inst-add-password"
                  type="password"
                  label={t('web.instAdmin.initialPassword')}
                  help={t('auth.passwordHint')}
                  value={addInitialPassword}
                  onChange={(e) => setAddInitialPassword(e.target.value)}
                />
              </div>

              <div className="sm-field">
                <span className="sm-label">{t('common.roles')}</span>
                <div className="sm-checkbox-group">
                  {ALL_INSTITUTION_ROLES.map((role) => (
                    <label key={role} className="sm-checkbox-label">
                      <input
                        type="checkbox"
                        checked={addRoles.includes(role)}
                        onChange={() =>
                          setAddRoles((prev) => toggleRoleInList(prev, role))
                        }
                      />
                      <span>{tRole(role)}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="sm-row">
                <Button type="submit" disabled={adding}>
                  {t('web.instAdmin.addMemberSubmit')}
                </Button>
              </div>
            </form>
          </Card>

          <Card
            title={t('web.instAdmin.membersTab')}
            actions={
              <Button variant="secondary" size="sm" onClick={() => void loadData()}>
                {t('common.refresh')}
              </Button>
            }
          >
            {loading ? (
              <p>{t('common.loading')}</p>
            ) : members.length === 0 ? (
              <EmptyState
                title={t('web.instAdmin.noMembers')}
                body={t('web.instAdmin.subtitle')}
              />
            ) : (
              <div className="sm-table-wrap">
                <table className="sm-table">
                  <thead>
                    <tr>
                      <th>{t('common.displayName')}</th>
                      <th>{t('common.localAlias')}</th>
                      <th>{t('common.roles')}</th>
                      <th>{t('common.status')}</th>
                      <th>{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((member) => (
                      <tr key={member.membershipId}>
                        <td>
                          <strong>{member.account.displayName}</strong>
                          <div className="sm-help">{member.account.email}</div>
                        </td>
                        <td>{member.localAlias ?? t('common.none')}</td>
                        <td>
                          <div className="sm-row">
                            {member.roles.map((r) => (
                              <Badge key={r} tone="accent">
                                {tRole(r)}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td>
                          <Badge
                            tone={
                              member.status === 'ACTIVE' ? 'success' : 'danger'
                            }
                          >
                            {tStatus(member.status)}
                          </Badge>
                        </td>
                        <td>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditModal(member)}
                          >
                            {t('common.edit')}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      {subTab === 'requests' && (
        <Card
          title={t('web.instAdmin.requestsTab')}
          actions={
            <div className="sm-row">
              <SelectField
                id="inst-req-status"
                label={t('common.status')}
                value={requestStatusFilter}
                onChange={(e) =>
                  setRequestStatusFilter(
                    e.target.value as MembershipRequestStatus | 'ALL',
                  )
                }
              >
                <option value="PENDING">{tStatus('PENDING')}</option>
                <option value="APPROVED">{tStatus('APPROVED')}</option>
                <option value="REJECTED">{tStatus('REJECTED')}</option>
                <option value="CANCELLED">{tStatus('CANCELLED')}</option>
                <option value="ALL">{t('common.all')}</option>
              </SelectField>
              <Button variant="secondary" size="sm" onClick={() => void loadData()}>
                {t('common.refresh')}
              </Button>
            </div>
          }
        >
          {loading ? (
            <p>{t('common.loading')}</p>
          ) : requests.length === 0 ? (
            <EmptyState
              title={t('web.instAdmin.noRequests')}
              body={t('web.instAdmin.subtitle')}
            />
          ) : (
            <div className="sm-table-wrap">
              <table className="sm-table">
                <thead>
                  <tr>
                    <th>{t('common.displayName')}</th>
                    <th>{t('web.requests.targetRole')}</th>
                    <th>{t('common.note')}</th>
                    <th>{t('common.status')}</th>
                    <th>{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => (
                    <tr key={req.id}>
                      <td>
                        <strong>{req.account.displayName}</strong>
                        <div className="sm-help">{req.account.email}</div>
                      </td>
                      <td>
                        <Badge tone="accent">
                          {tRole(req.requestedRoleKey)}
                        </Badge>
                      </td>
                      <td>{req.note ?? t('common.none')}</td>
                      <td>
                        <Badge tone={statusTone(req.status)}>
                          {tStatus(req.status)}
                        </Badge>
                      </td>
                      <td>
                        {req.status === 'PENDING' ? (
                          <div className="sm-row">
                            <Button
                              size="sm"
                              onClick={() => void handleApprove(req.id)}
                            >
                              {t('web.instAdmin.approve')}
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => void handleReject(req.id)}
                            >
                              {t('web.instAdmin.reject')}
                            </Button>
                          </div>
                        ) : (
                          <span className="sm-help">
                            {req.rejectionReason ?? '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {editingMember && (
        <Modal
          title={`${t('web.instAdmin.editMemberTitle')} — ${editingMember.account.displayName}`}
          closeLabel={t('common.close')}
          onClose={() => setEditingMember(null)}
        >
          <form onSubmit={handleSaveEdit} className="sm-stack">
            {modalError && <Alert tone="error">{modalError}</Alert>}

            <InputField
              id="edit-member-alias"
              label={t('common.localAlias')}
              value={editAlias}
              onChange={(e) => setEditAlias(e.target.value)}
            />

            <SelectField
              id="edit-member-status"
              label={t('common.status')}
              value={editStatus}
              onChange={(e) =>
                setEditStatus(e.target.value as MembershipStatus)
              }
            >
              <option value="ACTIVE">{tStatus('ACTIVE')}</option>
              <option value="SUSPENDED">{tStatus('SUSPENDED')}</option>
            </SelectField>

            <div className="sm-field">
              <span className="sm-label">{t('common.roles')}</span>
              <div className="sm-checkbox-group">
                {ALL_INSTITUTION_ROLES.map((role) => (
                  <label key={role} className="sm-checkbox-label">
                    <input
                      type="checkbox"
                      checked={editRoles.includes(role)}
                      onChange={() =>
                        setEditRoles((prev) => toggleRoleInList(prev, role))
                      }
                    />
                    <span>{tRole(role)}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="sm-row">
              <Button type="submit" disabled={savingEdit}>
                {t('common.save')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditingMember(null)}
              >
                {t('common.cancel')}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
