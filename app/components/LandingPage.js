'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

import { Button } from './ui/button';
import { Badge } from './ui/badge';

const HERO_CHIPS = [
  {
    id: 'risk',
    label: 'Supplier Risk',
    headline: 'Detect supplier risk 30 days ahead',
    description:
      'Surface early risk signals across financial, ESG and operational domains with AI correlation across thousands of sources.',
    metric: '+82%',
    metricLabel: 'faster escalation cycle',
  },
  {
    id: 'esg',
    label: 'ESG & Compliance',
    headline: 'Monitor ESG disclosures continuously',
    description:
      'Consolidate sustainability and regulatory insights per supplier and category with automated briefings for stakeholders.',
    metric: '24h',
    metricLabel: 'max SLA for incident alerts',
  },
  {
    id: 'cost',
    label: 'Cost Intelligence',
    headline: 'Guide negotiations with live market context',
    description:
      'Track price, sentiment and competitor moves in one narrative. Quantify savings opportunities instantly.',
    metric: '€2.5M',
    metricLabel: 'average value unlocked / year',
  },
];

const LOGOS = [
  'airbus',
  'danone',
  'thales',
  'orange',
  'bouygues',
];

const PRODUCT_TOUR = [
  {
    title: 'Executive Command Center',
    description:
      'See enterprise-wide procurement KPIs, risk alerts and portfolio health in one adaptive workspace.',
  },
  {
    title: 'Source Intelligence Workbench',
    description:
      'Blend RSS, Google News, premium feeds and bespoke scrapers with AI deduplication and scoring.',
  },
  {
    title: 'Collections & Storytelling',
    description:
      'Curate articles, annotate insights and ship branded briefings to business stakeholders in minutes.',
  },
];

const AI_DIFFERENTIATORS = [
  {
    title: 'Knowledge Graph for Procurement',
    description:
      'Link suppliers, categories, topics and events to understand impact pathways and contagion risk instantly.',
  },
  {
    title: 'Multi-language Signal Fusion',
    description:
      'Ingest 40+ languages with real-time translation, clustering and summarisation tuned for sourcing context.',
  },
  {
    title: 'Decision-ready Summaries',
    description:
      'Generate executive-ready narratives with recommended actions, impacted categories and stakeholders.',
  },
];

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

