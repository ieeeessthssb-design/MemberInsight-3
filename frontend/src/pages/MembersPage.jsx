import { useEffect, useState } from 'react';
import { fetchMembers } from '../api/members';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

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
      <h2 className="text-2xl font-bold">Members</h2>
      <p className="mb-6 text-sm text-muted-foreground">IEEE ESSTHS — branch roster</p>

      <Card>
        <CardContent>
          {status === 'loading' && (
            <div className="space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          )}

          {status === 'error' && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {status === 'ready' && members.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {notice || 'No members to show yet.'}
            </p>
          )}

          {status === 'ready' && members.length > 0 && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Year</TableHead>
                    <TableHead>Specialty</TableHead>
                    <TableHead>Events</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((member) => (
                    <TableRow key={member.id ?? member.member_id}>
                      <TableCell>{member.name}</TableCell>
                      <TableCell>{member.year}</TableCell>
                      <TableCell>{member.specialty}</TableCell>
                      <TableCell>{member.events_attended ?? member.eventsAttended}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

export default MembersPage;
