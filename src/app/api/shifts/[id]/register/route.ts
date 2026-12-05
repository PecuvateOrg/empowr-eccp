import { currentSessionRef, getCurrentCoach } from "@/lib/auth";
import { efn } from "@/lib/efn-client";
import { trustedMessagingOrigin } from "@/lib/messaging-write";
import { registersEnabled } from "@/lib/session-register";
import { registerHandlers } from "@/lib/session-register-api";

const handlers = registerHandlers({
  enabled: registersEnabled,
  trustedOrigin: trustedMessagingOrigin,
  coach: getCurrentCoach,
  // The handoff names this login, so signing out of ECCP revokes the register grant it opened.
  backend: async (path, coachId, body) => efn(path, { coachId, sessionRef: (await currentSessionRef()) ?? undefined },
    body === undefined ? {} : { method: "POST", body }),
});
type Context = { params: Promise<{ id: string }> };
export async function GET(_request: Request, { params }: Context) { return handlers.GET((await params).id); }
export async function POST(request: Request, { params }: Context) { return handlers.POST(request, (await params).id); }