export default function LandingPage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeChip, setActiveChip] = useState(HERO_CHIPS[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const chipStats = useMemo(() => {
    return HERO_CHIPS.reduce((acc, chip) => {
      acc[chip.id] = {
        metric: chip.metric,
        label: chip.metricLabel,
      };
      return acc;
    }, {});
  }, []);

  const handleDemoSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 900));
    setIsSubmitting(false);
    window.location.href = '/dashboard';
  };

  return (
    <div className="min-h-screen w-full bg-brand-background text-foreground">
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${isScrolled ? 'backdrop-blur bg-brand-background/90 border-b border-border/60' : 'bg-brand-background'}`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-primary text-sm font-semibold text-brand-primary-foreground shadow-sm">AN</span>
            <span className="font-display text-lg font-semibold">AchatNews</span>
          </Link>
          <div className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
            <Link href="#platform" className="hover:text-foreground">Platform</Link>
            <Link href="#solutions" className="hover:text-foreground">Solutions</Link>
            <Link href="#pricing" className="hover:text-foreground">Pricing</Link>
            <Link href="#resources" className="hover:text-foreground">Resources</Link>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/signin" className="hidden text-sm text-muted-foreground hover:text-foreground sm:block">
              Se connecter
            </Link>
            <Button asChild variant="primary" size="sm">
              <Link href="/signup">Créer un compte</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="pt-24">
        {/* Hero */}
        <section className="relative overflow-hidden py-24">
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-background via-brand-surface to-transparent" />
          <div className="mx-auto flex max-w-6xl flex-col gap-16 px-6">
            <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-center">
              <div className="space-y-6">
                <Badge variant="neutral" className="bg-brand-primary/10 text-brand-primary">
                  Procurement intelligence platform
                </Badge>
                <h1 className="font-display text-5xl font-semibold leading-tight tracking-tight text-foreground sm:text-6xl">
                  Turn global market noise into actionable sourcing insight.
                </h1>
                <p className="max-w-2xl text-lg text-muted-foreground">
                  AchatNews unifies supplier monitoring, AI summarisation and executive storytelling so procurement teams can anticipate risk, capture opportunities and brief leaders in minutes.
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <form onSubmit={handleDemoSubmit}>
                    <Button type="submit" size="lg" disabled={isSubmitting}>
                      {isSubmitting ? 'Chargement…' : 'Book a live demo'}
                    </Button>
                  </form>
                  <Button variant="outline" size="lg" asChild>
                    <Link href="/demo-advanced-search">Explore interactive sandbox</Link>
                  </Button>
                </div>
                <div className="grid gap-6 sm:grid-cols-3">
                  {["40k+ procurement leaders", "120 countries monitored", "<24h executive briefings"].map((item) => (
                    <div key={item} className="rounded-2xl border border-border/60 bg-card/80 p-4 text-sm text-muted-foreground">
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-border/60 bg-card/60 p-6 shadow-premium">
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-muted-foreground">Focus mode</h2>
                    <span className="text-xs text-brand-primary">Executive feed</span>
                  </div>
                  <div className="space-y-4">
                    {HERO_CHIPS.map((chip) => {
                      const active = chip.id === activeChip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => setActiveChip(chip)}
                          className={`w-full rounded-2xl border px-4 py-4 text-left transition ${active ? 'border-brand-primary/80 bg-brand-primary/10 text-brand-primary' : 'border-border/40 bg-background/60 text-foreground hover:border-brand-primary/40'}`}
                        >
                          <span className="text-sm font-semibold">{chip.label}</span>
                          <p className="mt-2 text-sm text-muted-foreground">{chip.description}</p>
                        </button>
                      );
                    })}
                  </div>
                  <div className="rounded-2xl border border-brand-primary/40 bg-brand-primary/10 p-5 text-brand-primary">
                    <p className="text-xs uppercase tracking-[0.2em]">Live impact</p>
                    <p className="mt-2 text-3xl font-display font-semibold">{chipStats[activeChip.id].metric}</p>
                    <p className="text-sm text-brand-primary/80">{chipStats[activeChip.id].label}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Logos */}
            <div className="grid grid-cols-2 items-center justify-items-center gap-6 rounded-3xl border border-border/60 bg-card/80 px-6 py-8 sm:grid-cols-5">
              {LOGOS.map((logo) => (
                <div key={logo} className="text-sm font-medium uppercase tracking-[0.3em] text-muted-foreground">
                  {logo}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Product tour */}
        <section id="platform" className="bg-brand-surface/60 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-12 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Badge variant="neutral" className="bg-brand-accent/20 text-brand-accent-foreground">
                  Product tour
                </Badge>
                <h2 className="mt-3 font-display text-3xl font-semibold text-foreground">
                  Built for executive velocity
                </h2>
              </div>
              <p className="max-w-xl text-sm text-muted-foreground">
                Every workspace adapts to the category, supplier and persona that needs insight. Bring together structured feeds, human context and AI intelligence without adding process overhead.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {PRODUCT_TOUR.map((card) => (
                <div key={card.title} className="rounded-3xl border border-border/60 bg-card/90 p-6 shadow-sm">
                  <h3 className="font-display text-xl font-semibold text-foreground">{card.title}</h3>
                  <p className="mt-3 text-sm text-muted-foreground">{card.description}</p>
                  <Button variant="link" className="mt-4 px-0 text-brand-primary">
                    See it in action ?
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* AI differentiation */}
        <section id="solutions" className="py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-10 space-y-3">
              <Badge variant="neutral" className="bg-brand-primary/10 text-brand-primary">
                Why teams choose AchatNews
              </Badge>
              <h2 className="font-display text-3xl font-semibold text-foreground">
                AI copilots designed for sourcing teams
              </h2>
              <p className="max-w-3xl text-sm text-muted-foreground">
                Purpose-built procurement AI keeps human expertise in control while automating the heavy lifting of signal collection, enrichment and narrative creation.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {AI_DIFFERENTIATORS.map((item) => (
                <div key={item.title} className="rounded-3xl border border-border/60 bg-card/90 p-6 shadow-sm">
                  <h3 className="font-display text-lg font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-3 text-sm text-muted-foreground">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Metrics & Pricing teaser */}
        <section id="pricing" className="bg-brand-surface/60 py-20">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 md:grid-cols-2">
            <div className="space-y-6 rounded-3xl border border-border/60 bg-card/90 p-8 shadow-sm">
              <Badge variant="neutral" className="bg-brand-primary/10 text-brand-primary">
                Outcomes
              </Badge>
              <h3 className="font-display text-2xl font-semibold text-foreground">
                Enterprise-grade KPIs from day one
              </h3>
              <div className="grid gap-6">
                <div>
                  <p className="text-4xl font-display font-semibold text-foreground">100x</p>
                  <p className="text-sm text-muted-foreground">faster market intelligence compilation</p>
                </div>
                <div>
                  <p className="text-4xl font-display font-semibold text-foreground">20h</p>
                  <p className="text-sm text-muted-foreground">saved per analyst every week</p>
                </div>
                <div>
                  <p className="text-4xl font-display font-semibold text-foreground">€2.5M+</p>
                  <p className="text-sm text-muted-foreground">average quantified value unlocked annually</p>
                </div>
              </div>
            </div>
            <div className="space-y-6 rounded-3xl border border-border/60 bg-card/90 p-8 shadow-sm">
              <Badge variant="neutral" className="bg-brand-accent/20 text-brand-accent-foreground">
                Pricing
              </Badge>
              <h3 className="font-display text-2xl font-semibold text-foreground">
                Flexible plans for global teams
              </h3>
              <ul className="space-y-4 text-sm text-muted-foreground">
                <li>• Executive control tower with unlimited dashboards</li>
                <li>• AI signal processing with configurable policies</li>
                <li>• Collections, annotations and branded briefings</li>
                <li>• Enterprise SSO, API access and governance controls</li>
              </ul>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button variant="primary" size="lg" asChild>
                  <Link href="/signup">Start 30-day pilot</Link>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <Link href="/demo-advanced-search">Compare plans</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24">
          <div className="mx-auto max-w-4xl rounded-3xl border border-brand-primary/40 bg-brand-primary/10 px-10 py-14 text-center shadow-premium">
            <Badge variant="neutral" className="bg-brand-primary text-brand-primary-foreground">
              Next step
            </Badge>
            <h2 className="mt-5 font-display text-4xl font-semibold text-brand-primary">
              Ready to put procurement intelligence on autopilot?
            </h2>
            <p className="mt-4 text-base text-brand-primary/90">
              Join leading procurement organisations already briefed by AchatNews every morning.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" onClick={handleDemoSubmit} disabled={isSubmitting}>
                {isSubmitting ? 'Chargement…' : 'Schedule strategy session'}
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/signin">Access executive demo space</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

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
    </div>
  );
}
