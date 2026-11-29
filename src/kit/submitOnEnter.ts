export function submitOnEnter(
  e: KeyboardEvent & { currentTarget: HTMLTextAreaElement },
) {
  if (e.key !== "Enter" || e.shiftKey) return;
  e.preventDefault();
  e.currentTarget.form?.requestSubmit();
}
