import assert from "node:assert/strict";
import test from "node:test";
import { freelancerReadyEmail } from "./freelancer-ready-email-template";

test("greets by first name, escaped, and links to the dashboard", () => {
  const e = freelancerReadyEmail("<Sam> Jones");
  assert.match(e.html, /Hi &lt;Sam&gt;,/);
  assert.match(e.html, /https:\/\/eccp\.empowrcic\.org\/dashboard/);
  assert.match(e.text, /Start freelancer onboarding: https:\/\/eccp\.empowrcic\.org\/dashboard/);
});

test("falls back when the name is blank", () => {
  assert.match(freelancerReadyEmail("  ").text, /^Hi there,/);
});
