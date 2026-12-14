import assert from "node:assert/strict";
import { test } from "node:test";
import { initialFlow, updateFlow } from "../app/flow.ts";

function reachName() {
  let flow = updateFlow(initialFlow, { type: "start" });
  for (let slide = 0; slide < 3; slide++) {
    flow = updateFlow(flow, { type: "next" });
  }
  return flow;
}

test("starts at home and advances through exactly three tutorial slides", () => {
  assert.equal(initialFlow.step, "home");
  let flow = updateFlow(initialFlow, { type: "start" });
  for (const slide of [0, 1, 2]) {
    assert.equal(flow.step, "tutorial");
    assert.equal(flow.slide, slide);
    flow = updateFlow(flow, { type: "next" });
  }
  assert.equal(flow.step, "name");
});

test("rejects required and malformed values, then returns the normalized summary", () => {
  const name = reachName();
  const blankName = updateFlow(name, { type: "submit", value: "  " });
  assert.equal(blankName.step, "name");
  assert.equal(blankName.error, "Enter your first name.");

  const email = updateFlow(name, { type: "submit", value: "  Ni Luh  " });
  assert.equal(email.step, "email");
  assert.equal(email.error, "");
  const blankEmail = updateFlow(email, { type: "submit", value: "" });
  assert.equal(blankEmail.error, "Enter your email address.");
  const invalidEmail = updateFlow(email, { type: "submit", value: "ni@" });
  assert.equal(invalidEmail.step, "email");
  assert.equal(invalidEmail.error, "Enter a valid email address.");

  const result = updateFlow(email, { type: "submit", value: "  Ni+work@example.com  " });
  assert.equal(result.step, "result");
  assert.deepEqual(result.answers, { name: "Ni Luh", email: "Ni+work@example.com" });
});

test("keeps drafts when traveling back and clears them when restarting", () => {
  const name = reachName();
  const email = updateFlow(name, { type: "submit", value: "Ayu" });
  const draft = updateFlow(email, { type: "edit", value: "ayu@ex" });
  const back = updateFlow(draft, { type: "back" });
  assert.equal(back.step, "name");
  assert.equal(back.answers.name, "Ayu");
  const forward = updateFlow(back, { type: "submit", value: "Ayu" });
  assert.equal(forward.answers.email, "ayu@ex");
  const tutorial = updateFlow(back, { type: "back" });
  assert.equal(tutorial.step, "tutorial");
  assert.equal(tutorial.slide, 2);
  assert.deepEqual(updateFlow(forward, { type: "reset" }), initialFlow);
});

test("a valid slide selection only applies during the tutorial", () => {
  const select = { type: "select-slide", slide: 2 } as const;
  assert.strictEqual(updateFlow(initialFlow, select), initialFlow);
  const intro = updateFlow(initialFlow, { type: "start" });
  const lastSlide = updateFlow(intro, select);
  assert.equal(lastSlide.slide, 2);
  assert.equal(updateFlow(lastSlide, { type: "back" }).slide, 1);
  assert.strictEqual(updateFlow(lastSlide, { type: "select-slide", slide: 3 }), lastSlide);
});

test("clears an inline error when editing and preserves submitted values when editing from results", () => {
  const email = updateFlow(reachName(), { type: "submit", value: "Ayu" });
  const invalid = updateFlow(email, { type: "submit", value: "ayu" });
  const edited = updateFlow(invalid, { type: "edit", value: "ayu@example.com" });
  assert.equal(edited.error, "");
  const result = updateFlow(edited, { type: "submit", value: edited.answers.email });
  const back = updateFlow(result, { type: "back" });
  assert.equal(back.step, "email");
  assert.equal(back.answers.email, "ayu@example.com");
});

test("rejects email domains with empty labels or misplaced hyphens", () => {
  const email = updateFlow(reachName(), { type: "submit", value: "Ayu" });
  for (const value of ["ayu@example..com", "ayu@-example.com", "ayu@example-.com"]) {
    const result = updateFlow(email, { type: "submit", value });
    assert.equal(result.step, "email", value);
    assert.equal(result.error, "Enter a valid email address.");
  }
});
