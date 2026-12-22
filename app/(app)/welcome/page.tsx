import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SchoolForm } from "@/app/components/app/forms";
import { setupSchool } from "@/app/actions";
import { COUNTRIES } from "@/lib/geo";
import { emailDomain, isFreeMail, isSchoolDomain } from "@/lib/rules";
import { requireViewer, safeNext } from "@/lib/session";

export const metadata: Metadata = { title: "Set up your school · Forsemus" };

export default async function Welcome({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  const v = await requireViewer("/welcome");
  if (v.school) redirect(next ?? "/dashboard");
  const domain = emailDomain(v.user.email);
  return (
    <section className="fa-page fa-narrow">
      <h1 className="fa-h1">Set up your school</h1>
      <p className="fa-sub">Once, for your whole school. Colleagues who sign in with the same school email join you automatically.</p>
      <div className="fa-panel">
        <SchoolForm
          action={setupSchool}
          countries={COUNTRIES}
          email={v.user.email}
          domain={domain}
          domainUsable={!isFreeMail(domain)}
          schoolDomain={isSchoolDomain(domain)}
          next={next}
        />
      </div>
    </section>
  );
}
