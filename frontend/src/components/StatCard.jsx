import { Card, CardContent } from '@/components/ui/card';

export default function StatCard({ label, value }) {
  return (
    <Card>
      <CardContent>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
