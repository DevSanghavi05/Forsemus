import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/app/components/app/forms";
import { sendCode, verifyCode } from "@/app/actions";
import { safeNext, viewer } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in · Forsemus" };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await viewer()) redirect(next ?? "/dashboard");
  return (
    <section className="fa-page fa-narrow">
      <h1 className="fa-h1">Sign in</h1>
      <p className="fa-sub">We email you a six-digit code. There is no password to remember.</p>
      <div className="fa-panel">
        <SignInForm sendCode={sendCode} verifyCode={verifyCode} next={next} />
      </div>
    </section>
  );
}
