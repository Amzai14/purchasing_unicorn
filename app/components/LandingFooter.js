'use client';

const FOOTER_LINKS = [
  {
    title: 'Product',
    links: ['Executive Dashboard', 'Source Intelligence', 'Collections', 'API'],
  },
  {
    title: 'Resources',
    links: ['Customer Stories', 'Security', 'Compliance', 'Documentation'],
  },
  {
    title: 'Company',
    links: ['About', 'Careers', 'Newsroom', 'Contact'],
  },
  {
    title: 'Legal',
    links: ['Privacy', 'Terms', 'Subprocessors', 'Status'],
  },
];

export default function LandingFooter() {
  return (
    <footer id="resources" className="border-t border-border/60 bg-brand-background py-16">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 md:grid-cols-5">
        <div className="space-y-4">
          <span className="font-display text-lg font-semibold">AchatNews</span>
          <p className="text-sm text-muted-foreground">
            The procurement intelligence platform trusted by global sourcing teams.
          </p>
          <div className="text-sm text-muted-foreground">© {new Date().getFullYear()} AchatNews</div>
        </div>
        {FOOTER_LINKS.map((column) => (
          <div key={column.title} className="space-y-4">
            <h4 className="text-sm font-semibold text-foreground">{column.title}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {column.links.map((link) => (
                <li key={link}>
                  <a href="#" className="transition hover:text-foreground">
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  );
}
