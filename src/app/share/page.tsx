import { SharedContent } from "@/components/maven/shared-content";
import { ShareNotFound } from "@/components/maven/share-not-found";
import { getChat } from "@/lib/agents/action/chat-service";
import {
  getShareByReferenceId,
  incrementShareAccess,
} from "@/lib/service/share-analytics";
import { getToolDataEntryByKey } from "@/lib/service/store";
import { ComponentType } from "@/lib/types/neon";
import { Info } from "lucide-react";
import { Metadata } from "next";
import Link from "next/link";
import React from "react";
import { z } from "zod";
import { PublicHeader } from "@/components/maven/public-header";
import { ContentSharedFooter } from "@/components/maven/shared-content-footer";

// Constants
const ALLOWED_COMPONENT_TYPES = [
  "product-search",
  "product-details",
  "products-comparison",
  "public-chat",
] as const;

// Types
type AllowedComponentType = (typeof ALLOWED_COMPONENT_TYPES)[number];

interface SearchParams {
  type?: string;
  "component-id"?: string;
  "reff-id"?: string;
}

interface SharePageProps {
  searchParams: Promise<SearchParams>;
}

// Validation schemas
const uuidV4Schema = z.string().uuid();

/**
 * Resolves the share record behind a share URL. The URL params are only a
 * lookup: the record must exist and its stored component id and type must
 * match the URL, otherwise any valid reference id could be paired with an
 * arbitrary chat id or tool-data key. Returns the record's own values so
 * callers never fetch content from unverified input.
 */
const resolveShare = async (
  type?: string,
  componentId?: string,
  referenceId?: string
): Promise<{
  referenceId: string;
  componentType: ComponentType;
  componentId: string;
} | null> => {
  const isValidType =
    !!type && ALLOWED_COMPONENT_TYPES.includes(type as AllowedComponentType);
  const isValidComponentId =
    !!componentId && uuidV4Schema.safeParse(componentId).success;

  if (!isValidType || !isValidComponentId || !referenceId) {
    return null;
  }

  const shareRecord = await getShareByReferenceId(referenceId);
  if (
    !shareRecord ||
    shareRecord.componentId !== componentId ||
    shareRecord.componentType !== type
  ) {
    return null;
  }

  return {
    referenceId: shareRecord.referenceId,
    componentType: shareRecord.componentType,
    componentId: shareRecord.componentId,
  };
};

const fetchContentData = async (type: ComponentType, componentId: string) => {
  return type === "public-chat"
    ? await getChat(componentId)
    : await getToolDataEntryByKey(componentId);
};

/** Tab title when the shared item cannot be resolved; the root template adds the app name. */
const SHARE_DEFAULT_TITLE = "Shared content";

const generatePageTitle = async (
  type?: string,
  componentId?: string,
  referenceId?: string
): Promise<string> => {
  try {
    const share = await resolveShare(type, componentId, referenceId);
    if (!share) {
      return SHARE_DEFAULT_TITLE;
    }

    if (share.componentType === "public-chat") {
      const chatData = await getChat(share.componentId);
      return chatData?.title ?? SHARE_DEFAULT_TITLE;
    }

    const toolData = await getToolDataEntryByKey(share.componentId);
    if (!toolData) {
      return SHARE_DEFAULT_TITLE;
    }

    const chatData = await getChat(toolData.chatId);
    return chatData?.title ?? SHARE_DEFAULT_TITLE;
  } catch {
    return SHARE_DEFAULT_TITLE;
  }
};

// Metadata generator
export const generateMetadata = async ({
  searchParams,
}: SharePageProps): Promise<Metadata> => {
  const {
    type,
    "component-id": componentId,
    "reff-id": referenceId,
  } = await searchParams;
  const chatTitle = await generatePageTitle(type, componentId, referenceId);
  const title =
    chatTitle === SHARE_DEFAULT_TITLE ? chatTitle : `${chatTitle} | Shared`;

  return { title };
};

// Main component
export default async function SharePage({ searchParams }: SharePageProps) {
  const {
    type,
    "component-id": componentId,
    "reff-id": referenceId,
  } = await searchParams;

  const share = await resolveShare(type, componentId, referenceId);
  if (!share) {
    return <ShareNotFound />;
  }

  const contentData = await fetchContentData(
    share.componentType,
    share.componentId
  );

  if (!contentData) {
    return <ShareNotFound />;
  }

  /** Count only views that resolved to the shared content. */
  await incrementShareAccess(share.referenceId);

  return (
    <div>
      <PublicHeader />
      <div className="min-h-screen flex flex-col">
        <main className="flex w-full grow flex-col px-4 sm:px-6 md:pt-8">
          <section data-testid="share-banner" className="mx-auto mt-24 mb-6 flex w-full max-w-3xl flex-col gap-3 rounded-xl border bg-card px-4 py-3 font-(family-name:--font-satoshi) sm:flex-row sm:items-center sm:justify-between lg:mt-16 md:mb-8">
            <div className="flex items-start gap-2.5">
              <Info
                className="mt-0.5 size-4 shrink-0 text-brand"
                aria-hidden
              />
              <div>
                <h1 className="text-sm font-medium">Shared from Maven</h1>
                <p className="text-sm text-muted-foreground">
                  This is a read-only copy. Open the app to ask your own
                  questions.
                </p>
              </div>
            </div>
            <Link
              href="/chat"
              className="inline-flex h-9 shrink-0 items-center justify-center self-start rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:self-auto"
            >
              Open Maven
            </Link>
          </section>
          <SharedContent type={share.componentType} data={contentData} />
        </main>
      </div>
      <ContentSharedFooter />
    </div>
  );
}
