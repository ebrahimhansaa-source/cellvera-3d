import { BrandMark } from './components/BrandMark'
import { HeroVisual } from './components/HeroVisual'

export default function App() {
  return (
    <div className="relative min-h-full w-full overflow-x-hidden bg-[var(--color-noir-deep)] text-[var(--color-ivory)]">
      {/* Page-wide ambient gold glow */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(60% 50% at 80% 10%, rgba(216,180,106,0.10) 0%, rgba(216,180,106,0.03) 40%, rgba(0,0,0,0) 70%),' +
            'radial-gradient(50% 40% at 10% 90%, rgba(216,180,106,0.06) 0%, rgba(0,0,0,0) 70%)',
        }}
      />

      <Nav />

      <main className="mx-auto max-w-6xl px-6 sm:px-10">
        <Hero />
        <Product />
        <About />
        <Science />
      </main>

      <Footer />
    </div>
  )
}

function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-[var(--color-noir-deep)]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 sm:px-10">
        <a href="#top" className="flex items-center gap-3">
          <BrandMark size={28} />
          <span
            className="font-display text-xl tracking-wide sm:text-2xl"
            style={{
              background: 'linear-gradient(180deg,#f5e0aa 0%,#c9a35a 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            Cellvéra<span className="align-super text-[0.5em]">®</span>
          </span>
        </a>
        <nav className="hidden items-center gap-8 text-[11px] uppercase tracking-[0.3em] text-[var(--color-ivory)]/55 sm:flex">
          <a href="#product" className="transition hover:text-[var(--color-gold-bright)]">Product</a>
          <a href="#about" className="transition hover:text-[var(--color-gold-bright)]">About</a>
          <a href="#science" className="transition hover:text-[var(--color-gold-bright)]">Science</a>
          <a
            href="#contact"
            className="border border-[var(--color-gold)]/50 px-4 py-2 text-[var(--color-gold-bright)] transition hover:bg-[var(--color-gold)]/10"
          >
            Inquire
          </a>
        </nav>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section id="top" className="grid items-center gap-12 pt-16 sm:pt-24 md:grid-cols-[1.1fr_1fr] md:gap-16">
      <div>
        <div className="text-[10px] uppercase tracking-[0.45em] text-[var(--color-gold)]/80">
          Pharmaceutical-grade peptide
        </div>
        <h1 className="mt-5 font-display text-5xl leading-[1.02] sm:text-6xl md:text-7xl">
          The future of{' '}
          <span
            style={{
              background: 'linear-gradient(180deg,#f5e0aa 0%,#c9a35a 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            metabolic
          </span>
          <br />
          therapy, refined.
        </h1>
        <p className="mt-6 max-w-md text-base leading-relaxed text-[var(--color-ivory)]/70 sm:text-lg">
          Cellvéra<span className="align-super text-[0.6em]">®</span> presents Retatrutide 30&nbsp;mg — a
          lyophilized triple-agonist peptide, paired with a sterile reconstitution liquid in a
          magnetic-close presentation case.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-4">
          <a
            href="#product"
            className="border border-[var(--color-gold)] bg-[var(--color-gold)]/10 px-6 py-3 text-xs uppercase tracking-[0.3em] text-[var(--color-gold-bright)] transition hover:bg-[var(--color-gold)]/20"
          >
            View Product
          </a>
          <a
            href="#science"
            className="text-xs uppercase tracking-[0.3em] text-[var(--color-ivory)]/60 transition hover:text-[var(--color-gold-bright)]"
          >
            The science →
          </a>
        </div>
      </div>

      <HeroVisual />
    </section>
  )
}

function Product() {
  return (
    <section id="product" className="border-t border-white/5 pt-20 sm:pt-28">
      <SectionLabel kicker="The Product" title="Retatrutide 30 mg" />

      <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-16">
        <ul className="space-y-6 text-[var(--color-ivory)]/75">
          {[
            ['Triple agonist', 'GLP-1 · GIP · Glucagon receptor activity in a single peptide chain.'],
            ['Lyophilized peptide', '30 mg of pure Retatrutide, freeze-dried for stability and shelf life.'],
            ['Reconstitution liquid', '3 mL of sterile bacteriostatic diluent, presented in matched onyx glass.'],
            ['Presentation case', 'Magnetic-close leather drawer, gold-embossed crescent monogram.'],
            ['Onyx & gold', 'Each vial finished with polished gold collar and obsidian label.'],
          ].map(([title, body]) => (
            <li key={title} className="grid grid-cols-[auto_1fr] gap-5">
              <span className="mt-3 h-px w-8 bg-[var(--color-gold)]/60" />
              <div>
                <div className="font-display text-xl text-[var(--color-ivory)] sm:text-2xl">{title}</div>
                <div className="mt-1 text-sm leading-relaxed">{body}</div>
              </div>
            </li>
          ))}
        </ul>

        <div className="space-y-6">
          <div className="rounded-2xl border border-[var(--color-gold)]/15 bg-black/40 p-8">
            <div className="text-[10px] uppercase tracking-[0.45em] text-[var(--color-gold)]/80">
              Specifications
            </div>
            <dl className="mt-6 divide-y divide-white/5 text-sm">
              {[
                ['Compound', 'Retatrutide'],
                ['Dosage form', 'Lyophilized powder'],
                ['Strength', '30 mg / vial'],
                ['Diluent', 'Bacteriostatic water, 3 mL'],
                ['Storage', 'Refrigerate, 2–8 °C'],
                ['Shelf life', '24 months unopened'],
                ['Format', 'Single-vial · Duo set'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-3">
                  <dt className="text-[var(--color-ivory)]/55">{k}</dt>
                  <dd className="text-[var(--color-ivory)]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <a
            id="contact"
            href="mailto:inquiries@cellvera.com"
            className="block border border-[var(--color-gold)] bg-[var(--color-gold)]/10 px-6 py-4 text-center text-xs uppercase tracking-[0.3em] text-[var(--color-gold-bright)] transition hover:bg-[var(--color-gold)]/20"
          >
            Inquire for availability
          </a>
        </div>
      </div>
    </section>
  )
}

function About() {
  return (
    <section id="about" className="border-t border-white/5 pt-20 sm:pt-28">
      <SectionLabel kicker="The House" title="A new standard in metabolic care" />
      <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-16">
        <p className="text-base leading-relaxed text-[var(--color-ivory)]/75 sm:text-lg">
          Cellvéra<span className="align-super text-[0.6em]">®</span> was founded on a simple
          conviction: that the molecules redefining modern medicine deserve presentation as
          considered as the science behind them.
        </p>
        <p className="text-base leading-relaxed text-[var(--color-ivory)]/70 sm:text-lg">
          Every vial is finished by hand. Every case is sealed and serial-numbered. From the
          onyx glass to the gold-embossed monogram, the experience of opening a Cellvéra
          set is meant to feel like the threshold of something rare — because it is.
        </p>
      </div>
    </section>
  )
}

function Science() {
  const pillars: { tag: string; title: string; body: string }[] = [
    {
      tag: 'GLP-1',
      title: 'Glucose & appetite',
      body:
        'Slows gastric emptying and enhances glucose-dependent insulin secretion. Reduces caloric intake by extending satiety after meals.',
    },
    {
      tag: 'GIP',
      title: 'Lipid metabolism',
      body:
        'Improves insulin sensitivity in adipose tissue and supports lipid handling — complementing the GLP-1 axis for steadier glycemic control.',
    },
    {
      tag: 'Glucagon',
      title: 'Energy expenditure',
      body:
        'Activates hepatic and brown-adipose pathways that raise basal energy expenditure — the third lever Retatrutide pulls that single-agonist peptides cannot.',
    },
  ]
  return (
    <section id="science" className="border-t border-white/5 pt-20 sm:pt-28">
      <SectionLabel kicker="The Science" title="Three receptors. One molecule." />
      <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--color-ivory)]/70 sm:text-lg">
        Retatrutide is a next-generation triple-agonist peptide acting on the GLP-1, GIP and
        glucagon receptors. By engaging all three signaling axes in concert, it targets weight,
        glycemia and metabolic rate simultaneously.
      </p>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {pillars.map((p) => (
          <div
            key={p.tag}
            className="group relative overflow-hidden rounded-2xl border border-[var(--color-gold)]/15 bg-black/40 p-7 transition hover:border-[var(--color-gold)]/40"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-0 transition group-hover:opacity-100"
              style={{
                background:
                  'radial-gradient(closest-side, rgba(216,180,106,0.18), transparent 70%)',
              }}
            />
            <div className="text-[10px] uppercase tracking-[0.45em] text-[var(--color-gold)]/80">
              {p.tag}
            </div>
            <div className="mt-5 font-display text-2xl text-[var(--color-ivory)]">{p.title}</div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-ivory)]/70">{p.body}</p>
          </div>
        ))}
      </div>
      <p className="mt-10 max-w-2xl text-xs leading-relaxed text-[var(--color-ivory)]/45">
        Retatrutide is an investigational compound. Cellvéra<span className="align-super text-[0.6em]">®</span> presents
        it for research and informational purposes; not a medical device or prescription. Consult a
        qualified physician before any therapeutic use.
      </p>
    </section>
  )
}

function SectionLabel({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.45em] text-[var(--color-gold)]/80">
        {kicker}
      </div>
      <h2 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">{title}</h2>
    </div>
  )
}

function Footer() {
  return (
    <footer className="mt-24 border-t border-white/5">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-6 py-10 text-center text-[10px] uppercase tracking-[0.35em] text-[var(--color-ivory)]/40 sm:flex-row sm:justify-between sm:px-10 sm:text-left">
        <div className="flex items-center gap-3">
          <BrandMark size={22} />
          <span>Cellvéra<span className="align-super text-[0.7em]">®</span> · All rights reserved</span>
        </div>
        <div>For research use only · Not for human consumption</div>
      </div>
    </footer>
  )
}
