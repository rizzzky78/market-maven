"use client";

import {
  ChevronsUpDown,
  LogOut,
  MonitorCheck,
  Palette,
  ShieldAlert,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { signOut, useSession } from "@/lib/auth/client";
import { getAccountLabel } from "@/lib/auth/display";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FC } from "react";
import { cn } from "@/lib/utils";
import { ThemeMenu } from "./theme-menu";

/** Menu rows: `rounded-lg`, 44px tall on touch screens. */
const MENU_ITEM_CLASS = "rounded-lg pointer-coarse:min-h-11";

/** Legal pages open in a new tab so the current chat stays put. */
const legalLinks = [
  { href: "/terms-of-service", label: "Terms of service", icon: MonitorCheck },
  { href: "/privacy-policy", label: "Privacy policy", icon: ShieldAlert },
];

/**
 * Account menu pinned at the bottom of the sidebar: who is signed in,
 * Appearance (the shared `ThemeMenu`), legal links and sign out.
 */
export const SidebarUserNavigation: FC = () => {
  const { isMobile } = useSidebar();
  const { data: session } = useSession();
  const router = useRouter();

  const user = {
    name: session?.user?.name ?? undefined,
    email: getAccountLabel(session?.user),
    avatar: session?.user?.image ?? undefined,
  };
  const initials =
    (user.name ?? user.email ?? "?")
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?";

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="rounded-lg hover:bg-foreground/5 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar active:bg-foreground/10 data-[state=open]:bg-foreground/10 data-[state=open]:text-foreground data-[state=open]:hover:bg-foreground/10"
              data-testid="user-profile"
            >
              <Avatar className="size-8 rounded-full">
                <AvatarImage src={user.avatar} alt="" />
                <AvatarFallback className="rounded-full">{initials}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">
                  {user.name ?? "Guest"}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {user.email}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-60 rounded-xl border-0 bg-surface-raised p-1.5 shadow-md ring-1 ring-foreground/10 font-(family-name:--font-satoshi)"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2.5 px-2 py-2 text-left text-sm">
                <Avatar className="size-8 rounded-full">
                  <AvatarImage src={user.avatar} alt="" />
                  <AvatarFallback className="rounded-full">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">
                    {user.name ?? "Guest"}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="-mx-1.5 bg-foreground/10" />
            {isMobile ? (
              /** A side submenu would open off screen in the mobile sheet. */
              <div className="flex flex-col gap-3 p-2" data-testid="appearance-menu">
                <span className="flex items-center gap-2 text-[13px] font-medium">
                  <Palette className="size-4 text-muted-foreground" aria-hidden />
                  Appearance
                </span>
                <ThemeMenu className="min-w-0" />
              </div>
            ) : (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger
                  className={MENU_ITEM_CLASS}
                  data-testid="appearance-menu"
                >
                  <Palette />
                  Appearance
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-72 rounded-xl border-0 bg-surface-raised p-3 shadow-md ring-1 ring-foreground/10 font-(family-name:--font-satoshi)">
                  <ThemeMenu />
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )}
            <DropdownMenuSeparator className="-mx-1.5 bg-foreground/10" />
            <DropdownMenuGroup>
              {legalLinks.map(({ href, label, icon: Icon }) => (
                <DropdownMenuItem key={href} className={MENU_ITEM_CLASS} asChild>
                  <Link href={href} target="_blank" rel="noopener noreferrer">
                    <Icon />
                    {label}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="-mx-1.5 bg-foreground/10" />
            <DropdownMenuItem
              className={cn(MENU_ITEM_CLASS, "text-destructive focus:text-destructive")}
              onClick={() =>
                signOut({
                  fetchOptions: { onSuccess: () => router.push("/login") },
                })
              }
            >
              <LogOut />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
};
