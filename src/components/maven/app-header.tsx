import { ComponentProps, FC, ReactNode } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

interface AppHeaderProps extends Omit<ComponentProps<"header">, "title"> {
  /** Page title, truncated on narrow viewports. */
  title: string;
  /** Trailing controls such as the share button. */
  actions?: ReactNode;
  /**
   * Shows the hairline under the header. The chat passes whether its
   * conversation is scrolled, so the bar stays borderless at the top.
   */
  bordered?: boolean;
}

/**
 * Top bar of every page inside the app shell, with the sidebar trigger
 * available on all viewports.
 */
export const AppHeader: FC<AppHeaderProps> = ({
  title,
  actions,
  bordered = true,
  className,
  ...props
}) => (
  <header
    className={cn(
      "sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b bg-background px-3 transition-colors duration-200 md:h-14 md:px-4",
      !bordered && "border-transparent",
      className
    )}
    {...props}
  >
    <SidebarTrigger
      className="-ml-1 size-11 md:size-8"
      aria-label="Toggle sidebar"
      data-testid="toggle-sidebar"
    />
    <h1 className="min-w-0 flex-1 truncate text-sm font-medium">{title}</h1>
    {actions}
  </header>
);
