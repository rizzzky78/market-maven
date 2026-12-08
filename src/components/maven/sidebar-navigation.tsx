"use client";

import {
  BookText,
  ChevronsUpDown,
  History,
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
import { ThemeMenu } from "./theme-menu";

const externalLinks = [
  {
    href: "https://maven.codebyrzky.site/cookbook",
    label: "Cookbook",
    icon: BookText,
  },
  {
    href: "https://maven.codebyrzky.site/terms-of-service",
    label: "Terms of service",
    icon: MonitorCheck,
  },
  {
    href: "https://maven.codebyrzky.site/privacy-policy",
    label: "Privacy policy",
    icon: ShieldAlert,
  },
];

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
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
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
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-xl font-(family-name:--font-satoshi)"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1.5 py-1.5 text-left text-sm">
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
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href="/history">
                  <History />
                  Chat history
                </Link>
              </DropdownMenuItem>
              {externalLinks.map(({ href, label, icon: Icon }) => (
                <DropdownMenuItem key={href} asChild>
                  <Link href={href} target="_blank" rel="noopener noreferrer">
                    <Icon />
                    {label}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger data-testid="appearance-menu">
                <Palette />
                Appearance
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-72 rounded-xl p-3 font-(family-name:--font-satoshi)">
                <ThemeMenu />
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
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
