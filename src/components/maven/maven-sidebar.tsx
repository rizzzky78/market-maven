"use client";

import { ComponentProps, FC, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Driver, driver, Config } from "driver.js";
import "driver.js/dist/driver.css";
import {
  Bot,
  CodeXml,
  History,
  Proportions,
  Search,
  Sparkles,
  SquarePen,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { tourSteps } from "@/lib/agents/constant/driver-js-app-guide";
import { ChatProperties } from "@/lib/types/ai";
import { cn } from "@/lib/utils";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { useMavenStateController } from "../hooks/maven-state-controller";
import { MavenMark } from "./maven-mark";
import { SidebarUserNavigation } from "./sidebar-navigation";

const SETTINGS_PATH = "/chat/settings";

const DAY_MS = 86_400_000;

/**
 * Shared shape of every sidebar row: `rounded-lg`, a 2px focus ring offset
 * from the sunken fill, and the 44px touch target on coarse pointers.
 */
const ROW_CLASS =
  "rounded-lg focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar pointer-coarse:h-11";

/**
 * Navigation and chat rows (fill, not line): transparent at rest, a faint
 * foreground fill on hover, and the current page as a stronger fill in
 * semibold, so the active state never relies on color alone.
 */
const ITEM_CLASS = cn(
  ROW_CLASS,
  "hover:bg-foreground/5 active:bg-foreground/10 data-[active=true]:bg-foreground/10 data-[active=true]:font-semibold data-[active=true]:text-foreground"
);

/**
 * New chat is the main action of the sidebar: the primary neutral pill
 * (`bg-primary`), a round icon button on the rail.
 */
const NEW_CHAT_CLASS = cn(
  ROW_CLASS,
  "h-9 rounded-full bg-primary font-medium text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
);

/** Date bucket headings: 12px muted metadata, not a second nav level. */
const GROUP_LABEL_CLASS = "h-7 px-2 text-xs font-medium text-muted-foreground";

/** Secondary footer links read quieter than navigation. */
const FOOTER_ITEM_CLASS = cn(
  ITEM_CLASS,
  "text-muted-foreground hover:text-foreground"
);

interface ChatGroup {
  label: string;
  chats: ChatProperties[];
}

/**
 * Buckets chats by their latest activity relative to the viewer's local day.
 * Input order (most recently updated first) is kept inside each bucket.
 */
const groupChatsByDate = (chats: ChatProperties[]): ChatGroup[] => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const today = startOfToday.getTime();

  const buckets: (ChatGroup & { from: number })[] = [
    { label: "Today", from: today, chats: [] },
    { label: "Yesterday", from: today - DAY_MS, chats: [] },
    { label: "Previous 7 days", from: today - 7 * DAY_MS, chats: [] },
    { label: "Previous 30 days", from: today - 30 * DAY_MS, chats: [] },
    { label: "Older", from: Number.NEGATIVE_INFINITY, chats: [] },
  ];

  for (const chat of chats) {
    const time = new Date(chat.updated ?? chat.created).getTime();
    buckets.find((bucket) => time >= bucket.from)?.chats.push(chat);
  }

  return buckets.filter((bucket) => bucket.chats.length > 0);
};

interface MavenSidebarProps extends ComponentProps<typeof Sidebar> {
  chats: ChatProperties[];
}

/**
 * Primary navigation of the app shell. It expands with labels, search and
 * the chat history, collapses to an icon rail on desktop, and opens as a
 * sheet on mobile.
 */
