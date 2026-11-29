export async function invokeCommand<A extends unknown[], T>(
  command: (...args: A) => Promise<T>,
  args: A,
): Promise<T> {
  const start = performance.now();
  try {
    return await command(...args);
  } catch (e) {
    const ms = Math.round(performance.now() - start);
    console.error(`[cmd] ${command.name} failed`, { error: e, ms });
    throw e;
  }
}

export function wrapUnlisten(unlisten: () => unknown): () => void {
  const commands = {
    unlisten: async () => {
      await unlisten();
    },
  };
  return () => {
    invokeCommand(commands.unlisten, []).catch(() => {});
  };
}
