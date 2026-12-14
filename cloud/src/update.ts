import { z } from "zod";

const PausedSchema = z.object({
  update: z.object({ paused: z.literal(true) }),
});

export function updatesPaused(stored: string): boolean {
  try {
    return PausedSchema.safeParse(JSON.parse(stored)).success;
  } catch {
    return false;
  }
}
