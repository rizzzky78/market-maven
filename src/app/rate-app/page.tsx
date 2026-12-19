import { RatingForm } from "@/components/maven/rating-form";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Rate Maven | Maven AI",
};

const footerLinkClassName =
  "inline-flex min-h-8 items-center rounded-md px-2 transition-colors duration-100 hover:bg-accent/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:min-h-11";

/** Rating page: the form tile centered in the viewport and a hairline footer. */
export default async function Page() {
  const cookieStore = await cookies();
  const hasSubmitted = cookieStore.has("rating_has_submitted");

  return (
    <div className="flex min-h-dvh flex-col font-(family-name:--font-satoshi)">
      <main className="flex flex-1 items-center justify-center px-4 py-10 md:px-6">
        <div className="w-full max-w-lg">
          <RatingForm initialHasSubmitted={hasSubmitted} />
        </div>
      </main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-3xl flex-col items-center justify-between gap-2 px-4 py-4 text-[13px] text-muted-foreground sm:flex-row md:px-6">
          <Link href="/chat" className={footerLinkClassName}>
            Back to Maven
          </Link>
          <Link
            href="https://github.com/rizzzky78"
            target="_blank"
            rel="noopener noreferrer"
            className={footerLinkClassName}
          >
            GitHub · @rizzzky78
          </Link>
        </div>
      </footer>
    </div>
  );
}
