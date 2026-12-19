import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/maven/forgot-password-form";
import { RedirectCard } from "@/components/maven/redirect-card";
import { getSession } from "@/lib/auth";
import { getAuthFeatures } from "@/lib/auth/config";

export const metadata: Metadata = {
  title: "Reset password | Maven AI",
};

export default async function ForgotPasswordPage() {
  const session = await getSession();

  if (session) {
    return <RedirectCard redirectTo="/chat" />;
  }

  return <ForgotPasswordForm features={getAuthFeatures()} />;
}
