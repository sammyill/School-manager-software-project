import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  IdentityApiError,
  type IdentityApiClient,
  type MeProfileResponse,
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
  type NavItem,
} from '@school-manager/ui';
import { InstitutionAdminSection } from './sections/InstitutionAdminSection';
import { OverviewSection } from './sections/OverviewSection';
import { RequestsSection } from './sections/RequestsSection';

type WebTab = 'overview' | 'requests' | 'institution_admin';
type AuthMode = 'login' | 'register';

export function App({ api }: { api: IdentityApiClient }) {
  const { locale, setLocale, t, tError } = useI18n();
  const [profile, setProfile] = useState<MeProfileResponse | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [activeTab, setActiveTab] = useState<WebTab>('overview');
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<
    string | null
  >(null);

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const applyProfile = useCallback((next: MeProfileResponse | null) => {
    setProfile(next);
    if (!next) {
      setSelectedInstitutionId(null);
      return;
    }
    setSelectedInstitutionId((prev) => {
      if (prev && next.memberships.some((m) => m.institution.id === prev)) {
        return prev;
      }
      return next.memberships[0]?.institution.id ?? null;
    });
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const current = await api.me.getProfile();
      if (current.session.audience !== 'user_portal') {
        applyProfile(null);
        return;
      }
      applyProfile(current);
    } catch {
      applyProfile(null);
    }
  }, [api, applyProfile]);

  useEffect(() => {
    void (async () => {
      setBootstrapping(true);
      await refreshProfile();
      setBootstrapping(false);
    })();
  }, [refreshProfile]);

  const selectedMembership = useMemo(
    () =>
      profile?.memberships.find(
        (m) => m.institution.id === selectedInstitutionId,
      ) ?? profile?.memberships[0],
    [profile, selectedInstitutionId],
  );

  const canManageSelectedInstitution = Boolean(
    selectedMembership &&
      selectedMembership.status === 'ACTIVE' &&
      selectedMembership.institution.status === 'ACTIVE' &&
      selectedMembership.roles.includes('institution_admin'),
  );

  useEffect(() => {
    if (activeTab === 'institution_admin' && !canManageSelectedInstitution) {
      setActiveTab('overview');
    }
  }, [activeTab, canManageSelectedInstitution]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError(null);
    try {
      const next =
        authMode === 'login'
          ? await api.auth.login({ email, password })
          : await api.auth.register({ email, password, displayName });
      applyProfile(next);
      setPassword('');
      setActiveTab('overview');
    } catch (err) {
      setAuthError(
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
      applyProfile(null);
    }
  };

  if (bootstrapping) {
    return (
      <div className="sm-auth-container" data-portal-theme="web">
        <p>{t('common.loading')}</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="sm-auth-container" data-portal-theme="web">
        <div className="sm-row">
          <Badge tone="accent">{t('app.web.portalBadge')}</Badge>
          <LanguageSwitcher
            locale={locale}
            onChange={setLocale}
            label={t('common.language')}
          />
        </div>

        <Card
          className="sm-auth-card"
          title={
            authMode === 'login'
              ? t('auth.signInTitle')
              : t('auth.registerTitle')
          }
          subtitle={
            authMode === 'login'
              ? t('auth.signInSubtitle')
              : t('auth.registerSubtitle')
          }
        >
          <div className="sm-stack">
            <div className="sm-tabs-inline" role="tablist">
              <button
                type="button"
                role="tab"
                className="sm-tab-pill"
                aria-selected={authMode === 'login'}
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                }}
              >
                {t('auth.tabSignIn')}
              </button>
              <button
                type="button"
                role="tab"
                className="sm-tab-pill"
                aria-selected={authMode === 'register'}
                onClick={() => {
                  setAuthMode('register');
                  setAuthError(null);
                }}
              >
                {t('auth.tabRegister')}
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="sm-stack">
              {authError && <Alert tone="error">{authError}</Alert>}

              {authMode === 'register' && (
                <InputField
                  id="web-register-name"
                  label={t('common.displayName')}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              )}

              <InputField
                id="web-auth-email"
                type="email"
                autoComplete="username"
                label={t('common.email')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <InputField
                id="web-auth-password"
                type="password"
                autoComplete={
                  authMode === 'login' ? 'current-password' : 'new-password'
                }
                label={t('common.password')}
                help={authMode === 'register' ? t('auth.passwordHint') : undefined}
                minLength={authMode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <Button type="submit" disabled={submitting}>
                {authMode === 'login'
                  ? t('auth.signInSubmit')
                  : t('auth.registerSubmit')}
              </Button>

              {import.meta.env.DEV && authMode === 'login' && (
                <Alert tone="info">
                  <strong>{t('auth.devHintTitle')}</strong>
                  <div className="sm-help">{t('auth.devHintBody')}</div>
                </Alert>
              )}
            </form>
          </div>
        </Card>
      </div>
    );
  }

  const navItems: NavItem[] = [
    { id: 'overview', label: t('web.nav.overview') },
    { id: 'requests', label: t('web.nav.requests') },
    ...(canManageSelectedInstitution
      ? [{ id: 'institution_admin', label: t('web.nav.institutionAdmin') }]
      : []),
  ];

  return (
    <PortalShell
      theme="web"
      brandTitle={t('app.brand')}
      portalBadge={t('app.web.portalBadge')}
      userSummary={`${profile.account.displayName} (${profile.account.email})`}
      signOutLabel={t('common.signOut')}
      onSignOut={() => void handleLogout()}
      locale={locale}
      onLocaleChange={setLocale}
      languageLabel={t('common.language')}
      navItems={navItems}
      activeNavId={activeTab}
      onSelectNav={(id) => setActiveTab(id as WebTab)}
    >
      {activeTab === 'overview' && (
        <OverviewSection
          profile={profile}
          selectedInstitutionId={selectedInstitutionId}
          onSelectInstitution={setSelectedInstitutionId}
          onGoToDirectory={() => setActiveTab('requests')}
        />
      )}

      {activeTab === 'requests' && (
        <RequestsSection api={api} onRefreshProfile={refreshProfile} />
      )}

      {activeTab === 'institution_admin' &&
        canManageSelectedInstitution &&
        selectedMembership && (
          <InstitutionAdminSection
            api={api}
            membership={selectedMembership}
            onRefreshProfile={refreshProfile}
          />
        )}
    </PortalShell>
  );
}
