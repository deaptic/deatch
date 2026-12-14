import { z } from "zod";

export const PAGE = /^[a-z0-9/-]{1,40}$/;

export const text = (max: number) => z.string().trim().min(1).max(max);

export const optional = (pattern: RegExp) =>
  z.string().regex(pattern).nullable().catch(null);
