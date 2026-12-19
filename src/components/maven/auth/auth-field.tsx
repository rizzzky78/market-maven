"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { CircleAlert, CircleCheck } from "lucide-react";
import { ComponentProps, FC, ReactNode, useId } from "react";

type AuthFieldProps = Omit<ComponentProps<typeof Input>, "id"> & {
  label: string;
  /** Inline error under the input; also sets `aria-invalid`. */
  error?: string | null;
  /** Helper text shown when there is no error. */
  hint?: ReactNode;
  /** Optional element at the right of the label row, e.g. a link. */
  labelAction?: ReactNode;
};

/** Labeled input of the auth forms, with inline error and hint. */
export const AuthField: FC<AuthFieldProps> = ({
  label,
  error,
  hint,
  labelAction,
  className,
  ...props
}) => {
  const id = useId();
  const messageId = `${id}-message`;

  return (
    <div className="grid gap-1.5">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <Label htmlFor={id} className="text-[13px] font-medium text-foreground">
          {label}
        </Label>
        {labelAction}
      </div>
      <Input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? messageId : undefined}
        className={cn(
          "h-11 rounded-md border-input bg-background px-3 text-base text-foreground shadow-none focus-visible:ring-2 focus-visible:ring-ring md:text-[15px] aria-invalid:border-destructive",
          className
        )}
        {...props}
      />
      {error ? (
        <p
          id={messageId}
          role="alert"
          className="flex items-start gap-1.5 text-[13px] text-destructive"
        >
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
};

/** Form-level error banner of the auth forms. */
export const AuthFormError: FC<{ message: string | null }> = ({ message }) =>
  message ? (
    <p
      role="alert"
      data-testid="auth-error"
      className="flex items-start gap-2 rounded-md bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      {message}
    </p>
  ) : null;

/** Form-level success notice of the auth forms. */
export const AuthFormNotice: FC<{ message: string | null }> = ({ message }) =>
  message ? (
    <p
      role="status"
      className="flex items-start gap-2 rounded-md bg-muted px-3 py-2.5 text-sm text-foreground"
    >
      <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
      {message}
    </p>
  ) : null;

const authButtonBase =
  "h-11 w-full rounded-md text-[15px] font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

/** Primary submit button of the auth forms. */
export const authSubmitClassName = cn(
  authButtonBase,
  "bg-brand text-brand-foreground shadow-none hover:bg-brand/90"
);

/** Secondary (outline) action of the auth forms, e.g. resend a link. */
export const authSecondaryClassName = cn(authButtonBase, "bg-card shadow-none");

/** Inline text link of the auth forms. */
export const authLinkClassName =
  "rounded-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
