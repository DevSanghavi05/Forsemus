/* Who counts as a school. Pure functions, shared by the server and the tests. */

const FREE_MAIL = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.co.uk", "ymail.com", "outlook.com", "hotmail.com",
  "live.com", "msn.com", "icloud.com", "me.com", "mac.com", "aol.com", "proton.me", "protonmail.com", "pm.me",
  "gmx.com", "gmx.net", "mail.com", "zoho.com", "yandex.com", "rediffmail.com", "qq.com", "163.com", "fastmail.com",
]);

/* Domains that only schools can register, such as .k12.ca.us, .edu, .edu.in, .ac.uk or .sch.uk. */
const SCHOOL_PATTERNS = [
  /\.k12\.[a-z]{2}\.us$/, /(^|\.)k12\.[a-z.]+$/, /\.edu$/, /\.edu\.[a-z]{2}$/, /\.ac\.[a-z]{2}$/, /\.sch\.[a-z]{2}$/,
  /\.school$/, /\.schule$/, /\.school\.nz$/, /\.govt\.nz$/,
];

export const EMAIL_RE = /^[^\s@]+@([a-z0-9-]+\.)+[a-z]{2,}$/;

export function normalizeEmail(raw: string) {
  return raw.trim().toLowerCase();
}

export const emailDomain = (email: string) => email.slice(email.lastIndexOf("@") + 1);
export const isFreeMail = (domain: string) => FREE_MAIL.has(domain);
export const isSchoolDomain = (domain: string) => SCHOOL_PATTERNS.some(re => re.test(domain));

/* India's UDISE+ codes are 11 digits; elsewhere accept the official code in whatever shape it has. */
export function cleanSchoolCode(country: string, raw: string): string | null {
  const code = raw.replace(/[\s-]/g, "").toUpperCase();
  if (country === "IN") return /^\d{11}$/.test(code) ? code : null;
  return /^[A-Z0-9]{4,20}$/.test(code) ? code : null;
}

export const STATUS_LABEL: Record<string, string> = {
  open: "Open",
  matched: "Matched",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function fedexTrackUrl(tracking: string) {
  return `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(tracking)}`;
}

export function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const FEDEX_LOCALE: Record<string, string> = { US: "en-us", IN: "en-in", GB: "en-gb", CA: "en-ca", AU: "en-au", NZ: "en-nz", IE: "en-ie", ZA: "en-za", PH: "en-ph", MY: "en-my", MX: "es-mx" };

/* FedEx has no public link that prefills a label, so this opens the right country's shipping page
   and the app hands over the address ready to paste. */
export function fedexShipUrl(country: string) {
  return country === "US" ? "https://www.fedex.com/en-us/online/shipping.html" : `https://www.fedex.com/${FEDEX_LOCALE[country] ?? "en-us"}/shipping.html`;
}