export const MavenSidebar: FC<MavenSidebarProps> = ({ chats, ...props }) => {
  const { isMobile, setOpen, setOpenMobile } = useSidebar();
  const { isGenerating, setIsGenerating } = useAppState();
  const { flush } = useMavenStateController();
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [isTourActive, setIsTourActive] = useState(false);
  const [query, setQuery] = useState("");
  const driverRef = useRef<Driver | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    return () => driverRef.current?.destroy();
  }, []);

  const visibleChats = useMemo(
    () => chats.filter((chat) => chat.chatId !== "" && chat.title !== ""),
    [chats]
  );

  const needle = query.trim().toLowerCase();
  const matchingChats = useMemo(
    () =>
      needle
        ? visibleChats.filter((chat) => chat.title.toLowerCase().includes(needle))
        : visibleChats,
    [needle, visibleChats]
  );

  /**
   * Date buckets depend on the viewer's timezone, so they are computed after
   * mount to keep server and client markup identical.
   */
  const chatGroups = useMemo<ChatGroup[]>(
    () =>
      mounted
        ? groupChatsByDate(matchingChats)
        : [{ label: "Recent", chats: matchingChats }],
    [mounted, matchingChats]
  );

  /** Closes the mobile sheet after a navigation choice. */
  const closeMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  const handleNewChat = () => {
    setIsGenerating(false);
    flush();
    closeMobile();
    /** A new chat id remounts the chat provider with an empty conversation. */
    router.push("/chat");
  };

  /** From the icon rail: expands the sidebar, then focuses the search field. */
  const openSearch = () => {
    setOpen(true);
    requestAnimationFrame(() => searchRef.current?.focus());
  };

  const startTour = () => {
    if (isTourActive) return;
    setIsTourActive(true);

    const driverOptions: Config = {
      animate: true,
      allowClose: true,
      doneBtnText: "Finish",
      nextBtnText: "Next >",
      prevBtnText: "< Previous",
      showProgress: true,
      progressText: "Step {{current}} of {{total}}",
      onDestroyed: () => setIsTourActive(false),
      popoverClass: "font-(family-name:--font-satoshi)",
    };

    driverRef.current = driver(driverOptions);
    driverRef.current.setSteps(tourSteps);
    driverRef.current.drive();
  };

  return (
    <Sidebar
      collapsible="icon"
      className="group-data-[side=left]:border-r-0"
      data-testid="sidebar-nav"
      {...props}
    >
      <SidebarHeader className="gap-2 px-3 pt-3 font-(family-name:--font-satoshi) group-data-[collapsible=icon]:px-2">
        <div className="flex h-10 items-center gap-2.5 px-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <MavenMark className="size-7" />
          <span className="truncate text-base font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
            Maven
          </span>
        </div>

        <SidebarMenu className="gap-1">
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="New chat"
              className={NEW_CHAT_CLASS}
              onClick={handleNewChat}
              disabled={isGenerating}
              data-testid="new-chat-button"
            >
              <SquarePen />
              <span>New chat</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem className="hidden group-data-[collapsible=icon]:block">
            <SidebarMenuButton
              tooltip="Search chats"
              className={ITEM_CLASS}
              onClick={openSearch}
            >
              <Search />
              <span>Search chats</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <div className="relative group-data-[collapsible=icon]:hidden">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          {/**
            Tonal field instead of an outline: the search icon and the
            placeholder identify the control, and focus adds the ring.
          */}
          <SidebarInput
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query) {
                event.stopPropagation();
                setQuery("");
              }
            }}
            placeholder="Search chats"
            aria-label="Search chats"
            className="h-9 rounded-full border-transparent bg-foreground/5 pl-9 text-sm transition-colors duration-100 placeholder:text-muted-foreground hover:bg-foreground/[0.07] focus-visible:bg-background focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar pointer-coarse:h-11"
            data-testid="sidebar-search"
          />
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-0 [scrollbar-width:thin] font-(family-name:--font-satoshi)">
        <SidebarGroup className="px-3 py-1 group-data-[collapsible=icon]:px-2">
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip="History"
                  isActive={pathname === "/history"}
                  className={ITEM_CLASS}
                  data-testid="history-button"
                >
                  <Link href="/history" onClick={closeMobile}>
                    <History />
                    <span>History</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip="AI settings"
                  isActive={pathname.startsWith(SETTINGS_PATH)}
                  className={ITEM_CLASS}
                  data-testid="model-settings-button"
                >
                  <Link href={SETTINGS_PATH} onClick={closeMobile}>
                    <Bot />
                    <span>AI settings</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {visibleChats.length === 0 || matchingChats.length === 0 ? (
          <SidebarGroup className="px-3 pt-3 group-data-[collapsible=icon]:hidden">
            <SidebarGroupLabel className={GROUP_LABEL_CLASS}>Chats</SidebarGroupLabel>
            <p className="px-2 py-1 text-[13px] text-muted-foreground" aria-live="polite">
              {visibleChats.length === 0
                ? "Your conversations will show up here."
                : `No chats match "${query.trim()}".`}
            </p>
          </SidebarGroup>
        ) : (
          chatGroups.map((group) => (
            <SidebarGroup
              key={group.label}
              className="px-3 pt-3 pb-0 group-data-[collapsible=icon]:hidden"
            >
              <SidebarGroupLabel className={GROUP_LABEL_CLASS}>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {group.chats.map((chat) => {
                    const href = `/chat/c/${chat.chatId}`;
                    const isActive = pathname === href;
                    return (
                      <SidebarMenuItem key={chat.chatId}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          className={ITEM_CLASS}
                        >
                          <Link
                            href={href}
                            title={chat.title}
                            data-testid="sidebar-chat-item"
                            aria-current={isActive ? "page" : undefined}
                            onClick={closeMobile}
                          >
                            <span className="truncate">{chat.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))
        )}
        {/** Keeps the last chat clear of the footer when the list scrolls. */}
        <div className="h-3 shrink-0" aria-hidden />
      </SidebarContent>

      <SidebarFooter className="gap-1 px-3 pb-3 font-(family-name:--font-satoshi) group-data-[collapsible=icon]:px-2">
        <SidebarMenu className="gap-0.5">
          {!isMobile && (
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Take the tour"
                className={FOOTER_ITEM_CLASS}
                onClick={startTour}
                disabled={isTourActive}
                data-testid="start-tour-button"
              >
                <Proportions />
                <span>Take the tour</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip="Rate this app"
              className={FOOTER_ITEM_CLASS}
              data-testid="rate-app"
            >
              <Link href="/rate-app" target="_blank" rel="noopener noreferrer">
                <Sparkles />
                <span>Rate this app</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip="Developer portfolio"
              className={FOOTER_ITEM_CLASS}
              data-testid="dev-portfolio"
            >
              <Link
                href="https://rzkyprasetyo.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <CodeXml />
                <span>Developer portfolio</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarUserNavigation />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
};
