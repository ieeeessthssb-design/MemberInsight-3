import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import BrandMark from './BrandMark';

// Shared frame for the sign-in and sign-up forms.
export default function AuthLayout({ title, description, onSubmit, footer, children }) {
  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          <CardHeader>
            <BrandMark className="mb-4" />
            <CardTitle>
              <h1 className="text-lg">{title}</h1>
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">{children}</CardContent>
          <CardFooter className="flex-col gap-4">{footer}</CardFooter>
        </form>
      </Card>
    </main>
  );
}
