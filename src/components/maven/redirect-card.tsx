"use client";

import { FC, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface RedirectCardProps {
  redirectTo: string;
  redirectDelay?: number;
  message?: string;
}

/**
 * Page tile shown to a signed-in visitor of an auth page: a countdown bar,
 * then a client redirect. The bar scales on the x axis, so no layout moves.
 */
export const RedirectCard: FC<RedirectCardProps> = ({
  redirectTo,
  redirectDelay = 3000,
  message = "You are already logged in, redirecting to App",
}) => {
  const router = useRouter();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const startTime = Date.now();
    const endTime = startTime + redirectDelay;
    let frame = 0;

    const updateProgress = () => {
      const currentTime = Date.now();
      const elapsed = currentTime - startTime;
      setProgress(Math.min((elapsed / redirectDelay) * 100, 100));

      if (currentTime < endTime) {
        frame = requestAnimationFrame(updateProgress);
      } else {
        router.push(redirectTo);
      }
    };

    frame = requestAnimationFrame(updateProgress);

    return () => cancelAnimationFrame(frame);
  }, [redirectDelay, redirectTo, router]);

  const secondsLeft = Math.ceil(
    (redirectDelay - (progress / 100) * redirectDelay) / 1000
  );

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10 font-(family-name:--font-satoshi)">
      <section className="w-full max-w-md rounded-xl border bg-card p-5 text-card-foreground md:p-8">
        <h1 className="text-lg font-semibold tracking-tight">{message}</h1>
        <p
          className="mt-1 text-sm text-muted-foreground tabular-nums"
          aria-live="polite"
        >
          Redirecting in {secondsLeft} {secondsLeft === 1 ? "second" : "seconds"}.
        </p>
        <div
          role="progressbar"
          aria-label="Redirect progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="mt-6 h-1 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full origin-left rounded-full bg-brand"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
        <Link
          href={redirectTo}
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-md bg-brand px-4 text-[15px] font-medium text-brand-foreground transition-colors duration-100 hover:bg-brand/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none"
        >
          Continue now
        </Link>
      </section>
    </main>
  );
};
