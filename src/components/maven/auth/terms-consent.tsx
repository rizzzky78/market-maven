"use client";

import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import { FC } from "react";
import { authLinkClassName } from "./auth-field";

type TermsConsentProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

/** Terms of Service and Privacy Policy consent, required before signing in. */
export const TermsConsent: FC<TermsConsentProps> = ({
  checked,
  onCheckedChange,
}) => (
  <div className="flex items-start gap-3">
    <Checkbox
      checked={checked}
      onCheckedChange={(value) => onCheckedChange(value === true)}
      id="terms"
      data-testid="terms-checkbox"
      aria-describedby="terms-description"
      className="mt-0.5 size-4 rounded-[4px] border-input data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:text-brand-foreground [&_svg]:size-3.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
    />
    <div className="grid gap-1">
      <label
        htmlFor="terms"
        className="text-sm leading-5 font-medium text-foreground"
      >
        Continue accept terms and conditions
      </label>
      <p id="terms-description" className="text-xs text-muted-foreground">
        By clicking continue, you agree to our{" "}
        <Link href="/terms-of-service" className={authLinkClassName}>
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy-policy" className={authLinkClassName}>
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  </div>
);
