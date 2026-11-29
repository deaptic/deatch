import notificationSound from "../assets/notification.mp3";
import { commands } from "./bindings.ts";
import type { SetTaskbarBadgeParams } from "../shared/types/index.ts";
import { invokeCommand } from "./invoke.ts";

export async function setTaskbarBadge(
  params: SetTaskbarBadgeParams,
): Promise<void> {
  await invokeCommand(commands.setTaskbarBadge, [params]);
}

export async function flashTaskbar(): Promise<void> {
  await invokeCommand(commands.flashTaskbar, []);
}

let sound: HTMLAudioElement | null = null;

export function playNotificationSound(): void {
  sound ??= new Audio(notificationSound);
  if (!sound.paused) return;
  sound.play().catch((e: unknown) => console.warn("notification sound", e));
}
