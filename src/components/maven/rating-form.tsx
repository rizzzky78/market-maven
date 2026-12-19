"use client";

import { FC, FormEvent, useId, useState } from "react";
import { CircleAlert, CircleCheck, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import Link from "next/link";
import useSWRMutation from "swr/mutation";
import { cn } from "@/lib/utils";

interface RatingSubmission {
  rating: number;
  comment: string;
}

const SENTIMENTS = [
  "Very Dissatisfied",
  "Dissatisfied",
  "Neutral",
  "Satisfied",
  "Very Satisfied",
];

const MOTIVATION_STORIES = [
  "This is my first step into advanced AI technologies.",
  "Developing this application represents my journey from traditional chatbots to innovative AI solutions.",
  "Your feedback could help me secure a meaningful opportunity in tech.",
  "I'm committed to growing my skills and creating impactful applications.",
  "This project is a milestone in my professional development journey.",
];

const primaryActionClassName =
  "h-11 w-full rounded-md bg-brand text-[15px] font-medium text-brand-foreground shadow-none hover:bg-brand/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

async function submitRating(url: string, { arg }: { arg: RatingSubmission }) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(arg),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Failed to submit rating");
  }

  return response.json();
}

interface RatingFormProps {
  initialHasSubmitted?: boolean;
}

/**
 * Rating page tile: five stars, the sentiment of the chosen score, an
 * optional comment, and a thank-you tile once submitted.
 */
export const RatingForm: FC<RatingFormProps> = ({
  initialHasSubmitted = false,
}) => {
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState<string>("");
  const [hasSubmitted, setHasSubmitted] =
    useState<boolean>(initialHasSubmitted);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const titleId = useId();
  const commentId = useId();
  const router = useRouter();

  const { trigger, isMutating } = useSWRMutation("/api/ratings", submitRating);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    try {
      await trigger({ rating, comment });
      setHasSubmitted(true);
      router.refresh();
    } catch (err) {
      setSubmitError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to submit rating. Please try again."
      );
    }
  };

  if (hasSubmitted) {
    return <ThankYouCard />;
  }

  return (
    <section
      aria-labelledby={titleId}
      className="w-full rounded-xl border bg-card p-5 text-card-foreground md:p-8"
    >
      <h1 id={titleId} className="text-2xl font-semibold tracking-tight">
        Rate Maven
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Help support a developer&apos;s journey in creating innovative
        AI-integrated applications.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-5">
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium">Your rating</legend>
          <StarRating rating={rating} onChange={setRating} />
          <div aria-live="polite">
            {rating > 0 ? (
              <RatingFeedback
                sentiment={SENTIMENTS[rating - 1]}
                story={MOTIVATION_STORIES[rating - 1]}
              />
            ) : null}
          </div>
        </fieldset>

        <div className="grid gap-1.5">
          <Label htmlFor={commentId} className="text-[13px] font-medium">
            Feedback (optional)
          </Label>
          <Textarea
            id={commentId}
            placeholder="Your detailed feedback can help support my professional growth"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            className="min-h-28 rounded-md border-input bg-background px-3 py-2.5 text-base shadow-none focus-visible:ring-2 focus-visible:ring-ring md:text-[15px]"
          />
          <p className="text-xs text-muted-foreground">
            Your constructive insights could be instrumental in advancing my
            tech career.
          </p>
        </div>

        {submitError ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-md bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {submitError}
          </p>
        ) : null}

        <Button
          type="submit"
          className={primaryActionClassName}
          disabled={rating === 0 || isMutating}
        >
          {isMutating ? "Submitting..." : "Submit Rating"}
        </Button>
      </form>
    </section>
  );
};

/** Five toggle buttons; every star up to the chosen one is filled. */
const StarRating: FC<{
  rating: number;
  onChange: (rating: number) => void;
}> = ({ rating, onChange }) => (
  <div className="flex gap-1">
    {[1, 2, 3, 4, 5].map((star) => (
      <button
        key={star}
        type="button"
        onClick={() => onChange(star)}
        aria-label={`${SENTIMENTS[star - 1]} rating`}
        aria-pressed={rating === star}
        className="group flex size-11 items-center justify-center rounded-md transition-colors duration-100 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <Star
          className={cn(
            "size-7 transition-colors duration-100",
            rating >= star
              ? "fill-brand text-brand"
              : "text-muted-foreground group-hover:text-brand"
          )}
          aria-hidden
        />
      </button>
    ))}
  </div>
);

/** Nested tile with the sentiment label and the matching note. */
const RatingFeedback: FC<{
  sentiment: string;
  story: string;
}> = ({ sentiment, story }) => (
  <div className="mt-3 rounded-lg bg-muted p-4">
    <p className="text-[13px] font-medium text-foreground">{sentiment}</p>
    <p className="mt-1 text-sm text-muted-foreground">{story}</p>
  </div>
);

/** Shown instead of the form once this browser has submitted a rating. */
const ThankYouCard: FC = () => (
  <section className="w-full rounded-xl border bg-card p-5 text-card-foreground md:p-8">
    <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
      <CircleCheck className="size-5 text-success" aria-hidden />
    </div>
    <h1 className="mt-5 text-2xl font-semibold tracking-tight">
      Thank you for your support
    </h1>
    <p className="mt-2 text-sm text-muted-foreground">
      Your feedback is crucial in supporting my professional journey.
    </p>
    <blockquote className="mt-6 rounded-lg bg-muted p-4 text-sm text-foreground">
      &quot;Continuous improvement is better than delayed perfection.&quot;
      <footer className="mt-1 text-xs text-muted-foreground">Mark Twain</footer>
    </blockquote>
    <Button asChild className={cn(primaryActionClassName, "mt-6")}>
      <Link href="/chat">Go back to App</Link>
    </Button>
  </section>
);
