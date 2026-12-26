/**
 * Drawn stand-ins for the remote images of the fixtures (product photos,
 * marketplace page, video thumbnails), so screenshots show filled layouts
 * without copying anyone's photos.
 */
const BODY: Record<string, [string, string]> = {
  black: ["#2b2c30", "#4a4c53"],
  silverblue: ["#8fa3b8", "#c3d0dd"],
  reseller: ["#8d8a84", "#bcb8b0"],
  "1": ["#2b2c30", "#4a4c53"],
  "2": ["#8fa3b8", "#c3d0dd"],
  "3": ["#8d8a84", "#bcb8b0"],
  "4": ["#d9d9d6", "#f3f3f1"],
  "5": ["#54606e", "#8795a5"],
};

const phone = (x: number, y: number, scale: number, [dark, light]: [string, string]) => `
<g transform="translate(${x} ${y}) scale(${scale})">
  <rect x="0" y="0" width="190" height="400" rx="16" fill="${dark}"/>
  <rect x="5" y="5" width="180" height="390" rx="12" fill="${light}"/>
  ${[50, 110, 170].map((cy) => `<circle cx="48" cy="${cy}" r="24" fill="${dark}"/><circle cx="48" cy="${cy}" r="13" fill="#0e0f12"/><circle cx="43" cy="${cy - 5}" r="4" fill="#5d6b80"/>`).join("")}
  <circle cx="98" cy="76" r="14" fill="${dark}"/><circle cx="98" cy="138" r="14" fill="${dark}"/>
  <g transform="translate(120 24)">
    <rect width="190" height="400" rx="16" fill="${dark}"/>
    <rect x="7" y="7" width="176" height="386" rx="11" fill="#12151c"/>
    <path d="M7 270 Q95 180 183 250 V382 Q183 393 172 393 H18 Q7 393 7 382Z" fill="${light}" opacity=".55"/>
    <path d="M7 320 Q95 240 183 310 V382 Q183 393 172 393 H18 Q7 393 7 382Z" fill="${light}" opacity=".8"/>
    <circle cx="95" cy="22" r="5" fill="#000"/>
    <text x="95" y="110" font-family="sans-serif" font-size="40" fill="#fff" text-anchor="middle">10:15</text>
  </g>
</g>`;

const colorOf = (url: string) =>
  BODY[Object.keys(BODY).find((key) => url.includes(`-${key}.`)) ?? "black"];

const productPhoto = (url: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="700"><rect width="700" height="700" fill="#fff"/>${phone(150, 70, 1.3, colorOf(url))}</svg>`;

/** A marketplace results page, as the scraper's page snapshot shows it. */
const marketplacePage = () => {
  const cards = Array.from({ length: 10 }, (_, i) => {
    const x = 60 + (i % 5) * 260;
    const y = 150 + Math.floor(i / 5) * 320;
    const color = Object.values(BODY)[i % 5];
    return `<g transform="translate(${x} ${y})"><rect width="240" height="300" rx="10" fill="#fff" stroke="#e3e5e8"/>${phone(62, 14, 0.38, color)}<rect x="14" y="200" width="200" height="10" rx="5" fill="#c9cdd3"/><rect x="14" y="218" width="140" height="10" rx="5" fill="#dfe2e6"/><text x="14" y="256" font-family="sans-serif" font-size="17" font-weight="700" fill="#22252a">Rp${20 + i}.${7 + (i % 3)}50.000</text><rect x="14" y="272" width="110" height="9" rx="4" fill="#e6e8eb"/></g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="788"><rect width="1400" height="788" fill="#f6f7f8"/><rect width="1400" height="76" fill="#fff"/><text x="60" y="49" font-family="sans-serif" font-size="24" font-weight="700" fill="#1f8f4a">marketplace</text><rect x="260" y="20" width="860" height="38" rx="8" fill="#fff" stroke="#cfd3d8"/><text x="280" y="45" font-family="sans-serif" font-size="16" fill="#555">Samsung Galaxy S25 Ultra</text><text x="60" y="122" font-family="sans-serif" font-size="17" fill="#555">Hasil pencarian untuk "Samsung Galaxy S25 Ultra"</text>${cards}</svg>`;
};

const videoThumbnail = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#20242c"/>${phone(120, 20, 0.75, BODY.silverblue)}<circle cx="470" cy="180" r="44" fill="#fff" opacity=".92"/><path d="M456 156 L496 180 L456 204Z" fill="#20242c"/></svg>`;

/** The drawing for a remote image URL, or `null` when the URL is not a fixture image. */
export function illustrationFor(url: string): string | null {
  const decoded = decodeURIComponent(url);
  if (decoded.includes("images.tokopedia.net")) return productPhoto(decoded);
  if (decoded.includes("service.firecrawl.dev")) return marketplacePage();
  if (decoded.includes("img.youtube.com") || decoded.includes("youtube.com/embed")) return videoThumbnail();
  return null;
}
