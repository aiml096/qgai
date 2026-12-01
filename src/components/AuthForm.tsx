"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { AuthResult } from "@/lib/actions/auth";

type Action = (prev: AuthResult, formData: FormData) => Promise<AuthResult>;

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="auth-submit" type="submit" disabled={pending}>
      {pending ? "Please wait…" : label}
    </button>
  );
}

export default function AuthForm({
  mode,
  action,
}: {
  mode: "login" | "register";
  action: Action;
}) {
  const [state, formAction] = useActionState(action, {});
  const isLogin = mode === "login";

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>{isLogin ? "Welcome back" : "Create your account"}</h1>
        <p className="auth-sub">
          {isLogin
            ? "Sign in to see your tasks on any device."
            : "Your tasks sync securely to the cloud."}
        </p>

        {state.error ? <div className="auth-error">{state.error}</div> : null}

        <form action={formAction}>
          <label className="auth-field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
            />
          </label>
          <label className="auth-field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              required
              minLength={8}
              placeholder={isLogin ? "Your password" : "At least 8 characters"}
            />
          </label>
          <SubmitButton label={isLogin ? "Sign in" : "Create account"} />
        </form>

        <p className="auth-alt">
          {isLogin ? (
            <>
              No account yet? <Link href="/register">Create one</Link>
            </>
          ) : (
            <>
              Already have an account? <Link href="/login">Sign in</Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
