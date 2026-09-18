import { useState } from 'react';
import { getMembers, archiveMember, restoreMember } from '../lib/api.js';
import { useApi } from '../hooks/useApi.js';
import { searchMembers } from '../memberSearch.js';
import AsyncSection from '../components/AsyncSection.jsx';
import MemberFormDialog from '../components/MemberFormDialog.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

// GET /members returns a plain JSON array of MemberOut objects (no envelope).
function MembersPage({ onSelectMember, searchQuery = '' }) {
  const [showArchived, setShowArchived] = useState(false);
  const state = useApi(
    ({ signal }) => getMembers({ signal, params: { include_archived: showArchived } }),
    [showArchived]
  );

  // `editing` doubles as the dialog's open flag and its subject: null means
  // closed, the string 'new' means create, a member object means edit.
  const [editing, setEditing] = useState(null);
  const [archiving, setArchiving] = useState(null);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Members</h2>
          <p className="mb-6 text-sm text-muted-foreground">IEEE ESSTHS — branch roster</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? 'Hide archived' : 'Show archived'}
          </Button>
          <Button onClick={() => setEditing('new')}>Add member</Button>
        </div>
      </div>

      <Card>
        <CardContent>
          <AsyncSection
            state={state}
            loadingMessage="Loading members…"
            emptyMessage="No members to show yet."
          >
            {(allMembers) => {
              const members = searchQuery
                ? searchMembers(allMembers, { text: searchQuery })
                : allMembers;
              return members.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No members match “{searchQuery}”.
                </p>
              ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Year</TableHead>
                      <TableHead>Specialty</TableHead>
                      <TableHead>Events</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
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
                          {member.is_archived && (
                            <Badge variant="secondary" className="ml-2">
                              Archived
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{member.year}</TableCell>
                        <TableCell>{member.specialty}</TableCell>
                        <TableCell>{member.events_attended}</TableCell>
                        <TableCell>{member.engagement_score}</TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          {member.is_archived ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                await restoreMember(member.member_id);
                                state.refetch();
                              }}
                            >
                              Restore
                            </Button>
                          ) : (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setEditing(member)}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="ml-2"
                                onClick={() => setArchiving(member)}
                              >
                                Remove
                              </Button>
                            </>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              );
            }}
          </AsyncSection>
        </CardContent>
      </Card>

      <MemberFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        member={editing === 'new' ? null : editing}
        onSaved={() => state.refetch()}
      />

      <ConfirmDialog
        open={archiving !== null}
        onOpenChange={(open) => !open && setArchiving(null)}
        title={`Remove ${archiving?.name ?? 'this member'}?`}
        description="They are archived, not deleted: they disappear from the roster and the statistics, and you can restore them from “Show archived”."
        confirmLabel="Remove"
        onConfirm={async () => {
          await archiveMember(archiving.member_id);
          state.refetch();
        }}
      />
    </>
  );
}

export default MembersPage;
