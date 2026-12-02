/**
 * v3 home page copy and the featured work. Plain British English, no invented results (brand rules).
 * Case-study links point at the slugs already live on codewithsleek.com.
 */

export type Shot = { base: string; widths: number[]; w: number; h: number };
export type WindowProject = {
  /** the piece of the mark this project's window grows from (spec step 8) */
  piece: "6" | "2" | "7" | "1";
  slug: string;
  title: string;
  kind: string;
  year: number;
  desktop: Shot;
  phone: Shot;
  alt: string;
};

const shot = (base: string, widths: number[], w: number, h: number): Shot => ({ base, widths, w, h });

export const windows: WindowProject[] = [
  {
    piece: "6",
    slug: "nwokedi-legal-services-publishing-platform",
    title: "Nwokedi Legal",
    kind: "Law firm site, bookstore and private admin",
    year: 2026,
    desktop: shot("/img/work/nwokedi-desktop", [480, 800, 1200], 1440, 1000),
    phone: shot("/img/work/nwokedi-phone", [320, 640], 390, 844),
    alt: "The Nwokedi Legal home page: a navy hero with the firm's 3D shield and torch",
  },
  {
    piece: "2",
    slug: "yardz-luxury-ecommerce-revamp",
    title: "Yardz Luxury",
    kind: "Luxury fashion store on a live catalogue",
    year: 2026,
    desktop: shot("/img/work/yardz-desktop", [480, 800, 1200], 1440, 1000),
    phone: shot("/img/work/yardz-phone", [320, 640], 390, 844),
    alt: "The Yardz Luxury storefront home page with an editorial fashion hero",
  },
  {
    piece: "7",
    slug: "trevor-beats-music-marketplace",
    title: "Trevor Beats",
    kind: "Beat store with licensing and studio bookings",
    year: 2026,
    desktop: shot("/img/work/trevor-desktop", [480, 800, 1200], 1440, 1000),
    phone: shot("/img/work/trevor-phone", [320, 640], 390, 844),
    alt: "The Trevor Beats home page offering premium beats for artists",
  },
  {
    piece: "1",
    slug: "revel-clinch-os",
    title: "Revel & Clinch OS",
    kind: "Our own CRM and sales system",
    year: 2026,
    desktop: shot("/img/work/revel-desktop", [480, 800, 1190], 1190, 620),
    phone: shot("/img/work/revel-phone", [320, 640], 390, 844),
    alt: "The Revel and Clinch task workspace with overdue, in-progress and completed counts",
  },
];

export const moreWork = [
  {
    slug: "ukraft-african-crafts-ecommerce-platform",
    title: "UKRAFT",
    kind: "African crafts marketplace",
    year: 2025,
    image: shot("/img/work/ukraft-desktop", [480, 800], 1425, 868),
  },
  {
    slug: "sampees-global-bakery-products-platform",
    title: "Sampees Global",
    kind: "Bakery ingredients catalogue and enquiries",
    year: 2024,
    image: shot("/img/work/sampees-desktop", [480, 800], 1440, 1000),
  },
  {
    slug: "zvault-web3-asset-vault",
    title: "ZVault",
    kind: "Time-locked vaults on Algorand",
    year: 2024,
    image: shot("/img/work/zvault-desktop", [480, 800], 1425, 868),
  },
];

/** the three turns of the beam (spec step 6) */
export const turns = [
  { n: "01", word: "Found", line: "A fast site people find by name, on any phone." },
  { n: "02", word: "Trusted", line: "Real work, clear prices and a story worth reading." },
  { n: "03", word: "Chosen", line: "Booking, payments and follow-up that close the loop." },
] as const;

export const systems = [
  {
    n: "01",
    title: "Websites",
    line: "A site that looks like nothing else in your category.",
    detail: ["One signature moment built from your own brand", "Fast on a mid-range phone", "Search set up so your name ranks"],
  },
  {
    n: "02",
    title: "Stores and payments",
    line: "Sell products, downloads or bookings, safely.",
    detail: ["Paystack or Stripe hosted checkout", "Every payment verified with the provider", "Instant, secure delivery"],
  },
  {
    n: "03",
    title: "Your private admin",
    line: "A workspace that feels like yours when you log in.",
    detail: ["What needs you today, ranked", "Sales, enquiries and alerts", "Two-step sign-in"],
  },
  {
    n: "04",
    title: "Automation and custom software",
    line: "The tools that save you hours every week.",
    detail: ["CRMs and dashboards", "Reminders and follow-ups", "Built around how you actually work"],
  },
] as const;

export const process = [
  { n: "01", title: "Brand dossier", line: "We read your files to the hex code, measure every colour pair and lock the decisions before any code." },
  { n: "02", title: "Signature moment", line: "We find the ritual of your business and turn it into the one interaction your visitors remember." },
  { n: "03", title: "Build", line: "Previews on your own hosting as we go, so you watch it take shape and steer it early." },
  { n: "04", title: "Launch", line: "Domain, email, payments and search, checked line by line, then one real purchase end to end." },
  { n: "05", title: "Handover", line: "A handbook in your brand: everyday tasks, real running costs and who owns what. You own everything." },
] as const;
