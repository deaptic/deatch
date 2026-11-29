import { onCleanup, onMount } from "solid-js";
import * as shortcuts from "../../shared/keyboard/shortcuts.ts";

type Editable = HTMLInputElement | HTMLTextAreaElement;

export function createInlineEdit(options: {
  save: (value: string) => void;
  done: () => void;
}) {
  let element: Editable | undefined;
  let finished = false;

  const finish = (value?: string) => {
    if (finished) return;
    finished = true;
    if (value !== undefined) options.save(value);
    options.done();
  };

  onMount(() => {
    element?.focus();
    element?.select();
    onCleanup(shortcuts.registerLocal("escape", () => finish()));
  });

  return {
    ref: (el: Editable) => (element = el),
    onBlur: (e: FocusEvent & { currentTarget: Editable }) =>
      finish(e.currentTarget.value),
    onKeyDown: (e: KeyboardEvent & { currentTarget: Editable }) => {
      if (e.key !== "Enter" || e.shiftKey) return;
      e.preventDefault();
      finish(e.currentTarget.value);
    },
  };
}
