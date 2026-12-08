import { setupServer } from "msw/node";
import { handlers } from "./handlers";
import { journalRequest } from "./journal";

/** Hosts that stay real: the app itself, the test database and dev tooling. */
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/;

/** MSW server shared by the Vitest integration project and the E2E Next.js server. */
export const mockServer = setupServer(...handlers);

let started = false;

/**
 * Starts intercepting outgoing HTTP. Local requests pass through; any other
 * request without a handler fails, so a new external call can never reach a
 * real service from a test run.
 */
export function startMockServer() {
  if (started) return;
  started = true;
  mockServer.events.on("request:start", ({ request }) => {
    void journalRequest(request);
  });
  mockServer.listen({
    onUnhandledFrame({ frame, defaults }) {
      if (frame.protocol === "http") {
        const { hostname } = new URL((frame.data as { request: Request }).request.url);
        if (LOCAL_HOST.test(hostname)) return;
      }
      defaults.error();
    },
  });
}
