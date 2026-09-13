import { useEffect, useState } from 'react';
import { fetchMembers } from '../api/members';

function MembersPage() {
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [members, setMembers] = useState([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    // Guard against setting state after unmount (e.g. logout mid-request).
    let cancelled = false;

    fetchMembers()
      .then((res) => {
        if (cancelled) return;
        setMembers(Array.isArray(res.data) ? res.data : []);
        setNotice(res.message || '');
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <div className="page-title">Members</div>
      <div className="page-subtitle">IEEE ESSTHS — branch roster</div>

      <div className="chart-panel">
        {status === 'loading' && <div className="table-state">Loading members…</div>}

        {status === 'error' && <div className="auth-error">{error}</div>}

        {status === 'ready' && members.length === 0 && (
          <div className="table-state">{notice || 'No members to show yet.'}</div>
        )}

        {status === 'ready' && members.length > 0 && (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Year</th>
                  <th>Specialty</th>
                  <th>Events</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id ?? member.member_id}>
                    <td>{member.name}</td>
                    <td>{member.year}</td>
                    <td>{member.specialty}</td>
                    <td>{member.events_attended ?? member.eventsAttended}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default MembersPage;
