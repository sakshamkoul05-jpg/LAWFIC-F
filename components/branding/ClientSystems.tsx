"use client";

import Reveal from "@/components/ui/Reveal";
import QuoteButton from "./QuoteButton";
import { CrmMock, ReviewsMock } from "./ServiceMocks";
import { STUDIO_SERVICES, type ServiceId } from "@/lib/branding";

/**
 * The two services that run after the work is won: a CRM so no lead goes
 * cold, and a reviews engine so praise arrives on its own.
 *
 * They get their own sections rather than only a reel card — each one is a
 * system a business lives inside every day, so each is laid out full size:
 * the picture on one side, what it includes on the other, and the two
 * sections mirror each other so they read as a pair without repeating
 * themselves. The copy (line and includes) comes straight from
 * STUDIO_SERVICES, so the accordion and these sections can never disagree.
 */

const WRAP = "mx-auto max-w-[1440px] px-5 sm:px-10";
const KICKER =
  "flex items-center gap-2.5 text-[12.5px] font-medium uppercase tracking-[0.18em] text-muted";
const HEAD =
  "mt-5 text-[clamp(2.1rem,4.6vw,4.1rem)] font-medium leading-[1.02] tracking-[-0.05em] text-foreground";

function Block({
  id,
  kicker,
  title,
  service,
  cta,
  mock,
  flip = false,
  tint = "",
}: {
  id: string;
  kicker: string;
  title: string;
  service: ServiceId;
  cta: string;
  mock: React.ReactNode;
  /** Mirrors the layout: picture on the left instead of the right. */
  flip?: boolean;
  tint?: string;
}) {
  const s = STUDIO_SERVICES.find((x) => x.id === service);
  if (!s) return null;
  return (
    <section id={id} className={`scroll-mt-24 border-t border-border ${tint}`}>
      <div className={`${WRAP} py-24 sm:py-32`}>
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
          <Reveal y={20} className={flip ? "lg:order-2" : ""}>
            <span className={KICKER}>
              <span className="size-1.5 rounded-full bg-primary/70" aria-hidden />
              {kicker}
            </span>
            <h2 className={HEAD}>{title}</h2>
            <p className="mt-5 max-w-[44ch] text-[clamp(1.05rem,1.5vw,1.25rem)] leading-relaxed text-muted">
              {s.line}
            </p>
            <ul className="mt-8 max-w-[52ch]">
              {s.includes.map((x) => (
                <li key={x} className="flex gap-3 border-t border-border py-3 text-[14.5px] leading-snug text-muted">
                  <span className="mt-[7px] size-1 shrink-0 rounded-full bg-primary/70" aria-hidden />
                  {x}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <QuoteButton
                service={service}
                label={cta}
                className="inline-flex items-center gap-2 rounded-full border border-foreground px-5 py-2.5 text-[14px] font-medium text-foreground transition-colors hover:bg-foreground hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
              />
            </div>
          </Reveal>

          <Reveal delay={0.12} y={24} className={flip ? "lg:order-1" : ""}>
            <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-[0_40px_80px_-60px_rgba(0,0,0,0.5)]">
              {mock}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default function ClientSystems() {
  return (
    <>
      {/* the follow-up system — cool tint, picture right */}
      <Block
        id="crm-section"
        kicker="Client systems"
        title="Never let a lead go cold."
        service="crm"
        cta="Set up my CRM"
        mock={<CrmMock />}
        tint="bg-surface/50"
      />
      {/* the reputation system — no tint, picture left, so the pair mirrors */}
      <Block
        id="reviews-section"
        kicker="Reputation"
        title="Ask. Answer. Show off."
        service="reviews"
        cta="Get more reviews"
        mock={<ReviewsMock />}
        flip
      />
    </>
  );
}
