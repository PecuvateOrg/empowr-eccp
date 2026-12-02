import { test } from "node:test";
import assert from "node:assert/strict";
import { attendanceCount, handoffCode, parseRegister, parseRegisterWrite, registersEnabled } from "./session-register";
import { registerHandlers } from "./session-register-api";

const id = "11111111-1111-4111-8111-111111111111";
const register = { mode: "count", title: "School club", startsAt: "2026-12-02T15:30:00Z", endsAt: "2026-12-02T16:30:00Z",
  expected: 20, actual: null, revision: 0, canEdit: true, term: { label: "Autumn term", recordedSessions: 0, totalSessions: 10, actualTotal: 0 } };
const payload = { schemaVersion: 1, register };
const request = (body: unknown) => new Request("https://eccp.example/api/register", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://eccp.example" }, body: JSON.stringify(body) });

test("register feature is opt in, independent of coach check-in", () => {
  assert.equal(registersEnabled({ ECCP_SHIFTS_ENABLED: "true", ECCP_CHECKIN_ENABLED: "true" }), false);
  assert.equal(registersEnabled({ ECCP_REGISTERS_ENABLED: "true" }), false);
  assert.equal(registersEnabled({ ECCP_SHIFTS_ENABLED: "true", ECCP_REGISTERS_ENABLED: "true" }), true);
});
test("count validation preserves zero versus missing, and allows attendance above expected", () => {
  assert.equal(parseRegister(payload)?.mode, "count");
  const zero = parseRegister({ ...payload, register: { ...register, actual: 0 } });
  assert.equal(zero?.mode === "count" && zero.actual, 0);
  const larger = parseRegister({ ...payload, register: { ...register, actual: 23 } });
  assert.equal(larger?.mode === "count" && larger.actual, 23);
  for (const actual of [-1, 1.5, "0", undefined, NaN, 100001]) assert.equal(parseRegister({ ...payload, register: { ...register, actual } }), null);
  assert.equal(attendanceCount(null), false);
});
test("unknown or incomplete responses do not become an empty register", () => {
  for (const data of [{}, { ...payload, schemaVersion: 2 }, { ...payload, register: { ...register, mode: "other" } },
    { ...payload, register: { ...register, endsAt: register.startsAt } }, { ...payload, register: { ...register, canEdit: undefined } },
    { ...payload, register: { ...register, term: { ...register.term, recordedSessions: 11 } } }]) assert.equal(parseRegister(data), null);
  assert.equal(parseRegister({ ...payload, register: { ...register, mode: "members" } })?.mode, "members");
});
test("writes cannot supply a coach identity, source mapping or arbitrary destination", () => {
  assert.deepEqual(parseRegisterWrite({ action: "count", actual: 0, revision: 2 }), { action: "count", actual: 0, revision: 2 });
  for (const input of [{ action: "open", url: "https://evil.example" }, { action: "count", actual: 12, revision: 0, coachId: id },
    { action: "count", actual: "12", revision: 0 }, { action: "count", actual: null, revision: 0 }]) assert.equal(parseRegisterWrite(input), null);
  assert.equal(handoffCode({ schemaVersion: 1, code: "x".repeat(32) }), "x".repeat(32));
  assert.equal(handoffCode({ schemaVersion: 1, code: "https://evil.example/?token=secret" }), null);
});

function setup(options: { enabled?: boolean; authenticated?: boolean; trusted?: boolean; result?: { status: number; data: Record<string, unknown> } } = {}) {
  const calls: { path: string; coachId: string; body: unknown }[] = [];
  const handlers = registerHandlers({ enabled: () => options.enabled !== false, trustedOrigin: () => options.trusted !== false,
    coach: async () => options.authenticated === false ? null : { id: "signed-in-coach" },
    backend: async (path, coachId, body) => { calls.push({ path, coachId, body }); return options.result ?? { status: 200, data: payload }; },
  });
  return { calls, handlers };
}
test("disabled, signed out, bad IDs and cross-site writes never reach EFN", async () => {
  for (const [options, status] of [[{ enabled: false }, 404], [{ authenticated: false }, 401]] as const) {
    const { handlers, calls } = setup(options);
    assert.equal((await handlers.GET(id)).status, status);
    assert.equal((await handlers.POST(request({ action: "open" }), id)).status, status);
    assert.equal(calls.length, 0);
  }
  const { handlers, calls } = setup({ trusted: false });
  assert.equal((await handlers.POST(request({ action: "open" }), id)).status, 403);
  assert.equal((await handlers.GET("../../staff")).status, 404);
  assert.equal(calls.length, 0);
});
test("reads use the signed-in identity and expose only validated data", async () => {
  const { handlers, calls } = setup();
  const response = await handlers.GET(id);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { register });
  assert.deepEqual(calls, [{ path: `/shifts/${id}/register`, coachId: "signed-in-coach", body: undefined }]);
});
test("count writes forward revision and zero to the count endpoint", async () => {
  const { handlers, calls } = setup({ result: { status: 200, data: { ...payload, register: { ...register, actual: 0, revision: 1 } } } });
  assert.equal((await handlers.POST(request({ action: "count", actual: 0, revision: 0 }), id)).status, 200);
  assert.deepEqual(calls, [{ path: `/shifts/${id}/register/count`, coachId: "signed-in-coach", body: { actual: 0, revision: 0 } }]);
});
test("revoked assignments, stale revisions, unavailable and malformed backends fail closed", async () => {
  for (const result of [{ status: 403, data: { error: "register_forbidden" } }, { status: 409, data: { error: "attendance_conflict" } },
    { status: 503, data: {} }, { status: 200, data: {} }]) {
    const { handlers } = setup({ result });
    const response = await handlers.POST(request({ action: "count", actual: 17, revision: 0 }), id);
    assert.equal(response.status, result.status === 200 ? 503 : result.status);
    assert.equal("register" in await response.json(), false);
  }
});
test("handoff creates a fresh code through EFN, with no caller-supplied destination", async () => {
  const code = "a".repeat(43);
  const { handlers, calls } = setup({ result: { status: 200, data: { schemaVersion: 1, code, destination: "https://evil.example" } } });
  const response = await handlers.POST(request({ action: "open" }), id);
  assert.deepEqual(await response.json(), { code });
  assert.deepEqual(calls, [{ path: `/shifts/${id}/register/handoff`, coachId: "signed-in-coach", body: {} }]);
});
