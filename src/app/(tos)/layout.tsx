import { ReactNode } from "react";
import { PublicHeader } from "@/components/maven/public-header";
import { ContentSharedFooter } from "@/components/maven/shared-content-footer";

/**
 * Prose styles of a legal document, applied from the article so the pages
 * stay plain markup: a 72ch measure, 15px (16px from `md`) body at 1.65
 * line height, sections separated by space, and brand underlined links.
 */
const LEGAL_PROSE = [
  "mx-auto w-full max-w-[72ch] text-[15px] leading-[1.65] text-pretty md:text-base",
  "[&>header]:flex [&>header]:flex-col [&>header]:gap-3 [&>header]:border-b [&>header]:pb-8",
  "[&_h1]:text-2xl [&_h1]:leading-tight [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-balance md:[&_h1]:text-[32px]",
  "[&_section]:mt-10 [&_section>*+*]:mt-3 [&_section>h3]:mt-6",
  "[&_h2]:text-lg [&_h2]:leading-snug [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-balance",
  "[&_h3]:font-semibold",
  "[&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6 [&_li]:pl-1 [&_li]:marker:text-muted-foreground",
  "[&_a]:rounded-sm [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:decoration-brand/40 [&_a]:underline-offset-4 [&_a:hover]:decoration-brand",
  "[&_a:focus-visible]:ring-2 [&_a:focus-visible]:ring-ring [&_a:focus-visible]:ring-offset-2 [&_a:focus-visible]:ring-offset-background [&_a:focus-visible]:outline-none",
].join(" ");

/** Shell of the legal pages: public header, a readable prose column and the shared footer. */
export default function LegalLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col font-(family-name:--font-satoshi)">
      <PublicHeader />
      <main className="flex-1 px-4 pt-8 pb-16 md:px-6 md:pt-12 md:pb-24">
        <article className={LEGAL_PROSE}>{children}</article>
      </main>
      <ContentSharedFooter />
    </div>
  );
}
