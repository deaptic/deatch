import type { Page } from "../navigation/index.ts";

const PAGES: Record<Page, string> = {
  home: "home",
  explore: "explore",
  inbox: "inbox",
  changelog: "whats-new",
};

export function pageOf(
  view: Page | "settings" | object,
  section: string,
): string {
  if (typeof view === "object") return "channel";
  return view === "settings" ? `settings/${section}` : PAGES[view];
}
