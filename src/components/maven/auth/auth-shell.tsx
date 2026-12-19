import {
  GitCompareArrows,
  Lightbulb,
  LucideIcon,
  Search,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import { FC, ReactNode, useId } from "react";
import { cn } from "@/lib/utils";

type AuthShellProps = {
  /** Page heading, e.g. "Sign in to Maven". */
  title: string;
  description: ReactNode;
  children: ReactNode;
};

type Capability = {
  icon: LucideIcon;
  label: string;
  title: string;
  body: string;
};

/**
 * What Maven does, one tile per agent capability. The first is the feature
 * tile: it spans the three rows of the other column, so no tile is orphaned.
 */
const CAPABILITIES: Capability[] = [
  {
    icon: Search,
    label: "Search",
    title: "One question, every store",
    body: "Ask in plain words and Maven searches Tokopedia and the web, then lines up the matches with price, rating and seller.",
  },
  {
    icon: GitCompareArrows,
    label: "Compare",
    title: "Side by side",
    body: "Specs, prices and trade-offs of two products in one table.",
  },
  {
    icon: Lightbulb,
    label: "Insight",
    title: "Read the reviews for you",
    body: "Pros, cons and a verdict drawn from real reviews.",
  },
  {
    icon: Sparkles,
    label: "Recommendations",
    title: "Picks that fit",
    body: "Suggestions shaped by your budget and how you use it.",
  },
];

/** A real starter question from the empty chat, shown in the feature tile. */
const EXAMPLE_PROMPT = "Recommend a laptop for gaming";

/** Small bento of the product capabilities, shown next to the form on lg+. */
const CapabilityBento: FC = () => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="hidden lg:block">
      <h2
        id={headingId}
        className="text-2xl font-semibold tracking-tight text-balance text-foreground"
      >
        Product research, done in a chat
      </h2>
      <p className="mt-2 max-w-prose text-[15px] text-muted-foreground">
        Maven finds, compares and explains electronics so you can decide
        faster.
      </p>
      <ul className="mt-6 grid grid-cols-2 gap-4">
        {CAPABILITIES.map(({ icon: Icon, label, title, body }, index) => (
          <li
            key={label}
            className={cn(
              "flex flex-col rounded-xl border bg-card p-5",
              index === 0 && "row-span-3"
            )}
          >
            <div className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <Icon className="size-4 text-brand" aria-hidden />
              {label}
            </div>
            <p className="mt-3 text-base font-medium text-balance text-card-foreground">
              {title}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            {index === 0 ? (
              <div className="mt-auto pt-6">
                <p className="rounded-lg bg-muted px-3 py-2.5 text-sm text-foreground">
                  <span className="sr-only">Example question: </span>
                  {EXAMPLE_PROMPT}
                </p>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
};

/**
 * Page frame shared by the login, signup and password reset pages: a brand
 * row, then the form tile centered on small screens, and on lg+ the form
 * next to a bento of what Maven does. Rendered static, no enter motion.
 */
export const AuthShell: FC<AuthShellProps> = ({
  title,
  description,
  children,
}) => {
  const titleId = useId();

  return (
    <div className="flex min-h-dvh flex-col font-(family-name:--font-satoshi)">
      <header className="flex h-12 shrink-0 items-center gap-2 px-4 md:h-14 md:px-6">
        {/** Maven logo artwork ships with its own fixed colors. */}
        <Image
          src="/maven-icon.svg"
          alt=""
          width={28}
          height={28}
          unoptimized
          className="size-7"
        />
        <span className="text-[15px] font-semibold text-foreground">Maven</span>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pt-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] md:px-6">
        <div className="grid w-full max-w-md gap-12 lg:max-w-5xl lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-center xl:gap-16">
          <section
            aria-labelledby={titleId}
            className="flex flex-col gap-6 rounded-xl border bg-card p-5 text-card-foreground md:p-8"
          >
            <div>
              <h1
                id={titleId}
                className="text-2xl font-semibold tracking-tight text-balance"
              >
                {title}
              </h1>
              <div className="mt-2 text-sm text-pretty text-muted-foreground">
                {description}
              </div>
            </div>
            {children}
          </section>
          <CapabilityBento />
        </div>
      </main>
    </div>
  );
};
