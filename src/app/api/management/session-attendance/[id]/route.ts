import { can, getCurrentCoach } from "@/lib/auth";
import { efn } from "@/lib/efn-client";
import { isUuid, efnMessage } from "@/lib/efn-staffing";
import { trustedMessagingOrigin } from "@/lib/messaging-write";
import { attendanceCount, registersEnabled } from "@/lib/session-register";

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!registersEnabled()) return reply({ error: "Not found" }, 404);
  if (!trustedMessagingOrigin(request)) return reply({ error: "Invalid request origin" }, 403);
  const staff = await getCurrentCoach();
  if (!staff) return reply({ error: "Please sign in again." }, 401);
  if (!can(staff, "view_management")) return reply({ error: "Only Empowr staff can do this." }, 403);
  const { id } = await params;
  if (!isUuid(id)) return reply({ error: "Not found" }, 404);
  const body = await request.json().catch(() => null);
  if (!body || Object.keys(body).some(k => !["expected", "scope", "revision"].includes(k))
    || !(body.expected === null || attendanceCount(body.expected)) || !["date", "series"].includes(body.scope)
    || !Number.isSafeInteger(body.revision) || body.revision < 0) return reply({ error: "Enter a whole expected number and choose this date or the term." }, 400);
  const r = await efn(`/staff/sessions/${id}/attendance-count`, { staffId: staff.id }, { method: "POST", body });
  if (r.status !== 200) return reply({ error: r.status === 409 ? "Attendance settings changed. Reload before saving again." : efnMessage(r.status, r.data.error) }, r.status >= 400 && r.status < 500 ? r.status : 503);
  return reply({ ok: true });
}
