import Link from "next/link";
import CategoryIcon from "@/components/site/CategoryIcon";
import type { IconKey } from "@/lib/catalogue";

/**
 * The "Heartfelt" homepage — a rebuild of the lawfic.pro homepage that was
 * live on the morning of 10 Dec 2026, before the Sept 2026 redesign was
 * deployed. That page's code exists nowhere in this repo, so this is a
 * faithful rebuild from the page text captured that morning: every heading,
 * paragraph, service name, price and turnaround below is verbatim from it.
 * Only the visual design is a reconstruction (warm, light, classic), since
 * the original styling was never captured.
 *
 * The 17 numbered services have no individual pages in this codebase
 * (only aadhaar, msme-udyam, gst and pan have service pages), so they link
 * to the services index rather than to a URL that would 404.
 */

const WHY_CHOOSE: { title: string; body: string }[] = [
  {
    title: "Pan India Quality Service With Love",
    body: "Lawfic provides a wide range of document services delivered by highly qualified experts. We are committed to quality, trust, and transparency in everything we do.",
  },
  {
    title: "Support When You Need It",
    body: "Every document is prepared with precision — no missing clauses, no formatting errors, no guesswork. We stand behind our work.",
  },
  {
    title: "Your Information, Fully Secure, Protected & Confidential",
    body: "Your documents and personal information are protected with high-level standard encryption security. Your privacy is never compromised & a priority for us, not just a formality.",
  },
  {
    title: "Honest, Transparent Pricing",
    body: "No hidden fees, no surprise charges. What you see is what you pay — professional quality at a fraction of traditional costs.",
  },
  {
    title: "Fast Turnaround & Delivered Documents",
    body: "Get your documents ready on time, not given a longer date — our streamlined process means you're never stuck waiting.",
  },
  {
    title: "Always Current, Always Compliant & Up to Date",
    body: "Laws and formats change — our templates and profiles are regularly reviewed to reflect current requirements, so you're never using outdated forms.",
  },
];

/** Displayed verbatim. None of these has its own service page (only the
 *  four live services do), so every row links to the services index. */
const SERVICE_LIST: { name: string; label: string }[] = [
  { name: "Income Tax Return", label: "Tax & filings" },
  { name: "Trademark Registration", label: "Branding" },
  { name: "Indian Passport", label: "Travel" },
  { name: "Rent Agreement", label: "Legal" },
  { name: "FSSAI Registration", label: "Business" },
  { name: "Birth Certificate", label: "Certificates" },
  { name: "Private Limited Company", label: "Startup" },
  { name: "Affidavit Preparation", label: "Legal" },
  { name: "Income Certificate", label: "Certificates" },
  { name: "Domicile Certificate", label: "Certificates" },
  { name: "Marriage Certificate", label: "Certificates" },
  { name: "Caste Certificate", label: "Certificates" },
  { name: "Will Preparation", label: "Legal" },
  { name: "Power of Attorney", label: "Legal" },
  { name: "Name Change Affidavit", label: "Legal" },
  { name: "Legal Heir Certificate", label: "Certificates" },
  { name: "EWS Certificate", label: "Certificates" },
];

/**
 * The four live services. The morning page showed banner images for these
 * cards, but those image files are not in this repo, so each card gets a
 * warm tinted panel with its category icon instead — no invented imagery.
 */
const EXPLORE_CARDS: {
  slug: string;
  title: string;
  blurb: string;
  price: string;
  turnaround: string;
  icon: IconKey;
}[] = [
  {
    slug: "aadhaar",
    title: "Identity Aadhaar Services",
    blurb: "Corrections, updates and appointments — handled properly the first time.",
    price: "₹199",
    turnaround: "Appointment in 2–4 days",
    icon: "identity",
  },
  {
    slug: "msme-udyam",
    title: "Business MSME Udyam Registration",
    blurb: "The certificate that unlocks collateral-free loans and tender access.",
    price: "₹499",
    turnaround: "Same day",
    icon: "business",
  },
  {
    slug: "gst",
    title: "Tax GST Registration",
    blurb: "A GSTIN in your name, and someone who understands what the fifteen digits mean.",
    price: "₹1,499",
    turnaround: "7–10 working days",
    icon: "tax",
  },
  {
    slug: "pan",
    title: "Identity PAN Services",
    blurb: "New cards, corrections, and the Aadhaar link that stops your PAN going inoperative.",
    price: "₹299",
    turnaround: "e-PAN in 48 hours",
    icon: "identity",
  },
];

/** Rendered as plain rows with a "Soon" tag, never as links — these have no
 *  pages yet, and the catalogue's own rule is that a "soon" entry never
 *  links anywhere. */
