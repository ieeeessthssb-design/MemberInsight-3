import { useState } from 'react';
import { createMember, updateMember } from '../lib/api';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import TagInput from './TagInput';

const EMPTY = {
  name: '',
  join_date: '',
  year: '',
  specialty: '',
  events_attended: 0,
  committee_roles: 0,
  travel_grant_applications: 0,
  last_activity_date: '',
  skills: [],
  certifications: [],
};

function toFormState(member) {
  if (!member) return EMPTY;
  return {
    name: member.name ?? '',
    join_date: member.join_date ?? '',
    year: member.year ?? '',
    specialty: member.specialty ?? '',
    events_attended: member.events_attended ?? 0,
    committee_roles: member.committee_roles ?? 0,
    travel_grant_applications: member.travel_grant_applications ?? 0,
    last_activity_date: member.last_activity_date ?? '',
    skills: member.skills ?? [],
    certifications: member.certifications ?? [],
  };
}

/**
 * One form for both adding and editing a member: `member` null means create.
 *
 * Empty optional text fields are sent as null rather than "", so clearing a
 * specialty actually clears it instead of storing a blank string that would
 * then show up as its own bucket in /stats/by-specialty.
 */
export default function MemberFormDialog({ open, onOpenChange, member, onSaved }) {
  const [form, setForm] = useState(() => toFormState(member));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(member);

  // Re-seed the fields whenever the dialog is opened for a different member.
  const [seededFor, setSeededFor] = useState(member?.member_id ?? null);
  if (open && seededFor !== (member?.member_id ?? null)) {
    setSeededFor(member?.member_id ?? null);
    setForm(toFormState(member));
    setError('');
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const setNumber = (field) => (e) =>
    setForm({ ...form, [field]: e.target.value === '' ? 0 : Number(e.target.value) });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        year: form.year || null,
        specialty: form.specialty || null,
        last_activity_date: form.last_activity_date || null,
      };
      const saved = isEdit
        ? await updateMember(member.member_id, payload)
        : await createMember(payload);
      onOpenChange(false);
      onSaved?.(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit member' : 'Add member'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this member's details."
              : 'Add a new member to the branch roster.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          {error && (
            <Alert variant="destructive" className="mb-3">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Label htmlFor="member-name" className="mb-1.5">Name</Label>
          <Input
            id="member-name"
            value={form.name}
            onChange={set('name')}
            required
            maxLength={100}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="member-join-date" className="mb-1.5 mt-3.5">Join date</Label>
              <Input
                id="member-join-date"
                type="date"
                value={form.join_date}
                onChange={set('join_date')}
                required
              />
            </div>
            <div>
              <Label htmlFor="member-last-activity" className="mb-1.5 mt-3.5">Last activity</Label>
              <Input
                id="member-last-activity"
                type="date"
                value={form.last_activity_date}
                onChange={set('last_activity_date')}
              />
            </div>
            <div>
              <Label htmlFor="member-year" className="mb-1.5 mt-3.5">Year</Label>
              <Input
                id="member-year"
                value={form.year}
                onChange={set('year')}
                maxLength={20}
                placeholder="e.g. 2nd year"
              />
            </div>
            <div>
              <Label htmlFor="member-specialty" className="mb-1.5 mt-3.5">Specialty</Label>
              <Input
                id="member-specialty"
                value={form.specialty}
                onChange={set('specialty')}
                maxLength={50}
                placeholder="e.g. CS"
              />
            </div>
            <div>
              <Label htmlFor="member-events" className="mb-1.5 mt-3.5">Events attended</Label>
              <Input
                id="member-events"
                type="number"
                min="0"
                value={form.events_attended}
                onChange={setNumber('events_attended')}
              />
            </div>
            <div>
              <Label htmlFor="member-committee" className="mb-1.5 mt-3.5">Committee roles</Label>
              <Input
                id="member-committee"
                type="number"
                min="0"
                value={form.committee_roles}
                onChange={setNumber('committee_roles')}
              />
            </div>
            <div>
              <Label htmlFor="member-grants" className="mb-1.5 mt-3.5">Travel Grant applications</Label>
              <Input
                id="member-grants"
                type="number"
                min="0"
                value={form.travel_grant_applications}
                onChange={setNumber('travel_grant_applications')}
              />
            </div>
          </div>

          <TagInput
            label="Skills"
            items={form.skills}
            onChange={(skills) => setForm({ ...form, skills })}
            placeholder="e.g. Python"
          />
          <TagInput
            label="Certifications"
            items={form.certifications}
            onChange={(certifications) => setForm({ ...form, certifications })}
            placeholder="e.g. IEEE-101"
          />

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add member'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
