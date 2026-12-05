"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  createSchoolAction,
  signInAction,
  signUpAction,
  type FormState,
} from "@/actions/auth";

type Mode = "signin" | "signup" | "create";

const copy: Record<Mode, { title: string; subtitle: string; button: string }> = {
  signin: {
    title: "Sign in",
    subtitle: "Welcome back! Enter the same details you used when you signed up.",
    button: "Sign in",
  },
  signup: {
    title: "Sign up",
    subtitle: "Join your school's Reconnect community with your school's code.",
    button: "Create my account",
  },
  create: {
    title: "Create a school account",
    subtitle:
      "For the head of a school. We will make a school code that teachers and students use to join.",
    button: "Create school",
  },
};

export default function AuthForm({ mode }: { mode: Mode }) {
  const [state, setState] = useState<FormState>({});
  const [pending, startTransition] = useTransition();
  const [showPw, setShowPw] = useState(false);
  const [role, setRole] = useState<"student" | "teacher">("student");
  const c = copy[mode];

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const action = mode === "signin" ? signInAction : mode === "signup" ? signUpAction : createSchoolAction;
      const res = await action({}, fd);
      if (res) setState(res);
    });
  }

  const v = state.values ?? {};

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-10 sm:py-14">
      <div className="rounded-3xl bg-panel p-6 shadow-xl shadow-black/20 sm:p-9">
        <h1 className="text-3xl font-bold">{c.title}</h1>
        <p className="mt-2 text-sm font-light leading-6 text-white/70">{c.subtitle}</p>

        <form onSubmit={onSubmit} className="mt-7 space-y-5" noValidate>
          {mode !== "create" && (
            <fieldset>
              <legend className="label">Teacher or Student?</legend>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ["teacher", "🧑‍🏫", "Teacher"],
                    ["student", "🎒", "Student"],
                  ] as const
                ).map(([val, icon, label]) => (
                  <label
                    key={val}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm font-medium transition hover:border-brand/60 has-[:checked]:border-brand has-[:checked]:bg-brand/15 has-[:checked]:text-brand"
                  >
                    <input
                      type="radio"
                      name="role"
                      value={val}
                      checked={role === val}
                      onChange={() => setRole(val)}
                      className="sr-only"
                    />
                    <span className="text-lg">{icon}</span>
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {mode === "create" ? (
            <Field label="School's name" name="schoolName" placeholder="e.g. Riverside School" v={v} autoComplete="organization" />
          ) : (
            <Field
              label="School's code"
              name="schoolCode"
              placeholder="e.g. RIVER-2025"
              v={v}
              autoComplete="off"
              className="uppercase"
            />
          )}

          <Field
            label={mode === "create" ? "Your name (head of school)" : "Name"}
            name="name"
            placeholder="Your full name"
            v={v}
            autoComplete="name"
          />

          <div className="grid grid-cols-2 gap-4">
            <Field label="Age" name="age" type="number" placeholder="e.g. 14" v={v} min={5} max={100} />
            <Field
              label={mode === "create" ? "Class / position" : "Class"}
              name="className"
              placeholder={mode === "create" ? "Head of school" : "e.g. 9B"}
              v={v}
            />
          </div>

          {mode === "create" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Counselor's name (optional)" name="counselorName" placeholder="e.g. Mrs. Tran" v={v} />
              <Field label="Counselor's email (optional)" name="counselorEmail" type="email" placeholder="counselor@school.org" v={v} />
            </div>
          )}

          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPw ? "text" : "password"}
                className="input pr-20"
                placeholder="At least 6 characters"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-xs font-medium text-white/60 hover:text-white"
              >
                {showPw ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {state.error && (
            <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {state.error}
            </p>
          )}

          <button type="submit" disabled={pending} className="btn btn-primary w-full py-3 text-base">
            {pending ? "Please wait…" : c.button}
          </button>
        </form>

        <div className="mt-6 space-y-1 text-center text-sm text-white/60">
          {mode === "signin" && (
            <>
              <p>
                New here?{" "}
                <Link href="/signup" className="font-medium text-brand hover:underline">
                  Sign up
                </Link>
              </p>
              <p>
                Setting up a school?{" "}
                <Link href="/create" className="font-medium text-brand hover:underline">
                  Create
                </Link>
              </p>
            </>
          )}
          {mode === "signup" && (
            <p>
              Already have an account?{" "}
              <Link href="/signin" className="font-medium text-brand hover:underline">
                Sign in
              </Link>
            </p>
          )}
          {mode === "create" && (
            <p>
              Your school already exists?{" "}
              <Link href="/signup" className="font-medium text-brand hover:underline">
                Sign up
              </Link>{" "}
              or{" "}
              <Link href="/signin" className="font-medium text-brand hover:underline">
                Sign in
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  name,
  v,
  type = "text",
  placeholder,
  autoComplete,
  className = "",
  min,
  max,
}: {
  label: string;
  name: string;
  v: Record<string, string>;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  className?: string;
  min?: number;
  max?: number;
}) {
  return (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={v[name] ?? ""}
        placeholder={placeholder}
        autoComplete={autoComplete}
        min={min}
        max={max}
        className={`input ${className}`}
      />
    </div>
  );
}
