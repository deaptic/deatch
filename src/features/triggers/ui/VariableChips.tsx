import { For } from "solid-js";
import Chip from "../../../kit/Chip.tsx";
import {
  VARIABLES,
  variableSyntax,
  type TriggerVariable,
} from "../variables.ts";
import { t } from "../../../shared/i18n/index.ts";

export default function VariableChips(props: {
  onPick: (variable: TriggerVariable) => void;
}) {
  return (
    <div class="flex flex-wrap gap-1.5">
      <For each={VARIABLES}>
        {(variable) => (
          <Chip
            label={variableSyntax(variable)}
            title={t(variable.description)}
            onClick={() => props.onPick(variable)}
          />
        )}
      </For>
    </div>
  );
}
