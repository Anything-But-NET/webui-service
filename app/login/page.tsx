"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import { useSession } from "@/components/session-provider";
import { SovaLogo } from "@/components/sova-logo";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { DashboardErrorResponse, SessionUser } from "@/lib/types";

const formSchema = z.object({
  email: z.email("Valid operator email required"),
  password: z.string().min(1, "Password is required"),
});

export default function LoginPage() {
  const router = useRouter();
  const { user, setUser } = useSession();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setServerError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const err = (await response.json().catch(() => null)) as
          | Partial<DashboardErrorResponse>
          | null;
        setServerError(err?.message ?? "Authentication failed");
        return;
      }

      const payload = (await response.json()) as { user: SessionUser };
      setUser(payload.user);
      router.push("/");
      router.refresh();
    } catch {
      setServerError("Network error while signing in");
    }
  }

  return (
    <div className="flex flex-col items-center justify-center py-10 md:py-20 gap-5">
      {user && (
        <div className="w-full max-w-md border border-border bg-surface px-4 py-3 flex items-center justify-between gap-3 font-mono text-xs">
          <span className="text-muted-foreground truncate">
            Signed in as <span className="text-foreground">{user.email}</span>
          </span>
          <Link
            href="/"
            className="mechanical-lever shrink-0 px-2.5 py-1 border border-input bg-background text-foreground hover:border-foreground uppercase text-[11px]"
          >
            Open
          </Link>
        </div>
      )}

      <div className="w-full max-w-md border border-border bg-surface p-8 space-y-8">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-3">
            <SovaLogo className="size-5 shrink-0" />
            <span className="font-mono text-xs tracking-[0.16em] uppercase text-foreground">
              SoVa
            </span>
          </div>
          <div className="space-y-1.5">
            <h1 className="font-heading text-4xl font-normal tracking-[-0.02em] leading-[1.02] text-foreground">
              Operator Sign-In.
            </h1>
            <p className="text-sm text-muted-foreground">
              Authenticate to access control plane telemetry and governance.
            </p>
          </div>
        </div>

        <form id="login-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FieldGroup>
            <div className="flex flex-col gap-5">
              {serverError && (
                <div
                  role="alert"
                  className="border border-destructive/60 bg-destructive/10 px-3 py-2.5 font-mono text-xs text-destructive"
                >
                  {serverError}
                </div>
              )}
              <Controller
                name="email"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel
                      htmlFor="login-email"
                      className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground"
                    >
                      Email
                    </FieldLabel>
                    <Input
                      {...field}
                      id="login-email"
                      aria-invalid={fieldState.invalid}
                      placeholder="operator@company.com"
                      autoComplete="email"
                      className="h-10 font-mono text-xs"
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel
                      htmlFor="login-password"
                      className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground"
                    >
                      Password
                    </FieldLabel>
                    <div className="relative">
                      <Input
                        {...field}
                        id="login-password"
                        aria-invalid={fieldState.invalid}
                        placeholder=""
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        className="h-10 pr-10 font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:text-foreground transition-colors cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="size-4" aria-hidden="true" />
                        ) : (
                          <Eye className="size-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </div>
          </FieldGroup>

          <Button
            type="submit"
            className="w-full h-10 gap-2 font-mono text-xs uppercase tracking-[0.08em]"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting && (
              <Loader2 className="size-4 animate-spin" />
            )}
            <span>
              {form.formState.isSubmitting ? "Signing in..." : "Sign in"}
            </span>
          </Button>
        </form>
      </div>
    </div>
  );
}
