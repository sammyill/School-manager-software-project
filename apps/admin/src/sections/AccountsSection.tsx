import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  IdentityApiError,
  type IdentityApiClient,
  type PlatformAccountView,
} from '@school-manager/api-client';
import { useI18n } from '@school-manager/i18n';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  InputField,
} from '@school-manager/ui';

export function AccountsSection({ api }: { api: IdentityApiClient }) {
  const { t, tError, tRole, tStatus } = useI18n();
  const [accounts, setAccounts] = useState<PlatformAccountView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [grantSystemAdmin, setGrantSystemAdmin] = useState(false);
  const [creating, setCreating] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.platform.listAccounts();
      setAccounts(list);
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setLoading(false);
    }
  }, [api, tError]);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      await api.platform.createAccount({
        email,
        displayName,
        password,
        grantSystemAdmin,
      });
      setEmail('');
      setDisplayName('');
      setPassword('');
      setGrantSystemAdmin(false);
      setNotice(t('admin.accounts.created'));
      await loadAccounts();
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (acc: PlatformAccountView) => {
    setError(null);
    setNotice(null);
    try {
      await api.platform.updateAccount(acc.id, {
        status: acc.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
      });
      setNotice(t('admin.accounts.updated'));
      await loadAccounts();
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    }
  };

  const handleToggleSysAdmin = async (acc: PlatformAccountView) => {
    setError(null);
    setNotice(null);
    const hasRole = acc.platformRoles.includes('system_admin');
    try {
      if (hasRole) {
        await api.platform.revokeSystemAdmin(acc.id);
      } else {
        await api.platform.grantSystemAdmin(acc.id);
      }
      setNotice(t('admin.accounts.updated'));
      await loadAccounts();
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    }
  };

  return (
    <div className="sm-stack">
      <Card
        title={t('admin.accounts.createTitle')}
        subtitle={t('admin.accounts.subtitle')}
      >
        <form onSubmit={handleCreate} className="sm-stack">
          <div className="sm-grid-3">
            <InputField
              id="acc-email"
              type="email"
              label={t('common.email')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <InputField
              id="acc-display-name"
              label={t('common.displayName')}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
            <InputField
              id="acc-password"
              type="password"
              label={t('common.password')}
              help={t('auth.passwordHint')}
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <label className="sm-checkbox-label">
            <input
              type="checkbox"
              checked={grantSystemAdmin}
              onChange={(e) => setGrantSystemAdmin(e.target.checked)}
            />
            <span>{t('admin.accounts.grantSysAdminCheckbox')}</span>
          </label>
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
        title={t('admin.accounts.title')}
        actions={
          <Button variant="secondary" size="sm" onClick={() => void loadAccounts()}>
            {t('common.refresh')}
          </Button>
        }
      >
        {loading ? (
          <p>{t('common.loading')}</p>
        ) : accounts.length === 0 ? (
          <EmptyState
            title={t('admin.accounts.empty')}
            body={t('admin.accounts.subtitle')}
          />
        ) : (
          <div className="sm-table-wrap">
            <table className="sm-table">
              <thead>
                <tr>
                  <th>{t('common.displayName')}</th>
                  <th>{t('common.email')}</th>
                  <th>{t('common.status')}</th>
                  <th>{t('common.roles')}</th>
                  <th>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((acc) => {
                  const isSysAdmin = acc.platformRoles.includes('system_admin');
                  return (
                    <tr key={acc.id}>
                      <td>
                        <strong>{acc.displayName}</strong>
                      </td>
                      <td>{acc.email}</td>
                      <td>
                        <Badge tone={acc.status === 'ACTIVE' ? 'success' : 'danger'}>
                          {tStatus(acc.status)}
                        </Badge>
                      </td>
                      <td>
                        {isSysAdmin ? (
                          <Badge tone="accent">{tRole('system_admin')}</Badge>
                        ) : (
                          <span className="sm-help">{t('common.none')}</span>
                        )}
                      </td>
                      <td>
                        <div className="sm-row">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void handleToggleSysAdmin(acc)}
                          >
                            {isSysAdmin
                              ? t('admin.accounts.revokeSysAdmin')
                              : t('admin.accounts.grantSysAdmin')}
                          </Button>
                          <Button
                            variant={acc.status === 'ACTIVE' ? 'danger' : 'secondary'}
                            size="sm"
                            onClick={() => void handleToggleStatus(acc)}
                          >
                            {acc.status === 'ACTIVE'
                              ? t('admin.accounts.suspend')
                              : t('admin.accounts.activate')}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
