import { createSignal, onCleanup } from "solid-js";
import { errorMessage } from "../shared/error.ts";
import { REDUCED_MOTION } from "../shared/accessibility.ts";

const SPINNER_DELAY_MS = 150;

const SHAKE: Keyframe[] = [
  { transform: "translateX(0)" },
  { transform: "translateX(-4px)" },
  { transform: "translateX(4px)" },
  { transform: "translateX(-2px)" },
  { transform: "translateX(0)" },
];

const token = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function shake(button: HTMLButtonElement) {
  if (matchMedia(REDUCED_MOTION).matches) return;
  button.animate(SHAKE, {
    duration: parseFloat(token("--duration-settle")) || 240,
    easing: token("--ease-out") || "ease-out",
  });
}

export function createSubmission(options: {
  run: () => Promise<unknown>;
  done: () => void;
}) {
  const [busy, setBusy] = createSignal(false);
  const [slow, setSlow] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  let button: HTMLButtonElement | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));

  const stop = () => {
    clearTimeout(timer);
    setBusy(false);
    setSlow(false);
  };

  async function submit() {
    if (busy()) return;
    setBusy(true);
    setError(null);
    timer = setTimeout(() => setSlow(true), SPINNER_DELAY_MS);
    try {
      await options.run();
    } catch (e) {
      stop();
      setError(errorMessage(e));
      if (button) {
        shake(button);
        button.focus();
      }
      return;
    }
    stop();
    options.done();
  }

  return {
    submit,
    busy,
    slow,
    error,
    clearError: () => setError(null),
    closeUnlessBusy: (close: () => void) => () => {
      if (!busy()) close();
    },
    button: (el: HTMLButtonElement) => (button = el),
  };
}
