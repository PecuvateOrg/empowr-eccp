import { isUuid, shiftScreensEnabled } from "./efn-staffing";

// Participant attendance is separate from coach check-in and paid hours.
export const registersEnabled = (env: Record<string, string | undefined> = process.env) =>
  shiftScreensEnabled(env) && env.ECCP_REGISTERS_ENABLED === "true";

export const MEMBERS_REGISTER_HANDOFF = "https://members.empowrcic.org/api/integrations/eccp/register/open";
export type CountRegister = {
  mode: "count"; title: string; startsAt: string; endsAt: string;
  expected: number | null; actual: number | null; revision: number; canEdit: boolean;
  term: { label: string; recordedSessions: number; totalSessions: number; actualTotal: number } | null;
};
export type MembersRegister = { mode: "members"; title: string; startsAt: string; endsAt: string };
export type SessionRegister = CountRegister | MembersRegister;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
export const attendanceCount = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= 100000;
const revision = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

/** Fail closed on an incomplete/unknown backend contract; never substitute an empty register. */
export function parseRegister(data: unknown): SessionRegister | null {
  if (!record(data) || data.schemaVersion !== 1 || !record(data.register)) return null;
  const r = data.register;
  if (typeof r.title !== "string" || !r.title.trim() || typeof r.startsAt !== "string" || typeof r.endsAt !== "string"
    || !Number.isFinite(Date.parse(r.startsAt)) || !(Date.parse(r.endsAt) > Date.parse(r.startsAt))) return null;
  const common = { title: r.title, startsAt: r.startsAt, endsAt: r.endsAt };
  if (r.mode === "members") return { ...common, mode: "members" };
  if (r.mode !== "count" || !(r.expected === null || attendanceCount(r.expected))
    || !(r.actual === null || attendanceCount(r.actual)) || !revision(r.revision) || typeof r.canEdit !== "boolean") return null;
  let term: CountRegister["term"] = null;
  if (r.term !== null) {
    if (!record(r.term) || typeof r.term.label !== "string" || !attendanceCount(r.term.recordedSessions)
      || !attendanceCount(r.term.totalSessions) || !revision(r.term.actualTotal)
      || r.term.recordedSessions > r.term.totalSessions) return null;
    term = { label: r.term.label, recordedSessions: r.term.recordedSessions, totalSessions: r.term.totalSessions, actualTotal: r.term.actualTotal };
  }
  return { ...common, mode: "count", expected: r.expected, actual: r.actual, revision: r.revision, canEdit: r.canEdit, term };
}

export function parseRegisterWrite(input: unknown): { action: "open" } | { action: "count"; actual: number; revision: number } | null {
  if (!record(input)) return null;
  if (input.action === "open" && Object.keys(input).length === 1) return { action: "open" };
  if (input.action === "count" && Object.keys(input).length === 3 && attendanceCount(input.actual) && revision(input.revision))
    return { action: "count", actual: input.actual, revision: input.revision };
  return null;
}

/** A short-lived, single-use opaque handoff code, posted only to the fixed Members endpoint. */
export function handoffCode(data: unknown): string | null {
  return record(data) && data.schemaVersion === 1 && typeof data.code === "string" && /^[A-Za-z0-9_-]{32,512}$/.test(data.code) ? data.code : null;
}

export function registerPath(id: string): string | null {
  return isUuid(id) ? `/shifts/${id}/register` : null;
}
