"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import type { DictKey } from "@/lib/i18n/translate";
import type { Role } from "@/lib/types";

export interface DemoAccount {
  role: Role;
  email: string;
  name: string;
}

export function LoginForm({ accounts, demoPassword }: { accounts: DemoAccount[]; demoPassword: string }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function signIn(targetEmail: string, targetPassword: string) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      if (!response.ok) {
        setError(t("login.error"));
        setBusy(false);
        return;
      }
      const body = (await response.json()) as { redirectTo: string };
      router.push(body.redirectTo);
      router.refresh();
    } catch {
      setError(t("error.generic"));
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void signIn(email, password);
  }

  return (
    <div className="mx-auto grid max-w-xl gap-8">
      <form onSubmit={onSubmit} className="space-y-4 rounded-lg border border-line bg-surface p-4 sm:p-6" noValidate>
        <h1 className="text-xl font-semibold text-ink">{t("login.title")}</h1>
        <Field label={t("login.email")} htmlFor="email" required>
          <input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClasses}
            required
          />
        </Field>
        <Field label={t("login.password")} htmlFor="password" required error={error ?? undefined}>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClasses}
            required
            aria-describedby={error ? "password-error" : undefined}
          />
        </Field>
        <Button type="submit" disabled={busy} aria-busy={busy} className="w-full">
          {t("login.signIn")}
        </Button>
      </form>

      {accounts.length === 0 ? null : (
      <section aria-labelledby="demo-heading" className="rounded-lg border border-line bg-surface p-4 sm:p-6">
        <h2 id="demo-heading" className="text-lg font-semibold text-ink">
          {t("login.demoTitle")}
        </h2>
        <p className="mt-1 text-sm text-ink-2">{t("login.demoHint")}</p>
        <ul className="mt-4 space-y-2">
          {accounts.map((account) => (
            <li key={account.email}>
              <button
                type="button"
                disabled={busy}
                onClick={() => signIn(account.email, demoPassword)}
                className="flex min-h-11 w-full flex-col items-start rounded-md border border-line px-3 py-2 text-left hover:bg-surface-2"
              >
                <span className="font-medium text-ink">
                  {t(`role.${account.role}` as DictKey)} · {account.name}
                </span>
                <span className="text-sm text-ink-2">{account.email}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      )}
    </div>
  );
}
