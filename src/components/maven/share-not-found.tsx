import { SearchX } from "lucide-react";
import Link from "next/link";
import { FC } from "react";

/**
 * Not-found state of `/share`: one page tile centered in the viewport, for a
 * malformed URL, an unknown reference, or a share its owner removed.
 * Rendered static on the server.
 */
export const ShareNotFound: FC = () => (
  <main
    className="flex min-h-dvh items-center justify-center px-4 py-10 font-(family-name:--font-satoshi)"
    data-testid="share-not-found"
  >
    <section className="w-full max-w-md rounded-xl border bg-card p-5 text-card-foreground md:p-8">
      <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
        <SearchX className="size-5 text-muted-foreground" aria-hidden />
      </div>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        This shared link is unavailable
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The link may be incomplete or mistyped, or its owner stopped sharing
        it. Ask them for a new link, or start your own research in Maven.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/chat"
          className="inline-flex h-11 flex-1 items-center justify-center rounded-md bg-brand px-4 text-[15px] font-medium text-brand-foreground transition-colors duration-100 hover:bg-brand/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none"
        >
          Go Back to App
        </Link>
        <Link
          href="/history"
          className="inline-flex h-11 flex-1 items-center justify-center rounded-md border border-input px-4 text-[15px] font-medium text-foreground transition-colors duration-100 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none"
        >
          Chat History
        </Link>
      </div>
    </section>
  </main>
);
