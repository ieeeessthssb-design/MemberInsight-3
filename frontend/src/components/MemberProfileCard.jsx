import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';

function TagList({ items, emptyText, onRemove }) {
  if (!items || items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li key={item}>
          <Badge variant="secondary" className="gap-1">
            {item}
            {onRemove && (
              <button
                type="button"
                aria-label={`Remove ${item}`}
                className="cursor-pointer opacity-70 hover:opacity-100"
                onClick={() => onRemove(item)}
              >
                ×
              </button>
            )}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

/**
 * An editable list section. `onAdd`/`onRemove` are optional: without them the
 * card stays the read-only view it was before officers could edit members.
 */
function EditableTagSection({ title, items, emptyText, addLabel, onAdd, onRemove }) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action) {
    setError('');
    setBusy(true);
    try {
      await action();
      setDraft('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <TagList
        items={items}
        emptyText={emptyText}
        onRemove={onRemove ? (item) => run(() => onRemove(item)) : undefined}
      />
      {onAdd && (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) run(() => onAdd(draft.trim()));
          }}
        >
          <Input
            value={draft}
            placeholder={addLabel}
            onChange={(e) => setDraft(e.target.value)}
          />
          <Button type="submit" variant="outline" size="sm" disabled={busy}>
            Add
          </Button>
        </form>
      )}
      {error && (
        <Alert variant="destructive" className="mt-2">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </section>
  );
}

export default function MemberProfileCard({
  member,
  onEdit,
  onAddSkill,
  onRemoveSkill,
  onAddCertification,
  onRemoveCertification,
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="text-lg">{member.name}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {member.year} · {member.specialty}
          </p>
          <p className="text-xs italic text-muted-foreground">Joined: {member.join_date}</p>
        </div>
        {onEdit && (
          <Button type="button" variant="outline" size="sm" onClick={onEdit}>
            Edit
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Events attended</dt>
            <dd className="font-medium">{member.events_attended}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Committee roles</dt>
            <dd className="font-medium">{member.committee_roles}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Travel Grant applications</dt>
            <dd className="font-medium">{member.travel_grant_applications}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Last activity</dt>
            <dd className="font-medium">{member.last_activity_date ?? '—'}</dd>
          </div>
        </dl>

        <EditableTagSection
          title="Certifications"
          items={member.certifications}
          emptyText="No certifications recorded."
          addLabel="Add a certification"
          onAdd={onAddCertification}
          onRemove={onRemoveCertification}
        />

        <EditableTagSection
          title="Skills"
          items={member.skills}
          emptyText="No skills recorded."
          addLabel="Add a skill"
          onAdd={onAddSkill}
          onRemove={onRemoveSkill}
        />
      </CardContent>
    </Card>
  );
}
