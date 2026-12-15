import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  IdentityApiError,
  type IdentityApiClient,
  type PlatformInstitutionAdminView,
  type PlatformInstitutionView,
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
} from '@school-manager/ui';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function InstitutionsSection({ api }: { api: IdentityApiClient }) {
  const { t, tError, tStatus } = useI18n();
  const [institutions, setInstitutions] = useState<PlatformInstitutionView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [creating, setCreating] = useState(false);

  const [managingInst, setManagingInst] =
    useState<PlatformInstitutionView | null>(null);
  const [admins, setAdmins] = useState<PlatformInstitutionAdminView[]>([]);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [appointEmail, setAppointEmail] = useState('');
  const [appointAlias, setAppointAlias] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalNotice, setModalNotice] = useState<string | null>(null);

  const loadInstitutions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.platform.listInstitutions();
      setInstitutions(list);
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setLoading(false);
    }
  }, [api, tError]);

  useEffect(() => {
    void loadInstitutions();
  }, [loadInstitutions]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      await api.platform.createInstitution({ name, slug });
      setName('');
      setSlug('');
      setSlugTouched(false);
      setNotice(t('admin.institutions.created'));
      await loadInstitutions();
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (inst: PlatformInstitutionView) => {
    setError(null);
    setNotice(null);
    try {
      await api.platform.updateInstitution(inst.id, {
        status: inst.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
      });
      setNotice(t('admin.institutions.updated'));
      await loadInstitutions();
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    }
  };

  const openAdminsModal = async (inst: PlatformInstitutionView) => {
    setManagingInst(inst);
    setModalError(null);
    setModalNotice(null);
    setAppointEmail('');
    setAppointAlias('');
    setAdminsLoading(true);
    try {
      const list = await api.platform.listInstitutionAdmins(inst.id);
      setAdmins(list);
    } catch (err) {
      setModalError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setAdminsLoading(false);
    }
  };

  const handleAppoint = async (e: FormEvent) => {
    e.preventDefault();
    if (!managingInst) return;
    setModalError(null);
    setModalNotice(null);
    try {
      await api.platform.appointInstitutionAdmin(managingInst.id, {
        email: appointEmail,
        localAlias: appointAlias.trim() || null,
      });
      setAppointEmail('');
      setAppointAlias('');
      setModalNotice(t('admin.institutions.appointed'));
      const list = await api.platform.listInstitutionAdmins(managingInst.id);
      setAdmins(list);
    } catch (err) {
      setModalError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    }
  };

  const handleRevokeAdmin = async (accountId: string) => {
    if (!managingInst) return;
    setModalError(null);
    setModalNotice(null);
    try {
      await api.platform.revokeInstitutionAdmin(managingInst.id, accountId);
      setModalNotice(t('admin.institutions.revoked'));
      const list = await api.platform.listInstitutionAdmins(managingInst.id);
      setAdmins(list);
    } catch (err) {
      setModalError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    }
  };

  return (
    <div className="sm-stack">
      <Card
        title={t('admin.institutions.createTitle')}
        subtitle={t('admin.institutions.subtitle')}
      >
        <form onSubmit={handleCreate} className="sm-stack">
          <div className="sm-grid-2">
            <InputField
              id="inst-name"
              label={t('admin.institutions.name')}
              value={name}
              onChange={(e) => {
                const nextName = e.target.value;
                setName(nextName);
                if (!slugTouched) {
                  setSlug(slugify(nextName));
                }
              }}
              required
            />
            <InputField
              id="inst-slug"
              label={t('admin.institutions.slug')}
              help={t('admin.institutions.slugHelp')}
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              required
            />
          </div>
          <div className="sm-row">
            <Button type="submit" disabled={creating}>
              {t('common.create')}
            </Button>
          </div>
        </form>
      </Card>

      {error && <Alert tone="error">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <Card
        title={t('admin.institutions.title')}
        actions={
          <Button variant="secondary" size="sm" onClick={() => void loadInstitutions()}>
            {t('common.refresh')}
          </Button>
        }
      >
        {loading ? (
          <p>{t('common.loading')}</p>
        ) : institutions.length === 0 ? (
          <EmptyState
            title={t('admin.institutions.empty')}
            body={t('admin.institutions.subtitle')}
          />
        ) : (
          <div className="sm-table-wrap">
            <table className="sm-table">
              <thead>
                <tr>
                  <th>{t('admin.institutions.name')}</th>
                  <th>{t('admin.institutions.slug')}</th>
                  <th>{t('common.status')}</th>
                  <th>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {institutions.map((inst) => (
                  <tr key={inst.id}>
                    <td>
                      <strong>{inst.name}</strong>
                    </td>
                    <td>
                      <span className="sm-code">{inst.slug}</span>
                    </td>
                    <td>
                      <Badge tone={inst.status === 'ACTIVE' ? 'success' : 'danger'}>
                        {tStatus(inst.status)}
                      </Badge>
                    </td>
                    <td>
                      <div className="sm-row">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void openAdminsModal(inst)}
                        >
                          {t('admin.institutions.manageAdmins')}
                        </Button>
                        <Button
                          variant={inst.status === 'ACTIVE' ? 'danger' : 'secondary'}
                          size="sm"
                          onClick={() => void handleToggleStatus(inst)}
                        >
                          {inst.status === 'ACTIVE'
                            ? t('admin.institutions.suspend')
                            : t('admin.institutions.activate')}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {managingInst && (
        <Modal
          title={`${t('admin.institutions.adminsModalTitle')} — ${managingInst.name}`}
          closeLabel={t('common.close')}
          onClose={() => setManagingInst(null)}
        >
          <div className="sm-stack">
            {modalError && <Alert tone="error">{modalError}</Alert>}
            {modalNotice && <Alert tone="success">{modalNotice}</Alert>}

            <form onSubmit={handleAppoint} className="sm-stack">
              <InputField
                id="appoint-email"
                type="email"
                label={t('admin.institutions.appointEmail')}
                value={appointEmail}
                onChange={(e) => setAppointEmail(e.target.value)}
                required
              />
              <InputField
                id="appoint-alias"
                label={t('common.localAliasOptional')}
                value={appointAlias}
                onChange={(e) => setAppointAlias(e.target.value)}
              />
              <div className="sm-row">
                <Button type="submit">{t('admin.institutions.appointSubmit')}</Button>
              </div>
            </form>

            {adminsLoading ? (
              <p>{t('common.loading')}</p>
            ) : admins.length === 0 ? (
              <p className="sm-help">{t('admin.institutions.noAdmins')}</p>
            ) : (
              <div className="sm-table-wrap">
                <table className="sm-table">
                  <thead>
                    <tr>
                      <th>{t('common.displayName')}</th>
                      <th>{t('common.email')}</th>
                      <th>{t('common.localAlias')}</th>
                      <th>{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {admins.map((admin) => (
                      <tr key={admin.membershipId}>
                        <td>{admin.account.displayName}</td>
                        <td>{admin.account.email}</td>
                        <td>{admin.localAlias ?? t('common.none')}</td>
                        <td>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => void handleRevokeAdmin(admin.account.id)}
                          >
                            {t('admin.institutions.revokeAdmin')}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
