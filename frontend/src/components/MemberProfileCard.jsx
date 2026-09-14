import { CalendarDays } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

function TagList({ items, emptyText }) {
  if (!items || items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item}>
          <Badge variant="secondary">{item}</Badge>
        </li>
      ))}
    </ul>
  );
}

function Fact({ label, value }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

export default function MemberProfileCard({ member }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-xl font-semibold tracking-tight">{member.name}</h2>
        </CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            {member.year} · {member.specialty}
          </span>
          <span className="flex items-center gap-1">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            Joined {member.join_date}
          </span>
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Fact label="Events attended" value={member.events_attended} />
          <Fact label="Committee roles" value={member.committee_roles} />
          <Fact label="Travel Grant applications" value={member.travel_grant_applications} />
        </dl>

        <Separator />

        <section aria-labelledby="certifications-heading" className="space-y-3">
          <h3 id="certifications-heading" className="text-sm font-medium">
            Certifications
          </h3>
          <TagList items={member.certifications} emptyText="No certifications recorded." />
        </section>

        <section aria-labelledby="skills-heading" className="space-y-3">
          <h3 id="skills-heading" className="text-sm font-medium">
            Skills
          </h3>
          <TagList items={member.skills} emptyText="No skills recorded." />
        </section>
      </CardContent>
    </Card>
  );
}
