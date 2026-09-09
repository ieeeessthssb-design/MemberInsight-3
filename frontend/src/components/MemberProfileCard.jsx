function TagList({ items, emptyText }) {
  if (!items || items.length === 0) {
    return <p className="tag-list-empty">{emptyText}</p>;
  }
  return (
    <ul className="tag-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export default function MemberProfileCard({ member }) {
  return (
    <article className="member-card">
      <header>
        <h2>{member.name}</h2>
        <p className="member-meta">
          {member.year} · {member.specialty}
        </p>
        <i>Joined: {member.join_date}</i>
      </header>

      <dl className="member-facts">
        <dt>Events attended</dt>
        <dd>{member.events_attended}</dd>

        <dt>Committee roles</dt>
        <dd>{member.committee_roles}</dd>

        <dt>Travel Grant applications</dt>
        <dd>{member.travel_grant_applications}</dd>

        <dt>Joined</dt>
        <dd>{member.join_date}</dd>
      </dl>

      <section>
        <h3>Certifications</h3>
        <TagList
          items={member.certifications}
          emptyText="No certifications recorded."
        />
      </section>

      <section>
        <h3>Skills</h3>
        <TagList items={member.skills} emptyText="No skills recorded." />
      </section>
    </article>
  );
}