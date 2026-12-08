import { ChatSkeleton } from "@/components/maven/chat-skeleton";

/** Shown while a saved chat and its history load. */
export default function ChatLoading() {
  return <ChatSkeleton />;
}
