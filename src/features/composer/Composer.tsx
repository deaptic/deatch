import { Smile, X } from "lucide-solid";
import { t, tRich } from "../../shared/i18n/index.ts";
import {
  createEffect,
  createSignal,
  lazy,
  on,
  onCleanup,
  onMount,
  Show,
  Suspense,
} from "solid-js";
import * as shortcuts from "../../shared/keyboard/shortcuts.ts";
import { POPOVER_TOGGLE } from "../../shared/solid/dismissOnOutside.ts";
import { fieldFrom } from "../../shared/solid/createListbox.ts";
import { chat } from "../chat/index.ts";
import { type Command, CommandComposer } from "../commands/index.ts";
import type { FeedMessage as Message } from "../feed/index.ts";
import { noticeOnFailure } from "../feed/index.ts";
import * as emotes from "../emotes/index.ts";
import { pushSentMessage, sentMessages } from "./sentMessages.ts";
import { clearDraft, getDraft, setDraft } from "./drafts.ts";
import {
  closeOverlay,
  isOverlayOpen,
  toggleOverlay,
} from "../navigation/index.ts";
import InputField, { type ComposerFieldApi } from "./ui/InputField.tsx";
import CharCounter from "./ui/CharCounter.tsx";
import IconButton from "../../kit/IconButton.tsx";
import InputCaption from "../../kit/InputCaption.tsx";
const EmotePicker = lazy(emotes.loadEmotePicker);
import ChatAutocomplete, {
  type ChatAutocompleteHandle,
} from "./autocomplete/ChatAutocomplete.tsx";
import { createInputHistory } from "./createInputHistory.ts";
import { createUsernameTabComplete } from "./createUsernameTabComplete.ts";
import Actions from "./Actions.tsx";
import { ChannelPoints } from "../link/index.ts";
import InputGroupSlot from "../../kit/InputGroupSlot.tsx";
import Transition from "../../kit/Transition.tsx";
import { MAX_MESSAGE_LENGTH } from "../../shared/twitch.ts";
import Text from "../../kit/Text.tsx";
import { usage } from "../usage/index.ts";

const SEND_ACTION = "chat::send";

export type ReplyTo = { messageId: string; name: string; text: string };

export type ComposerApi = {
  focus: () => void;
  insert: (text: string) => void;
  replace: (text: string) => void;
};

type Props = {
  broadcasterId: string;
  broadcasterName: string;
  replyTo: () => ReplyTo | null;
  onClearReply: () => void;
  getMentions: () => Message[];
  onReplyMention: (msg: Message) => void;
  openUserCard: (userId: string) => void;
  ref?: (api: ComposerApi) => void;
};

