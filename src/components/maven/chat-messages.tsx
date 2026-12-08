import { LiveMessages } from "@/components/custom/view-renderer";
import { MavenUIMessage, UIState } from "@/lib/types/ai";
import { FC, Fragment } from "react";

interface MessagesProps {
  /** Saved messages restored by `mapUIState` */
  history: UIState;
  /** Messages streamed since the page loaded */
  messages: MavenUIMessage[];
}

/**
 * Restored history followed by the live messages. Renders fragments only, so
 * every message is a direct child of the conversation grid.
 */
export const ChatMessages: FC<MessagesProps> = ({ history, messages }) => (
  <>
    {history.map((component) => (
      <Fragment key={component.id}>{component.display}</Fragment>
    ))}
    <LiveMessages messages={messages} />
  </>
);
