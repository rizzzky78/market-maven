import { ComponentProps, FC, ReactNode } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

interface AppHeaderProps extends Omit<ComponentProps<"header">, "title"> {
  /** Page title, truncated on narrow viewports. */
  title: string;
  /** Trailing icon actions such as the share button. */
  actions?: ReactNode;
  /**
   * @deprecated The header no longer draws a hairline (DESIGN.md, "Chat
   * panel language"); the prop is accepted and ignored so callers keep
   * compiling.
   */
  bordered?: boolean;
}

/**
 * Top bar of every page inside the app shell: 48px (56px from `md`), the
 * sidebar trigger, the truncated page title and icon actions on the right.
 * It sits on the page background without a hairline, so the content scrolls
 * under a plain edge.
 */
export const AppHeader: FC<AppHeaderProps> = ({
  title,
  actions,
  bordered: _bordered,
  className,
  ...props
}) => (
  <header
    className={cn(
      "sticky top-0 z-20 flex h-12 shrink-0 items-center gap-1 bg-background px-2 md:h-14 md:gap-2 md:px-3",
      className
    )}
    {...props}
  >
    <SidebarTrigger
      className="size-11 shrink-0 rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:size-9 pointer-coarse:size-11"
      aria-label="Toggle sidebar"
      data-testid="toggle-sidebar"
    />
    <h1 className="min-w-0 flex-1 truncate text-sm font-medium md:text-[15px]">
      {title}
    </h1>
    {actions && (
      <div className="flex shrink-0 items-center gap-1">{actions}</div>
    )}
  </header>
);
