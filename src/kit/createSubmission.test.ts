import { createRoot } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { createSubmission } from "./createSubmission.ts";

test("a failed submit keeps the form open with the reason, a retry that works closes it", async () => {
  const done = vi.fn();
  let attempt = 0;
  await createRoot(async (dispose) => {
    const submission = createSubmission({
      run: () =>
        attempt++ === 0
          ? Promise.reject(new Error("Title too long"))
          : Promise.resolve(),
      done,
    });

    await submission.submit();
    expect(submission.error()).toBe("Title too long");
    expect(submission.busy()).toBe(false);
    expect(done).not.toHaveBeenCalled();

    await submission.submit();
    expect(submission.error()).toBeNull();
    expect(done).toHaveBeenCalledOnce();
    dispose();
  });
});

test("while sending, a second submit and closing are both ignored", async () => {
  const run = vi.fn(() => new Promise<void>(() => {}));
  const close = vi.fn();
  createRoot((dispose) => {
    const submission = createSubmission({ run, done: () => {} });
    void submission.submit();
    void submission.submit();
    submission.closeUnlessBusy(close)();
    expect(run).toHaveBeenCalledOnce();
    expect(close).not.toHaveBeenCalled();
    dispose();
  });
});
