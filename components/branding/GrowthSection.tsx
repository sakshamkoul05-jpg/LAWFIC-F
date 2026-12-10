"use client";

import { motion, useReducedMotion } from "motion/react";
import Reveal from "@/components/ui/Reveal";
import QuoteButton from "./QuoteButton";

/**
 * The performance-marketing section: Meta ads, Google ads, SEO and local
 * search, each with what actually gets delivered.
 *
 * One system, four channels — the ads bring the first visitors, search keeps
 * them coming, and the profile is what someone nearby finds. No invented
 * numbers anywhere: the only claims are the deliverables listed on each card.
 *
 * The ticker is a marquee of the channels (aria-hidden — the cards below say
 * everything it says) and stops entirely under reduced motion.
 */

const BIG = "text-[clamp(2.6rem,7.4vw,7rem)] font-medium leading-[0.95] tracking-[-0.055em] text-foreground";

const TICKER = [
  "Meta ads",
  "Google ads",
  "SEO",
  "Google Business Profile",
  "Landing pages",
  "Retargeting",
  "Conversion tracking",
  "Monthly reporting",
];

type Channel = {
  id: string;
  tag: string;
  title: string;
  line: string;
  includes: string[];
};

const CHANNELS: Channel[] = [
  {
    id: "meta-ads",
    tag: "Meta · Instagram · Facebook",
    title: "Meta ads",
    line: "Ads that land in the feed, the story and the reel, aimed at the people most likely to buy.",
    includes: [
      "Feed, story and reel placements, sized for each",
      "Audiences built from your customers and lookalikes",
      "Creative written and designed for the offer",
      "Pixel and Conversions tracking on the site",
      "Every WhatsApp chat and sale traced to its ad",
    ],
  },
  {
    id: "google-ads",
    tag: "Search · Performance Max · Shopping",
    title: "Google ads",
    line: "Shown at the moment someone is already searching for what you sell.",
    includes: [
      "Campaigns built around real buying intent",
      "Keyword match types set and pruned every month",
      "Ad copy, extensions and landing pages that agree",
      "Calls, forms and checkout tracked as conversions",
      "Negative keywords cleaned out so spend stops leaking",
    ],
  },
  {
    id: "seo",
    tag: "Technical · Content · Authority",
    title: "SEO",
    line: "The work that keeps bringing visitors after the ad budget stops.",
    includes: [
      "Technical audit — speed, sitemap, metadata, broken links",
      "Keyword and competitor mapping for your market",
      "On-page content, internal links and structured data",
      "Google Business Profile wired into the same plan",
      "Monthly ranking and traffic reporting, in plain words",
    ],
  },
  {
    id: "local-search",
    tag: "Maps · Near me · Reviews",
    title: "Local search",
    line: "The profile that decides who appears when someone nearby is ready to walk in.",
    includes: [
      "Google Business Profile set-up, verification and categories",
      "Photos, services, hours and posts kept current",
      "Review requests that get answered, not ignored",
      "Maps ranking watched for the searches that matter",
      "Insights on how people found you, month by month",
    ],
  },
];

/** A channel chip. The leading dot pulses once on hover — the only decoration. */
function Chip({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-2 text-[13.5px] text-muted">
      <span className="size-1.5 rounded-full bg-primary/70" aria-hidden />
      {children}
    </span>
  );
}

/** The channels, sliding. Two identical groups so the loop lands exactly. */
function Ticker({ reduced }: { reduced: boolean }) {
  const group = (key: string) => (
    <div key={key} className="flex shrink-0 gap-3 pr-3" aria-hidden>
      {TICKER.map((t) => (
        <Chip key={t}>{t}</Chip>
      ))}
    </div>
  );
  if (reduced)
    return (
      <div className="mt-10 flex flex-wrap gap-3">
        {TICKER.map((t) => (
          <Chip key={t}>{t}</Chip>
        ))}
      </div>
    );
  return (
    <div className="relative mt-10 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
      <motion.div
        className="flex w-max"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 42, ease: "linear", repeat: Infinity }}
      >
        {group("a")}
        {group("b")}
      </motion.div>
    </div>
  );
}

function Card({ ch, i }: { ch: Channel; i: number }) {
  return (
    <Reveal delay={i * 0.08} y={24}>
      <article
        id={ch.id}
        className="group flex h-full scroll-mt-32 flex-col rounded-2xl border border-border bg-surface/50 p-6 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-foreground/30 hover:shadow-[0_30px_60px_-45px_rgba(0,0,0,0.6)] sm:p-7"
      >
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-[13px] tabular-nums text-subtle">{String(i + 1).padStart(2, "0")}</span>
          <span className="text-right text-[12.5px] tracking-[0.02em] text-muted">{ch.tag}</span>
        </div>
        <h3 className="mt-6 text-[clamp(1.5rem,2.6vw,2.2rem)] font-medium leading-none tracking-[-0.04em] text-foreground">
          {ch.title}
        </h3>
        <p className="mt-3 max-w-[40ch] text-[15px] leading-relaxed text-muted">{ch.line}</p>
        <ul className="mt-6 flex-1">
          {ch.includes.map((x) => (
            <li key={x} className="flex gap-3 border-t border-border py-3 text-[14px] leading-snug text-muted">
              <span className="mt-[7px] size-1 shrink-0 rounded-full bg-primary/70" aria-hidden />
              {x}
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <QuoteButton
            service="marketing"
            label={`Ask about ${ch.title.toLowerCase()}`}
            className="inline-flex items-center gap-2 rounded-full border border-foreground px-5 py-2.5 text-[14px] font-medium text-foreground transition-colors hover:bg-foreground hover:text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          />
        </div>
      </article>
    </Reveal>
  );
}

export default function GrowthSection() {
  const reduced = !!useReducedMotion();
  return (
    <section id="growth" className="scroll-mt-24 border-t border-border">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-24 sm:px-10 sm:py-32">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-end lg:gap-16">
          <Reveal y={20}>
            <h2 className={BIG}>
              Get found.
              <br />
              Get chosen.
            </h2>
          </Reveal>
          <Reveal delay={0.12} y={20}>
            <p className="max-w-[46ch] text-[clamp(1.05rem,1.6vw,1.3rem)] leading-relaxed text-muted">
              Meta ads, Google ads, SEO and local search run as one system: the ads bring the first visitors, search keeps
              them coming, and the profile is what someone nearby finds. Every channel is measured against enquiries —
              not impressions.
            </p>
          </Reveal>
        </div>

        <Ticker reduced={reduced} />

        <div className="mt-12 grid gap-6 sm:mt-16 sm:grid-cols-2 lg:gap-8">
          {CHANNELS.map((ch, i) => (
            <Card key={ch.id} ch={ch} i={i} />
          ))}
        </div>

        <Reveal delay={0.1} y={16}>
          <p className="mt-10 max-w-[62ch] text-[14.5px] leading-relaxed text-muted">
            Not sure which channel comes first?{" "}
            <QuoteButton
              service="marketing"
              label="Tell us the goal"
              className="text-foreground underline decoration-border-3 underline-offset-4 hover:decoration-foreground"
            />{" "}
            and we will write back with the order we would run them in, and what each one costs.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
