import { EXTERNAL_PROVIDERS } from "../../../shared/externalProviders.ts";
import { fromKeys } from "../../../shared/fromKeys.ts";
import { bool, object, type Value } from "./fields.ts";

export const PROVIDERS = object(
  fromKeys(EXTERNAL_PROVIDERS, () => object({ emotes: bool(true) })),
);

export type ProvidersPreferences = Value<typeof PROVIDERS>;
