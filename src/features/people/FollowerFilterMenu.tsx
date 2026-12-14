import { For } from "solid-js";
import { type MessageKey, t } from "../../shared/i18n/index.ts";
import type { FollowerFilter } from "../../shared/types/index.ts";
import MenuItem from "../../kit/MenuItem.tsx";
import PopoverButton from "../../kit/PopoverButton.tsx";

const LABELS: Record<FollowerFilter, MessageKey> = {
  following: "PEOPLE_FILTER_FOLLOWING_LABEL",
  unfollowed: "PEOPLE_FILTER_UNFOLLOWED_LABEL",
  everyone: "PEOPLE_FILTER_EVERYONE_LABEL",
};

const FILTERS: FollowerFilter[] = ["following", "unfollowed", "everyone"];

type Props = {
  value: FollowerFilter;
  onChange: (value: FollowerFilter) => void;
};

export default function FollowerFilterMenu(props: Props) {
  return (
    <PopoverButton
      variant="menu"
      align="end"
      fit
      tip={false}
      label={t("PEOPLE_FILTER_LABEL")}
      value={t(LABELS[props.value])}
    >
      {(close) => (
        <For each={FILTERS}>
          {(filter) => (
            <MenuItem
              label={t(LABELS[filter])}
              active={filter === props.value}
              onClick={() => {
                props.onChange(filter);
                close();
              }}
            />
          )}
        </For>
      )}
    </PopoverButton>
  );
}
