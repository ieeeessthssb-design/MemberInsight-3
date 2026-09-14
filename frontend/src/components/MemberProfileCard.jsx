import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

function TagList({ items, emptyText }) {
  if (!items || items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li key={item}>
          <Badge variant="secondary">{item}</Badge>
        </li>
      ))}
    </ul>
  );
}

export default function MemberProfileCard({ member }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{member.name}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {member.year} · {member.specialty}
        </p>
        <p className="text-xs italic text-muted-foreground">Joined: {member.join_date}</p>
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
            <dt className="text-muted-foreground">Joined</dt>
            <dd className="font-medium">{member.join_date}</dd>
          </div>
        </dl>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Certifications</h3>
          <TagList
            items={member.certifications}
            emptyText="No certifications recorded."
          />
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">Skills</h3>
          <TagList items={member.skills} emptyText="No skills recorded." />
        </section>
      </CardContent>
    </Card>
  );
}
