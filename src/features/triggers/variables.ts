import { type VariableSpec, parse, problems } from "./template.ts";
import type { UserRef } from "../../shared/types/index.ts";
import type { MessageKey } from "../../shared/i18n/index.ts";

export type TriggerContext = {
  broadcasterId: string;
  channelName: string;
  sender: UserRef;
  args: string;
  count: number;
};

type VariableResolve = (
  ctx: TriggerContext,
  arg: string | null,
) => Promise<string>;

export type Resolve = (name: string, arg: string | null) => Promise<string>;

export type TriggerVariable = VariableSpec & {
  argHint?: string;
  description: MessageKey;
  resolve: VariableResolve;
};

const RANGE = /^(-?\d+)-(-?\d+)$/;
const POSITION = /^[1-9]\d*$/;

const words = (args: string) => args.split(/\s+/).filter(Boolean);

export function typedTarget(args: string): string | null {
  return words(args)[0]?.replace(/^@/, "") || null;
}

function range(arg: string): [number, number] | null {
  const match = RANGE.exec(arg);
  if (!match) return null;
  const min = Number(match[1]);
  const max = Number(match[2]);
  return min <= max ? [min, max] : null;
}

function randomIn(arg: string | null): string {
  const [min, max] = range(arg ?? "") ?? [0, 0];
  return String(min + Math.floor(Math.random() * (max - min + 1)));
}

const sync =
  (fn: (ctx: TriggerContext, arg: string | null) => string): VariableResolve =>
  (ctx, arg) =>
    Promise.resolve(fn(ctx, arg));

export const VARIABLES: readonly TriggerVariable[] = [
  {
    name: "user",
    arg: "none",
    description: "SETTINGS_TRIGGERS_VARIABLE_USER_DESCRIPTION",
    resolve: sync((ctx) => ctx.sender.displayName),
  },
  {
    name: "target",
    arg: "none",
    description: "SETTINGS_TRIGGERS_VARIABLE_TARGET_DESCRIPTION",
    resolve: sync((ctx) => typedTarget(ctx.args) ?? ctx.sender.displayName),
  },
  {
    name: "args",
    arg: "optional",
    argHint: "1",
    validArg: (arg) => POSITION.test(arg),
    description: "SETTINGS_TRIGGERS_VARIABLE_ARGS_DESCRIPTION",
    resolve: sync((ctx, arg) =>
      arg === null ? ctx.args : (words(ctx.args)[Number(arg) - 1] ?? ""),
    ),
  },
  {
    name: "channel",
    arg: "none",
    description: "SETTINGS_TRIGGERS_VARIABLE_CHANNEL_DESCRIPTION",
    resolve: sync((ctx) => ctx.channelName),
  },
  {
    name: "count",
    arg: "none",
    description: "SETTINGS_TRIGGERS_VARIABLE_COUNT_DESCRIPTION",
    resolve: sync((ctx) => String(ctx.count)),
  },
  {
    name: "random",
    arg: "required",
    argHint: "1-100",
    validArg: (arg) => range(arg) !== null,
    description: "SETTINGS_TRIGGERS_VARIABLE_RANDOM_DESCRIPTION",
    resolve: sync((_ctx, arg) => randomIn(arg)),
  },
];

export function resolverFor(ctx: TriggerContext): Resolve {
  const values = new Map<string, Promise<string>>();
  return (name, arg) => {
    const key = `${name}:${arg ?? ""}`;
    const known = values.get(key);
    if (known) return known;
    const variable = VARIABLES.find((m) => m.name === name);
    const value = variable ? variable.resolve(ctx, arg) : Promise.resolve("");
    values.set(key, value);
    return value;
  };
}

export function variableSyntax(variable: TriggerVariable): string {
  return variable.argHint
    ? `{${variable.name}:${variable.argHint}}`
    : `{${variable.name}}`;
}

export function templateProblems(template: string) {
  return problems(parse(template), VARIABLES);
}
