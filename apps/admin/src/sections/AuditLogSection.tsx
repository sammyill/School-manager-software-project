import { useCallback, useEffect, useState } from 'react';
import {
  IdentityApiError,
  type AuditLogView,
  type AuditScope,
  type IdentityApiClient,
} from '@school-manager/api-client';
import { useI18n } from '@school-manager/i18n';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  SelectField,
} from '@school-manager/ui';

export function AuditLogSection({ api }: { api: IdentityApiClient }) {
  const { t, tError } = useI18n();
  const [scopeFilter, setScopeFilter] = useState<AuditScope | 'ALL'>('ALL');
  const [logs, setLogs] = useState<AuditLogView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.platform.listAuditLogs({
        scope: scopeFilter === 'ALL' ? undefined : scopeFilter,
        limit: 100,
      });
      setLogs(list);
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setLoading(false);
    }
  }, [api, scopeFilter, tError]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <div className="sm-stack">
      {error && <Alert tone="error">{error}</Alert>}

      <Card
        title={t('admin.audit.title')}
        subtitle={t('admin.audit.subtitle')}
        actions={
          <div className="sm-row">
            <SelectField
              id="audit-scope-filter"
              label={t('admin.audit.scope')}
              value={scopeFilter}
              onChange={(e) =>
                setScopeFilter(e.target.value as AuditScope | 'ALL')
              }
            >
              <option value="ALL">{t('common.all')}</option>
              <option value="platform">{t('admin.audit.scope.platform')}</option>
              <option value="institution">
                {t('admin.audit.scope.institution')}
              </option>
            </SelectField>
            <Button variant="secondary" size="sm" onClick={() => void loadLogs()}>
              {t('common.refresh')}
            </Button>
          </div>
        }
      >
        {loading ? (
          <p>{t('common.loading')}</p>
        ) : logs.length === 0 ? (
          <EmptyState
            title={t('admin.audit.empty')}
            body={t('admin.audit.subtitle')}
          />
        ) : (
          <div className="sm-table-wrap">
            <table className="sm-table">
              <thead>
                <tr>
                  <th>{t('common.createdAt')}</th>
                  <th>{t('admin.audit.scope')}</th>
                  <th>{t('admin.audit.action')}</th>
                  <th>{t('admin.audit.target')}</th>
                  <th>{t('admin.audit.details')}</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((entry) => (
                  <tr key={entry.id}>
                    <td>{new Date(entry.createdAt).toLocaleString()}</td>
                    <td>
                      <Badge
                        tone={entry.scope === 'platform' ? 'accent' : 'neutral'}
                      >
                        {entry.scope === 'platform'
                          ? t('admin.audit.scope.platform')
                          : t('admin.audit.scope.institution')}
                      </Badge>
                    </td>
                    <td>
                      <span className="sm-code">{entry.action}</span>
                    </td>
                    <td>
                      <div>{entry.targetType}</div>
                      <div className="sm-help">{entry.targetId}</div>
                    </td>
                    <td>
                      <span className="sm-code">
                        {JSON.stringify(entry.metadata)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
