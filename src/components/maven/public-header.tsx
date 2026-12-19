import Image from "next/image";
import Link from "next/link";
import { FC } from "react";

/**
 * Top bar of the pages outside the app shell (legal documents, shared
 * content): the Maven mark and name, linking back to the chat. Edgeless,
 * 48px tall (56px from `md`), with no navigation of its own.
 */
export const PublicHeader: FC = () => (
  <header
    data-testid="public-header"
    className="flex h-12 shrink-0 items-center px-4 font-(family-name:--font-satoshi) md:h-14 md:px-6"
  >
    <Link
      href="/chat"
      className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-[15px] font-semibold tracking-tight transition-colors duration-100 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
    >
      {/** Logo artwork with fixed colors, allowed by DESIGN.md. */}
      <Image
        src="/maven-icon.svg"
        alt=""
        width={28}
        height={28}
        unoptimized
        priority
        className="size-7"
      />
      Maven
    </Link>
  </header>
);
