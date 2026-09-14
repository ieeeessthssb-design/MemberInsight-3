import { getMembers } from '../lib/api.js';
import { useApi } from '../hooks/useApi.js';
import AsyncSection from '../components/AsyncSection.jsx';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

// GET /members returns a plain JSON array of MemberOut objects (no envelope).
function MembersPage({ onSelectMember }) {
  const state = useApi(({ signal }) => getMembers({ signal }), []);

  return (
    <>
      <h2 className="text-2xl font-bold">Members</h2>
      <p className="mb-6 text-sm text-muted-foreground">IEEE ESSTHS — branch roster</p>

      <Card>
        <CardContent>
          <AsyncSection
            state={state}
            loadingMessage="Loading members…"
            emptyMessage="No members to show yet."
          >
            {(members) => (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Year</TableHead>
                      <TableHead>Specialty</TableHead>
                      <TableHead>Events</TableHead>
                      <TableHead>Score</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((member) => (
                      <TableRow key={member.member_id}>
                        <TableCell>
                          {onSelectMember ? (
                            <button
                              type="button"
                              className="font-medium text-primary hover:underline"
                              onClick={() => onSelectMember(member.member_id)}
                            >
                              {member.name}
                            </button>
                          ) : (
                            member.name
                          )}
                        </TableCell>
                        <TableCell>{member.year}</TableCell>
                        <TableCell>{member.specialty}</TableCell>
                        <TableCell>{member.events_attended}</TableCell>
                        <TableCell>{member.engagement_score}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </AsyncSection>
        </CardContent>
      </Card>
    </>
  );
}

export default MembersPage;