const COMING_SOON: { name: string; blurb: string }[] = [
  { name: "TAN Registration", blurb: "For anyone required to deduct TDS" },
  { name: "Digital Signature (DSC)", blurb: "Class 3 tokens for tenders and filings" },
  { name: "Voter ID Assistance", blurb: "New enrolment, corrections and transfers" },
  { name: "Passport Assistance", blurb: "Form filling, appointments and police verification" },
  { name: "Private Limited Company", blurb: "Incorporation, DIN, MOA and AOA" },
  { name: "LLP Registration", blurb: "Limited liability without company compliance" },
  { name: "One Person Company", blurb: "A company structure for a single founder" },
  { name: "Partnership Firm", blurb: "Deed drafting and registration" },
  { name: "Sole Proprietorship", blurb: "The lightest way to start trading" },
  { name: "ROC Annual Filings", blurb: "AOC-4, MGT-7 and director KYC" },
  { name: "GST Returns", blurb: "GSTR-1 and 3B, filed monthly" },
  { name: "Income Tax Returns", blurb: "Salaried, business and presumptive" },
  { name: "TDS Returns", blurb: "Quarterly filing and Form 16" },
  { name: "Professional Tax", blurb: "State registration and returns" },
  { name: "GST Cancellation", blurb: "Closing a registration cleanly" },
  { name: "FSSAI Food Licence", blurb: "Basic, State and Central registration" },
  { name: "Trade Licence", blurb: "Municipal permission to operate" },
  { name: "Shop & Establishment", blurb: "The registration most landlords ask for" },
  { name: "Import Export Code", blurb: "Required before your first shipment" },
  { name: "Drug Licence", blurb: "Retail and wholesale pharmacy" },
  { name: "ISO Certification", blurb: "9001, 14001 and 22000" },
  { name: "Trademark Registration", blurb: "Search, filing and class selection" },
  { name: "Trademark Objection Reply", blurb: "Responding to an examination report" },
  { name: "Copyright Registration", blurb: "Software, artistic and literary work" },
  { name: "Design Registration", blurb: "Protecting how a product looks" },
  { name: "Patent Search", blurb: "Prior-art search before you file" },
  { name: "PF Registration", blurb: "EPFO registration and monthly ECR" },
  { name: "ESI Registration", blurb: "ESIC registration and contributions" },
  { name: "Labour Licence", blurb: "Contract labour and migrant workers" },
  { name: "Payroll Management", blurb: "Salary processing, payslips and compliance" },
  { name: "Rent Agreement", blurb: "Drafted, stamped and registered" },
  { name: "Affidavit Drafting", blurb: "Name change, income, residence and more" },
  { name: "Legal Notice", blurb: "Recovery, breach and cease-and-desist" },
  { name: "NOC Drafting", blurb: "Landlord, society and employer consents" },
  { name: "Will Drafting", blurb: "Simple wills and registration" },
];

export default function HeartfeltHomePage() {
  return (
    <div className="heartfelt-home">
      {/* ── Hero: the welcome letter ───────────────────────── */}
      <section className="hf-hero">
        <div className="mx-auto max-w-6xl px-5 py-16 text-center sm:px-8 sm:py-20">
          <p className="hf-eyebrow">LAWFIC</p>
          <h1 className="hf-h1 font-display">A Heartfelt Welcome to the Lawfic Family</h1>
          <p className="hf-dear">Dear Customer Ji!</p>
          <p className="hf-lede mx-auto max-w-2xl">
            We are delighted to have you in our family — the offers below are chosen for your
            needs and handpicked by our experts. Speak to an expert any time, and move towards a
            secure future with clarity and confidence.
          </p>
        </div>
      </section>

      {/* ── Why choose LAWFIC ─────────────────────────────── */}
      <section className="hf-section">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <h2 className="hf-h2 font-display">Why Choose LAWFIC Service</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {WHY_CHOOSE.map((item) => (
              <article key={item.title} className="hf-why-card">
                <h3 className="hf-h3">{item.title}</h3>
                <p className="hf-body">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Numbered service list ────────────────────────── */}
      <section className="hf-section">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <ol className="hf-service-list">
            {SERVICE_LIST.map((s, i) => (
              <li key={s.name}>
                <Link href="/services" className="hf-service-row">
                  <span className="hf-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="hf-service-name">{s.name}</span>
                  <span className="hf-service-label">{s.label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Explore by category ──────────────────────────── */}
      <section className="hf-section">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <h2 className="hf-h2 font-display">SERVICE EXPLORE BY CATEGORY !!</h2>
          <p className="hf-sub">Nine categories. Every row goes to the page that does the work.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {EXPLORE_CARDS.map((card) => (
              <Link key={card.slug} href={`/services/${card.slug}`} className="hf-card">
                <span className="hf-new">NEW</span>
                <span className="hf-card-visual">
                  <CategoryIcon name={card.icon} size={40} />
                </span>
                <span className="hf-card-body">
                  <span className="hf-card-title">{card.title}</span>
                  <span className="hf-card-blurb">{card.blurb}</span>
                  <span className="hf-card-meta">
                    <span className="hf-price">{card.price}</span>
                    <span className="hf-turnaround">{card.turnaround}</span>
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Coming soon ──────────────────────────────────── */}
      <section className="hf-section">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <h2 className="hf-h2 font-display">Coming Soon In LAWFIC</h2>
          <p className="hf-sub">
            35 more services are on the way. Ask about any of them today — we will tell you what
            we can do.
          </p>
          <ul className="mt-8 grid gap-3 md:grid-cols-2">
            {COMING_SOON.map((item) => (
              <li key={item.name} className="hf-soon-row">
                <span className="hf-soon-name">{item.name}</span>
                <span className="hf-soon-blurb">{item.blurb}</span>
                <span className="hf-soon-tag">Soon</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
