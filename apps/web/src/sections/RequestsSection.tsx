import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  IdentityApiError,
  type IdentityApiClient,
  type InstitutionRoleKey,
  type InstitutionSummary,
  type MembershipRequestStatus,
  type UserMembershipRequestView,
} from '@school-manager/api-client';
import { useI18n } from '@school-manager/i18n';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  InputField,
  SelectField,
  TextareaField,
} from '@school-manager/ui';

function statusTone(
  status: MembershipRequestStatus,
): 'warn' | 'success' | 'danger' | 'neutral' {
  if (status === 'PENDING') return 'warn';
  if (status === 'APPROVED') return 'success';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function RequestsSection({
  api,
  onRefreshProfile,
}: {
  api: IdentityApiClient;
  onRefreshProfile: () => Promise<void>;
}) {
  const { t, tError, tRole, tStatus } = useI18n();
  const [institutions, setInstitutions] = useState<InstitutionSummary[]>([]);
  const [requests, setRequests] = useState<UserMembershipRequestView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedInstId, setSelectedInstId] = useState('');
  const [requestedRoleKey, setRequestedRoleKey] =
    useState<InstitutionRoleKey>('student');
  const [localAlias, setLocalAlias] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [publicList, myList] = await Promise.all([
        api.publicInstitutions.list(),
        api.me.listRequests(),
      ]);
      setInstitutions(publicList);
      setRequests(myList);
      setSelectedInstId((prev) => prev || publicList[0]?.id || '');
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setLoading(false);
    }
  }, [api, tError]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedInstId) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await api.me.createRequest({
        institutionId: selectedInstId,
        requestedRoleKey,
        localAlias: localAlias.trim() || null,
        note: note.trim() || null,
      });
      setLocalAlias('');
      setNote('');
      setNotice(t('web.requests.submittedSuccess'));
      await loadAll();
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (requestId: string) => {
    setError(null);
    setNotice(null);
    try {
      await api.me.cancelRequest(requestId);
      setNotice(t('web.requests.cancelledSuccess'));
      await loadAll();
    } catch (err) {
      setError(
        tError(err instanceof IdentityApiError ? err.code : undefined),
      );
    }
  };

  return (
    <div className="sm-stack">
      <Card
        title={t('web.requests.directoryTitle')}
        subtitle={t('web.requests.directorySubtitle')}
      >
        {loading ? (
          <p>{t('common.loading')}</p>
        ) : institutions.length === 0 ? (
          <p className="sm-help">{t('web.requests.noActiveInstitutions')}</p>
        ) : (
          <form onSubmit={handleSubmit} className="sm-stack">
            <div className="sm-grid-2">
              <SelectField
                id="request-institution"
                label={t('common.institution')}
                value={selectedInstId}
                onChange={(e) => setSelectedInstId(e.target.value)}
                required
              >
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name}
                  </option>
                ))}
              </SelectField>

              <SelectField
                id="request-role"
                label={t('web.requests.targetRole')}
                value={requestedRoleKey}
                onChange={(e) =>
                  setRequestedRoleKey(e.target.value as InstitutionRoleKey)
                }
              >
                <option value="student">{tRole('student')}</option>
                <option value="teacher">{tRole('teacher')}</option>
                <option value="institution_admin">
                  {tRole('institution_admin')}
                </option>
              </SelectField>
            </div>

            <div className="sm-grid-2">
              <InputField
                id="request-alias"
                label={t('common.localAliasOptional')}
                value={localAlias}
                onChange={(e) => setLocalAlias(e.target.value)}
              />
              <TextareaField
                id="request-note"
                rows={2}
                label={t('common.noteOptional')}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="sm-row">
              <Button type="submit" disabled={submitting || !selectedInstId}>
                {t('web.requests.submit')}
              </Button>
            </div>
          </form>
        )}
      </Card>

      {error && <Alert tone="error">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <Card
        title={t('web.requests.myRequestsTitle')}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              void loadAll();
              void onRefreshProfile();
            }}
          >
            {t('common.refresh')}
          </Button>
        }
      >
        {loading ? (
          <p>{t('common.loading')}</p>
        ) : requests.length === 0 ? (
          <EmptyState
            title={t('web.requests.emptyTitle')}
            body={t('web.requests.emptyBody')}
          />
        ) : (
          <div className="sm-table-wrap">
            <table className="sm-table">
              <thead>
                <tr>
                  <th>{t('common.institution')}</th>
                  <th>{t('web.requests.targetRole')}</th>
                  <th>{t('common.localAlias')}</th>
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
                      <Badge tone="accent">{tRole(req.requestedRoleKey)}</Badge>
                    </td>
                    <td>{req.localAlias ?? t('common.none')}</td>
                    <td>
                      <Badge tone={statusTone(req.status)}>
                        {tStatus(req.status)}
                      </Badge>
                      {req.rejectionReason && (
                        <div className="sm-help">
                          {t('web.requests.rejectionReason')}:{' '}
                          {req.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td>
                      {req.status === 'PENDING' ? (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => void handleCancel(req.id)}
                        >
                          {t('web.requests.cancelButton')}
                        </Button>
                      ) : (
                        <span className="sm-help">—</span>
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
