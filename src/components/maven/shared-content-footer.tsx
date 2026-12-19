"use client";

import { useSession } from "@/lib/auth/client";
import Link from "next/link";
import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeMenu } from "./theme-menu";
import { FC } from "react";

const footerLinkClassName =
  "inline-flex min-h-8 items-center rounded-md px-2 transition-colors duration-100 hover:bg-accent/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:min-h-11";

/**
 * Footer of the pages outside the app shell (shared content, legal pages):
 * a hairline, then copyright, legal links, the way back into the app and
 * the appearance menu, in the same 48rem column as the conversation.
 */
export const ContentSharedFooter: FC = () => {
  const { data: session } = useSession();

  return (
    <footer className="w-full border-t font-(family-name:--font-satoshi)">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 px-4 py-6 text-[13px] text-muted-foreground sm:flex-row sm:justify-between md:px-6">
        <p suppressHydrationWarning>
          &copy; {new Date().getFullYear()} Market Maven
        </p>
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-1">
          <Link href="/terms-of-service" className={footerLinkClassName}>
            Terms of Service
          </Link>
          <Link href="/privacy-policy" className={footerLinkClassName}>
            Privacy Policy
          </Link>
          <Link
            href={session ? "/chat" : "/login"}
            className={footerLinkClassName}
          >
            {session ? "Go to App" : "Go to Login"}
          </Link>
        </nav>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="min-h-8 rounded-md text-[13px] text-muted-foreground hover:text-foreground focus-visible:ring-2 pointer-coarse:min-h-11"
            >
              <Palette aria-hidden />
              Appearance
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 rounded-xl p-3">
            <ThemeMenu />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </footer>
  );
};
