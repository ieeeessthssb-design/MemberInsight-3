import { useState } from 'react';
import { getMe, changePassword } from '../lib/api.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import AsyncSection from '../components/AsyncSection.jsx';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

function OfficerIdentity() {
  const state = useApi(({ signal }) => getMe({ signal }), []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Your account</CardTitle>
      </CardHeader>
      <CardContent>
        <AsyncSection state={state} loadingMessage="Loading your account…">
          {(user) => (
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="font-medium">{user.email}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Position</dt>
                <dd className="font-medium">{user.position ?? '—'}</dd>
              </div>
            </dl>
          )}
        </AsyncSection>
      </CardContent>
    </Card>
  );
}

function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const { logout } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    // Checked here only: the API takes one new password and has no way to
    // notice a typo the officer cannot see.
    if (newPassword !== confirmation) {
      setError('The two new passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setDone(true);
      // Tokens issued before the change stay valid until they expire — there
      // is no revocation list — so end the session deliberately instead of
      // leaving one running on the old password.
      setTimeout(logout, 2500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <Card>
        <CardContent>
          <Alert>
            <AlertDescription>
              Password changed. Signing you out — please sign back in with your
              new password.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Change password</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="max-w-sm">
          {error && (
            <Alert variant="destructive" className="mb-3">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Label className="mb-1.5">Current password</Label>
          <Input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />

          <Label className="mb-1.5 mt-3.5">New password</Label>
          <Input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            maxLength={72}
          />

          <Label className="mb-1.5 mt-3.5">Confirm new password</Label>
          <Input
            type="password"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            required
          />

          <Button type="submit" className="mt-5" disabled={saving}>
            {saving ? 'Changing…' : 'Change password'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function AccountPage() {
  return (
    <>
      <h2 className="text-2xl font-bold">Account</h2>
      <p className="mb-6 text-sm text-muted-foreground">
        Your officer account and sign-in details
      </p>
      <div className="space-y-6">
        <OfficerIdentity />
        <ChangePasswordForm />
      </div>
    </>
  );
}
