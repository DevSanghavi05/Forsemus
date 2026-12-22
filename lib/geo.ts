/* Postal code to coordinates through Zippopotam.us (free, no key). The response shape is
   { places: [{ "place name", state, latitude: "37.75", longitude: "-122.41" }] } with string numbers. */

export const COUNTRIES: [string, string][] = [
  ["US", "United States"], ["IN", "India"], ["GB", "United Kingdom"], ["CA", "Canada"], ["AU", "Australia"],
  ["NZ", "New Zealand"], ["IE", "Ireland"], ["ZA", "South Africa"], ["PK", "Pakistan"], ["BD", "Bangladesh"],
  ["LK", "Sri Lanka"], ["PH", "Philippines"], ["MY", "Malaysia"], ["TH", "Thailand"], ["JP", "Japan"],
  ["MX", "Mexico"], ["BR", "Brazil"], ["AR", "Argentina"], ["DE", "Germany"], ["FR", "France"], ["ES", "Spain"],
  ["IT", "Italy"], ["NL", "Netherlands"], ["BE", "Belgium"], ["PT", "Portugal"], ["SE", "Sweden"], ["NO", "Norway"],
  ["DK", "Denmark"], ["FI", "Finland"], ["PL", "Poland"], ["CH", "Switzerland"], ["AT", "Austria"], ["TR", "Turkey"],
];

export type Place = { lat: number; lon: number; city: string | null; region: string | null };

function candidates(country: string, postal: string) {
  const p = postal.trim().toUpperCase();
  const out = [p];
  if (country === "GB" || country === "IE") out.push(p.split(/\s+/)[0]);
  if (country === "CA") out.push(p.replace(/\s+/g, "").slice(0, 3));
  if (country === "US") out.push(p.slice(0, 5));
  return [...new Set(out.filter(Boolean))];
}

export async function lookupPostal(country: string, postal: string): Promise<Place | null> {
  for (const code of candidates(country, postal)) {
    try {
      const res = await fetch(`https://api.zippopotam.us/${country.toLowerCase()}/${encodeURIComponent(code)}`, {
        signal: AbortSignal.timeout(6000),
        headers: { "user-agent": "Forsemus (school supply matching)" },
      });
      if (!res.ok) continue;
      const body: unknown = await res.json();
      const places = (body as { places?: unknown }).places;
      const list = Array.isArray(places) ? places : places ? [places] : [];
      for (const raw of list) {
        const p = raw as Record<string, unknown>;
        const lat = Number(p.latitude);
        const lon = Number(p.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        return { lat, lon, city: typeof p["place name"] === "string" ? p["place name"] : null, region: typeof p.state === "string" ? p.state : null };
      }
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}
