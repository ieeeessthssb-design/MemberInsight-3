import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { fetchMembers } from '../api/members';
import PageHeader from '../components/PageHeader';
import SectionCard from '../components/SectionCard';

const COLUMNS = ['Name', 'Year', 'Specialty', 'Events'];
const SKELETON_ROWS = 6;

function MembersPage() {
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [members, setMembers] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // Guard against setting state after unmount (e.g. logout mid-request).
    let cancelled = false;

    fetchMembers()
      .then((res) => {
        if (cancelled) return;
        // GET /members returns a bare array of MemberOut.
        setMembers(Array.isArray(res) ? res : []);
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

  const openMember = (id) => navigate(`/members/${id}`);

  return (
    <div className="space-y-6">
      <PageHeader title="Members" description="IEEE ESSTHS — branch roster" />

      <SectionCard title="Roster" description="Select a member to open their profile">
        {status === 'error' && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Could not load members</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {status === 'ready' && members.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No members to show yet.
          </p>
        )}

        {(status === 'loading' || members.length > 0) && (
          <Table aria-busy={status === 'loading'}>
            <TableHeader>
              <TableRow>
                {COLUMNS.map((column) => (
                  <TableHead key={column}>{column}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {status === 'loading'
                ? Array.from({ length: SKELETON_ROWS }, (_, row) => (
                    <TableRow key={row}>
                      {COLUMNS.map((column) => (
                        <TableCell key={column}>
                          <Skeleton className="h-4 w-24" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : members.map((member) => {
                    const id = member.member_id;
                    return (
                      <TableRow
                        key={id}
                        tabIndex={0}
                        className="cursor-pointer"
                        onClick={() => openMember(id)}
                        onKeyDown={(e) => e.key === 'Enter' && openMember(id)}
                      >
                        <TableCell className="font-medium">{member.name}</TableCell>
                        <TableCell>{member.year}</TableCell>
                        <TableCell>{member.specialty}</TableCell>
                        <TableCell className="tabular-nums">
                          {member.events_attended}
                        </TableCell>
                      </TableRow>
                    );
                  })}
            </TableBody>
          </Table>
        )}
      </SectionCard>
    </div>
  );
}

export default MembersPage;
