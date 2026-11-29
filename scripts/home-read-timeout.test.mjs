import { test } from "node:test";
import assert from "node:assert/strict";
import { withReadTimeout } from "../src/shared/api/with-read-timeout.js";

function stalledRead(signal) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
}

test("a stalled section times out without holding a completed section", async () => {
  const slow = withReadTimeout(stalledRead, undefined, 30);
  const failure = assert.rejects(slow, /Dữ liệu phản hồi quá lâu/);
  const jobs = await withReadTimeout(async () => ({ items: [{ companyName: "Demo" }] }));
  assert.equal(jobs.items[0].companyName, "Demo");
  await failure;
});

test("navigation cancellation retains its reason instead of showing a timeout", async () => {
  const navigation = new AbortController();
  const reason = new DOMException("Navigated away", "AbortError");
  const pending = withReadTimeout(stalledRead, navigation.signal);
  navigation.abort(reason);
  await assert.rejects(pending, (error) => error === reason);
});

test("API errors are preserved so users can retry the failed section", async () => {
  const failure = new Error("API unavailable");
  await assert.rejects(
    withReadTimeout(async () => { throw failure; }),
    (error) => error === failure,
  );
});
