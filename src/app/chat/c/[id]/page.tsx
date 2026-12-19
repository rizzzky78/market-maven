import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getChat } from "@/lib/agents/action/chat-service";
import { getChatFeedback } from "@/lib/service/chat-feedback";
import { MavenChatProvider } from "@/lib/utility/provider/chat-provider";
import { Chat } from "@/components/maven/main-chat";
import { Metadata } from "next";

interface ChatPageProps {
  params: Promise<{ id: string }>;
}

export const generateMetadata = async (
  props: ChatPageProps
): Promise<Metadata> => {
  const params = await props.params;
  const { id } = params;

  const chat = await getChat(id);
  /** The root title template appends the app name. */
  return {
    title: chat?.title?.toString() || "Research",
  };
};

export default async function ChatPage(props: ChatPageProps) {
  const params = await props.params;
  const { id } = params;

  const session = await getSession();
  /** Owner key of chats; the proxy guarantees a session on this route. */
  const username = session?.user?.id ?? "";

  const [chat, feedback] = await Promise.all([getChat(id), getChatFeedback(id)]);

  if (!chat) {
    redirect("/chat");
  }

  if (chat?.userId !== username) {
    notFound();
  }

  return (
    <MavenChatProvider
      key={chat.chatId}
      chatId={chat.chatId}
      username={username}
      initialMessages={chat.messages}
      initialFeedback={feedback}
    >
      <Chat id={id} />
    </MavenChatProvider>
  );
}