export default function Composer(props: Props) {
  const [input, setInput] = createSignal(getDraft(props.broadcasterId));
  onCleanup(() => setDraft(props.broadcasterId, input()));
  const [sending, setSending] = createSignal(false);
  const [commandMode, setCommandMode] = createSignal<Command | null>(null);
  const [autocomplete, setAutocomplete] =
    createSignal<ChatAutocompleteHandle | null>(null);
  const suggestionsField = fieldFrom(() => autocomplete()?.field);
  const [mentionIdx, setMentionIdx] = createSignal(0);
  let textAreaApi: ComposerFieldApi | undefined;

  const focus = () => textAreaApi?.focus();
  const getCursor = () =>
    textAreaApi?.textareaEl()?.selectionStart ?? input().length;
  const setCursor = (pos: number) =>
    textAreaApi?.textareaEl()?.setSelectionRange(pos, pos);
  const setFocused = (b: boolean) => shortcuts.setContext("chat:focused", b);

  const history = createInputHistory({
    history: () => sentMessages(props.broadcasterId) ?? [],
    value: input,
    setValue: setInput,
    setCursor,
  });

  const tabComplete = createUsernameTabComplete({
    value: input,
    setValue: setInput,
    getCursor,
    setCursor,
    broadcasterId: () => props.broadcasterId,
  });

  const outgoing = () =>
    input()
      .replace(/\s*\n\s*/g, " ")
      .trim();
  const tooLong = () => outgoing().length > MAX_MESSAGE_LENGTH;

  async function sendMessage() {
    const text = outgoing();
    if (!text || tooLong() || sending()) return;
    const typed = input();
    const reply = props.replyTo();
    setSending(true);
    setInput("");
    history.reset();
    setMentionIdx(0);
    try {
      const outcome = await chat.send({
        broadcasterId: props.broadcasterId,
        message: text,
        replyParentMessageId: reply?.messageId ?? null,
      });
      if (outcome === "failed") {
        if (input() === "") {
          setInput(typed);
          setDraft(props.broadcasterId, typed);
        }
        return;
      }
      if (outcome === "sent") {
        emotes.recordSent(text);
        usage.mark("chat.messages_sent");
      }
      pushSentMessage(props.broadcasterId, text);
      if (getDraft(props.broadcasterId) === typed)
        clearDraft(props.broadcasterId);
      if (props.replyTo() === reply) props.onClearReply();
    } finally {
      setSending(false);
    }
  }

  async function runCommand(values: Record<string, unknown>) {
    const cmd = commandMode();
    if (!cmd) return;
    setCommandMode(null);
    setInput("");
    await cmd
      .execute(values, {
        broadcasterId: props.broadcasterId,
        openUserCard: props.openUserCard,
      })
      .catch(noticeOnFailure(props.broadcasterId));
    queueMicrotask(focus);
  }

  function cancelCommand() {
    setCommandMode(null);
    setInput("");
    queueMicrotask(focus);
  }

  function onInputChange(value: string) {
    tabComplete.reset();
    history.reset();
    setMentionIdx(0);
    setInput(value);
    autocomplete()?.update(value, getCursor());
  }

  function onKeyDown(e: KeyboardEvent) {
    autocomplete()?.handleKey(e);
  }

  function onEmoteSelect(value: string, opts?: { keepOpen?: boolean }) {
    textAreaApi?.insert(value);
    if (!opts?.keepOpen) closeOverlay();
  }

  function hasNewlineBeforeCursor() {
    const el = textAreaApi?.textareaEl();
    return input()
      .slice(0, el?.selectionStart ?? 0)
      .includes("\n");
  }

  function hasNewlineAfterCursor() {
    const el = textAreaApi?.textareaEl();
    return input()
      .slice(el?.selectionEnd ?? 0)
      .includes("\n");
  }

  function bindShortcuts() {
    const WHEN = "chat:focused && !chat:popupOpen";
    return [
      shortcuts.register(
        SEND_ACTION,
        () => {
          void sendMessage();
        },
        WHEN,
      ),
      shortcuts.register(
        "chat::tabComplete",
        () => {
          if (input().trim() === "") {
            const mentions = props.getMentions();
            const idx = Math.min(mentionIdx(), mentions.length - 1);
            const mention = mentions[idx];
            if (!mention) return;
            props.onReplyMention(mention);
            setMentionIdx(idx + 1);
            return;
          }
          tabComplete.complete();
        },
        WHEN,
      ),
      shortcuts.register(
        "chat::recallPrev",
        () => {
          if (hasNewlineBeforeCursor()) return shortcuts.PASS;
          return shortcuts.passUnless(history.step(1));
        },
        WHEN,
      ),
      shortcuts.register(
        "chat::recallNext",
        () => {
          if (hasNewlineAfterCursor()) return shortcuts.PASS;
          return shortcuts.passUnless(history.step(-1));
        },
        WHEN,
      ),
      shortcuts.registerLocal(
        "escape",
        () => {
          props.onClearReply();
        },
        "chat:replyActive",
      ),
    ];
  }

  createEffect(() => {
    shortcuts.setContext(
      "chat:popupOpen",
      (autocomplete()?.isActive() ?? false) || commandMode() !== null,
    );
  });

  createEffect(
    on(
      () => props.replyTo(),
      (reply) => {
        if (reply === null) setMentionIdx(0);
      },
      { defer: true },
    ),
  );

  createEffect(() => {
    shortcuts.setContext("chat:replyActive", props.replyTo() !== null);
    onCleanup(() => shortcuts.setContext("chat:replyActive", false));
  });

  onMount(() => {
    void emotes.ensureUserLoaded();
  });

  onMount(() => {
    const unbind = bindShortcuts();
    onCleanup(() => {
      for (const u of unbind) u();
    });
  });

  return (
    <div class="p-2">
      <Transition when={props.replyTo()}>
        {(reply) => (
          <InputCaption>
            <span class="shrink-0">
              {tRich("COMPOSER_REPLYING_TO_LABEL", {
                user: reply().name,
                name: (chunks) => (
                  <Text bold tone="primary">
                    {chunks}
                  </Text>
                ),
              })}
            </span>
            <span class="flex-1 min-w-0 truncate">{reply().text}</span>
            <IconButton
              label={t("COMPOSER_CANCEL_REPLY_LABEL")}
              tip={false}
              size="sm"
              onClick={props.onClearReply}
            >
              <X class="size-4" />
            </IconButton>
          </InputCaption>
        )}
      </Transition>
      <Show
        when={commandMode()}
        fallback={
          <InputField
            {...suggestionsField}
            value={input()}
            onInput={onInputChange}
            onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder={t("COMPOSER_MESSAGE_PLACEHOLDER", {
              channel: props.broadcasterName,
            })}
            ref={(api) => {
              textAreaApi = api;
              props.ref?.({
                focus,
                insert: (text) => api.insert(text),
                replace: (text) => {
                  onInputChange(text);
                  queueMicrotask(() => {
                    focus();
                    setCursor(text.length);
                  });
                },
              });
            }}
            leading={
              <InputGroupSlot>
                <Actions
                  broadcasterId={props.broadcasterId}
                  anchorEl={() => textAreaApi?.anchorEl()}
                />
              </InputGroupSlot>
            }
            addons={
              <InputGroupSlot>
                <CharCounter value={input} max={MAX_MESSAGE_LENGTH} />
                <ChannelPoints
                  broadcasterId={props.broadcasterId}
                  anchorEl={() => textAreaApi?.anchorEl()}
                />
                <IconButton
                  label={t("COMPOSER_EMOTE_PICKER_LABEL")}
                  pressed={isOverlayOpen("emotePicker")}
                  {...{ [POPOVER_TOGGLE]: "" }}
                  onClick={() => toggleOverlay("emotePicker")}
                >
                  <Smile class="size-5" />
                </IconButton>
              </InputGroupSlot>
            }
          >
            <ChatAutocomplete
              channel={{
                broadcasterId: props.broadcasterId,
                onCommandSelected: setCommandMode,
              }}
              getValue={input}
              getCursor={getCursor}
              setValue={setInput}
              focus={focus}
              ref={setAutocomplete}
            />
            <Show when={isOverlayOpen("emotePicker")}>
              <Suspense>
                <EmotePicker
                  onSelect={onEmoteSelect}
                  onClose={closeOverlay}
                  anchorEl={textAreaApi?.anchorEl()}
                />
              </Suspense>
            </Show>
          </InputField>
        }
      >
        {(cmd) => (
          <CommandComposer
            command={cmd()}
            ctx={{
              broadcasterId: props.broadcasterId,
              openUserCard: props.openUserCard,
            }}
            onSubmit={runCommand}
            onCancel={cancelCommand}
          />
        )}
      </Show>
    </div>
  );
}
