import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentCoach } from "@/lib/auth";
import { efn } from "@/lib/efn-client";
import { efnMessage, isUuid, whenText } from "@/lib/efn-staffing";
import { parseRegister, registersEnabled } from "@/lib/session-register";
import { SessionRegisterPanel } from "./SessionRegisterPanel";

export const dynamic = "force-dynamic";
export default async function SessionRegisterPage({ params }: { params: Promise<{ id: string }> }) {
  if (!registersEnabled()) notFound();
  const coach = await getCurrentCoach();
  if (!coach) redirect("/login");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const r = await efn(`/shifts/${id}/register`, { coachId: coach.id });
  const register = r.status === 200 ? parseRegister(r.data) : null;
  return <main className="min-w-0">
    <Link href="/my-shifts" className="text-sm font-bold text-blue">← My Shifts</Link>
    <h1 className="mt-4 text-xl font-bold tracking-tight sm:text-2xl">{register?.title ?? "Session register"}</h1>
    {register ? <>
      <p className="mt-2 text-sm text-muted">{whenText(register.startsAt, register.endsAt)}</p>
      <SessionRegisterPanel id={id} initial={register} />
    </> : <p role="alert" className="mt-6 rounded-lg border border-red bg-red/10 p-3 text-sm font-semibold text-ink">
      {r.status >= 400 && r.status < 500 ? efnMessage(r.status, r.data.error) : "The register is unavailable. Please try again shortly."}
    </p>}
  </main>;
}
