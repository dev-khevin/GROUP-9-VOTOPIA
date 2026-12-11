import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminApi, clearAdminSession } from '../../api/admin';
import '../../styles/pages/admin/AdminRequests.css';

const STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  declined: 'Declined',
};

export default function AdminRequests() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showHidden, setShowHidden] = useState(false);
  const hiddenCount = requests.filter((request) => request.hiddenAt).length;
  const visibleRequests = requests.filter(
    (request) => Boolean(request.hiddenAt) === showHidden
  );

  const load = useCallback(async () => {
    try {
      const data = await adminApi('/admin-requests');
      setRequests(data.requests);
      setError('');
    } catch (err) {
      if (err.status === 401) {
        clearAdminSession();
        navigate('/admin/login');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    const initialLoad = setTimeout(load, 0);
    const timer = setInterval(load, 10000);
    return () => {
      clearTimeout(initialLoad);
      clearInterval(timer);
    };
  }, [load]);

  async function decide(request, decision) {
    setBusyId(request.id);
    setError('');
    setMessage('');
    try {
      await adminApi('/admin-requests/' + request.id + '/decision', {
        method: 'POST',
        body: { decision },
      });
      setMessage('Request ' + decision + '.');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function toggleHidden(request) {
    const isHidden = Boolean(request.hiddenAt);
    if (
      !isHidden &&
      !window.confirm(
        'Delete this request from the main list? Any existing admin access will remain active. You can restore the request later.'
      )
    ) {
      return;
    }

    setBusyId(request.id);
    setError('');
    setMessage('');
    try {
      await adminApi(
        '/admin-requests/' + request.id + (isHidden ? '/restore' : ''),
        { method: isHidden ? 'POST' : 'DELETE' }
      );
      setMessage(isHidden ? 'Request restored.' : 'Request hidden from the main list.');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="admin-page">
      <section className="admin-card admin-request-list-card">
        <header className="admin-header">
          <div>
            <h1>Admin requests</h1>
            <p className="admin-note">Review requests for SSC, BSIT, BSBA, and BSCE admin access.</p>
          </div>
          <div className="admin-actions">
            <button
              className="admin-btn secondary"
              type="button"
              onClick={() => setShowHidden((current) => !current)}
            >
              {showHidden ? 'Show active requests' : 'Show hidden (' + hiddenCount + ')'}
            </button>
            <button className="admin-btn secondary" type="button" onClick={load} disabled={loading}>
              Refresh
            </button>
            <Link className="auth-button-link" to="/admin">Dashboard</Link>
          </div>
        </header>

        {message && <p className="admin-ok" role="status">{message}</p>}
        {error && <p className="admin-error" role="alert">{error}</p>}
        {loading && <p className="admin-note">Loading requests...</p>}
        {!loading && visibleRequests.length === 0 && (
          <p className="admin-note">
            {showHidden ? 'There are no hidden admin requests.' : 'There are no admin requests yet.'}
          </p>
        )}

        <div className="admin-request-list">
          {visibleRequests.map((request) => (
            <article className="admin-request-item" key={request.id}>
              <div className="admin-request-person">
                <h2>{request.fullName}</h2>
                <p>Student ID: {request.studentId}</p>
                <p>Requested team: <strong>{request.department}</strong></p>
                <p>
                  Submitted:{' '}
                  {new Date(
                    request.requestedAt.replace(' ', 'T') + 'Z'
                  ).toLocaleString()}
                </p>
              </div>
              <div className="admin-request-review">
                <span className={'admin-request-status ' + request.status}>
                  {STATUS_LABELS[request.status] || request.status}
                </span>
                {request.status === 'accepted' && (
                  <p>
                    {request.activated
                      ? 'Admin access active'
                      : 'Waiting for applicant to set a Student Portal PIN'}
                  </p>
                )}
                <div className="admin-request-actions">
                  {request.status === 'pending' && (
                    <>
                      <button
                        className="admin-btn"
                        type="button"
                        disabled={busyId === request.id}
                        onClick={() => decide(request, 'accepted')}
                      >
                        {busyId === request.id ? 'Saving...' : 'Accept'}
                      </button>
                      <button
                        className="admin-btn danger-outline"
                        type="button"
                        disabled={busyId === request.id}
                        onClick={() => decide(request, 'declined')}
                      >
                        Decline
                      </button>
                    </>
                  )}
                  <button
                    className={'admin-btn ' + (request.hiddenAt ? 'secondary' : 'danger-outline')}
                    type="button"
                    disabled={busyId === request.id}
                    onClick={() => toggleHidden(request)}
                  >
                    {busyId === request.id
                      ? 'Saving...'
                      : request.hiddenAt
                        ? 'Restore'
                        : 'Delete'}
                  </button>
                </div>
                {request.reviewedBy && (
                  <small>Reviewed by {request.reviewedBy}</small>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
