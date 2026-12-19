import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that apply when you use Maven.",
};

export default function TermsOfService() {
  return (
    <>
      <header>
        <h1>Terms of Service</h1>
        <p>
          Please read these terms carefully before using Maven, an experimental
          AI-powered electronic product assistant.
        </p>
      </header>

      <section>
        <h2>1. Introduction</h2>
        <p>
          Welcome to Maven (&quot;App&quot;), a personal portfolio project
          demonstrating AI capabilities in electronic product analysis. This
          non-production sample application is open source (Apache 2.0
          License) and available at the{" "}
          <Link
            href="https://github.com/rizzzky78/market-maven"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub repository
          </Link>
          . By using this App, you agree to these Terms. Discontinue use if you
          disagree.
        </p>
      </section>

      <section>
        <h2>2. Description of Services</h2>
        <p>The App provides:</p>
        <ul>
          <li>
            <strong>Electronic Product Search</strong>: Search within
            electronics category only
          </li>
          <li>
            <strong>AI Recommendations</strong>: Contextual suggestions for
            electronics
          </li>
          <li>
            <strong>Product Comparisons</strong>: One-to-one product analysis
            with insights
          </li>
          <li>
            <strong>Shareable Results</strong>: Generate public links for
            searches, details, and comparisons
          </li>
          <li>
            <strong>Chat Sharing</strong>: Option to publish private chats
            publicly
          </li>
        </ul>
        <h3>Key Limitations</h3>
        <ul>
          <li>
            Experimental Vercel AI RSC SDK used - all processing occurs
            server-side
          </li>
          <li>Chat sessions have length restrictions to optimize token usage</li>
          <li>No image/file attachments supported</li>
          <li>Comparison limited to 2 products at a time</li>
          <li>Data may be incomplete/outdated - verify independently</li>
          <li>Shared content becomes public - use discretion</li>
          <li>No affiliation with any marketplace or retailer</li>
        </ul>
      </section>

      <section>
        <h2>3. User Responsibilities</h2>
        <ul>
          <li>Use only for personal, non-commercial purposes</li>
          <li>Keep chat sessions concise due to token limitations</li>
          <li>Verify critical information before making decisions</li>
          <li>Assume full responsibility for shared public content</li>
          <li>No reverse engineering or unauthorized access attempts</li>
        </ul>
      </section>

      <section>
        <h2>4. Intellectual Property</h2>
        <p>
          Codebase licensed under Apache 2.0 - see repository for details.
          AI-generated content has no ownership claims - use at your own risk.
          Original App content (UI, code structure) remains developer property.
        </p>
      </section>

      <section>
        <h2>5. Experimental Nature</h2>
        <ul>
          <li>
            <Link
              href="https://ai-sdk.dev/docs/ai-sdk-ui"
              target="_blank"
              rel="noopener noreferrer"
            >
              Vercel AI SDK UI
            </Link>{" "}
            streams AI responses - unexpected behavior may occur
          </li>
          <li>Response quality may vary between sessions</li>
          <li>No uptime or performance guarantees</li>
        </ul>
      </section>

      <section>
        <h2>6. Liability &amp; Warranty</h2>
        <ul>
          <li>Provided &quot;as-is&quot; without warranties</li>
          <li>No liability for decisions made using App data</li>
          <li>Not responsible for public shared content</li>
          <li>Electronics data may contain errors/omissions</li>
        </ul>
      </section>

      <section>
        <h2>7. Changes &amp; Termination</h2>
        <p>
          Terms may change without notice. Service may be modified/discontinued
          anytime. Shared links may become invalid without warning.
        </p>
      </section>

      <section>
        <h2>8. Contact</h2>
        <p>
          For inquiries, email{" "}
          <a href="mailto:rizzzky78@gmail.com">rizzzky78@gmail.com</a>. Report
          issues via the{" "}
          <Link
            href="https://github.com/rizzzky78/market-maven/issues"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub repository
          </Link>
          .
        </p>
      </section>
    </>
  );
}
