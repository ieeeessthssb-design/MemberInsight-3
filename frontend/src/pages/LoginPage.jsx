import { useState } from 'react';
import { login } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

function LoginPage({ onSwitchToSignup }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { saveToken } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await login(email, password);
      saveToken(data.access_token);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Card className="w-[360px]">
        <CardContent>
          <form onSubmit={handleSubmit}>
            <div className="mb-6 text-lg font-bold">
              Member<span className="text-primary">Insight</span>
            </div>
            <h2 className="text-lg font-semibold">Officer sign in</h2>
            <p className="mb-5 text-sm text-muted-foreground">IEEE ESSTHS officers only</p>
            {error && (
              <Alert variant="destructive" className="mb-3">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Label className="mb-1.5 mt-3.5">Email</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Label className="mb-1.5 mt-3.5">Password</Label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Button type="submit" className="mt-5 w-full">Sign in</Button>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Don't have an account?{' '}
              <span className="cursor-pointer font-semibold text-primary" onClick={onSwitchToSignup}>
                Sign up
              </span>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default LoginPage;
