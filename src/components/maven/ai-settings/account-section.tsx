"use client";

import { FC, FormEvent, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth/client";
import { ghostActionClass, secondaryActionClass } from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";
import {
  destructiveActionClass,
  SETTINGS_DIALOG_CLASS,
  SettingsRow,
  SettingsSection,
} from "./settings-section";

export type AccountView = {
  /** `@username` for credential accounts, otherwise the OAuth email. */
  label: string;
  /** Masked phone number of credential accounts. */
  phoneHint: string | null;
  /** Whether the account signs in with a password (needs it to delete). */
  hasPassword: boolean;
};

/** Word an OAuth user types to confirm deletion, since there is no password. */
const CONFIRM_WORD = "DELETE";

/**
 * Account overview and permanent deletion. Deleting removes the user with
 * its sessions, chats, shares and AI settings (database cascades); public
 * ratings stay without an author link.
 */
export const AccountSection: FC<{ account: AccountView }> = ({ account }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = account.hasPassword
    ? password.length > 0
    : confirmText === CONFIRM_WORD;

  async function handleDelete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setPending(true);

    const { error: deleteError } = await authClient.deleteUser(
      account.hasPassword ? { password } : {}
    );

    if (deleteError) {
      setPending(false);
      setError(
        deleteError.status === 429
          ? "Too many attempts. Try again later."
          : deleteError.code === "SESSION_EXPIRED"
            ? "For your security, sign out and sign in again, then retry within a day."
            : deleteError.message || "Could not delete the account."
      );
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <SettingsSection id="account" title="Account">
      <SettingsRow label="Signed in as">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-medium">{account.label}</span>
          {account.phoneHint && (
            <span className="text-muted-foreground tabular-nums">WhatsApp {account.phoneHint}</span>
          )}
        </p>
      </SettingsRow>

      <SettingsRow
        label="Delete account"
        hint="Permanently removes your account, chats, shared links, AI connections and usage history. This cannot be undone."
      >
        <AlertDialog
          open={open}
          onOpenChange={(next) => {
            if (pending) return;
            setOpen(next);
            if (!next) {
              setPassword("");
              setConfirmText("");
              setError(null);
            }
          }}
        >
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              className={cn(ghostActionClass, "-ml-3 text-destructive hover:bg-destructive/10 hover:text-destructive")}
            >
              <Trash2 className="size-4" aria-hidden />
              Delete account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className={SETTINGS_DIALOG_CLASS}>
            <form onSubmit={handleDelete} className="flex flex-col gap-4">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  Everything tied to {account.label} is deleted immediately and
                  cannot be recovered.
                </AlertDialogDescription>
              </AlertDialogHeader>

              {account.hasPassword ? (
                <div className="grid gap-1.5">
                  <Label htmlFor="delete-account-password">Password</Label>
                  <Input
                    id="delete-account-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoFocus
                  />
                </div>
              ) : (
                <div className="grid gap-1.5">
                  <Label htmlFor="delete-account-confirm">
                    Type {CONFIRM_WORD} to confirm
                  </Label>
                  <Input
                    id="delete-account-confirm"
                    autoComplete="off"
                    value={confirmText}
                    onChange={(event) => setConfirmText(event.target.value)}
                    autoFocus
                  />
                </div>
              )}

              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}

              <AlertDialogFooter className="gap-2">
                <AlertDialogCancel type="button" disabled={pending} className={cn(secondaryActionClass, "mt-0 border-0")}>
                  Cancel
                </AlertDialogCancel>
                <Button type="submit" className={destructiveActionClass} disabled={pending || !canSubmit}>
                  {pending ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
                  Delete permanently
                </Button>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>
      </SettingsRow>
    </SettingsSection>
  );
};
