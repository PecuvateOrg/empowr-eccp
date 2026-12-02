import { efnMessage } from "./efn-staffing";
import { handoffCode, parseRegister, parseRegisterWrite, registerPath } from "./session-register";

type Result = { status: number; data: Record<string, unknown> };
type Dependencies = {
  enabled: () => boolean;
  trustedOrigin: (request: Request) => boolean;
  coach: () => Promise<{ id: string } | null>;
  backend: (path: string, coachId: string, body?: unknown) => Promise<Result>;
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
function backendError(r: Result) {
  const messages: Record<string, string> = {
    register_off: "The register connection is not available yet.",
    register_not_available: "There is no register linked to this session yet.",
    register_forbidden: "You no longer have access to this session's register.",
    attendance_conflict: "Someone updated this attendance. Reload before saving again.",
    attendance_read_only: "Attendance for this session can no longer be changed here.",
  };
  const message = typeof r.data.error === "string" ? messages[r.data.error] : undefined;
  return reply({ error: message ?? efnMessage(r.status, r.data.error) }, r.status >= 400 && r.status < 500 ? r.status : 503);
}

// EFN owns the assignment and source mapping. No browser coachId, source key or register URL
// is forwarded. EFN must recheck the live assignment on every read, count save and handoff.
export function registerHandlers(deps: Dependencies) {
  async function access(id: string) {
    if (!deps.enabled()) return { error: reply({ error: "Not found" }, 404) };
    const path = registerPath(id);
    if (!path) return { error: reply({ error: "Not found" }, 404) };
    const coach = await deps.coach();
    if (!coach) return { error: reply({ error: "Please sign in again." }, 401) };
    return { path, coach };
  }
  return {
    async GET(id: string) {
      const a = await access(id);
      if (a.error) return a.error;
      const r = await deps.backend(a.path, a.coach.id);
      if (r.status !== 200) return backendError(r);
      const register = parseRegister(r.data);
      return register ? reply({ register }) : reply({ error: "The register is unavailable. Please try again." }, 503);
    },
    async POST(request: Request, id: string) {
      if (!deps.enabled()) return reply({ error: "Not found" }, 404);
      if (!deps.trustedOrigin(request)) return reply({ error: "Invalid request origin" }, 403);
      if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply({ error: "Invalid request" }, 400);
      const a = await access(id);
      if (a.error) return a.error;
      const input = parseRegisterWrite(await request.json().catch(() => null));
      if (!input) return reply({ error: "Enter a whole attendance number, including zero if nobody attended." }, 400);
      if (input.action === "open") {
        const r = await deps.backend(`${a.path}/handoff`, a.coach.id, {});
        if (r.status !== 200) return backendError(r);
        const code = handoffCode(r.data);
        return code ? reply({ code }) : reply({ error: "Could not open the register. Please try again." }, 503);
      }
      const r = await deps.backend(`${a.path}/count`, a.coach.id, { actual: input.actual, revision: input.revision });
      if (r.status !== 200) return backendError(r);
      const register = parseRegister(r.data);
      return register?.mode === "count" ? reply({ register }) : reply({ error: "Could not confirm the saved attendance. Reload before trying again." }, 503);
    },
  };
}
