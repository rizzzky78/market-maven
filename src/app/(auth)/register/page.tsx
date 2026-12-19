import { RedirectCard } from "@/components/maven/redirect-card";
import { RegisterForm } from "@/components/maven/register-form";
import { getSession } from "@/lib/auth";
import { getAuthFeatures } from "@/lib/auth/config";

export default async function RegisterPage() {
  const session = await getSession();

  if (session) {
    return <RedirectCard redirectTo="/chat" />;
  }

  return <RegisterForm features={getAuthFeatures()} />;
}
