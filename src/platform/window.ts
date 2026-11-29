import { getCurrentWindow } from "@tauri-apps/api/window";
import { commands as rust } from "./bindings.ts";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import type { ResizeDir } from "./windowResize.ts";
import type { Unlisten } from "./unlisten.ts";
import { invokeCommand, wrapUnlisten } from "./invoke.ts";

export type CloseAction = "close" | "hide";

const commands = {
  minimizeWindow: () => getCurrentWindow().minimize(),
  toggleMaximizeWindow: () => getCurrentWindow().toggleMaximize(),
  closeWindow: () => getCurrentWindow().close(),
  destroyWindow: () => getCurrentWindow().destroy(),
  showWindow: async () => {
    await rust.showWindow();
  },
  isWindowMaximized: () => getCurrentWindow().isMaximized(),
  focusWindow: () => getCurrentWindow().setFocus(),
  setWindowTitle: (title: string) => getCurrentWindow().setTitle(title),
  setAlwaysOnTop: (enabled: boolean) =>
    getCurrentWindow().setAlwaysOnTop(enabled),
  startResizeDragging: (dir: ResizeDir) =>
    getCurrentWindow().startResizeDragging(dir),
  setZoom: (factor: number) => getCurrentWebview().setZoom(factor),
  onWindowResized: async (handler: () => void) =>
    wrapUnlisten(await getCurrentWindow().onResized(() => handler())),
  onWindowCloseRequested: async (handler: () => Promise<CloseAction>) =>
    wrapUnlisten(
      await getCurrentWindow().onCloseRequested(async (event) => {
        if ((await handler()) === "close") return;
        event.preventDefault();
        await rust.hideWindow();
      }),
    ),
  onWindowFocusChanged: async (handler: (focused: boolean) => void) =>
    wrapUnlisten(
      await getCurrentWindow().onFocusChanged(({ payload }) =>
        handler(payload),
      ),
    ),
};

export function minimizeWindow(): Promise<void> {
  return invokeCommand(commands.minimizeWindow, []);
}

export function toggleMaximizeWindow(): Promise<void> {
  return invokeCommand(commands.toggleMaximizeWindow, []);
}

export function closeWindow(): Promise<void> {
  return invokeCommand(commands.closeWindow, []);
}

export function destroyWindow(): Promise<void> {
  return invokeCommand(commands.destroyWindow, []);
}

export function showWindow(): Promise<void> {
  return invokeCommand(commands.showWindow, []);
}

export function isWindowMaximized(): Promise<boolean> {
  return invokeCommand(commands.isWindowMaximized, []);
}

export function focusWindow(): Promise<void> {
  return invokeCommand(commands.focusWindow, []);
}

export function setWindowTitle(title: string): Promise<void> {
  return invokeCommand(commands.setWindowTitle, [title]);
}

export function setAlwaysOnTop(enabled: boolean): Promise<void> {
  return invokeCommand(commands.setAlwaysOnTop, [enabled]);
}

export function startResizeDragging(dir: ResizeDir): Promise<void> {
  return invokeCommand(commands.startResizeDragging, [dir]);
}

export function setZoom(factor: number): Promise<void> {
  return invokeCommand(commands.setZoom, [factor]);
}

export function onWindowResized(handler: () => void): Promise<Unlisten> {
  return invokeCommand(commands.onWindowResized, [handler]);
}

export function onWindowCloseRequested(
  handler: () => Promise<CloseAction>,
): Promise<Unlisten> {
  return invokeCommand(commands.onWindowCloseRequested, [handler]);
}

export function onWindowFocusChanged(
  handler: (focused: boolean) => void,
): Promise<Unlisten> {
  return invokeCommand(commands.onWindowFocusChanged, [handler]);
}
