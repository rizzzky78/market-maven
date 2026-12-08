/**
 * Product data shared by the mock APIs, the LLM fixtures, the seed script and
 * the specs, so an assertion and the data it checks always come from one
 * place.
 */

/** 1x1 transparent PNG served for every mocked image URL. */
export const PIXEL_PNG = Uint8Array.from(
  atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
  ),
  (c) => c.charCodeAt(0)
);

export const SCREENSHOT_URL =
  "https://service.firecrawl.dev/storage/v1/object/public/media/screenshot-maven-test.png";

export type CatalogProduct = {
  title: string;
  image: string;
  price: string;
  rating: string | null;
  sold: string | null;
  link: string;
  store: { name: string; location: string; isOfficial: boolean };
};

/** What the product search extractor "finds" on the scraped listing page. */
export const SEARCH_PRODUCTS: CatalogProduct[] = [
  {
    title: "Samsung Galaxy S25 Ultra 12/256GB Titanium Black",
    image: "https://images.tokopedia.net/img/cache/700/maven-test/s25-ultra-black.jpg",
    price: "Rp21.999.000",
    rating: "4.9",
    sold: "1rb+ terjual",
    link: "https://www.tokopedia.com/samsung-official/galaxy-s25-ultra-12-256gb-titanium-black",
    store: { name: "Samsung Official Store", location: "Jakarta Pusat", isOfficial: true },
  },
  {
    title: "Samsung Galaxy S25 Ultra 12/512GB Titanium Silverblue",
    image: "https://images.tokopedia.net/img/cache/700/maven-test/s25-ultra-silverblue.jpg",
    price: "Rp23.999.000",
    rating: "4.9",
    sold: "500+ terjual",
    link: "https://www.tokopedia.com/samsung-official/galaxy-s25-ultra-12-512gb-silverblue",
    store: { name: "Samsung Official Store", location: "Jakarta Pusat", isOfficial: true },
  },
  {
    title: "Samsung Galaxy S25 Ultra 12/256GB Garansi Resmi",
    image: "https://images.tokopedia.net/img/cache/700/maven-test/s25-ultra-reseller.jpg",
    price: "Rp20.750.000",
    rating: "4.8",
    sold: "250+ terjual",
    link: "https://www.tokopedia.com/gadgetmall/samsung-galaxy-s25-ultra-12-256gb",
    store: { name: "Gadget Mall", location: "Surabaya", isOfficial: false },
  },
];

/** Markdown Firecrawl "scraped" from the marketplace search page. */
export const SEARCH_PAGE_MARKDOWN = [
  "# Hasil pencarian untuk \"Samsung Galaxy S25 Ultra\"",
  "",
  ...SEARCH_PRODUCTS.flatMap((p) => [
    `## [${p.title}](${p.link})`,
    `![${p.title}](${p.image})`,
    `${p.price} | Rating ${p.rating} | ${p.sold}`,
    `${p.store.name} - ${p.store.location}${p.store.isOfficial ? " (Official Store)" : ""}`,
    "",
  ]),
].join("\n");

/** Markdown Firecrawl "scraped" from a product page. */
export const DETAILS_PAGE_MARKDOWN = `# ${SEARCH_PRODUCTS[0].title}

${SEARCH_PRODUCTS[0].price}

## Spesifikasi
- Layar: 6.9 inch Dynamic AMOLED 2X, 3120 x 1440, 120Hz
- Prosesor: Snapdragon 8 Elite for Galaxy
- RAM: 12GB, Penyimpanan: 256GB
- Kamera: 200MP + 50MP + 50MP + 10MP, depan 12MP
- Baterai: 5000mAh, 45W wired charging
- Berat: 218 g

## Deskripsi
Garansi resmi Samsung Indonesia 1 tahun. Termasuk S Pen.`;

/**
 * Fixed record keys created by `prisma/seed.ts`. Chat ids are UUID v4, as
 * the share page requires. The orchestrator fixtures reference them, as a
 * real model would copy them from the conversation.
 */
export const SEED_IDS = {
  searchCallId: "seed-search-s25-ultra",
  detailsA: "seed-details-s25-ultra",
  detailsB: "seed-details-pixel-9-pro",
  historyChatId: "8f14e45f-ceea-4672-9a1e-6c3d1b2f4a01",
  toolChatId: "c9f0f895-fb98-4b91-8a6c-2d1e3f4a5b02",
  /** Several long replies, taller than any viewport (scroll tests) */
  longChatId: "e4da3b7f-bbce-4345-8777-2b0675a31a03",
  shareReferenceId: "seedsharechat0001",
  /** The primary account's OpenAI-compatible connection on the mock LLM host */
  connectionId: "seed-connection-mock-openai",
} as const;

/** API key of the seeded connection (a mock key, accepted by the LLM mock). */
export const SEED_CONNECTION_API_KEY = "sk-mock-maven-test-key";

/** Product details objects stored by the seed for the comparison tool. */
export const DETAILS_OBJECTS = {
  [SEED_IDS.detailsA]: {
    title: "Samsung Galaxy S25 Ultra",
    object: {
      product_name: "Samsung Galaxy S25 Ultra 12/256GB",
      brand: "Samsung",
      price: "Rp21.999.000",
      rating: "4.9",
      category: "smartphone",
      key_specifications: {
        display: { screen_size: "6.9 in", resolution: "3120x1440", refresh_rate: "120Hz", technology: "Dynamic AMOLED 2X" },
        performance: { processor: "Snapdragon 8 Elite", ram: "12GB", storage: "256GB", gpu: "Adreno 830" },
        battery: { capacity: "5000mAh", life: "up to 31h video", charging_speed: "45W" },
        camera: { main_sensor: "200MP", front_sensor: "12MP" },
      },
    },
  },
  [SEED_IDS.detailsB]: {
    title: "Google Pixel 9 Pro",
    object: {
      product_name: "Google Pixel 9 Pro 16/256GB",
      brand: "Google",
      price: "Rp17.499.000",
      rating: "4.7",
      category: "smartphone",
      key_specifications: {
        display: { screen_size: "6.3 in", resolution: "2856x1280", refresh_rate: "120Hz", technology: "LTPO OLED" },
        performance: { processor: "Google Tensor G4", ram: "16GB", storage: "256GB", gpu: "Mali-G715" },
        battery: { capacity: "4700mAh", life: "up to 24h", charging_speed: "27W" },
        camera: { main_sensor: "50MP", front_sensor: "42MP" },
      },
    },
  },
} as const;

/** Web pages returned by Tavily and Google Search grounding. */
export const WEB_SOURCES = [
  {
    url: "https://www.gsmarena.com/samsung_galaxy_s25_ultra-13322.php",
    title: "Samsung Galaxy S25 Ultra - Full phone specifications",
    content: "6.9-inch 120Hz display, Snapdragon 8 Elite, 5000 mAh battery, 45W charging.",
  },
  {
    url: "https://www.dxomark.com/samsung-galaxy-s25-ultra-camera-test/",
    title: "Samsung Galaxy S25 Ultra Camera test - DXOMARK",
    content: "Strong zoom performance and detailed main camera in bright light.",
  },
] as const;
