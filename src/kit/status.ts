import { createSignal } from "solid-js";

const VISIBLE_MS = 2000;

const [text, setText] = createSignal("");
const [visible, setVisible] = createSignal(false);
export { text, visible };

let timer: ReturnType<typeof setTimeout> | undefined;

export function show(message: string): void {
  setText(message);
  setVisible(true);
  clearTimeout(timer);
  timer = setTimeout(() => setVisible(false), VISIBLE_MS);
}
