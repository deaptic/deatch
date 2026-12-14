export type MessageTranslation =
  | { status: "loading" }
  | { status: "done"; target: string; from: string; text: string }
  | { status: "failed"; reason: string };
