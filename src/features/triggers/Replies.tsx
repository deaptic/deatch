import { Index, Show } from "solid-js";
import { Plus } from "lucide-solid";
import Button from "../../kit/Button.tsx";
import ReplyEditor from "./ReplyEditor.tsx";
import VariableChips from "./ui/VariableChips.tsx";
import ResponseField, {
  type Insert,
  type Targeting,
} from "./ui/ResponseField.tsx";
import { BLANK_CONDITION } from "./conditionGroups.ts";
import { moved } from "../../shared/moved.ts";
import { removedAt, replacedAt } from "./listEdit.ts";
import type { ConditionalReply } from "../preferences/index.ts";
import { t } from "../../shared/i18n/index.ts";
import Text from "../../kit/Text.tsx";

const BLANK_REPLY: ConditionalReply = { when: [[BLANK_CONDITION]], text: "" };

type Props = {
  replies: ConditionalReply[];
  otherwise: string;
  onRepliesChange: (replies: ConditionalReply[]) => void;
  onOtherwiseChange: (text: string) => void;
};

export default function Replies(props: Props) {
  let focused: Insert | undefined;
  let otherwiseInsert: Insert | undefined;
  const targeting: Targeting = {
    onActivate: (insert) => (focused = insert),
    onRelease: (insert) => {
      if (focused === insert) focused = undefined;
    },
  };
  const hasReplies = () => props.replies.length > 0;

  return (
    <div class="flex flex-col gap-3">
      <Index each={props.replies}>
        {(reply, index) => (
          <ReplyEditor
            reply={reply()}
            number={index + 1}
            first={index === 0}
            last={index === props.replies.length - 1}
            onChange={(next) =>
              props.onRepliesChange(replacedAt(props.replies, index, next))
            }
            onMove={(step) =>
              props.onRepliesChange(moved(props.replies, index, index + step))
            }
            onRemove={() =>
              props.onRepliesChange(removedAt(props.replies, index))
            }
            {...targeting}
          />
        )}
      </Index>
      <div
        class={`flex flex-col gap-2 ${hasReplies() ? "pl-3 border-l-2 border-line" : ""}`}
      >
        <Show when={hasReplies()}>
          <Text
            size="sm"
            bold
            tone="soft"
            class="h-control-sm flex items-center"
          >
            {t("SETTINGS_TRIGGERS_OTHERWISE_LABEL")}
          </Text>
        </Show>
        <ResponseField
          value={props.otherwise}
          placeholder={
            hasReplies()
              ? t("SETTINGS_TRIGGERS_OTHERWISE_PLACEHOLDER")
              : t("SETTINGS_TRIGGERS_REPLY_PLACEHOLDER")
          }
          onChange={props.onOtherwiseChange}
          onActivate={(insert) => {
            otherwiseInsert = insert;
            focused = insert;
          }}
          onRelease={targeting.onRelease}
        />
      </div>
      <VariableChips
        onPick={(variable) => (focused ?? otherwiseInsert)?.(variable)}
      />
      <div>
        <Button
          variant="ghost"
          size="sm"
          icon={<Plus class="size-4" />}
          onClick={() => props.onRepliesChange([...props.replies, BLANK_REPLY])}
        >
          {t("SETTINGS_TRIGGERS_ADD_REPLY_LABEL")}
        </Button>
      </div>
    </div>
  );
}
