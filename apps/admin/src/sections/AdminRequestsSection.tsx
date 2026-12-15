import { useCallback, useEffect, useState } from 'react';
import {
  IdentityApiError,
  type IdentityApiClient,
  type MembershipRequestStatus,
  type PlatformAdminRequestView,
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

function statusTone(
  status: MembershipRequestStatus,
): 'warn' | 'success' | 'danger' | 'neutral' {
  if (status === 'PENDING') return 'warn';
  if (status === 'APPROVED') return 'success';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function AdminRequestsSection({ api }: { api: IdentityApiClient }) {
  const { t, tError, tRole, tStatus } = useI18n();
  const [statusFilter, setStatusFilter] = useState<MembershipRequestStatus | 'ALL'>(
    'PENDING',
  );
  const [requests, setRequests] = useState<PlatformAdminRequestView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.platform.listMembershipRequests({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      setRequests(list);
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setLoading(false);
    }
  }, [api, statusFilter, tError]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleApprove = async (requestId: string) => {
    setError(null);
    setNotice(null);
    try {
      await api.platform.approveMembershipRequest(requestId);
      setNotice(t('admin.requests.approved'));
      await loadRequests();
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
      await api.platform.rejectMembershipRequest(requestId, reason);
      setNotice(t('admin.requests.rejected'));
      await loadRequests();
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    }
  };

  return (
    <div className="sm-stack">
      {error && <Alert tone="error">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <Card
        title={t('admin.requests.title')}
        subtitle={t('admin.requests.subtitle')}
        actions={
          <div className="sm-row">
            <SelectField
              id="admin-req-status-filter"
              label={t('common.status')}
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as MembershipRequestStatus | 'ALL')
              }
            >
              <option value="PENDING">{tStatus('PENDING')}</option>
              <option value="APPROVED">{tStatus('APPROVED')}</option>
              <option value="REJECTED">{tStatus('REJECTED')}</option>
              <option value="CANCELLED">{tStatus('CANCELLED')}</option>
              <option value="ALL">{t('common.all')}</option>
            </SelectField>
            <Button variant="secondary" size="sm" onClick={() => void loadRequests()}>
              {t('common.refresh')}
            </Button>
          </div>
        }
      >
        {loading ? (
          <p>{t('common.loading')}</p>
        ) : requests.length === 0 ? (
          <EmptyState
            title={t('admin.requests.empty')}
            body={t('admin.requests.subtitle')}
          />
        ) : (
          <div className="sm-table-wrap">
            <table className="sm-table">
              <thead>
                <tr>
                  <th>{t('common.institution')}</th>
                  <th>{t('common.displayName')}</th>
                  <th>{t('common.roles')}</th>
                  <th>{t('common.note')}</th>
                  <th>{t('common.status')}</th>
                  <th>{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <strong>{req.institution.name}</strong>
                    </td>
                    <td>
                      <div>{req.account.displayName}</div>
                      <div className="sm-help">{req.account.email}</div>
                    </td>
                    <td>
                      <Badge tone="accent">{tRole(req.requestedRoleKey)}</Badge>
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
    </div>
  );
}
