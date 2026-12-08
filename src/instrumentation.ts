/**
 * Next.js server startup hook. For end-to-end tests (`MAVEN_E2E=1`) it fakes
 * every external API with MSW (see tests/mocks), on the Node.js runtime only.
 * The import is dynamic so nothing of the mock layer loads otherwise.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.MAVEN_E2E !== "1") return;

  const { startMockServer } = await import("../tests/mocks/server");
  startMockServer();
}
