import { useState } from 'react';
import { signup } from '../api/auth';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

function SignupPage({ onSwitchToLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signupCode, setSignupCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await signup(email, password, signupCode);
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    }
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Card className="w-[360px]">
          <CardContent>
            <h2 className="text-lg font-semibold">Account created</h2>
            <p className="mb-5 text-sm text-muted-foreground">You can now sign in.</p>
            <Button className="w-full" onClick={onSwitchToLogin}>Go to sign in</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Card className="w-[360px]">
        <CardContent>
          <form onSubmit={handleSubmit}>
            <div className="mb-6 text-lg font-bold">
              Member<span className="text-primary">Insight</span>
            </div>
            <h2 className="text-lg font-semibold">Create account</h2>
            <p className="mb-5 text-sm text-muted-foreground">Officers only — check with your team lead</p>
            {error && (
              <Alert variant="destructive" className="mb-3">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Label className="mb-1.5 mt-3.5">Email</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Label className="mb-1.5 mt-3.5">
              Password <span className="font-normal text-muted-foreground">(min 8 characters)</span>
            </Label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            <Label className="mb-1.5 mt-3.5">
              Signup code <span className="font-normal text-muted-foreground">(ask your team lead)</span>
            </Label>
            <Input type="password" value={signupCode} onChange={(e) => setSignupCode(e.target.value)} required />
            <Button type="submit" className="mt-5 w-full">Sign up</Button>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <span className="cursor-pointer font-semibold text-primary" onClick={onSwitchToLogin}>
                Sign in
              </span>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default SignupPage;
