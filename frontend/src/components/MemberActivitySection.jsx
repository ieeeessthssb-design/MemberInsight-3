import { useState } from 'react';
import {
  getMemberActivities,
  addMemberActivity,
  deleteMemberActivity,
} from '../lib/api.js';
import { useApi } from '../hooks/useApi.js';
import AsyncSection from './AsyncSection.jsx';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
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
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';

// Must match schemas.ActivityType on the backend.
const ACTIVITY_TYPES = [
  { value: 'event', label: 'Event' },
  { value: 'certification', label: 'Certification' },
  { value: 'grant_application', label: 'Travel Grant application' },
];

const TYPE_LABELS = Object.fromEntries(ACTIVITY_TYPES.map((t) => [t.value, t.label]));

// Same styling as the raw <select> in MemberSearch.jsx: there is no ui/select.
const fieldClass =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

function LogActivityDialog({ open, onOpenChange, memberId, onLogged }) {
  const [type, setType] = useState('event');
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await addMemberActivity(memberId, { activity_type: type, name, date });
      onOpenChange(false);
      setName('');
      setDate('');
      onLogged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Log an activity</DialogTitle>
          <DialogDescription>
            This updates the member's counters and their last activity date, so
            their engagement score changes too.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          {error && (
            <Alert variant="destructive" className="mb-3">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Label className="mb-1.5">Type</Label>
          <select
            className={fieldClass}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {ACTIVITY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <Label className="mb-1.5 mt-3.5">Name</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={200}
            placeholder="e.g. Robotics Workshop"
          />

          <Label className="mb-1.5 mt-3.5">Date</Label>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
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
              {saving ? 'Saving…' : 'Log activity'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * A member's activity history — the first screen to read or write activity_log.
 *
 * `onChanged` lets the parent refetch the member itself, whose counters, last
 * activity date and engagement score all move when an activity is logged.
 */
export default function MemberActivitySection({ memberId, onChanged }) {
  const state = useApi(
    ({ signal }) => getMemberActivities(memberId, { signal }),
    [memberId]
  );
  const [logging, setLogging] = useState(false);

  function refreshAll() {
    state.refetch();
    onChanged?.();
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Activities</CardTitle>
        <Button size="sm" onClick={() => setLogging(true)}>
          Log activity
        </Button>
      </CardHeader>

      <CardContent>
        <AsyncSection
          state={state}
          loadingMessage="Loading activities…"
          isEmpty={(data) => data.length === 0}
          emptyMessage="No activities logged yet."
        >
          {(activities) => (
            <ul className="divide-y">
              {activities.map((activity) => (
                <li
                  key={activity.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium">{activity.name}</p>
                    <p className="text-xs text-muted-foreground">{activity.date}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      {TYPE_LABELS[activity.activity_type] ?? activity.activity_type}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        await deleteMemberActivity(memberId, activity.id);
                        refreshAll();
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </AsyncSection>
      </CardContent>

      <LogActivityDialog
        open={logging}
        onOpenChange={setLogging}
        memberId={memberId}
        onLogged={refreshAll}
      />
    </Card>
  );
}
