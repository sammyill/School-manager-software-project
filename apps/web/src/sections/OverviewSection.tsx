import type { MeProfileResponse, MembershipView } from '@school-manager/api-client';
import { useI18n } from '@school-manager/i18n';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  SelectField,
} from '@school-manager/ui';

export function OverviewSection({
  profile,
  selectedInstitutionId,
  onSelectInstitution,
  onGoToDirectory,
}: {
  profile: MeProfileResponse;
  selectedInstitutionId: string | null;
  onSelectInstitution: (institutionId: string) => void;
  onGoToDirectory: () => void;
}) {
  const { t, tRole, tStatus } = useI18n();
  const hasPlatformRole = profile.platform.roles.length > 0;
  const selectedMembership: MembershipView | undefined =
    profile.memberships.find(
      (m) => m.institution.id === selectedInstitutionId,
    ) ?? profile.memberships[0];

  return (
    <div className="sm-stack">
      {hasPlatformRole && (
        <Alert tone="info">
          <strong>{t('web.overview.platformNoticeTitle')}</strong>
          <div>{t('web.overview.platformNoticeBody')}</div>
        </Alert>
      )}

      {profile.memberships.length === 0 ? (
        <Card title={t('web.overview.title')}>
          <EmptyState
            title={t('web.overview.emptyTitle')}
            body={t('web.overview.emptyBody')}
            action={
              <Button onClick={onGoToDirectory}>
                {t('web.overview.emptyCta')}
              </Button>
            }
          />
        </Card>
      ) : (
        <Card title={t('web.overview.title')}>
          <div className="sm-stack">
            <SelectField
              id="institution-switcher"
              label={t('web.overview.selectInstitution')}
              value={selectedMembership?.institution.id ?? ''}
              onChange={(e) => onSelectInstitution(e.target.value)}
            >
              {profile.memberships.map((m) => (
                <option key={m.membershipId} value={m.institution.id}>
                  {m.institution.name}
                </option>
              ))}
            </SelectField>

            {selectedMembership && (
              <div className="sm-grid-2">
                <div className="sm-card" style={{ boxShadow: 'none' }}>
                  <div className="sm-stack">
                    <div>
                      <div className="sm-help">{t('common.institution')}</div>
                      <strong>{selectedMembership.institution.name}</strong>
                    </div>
                    <div>
                      <div className="sm-help">{t('web.overview.aliasLabel')}</div>
                      <div>
                        {selectedMembership.localAlias ?? t('common.none')}
                      </div>
                    </div>
                    <div>
                      <div className="sm-help">{t('common.status')}</div>
                      <Badge
                        tone={
                          selectedMembership.status === 'ACTIVE' &&
                          selectedMembership.institution.status === 'ACTIVE'
                            ? 'success'
                            : 'danger'
                        }
                      >
                        {tStatus(selectedMembership.status)}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="sm-card" style={{ boxShadow: 'none' }}>
                  <div className="sm-stack">
                    <div>
                      <div className="sm-help">{t('web.overview.rolesLabel')}</div>
                      <div className="sm-row" style={{ marginTop: '0.35rem' }}>
                        {selectedMembership.roles.length > 0 ? (
                          selectedMembership.roles.map((role) => (
                            <Badge key={role} tone="accent">
                              {tRole(role)}
                            </Badge>
                          ))
                        ) : (
                          <span className="sm-help">{t('common.none')}</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="sm-help">
                        {t('web.overview.permissionsLabel')}
                      </div>
                      <div className="sm-row" style={{ marginTop: '0.35rem' }}>
                        {selectedMembership.permissions.length > 0 ? (
                          selectedMembership.permissions.map((perm) => (
                            <span key={perm} className="sm-code">
                              {perm}
                            </span>
                          ))
                        ) : (
                          <span className="sm-help">{t('common.none')}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
