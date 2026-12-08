import { http, HttpResponse } from "msw";
import {
  DETAILS_PAGE_MARKDOWN,
  SCREENSHOT_URL,
  SEARCH_PAGE_MARKDOWN,
  SEARCH_PRODUCTS,
  WEB_SOURCES,
} from "../fixtures/catalog";

/** Serper (google.serper.dev): web, shopping, images, videos and news search. */
const serper = http.post(
  /^https:\/\/google\.serper\.dev\/(search|shopping|images|videos|news)$/,
  async ({ request }) => {
    if (!request.headers.get("x-api-key")) {
      return HttpResponse.json({ message: "Unauthorized.", statusCode: 403 }, { status: 403 });
    }

    const { q } = (await request.json()) as { q: string };
    const kind = new URL(request.url).pathname.slice(1);
    const searchParameters = { q, type: kind, engine: "google" };

    switch (kind) {
      case "shopping":
        return HttpResponse.json({
          searchParameters,
          shopping: SEARCH_PRODUCTS.map((p, i) => ({
            title: p.title,
            source: p.store.name,
            link: p.link,
            price: p.price,
            imageUrl: p.image,
            rating: Number(p.rating),
            ratingCount: 120 - i * 30,
            productId: `mock-${i}`,
            position: i + 1,
          })),
        });
      case "images":
        return HttpResponse.json({
          searchParameters,
          images: SEARCH_PRODUCTS.map((p, i) => ({
            title: p.title,
            imageUrl: p.image,
            imageWidth: 700,
            imageHeight: 700,
            thumbnailUrl: p.image,
            source: p.store.name,
            domain: "tokopedia.com",
            link: p.link,
            position: i + 1,
          })),
        });
      case "videos":
        return HttpResponse.json({
          searchParameters,
          videos: [1, 2, 3, 4].map((n) => ({
            title: `Galaxy S25 Ultra review part ${n}`,
            link: `https://www.youtube.com/watch?v=maventest0${n}`,
            snippet: "Hands-on review of the Galaxy S25 Ultra.",
            imageUrl: SEARCH_PRODUCTS[0].image,
            duration: "12:34",
            source: "YouTube",
            channel: "Maven Test Reviews",
            date: "1 month ago",
            position: n,
          })),
        });
      default:
        return HttpResponse.json({
          searchParameters,
          organic: WEB_SOURCES.map((s, i) => ({
            title: s.title,
            link: s.url,
            snippet: s.content,
            position: i + 1,
          })),
          news: [],
        });
    }
  }
);

/** Firecrawl v2 scrape: the marketplace search page or a product page. */
const firecrawl = http.post("https://api.firecrawl.dev/v2/scrape", async ({ request }) => {
  if (!request.headers.get("authorization")?.startsWith("Bearer ")) {
    return HttpResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { url } = (await request.json()) as { url: string };
  const isSearch = url.includes("/search");
  return HttpResponse.json({
    success: true,
    data: {
      markdown: isSearch ? SEARCH_PAGE_MARKDOWN : DETAILS_PAGE_MARKDOWN,
      screenshot: SCREENSHOT_URL,
      metadata: {
        title: isSearch ? "Hasil pencarian | Tokopedia" : SEARCH_PRODUCTS[0].title,
        sourceURL: url,
        url,
        statusCode: 200,
      },
    },
  });
});

/** Tavily search with an answer and the shared web sources. */
const tavily = http.post("https://api.tavily.com/search", async ({ request }) => {
  const { query } = (await request.json()) as { query: string };
  return HttpResponse.json({
    query,
    answer: "The Galaxy S25 Ultra supports 45W wired charging.",
    images: [],
    results: WEB_SOURCES.map((s, i) => ({
      title: s.title,
      url: s.url,
      content: s.content,
      score: 0.9 - i * 0.1,
      raw_content: null,
    })),
    response_time: 0.42,
  });
});

export const dataSourceHandlers = [serper, firecrawl, tavily];
