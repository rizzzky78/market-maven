import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Maven collects, uses, and protects your data.",
};

export default function PrivacyPolicy() {
  return (
    <>
      <header>
        <h1>Privacy Policy</h1>
        <p className="text-[13px] text-muted-foreground">
          Effective date: February 2025
        </p>
        <p>
          This Privacy Policy explains how Maven (&quot;App&quot;) collects,
          uses, and protects your data. By using this App, you agree to the
          practices described below.
        </p>
      </header>

      <section>
        <h2>1. Scope and Purpose</h2>
        <p>
          Maven is an experimental, open-source AI-powered electronic product
          assistant. This Privacy Policy applies to all data collected during
          your use of the App. The App is part of a developer portfolio and is
          not intended for production use.
        </p>
      </section>

      <section>
        <h2>2. Data We Collect</h2>
        <p>The App collects the following data:</p>
        <ul>
          <li>
            <strong>User Inputs</strong>: Text-based queries, product
            comparisons, and chat interactions.
          </li>
          <li>
            <strong>Usage Data</strong>: Information about your interactions
            with the App, such as search history, session duration, and feature
            usage.
          </li>
          <li>
            <strong>Technical Data</strong>: Device information (e.g., browser
            type, IP address) for operational and security purposes.
          </li>
        </ul>
        <h3>What We Do Not Collect</h3>
        <ul>
          <li>
            Personally Identifiable Information (PII) such as names, email
            addresses, or payment details.
          </li>
          <li>Images, files, or any multimedia content.</li>
        </ul>
      </section>

      <section>
        <h2>3. How We Use Your Data</h2>
        <p>Your data is used for the following purposes:</p>
        <ul>
          <li>
            To provide and improve the App&apos;s functionality, including
            AI-generated recommendations and product comparisons.
          </li>
          <li>To analyze usage patterns and optimize performance.</li>
          <li>
            To ensure compliance with legal obligations and protect against
            misuse.
          </li>
        </ul>
        <h3>AI and Data Processing</h3>
        <p>
          The App uses the{" "}
          <Link
            href="https://ai-sdk.dev/docs/ai-sdk-ui"
            target="_blank"
            rel="noopener noreferrer"
          >
            Vercel AI SDK UI
          </Link>{" "}
          to stream AI responses processed on the server. Data may be
          temporarily stored for analysis but is not used to train third-party
          models.
        </p>
      </section>

      <section>
        <h2>4. Data Sharing and Disclosure</h2>
        <p>
          Your data is not shared with third parties except in the following
          cases:
        </p>
        <ul>
          <li>
            <strong>Public Sharing</strong>: If you choose to share product
            searches, comparisons, or chat sessions publicly, the shared
            content will be accessible via unique links.
          </li>
          <li>
            <strong>Legal Requirements</strong>: Data may be disclosed if
            required by law or to protect the rights and safety of others.
          </li>
        </ul>
        <h3>No Commercial Use</h3>
        <p>
          Your data will not be sold, rented, or used for commercial purposes.
        </p>
      </section>

      <section>
        <h2>5. Data Security</h2>
        <p>
          We implement reasonable security measures to protect your data,
          including:
        </p>
        <ul>
          <li>Encryption of data in transit.</li>
          <li>Regular security reviews of the App&apos;s infrastructure.</li>
        </ul>
        <h3>Limitations</h3>
        <p>
          No system is entirely secure. While we strive to protect your data,
          we cannot guarantee absolute security.
        </p>
      </section>

      <section>
        <h2>6. Data Retention</h2>
        <p>Your data is retained only as long as necessary:</p>
        <ul>
          <li>
            User inputs and usage data are stored temporarily for analysis and
            deleted periodically.
          </li>
          <li>
            Publicly shared content (e.g., product comparisons) may persist
            until manually removed or the App is discontinued.
          </li>
        </ul>
      </section>

      <section>
        <h2>7. Your Rights</h2>
        <p>You have the following rights regarding your data:</p>
        <ul>
          <li>
            <strong>Access</strong>: Request a copy of your data stored by the
            App.
          </li>
          <li>
            <strong>Deletion</strong>: Request deletion of your data, excluding
            publicly shared content.
          </li>
          <li>
            <strong>Opt-Out</strong>: Discontinue use of the App if you do not
            agree with this policy.
          </li>
        </ul>
      </section>

      <section>
        <h2>8. Third-Party Links</h2>
        <p>
          The App may include links to third-party websites or platforms. We
          are not responsible for their privacy practices or content. Use
          third-party services at your own risk.
        </p>
      </section>

      <section>
        <h2>9. Changes to This Policy</h2>
        <p>
          This Privacy Policy may be updated periodically. Continued use of the
          App after changes constitutes acceptance of the revised policy.
          Significant changes will be communicated via the App or repository.
        </p>
      </section>

      <section>
        <h2>10. Contact Us</h2>
        <p>
          For questions or concerns about this Privacy Policy, contact{" "}
          <a href="mailto:rizzzky78@gmail.com">rizzzky78@gmail.com</a>.
          Report issues or contribute to the project via the{" "}
          <Link
            href="https://github.com/rizzzky78/market-maven"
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
