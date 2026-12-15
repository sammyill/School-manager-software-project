import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  IdentityApiError,
  type IdentityApiClient,
  type PlatformSessionResponse,
} from '@school-manager/api-client';
import { useI18n } from '@school-manager/i18n';
import {
  Alert,
  Badge,
  Button,
  Card,
  InputField,
  LanguageSwitcher,
  PortalShell,
} from '@school-manager/ui';
import { AccountsSection } from './sections/AccountsSection';
import { AdminRequestsSection } from './sections/AdminRequestsSection';
import { AuditLogSection } from './sections/AuditLogSection';
import { InstitutionsSection } from './sections/InstitutionsSection';

type AdminTab = 'institutions' | 'accounts' | 'requests' | 'audit';

export function App({ api }: { api: IdentityApiClient }) {
  const { locale, setLocale, t, tError } = useI18n();
  const [session, setSession] = useState<PlatformSessionResponse | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('institutions');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadSession = useCallback(async () => {
    setBootstrapping(true);
    try {
      const current = await api.platform.getSession();
      setSession(current);
    } catch {
      setSession(null);
    } finally {
      setBootstrapping(false);
    }
  }, [api]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setLoginError(null);
    try {
      await api.auth.adminLogin({ email, password });
      const verified = await api.platform.getSession();
      setSession(verified);
      setPassword('');
    } catch (err) {
      setLoginError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
    } finally {
      setSession(null);
    }
  };

  if (bootstrapping) {
    return (
      <div className="sm-auth-container" data-portal-theme="admin">
        <p>{t('common.loading')}</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="sm-auth-container" data-portal-theme="admin">
        <div className="sm-row">
          <Badge tone="accent">{t('app.admin.portalBadge')}</Badge>
          <LanguageSwitcher
            locale={locale}
            onChange={setLocale}
            label={t('common.language')}
          />
        </div>

        <Card
          className="sm-auth-card"
          title={t('auth.adminSignInTitle')}
          subtitle={t('auth.adminSignInSubtitle')}
        >
          <form onSubmit={handleLogin} className="sm-stack">
            {loginError && <Alert tone="error">{loginError}</Alert>}

            <InputField
              id="admin-login-email"
              type="email"
              autoComplete="username"
              label={t('common.email')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <InputField
              id="admin-login-password"
              type="password"
              autoComplete="current-password"
              label={t('common.password')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Button type="submit" disabled={submitting}>
              {t('auth.adminSignInSubmit')}
            </Button>

            {import.meta.env.DEV && (
              <Alert tone="info">
                <strong>{t('auth.devHintTitle')}</strong>
                <div className="sm-help">{t('auth.devHintBody')}</div>
              </Alert>
            )}
          </form>
        </Card>
      </div>
    );
  }

  return (
    <PortalShell
      theme="admin"
      brandTitle={t('app.brand')}
      portalBadge={t('app.admin.portalBadge')}
      userSummary={`${session.account.displayName} (${session.account.email})`}
      signOutLabel={t('common.signOut')}
      onSignOut={() => void handleLogout()}
      locale={locale}
      onLocaleChange={setLocale}
      languageLabel={t('common.language')}
      navItems={[
        { id: 'institutions', label: t('admin.nav.institutions') },
        { id: 'accounts', label: t('admin.nav.accounts') },
        { id: 'requests', label: t('admin.nav.requests') },
        { id: 'audit', label: t('admin.nav.audit') },
      ]}
      activeNavId={activeTab}
      onSelectNav={(id) => setActiveTab(id as AdminTab)}
    >
      {activeTab === 'institutions' && <InstitutionsSection api={api} />}
      {activeTab === 'accounts' && <AccountsSection api={api} />}
      {activeTab === 'requests' && <AdminRequestsSection api={api} />}
      {activeTab === 'audit' && <AuditLogSection api={api} />}
    </PortalShell>
  );
}
