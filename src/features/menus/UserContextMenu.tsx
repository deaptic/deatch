import {
  AtSign,
  Ban,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Hash,
  Megaphone,
  MessageCircle,
  NotebookPen,
  Pencil,
  ShieldAlert,
  TriangleAlert,
  User,
  UserCheck,
  UserX,
} from "lucide-solid";
import { Show } from "solid-js";
import * as browser from "../../platform/browser.ts";
import * as clipboard from "../../kit/clipboard.ts";
import { t } from "../../shared/i18n/index.ts";
import { sendShoutout } from "../../platform/twitch/chat.ts";
import { setSuspiciousStatus } from "../../platform/twitch/moderation.ts";
import type { SuspiciousStatus } from "../../shared/types/index.ts";
import Menu from "../../kit/Menu.tsx";
import * as blocks from "../blocks/index.ts";
import * as inbox from "../inbox/index.ts";
import { showInbox } from "../navigation/index.ts";
import { user as currentUser } from "../users/index.ts";
import { note } from "../preferences/index.ts";
import { appendLocalNotice, noticeOnFailure } from "../feed/index.ts";
import MenuDivider from "../../kit/MenuDivider.tsx";
import MenuItem from "../../kit/MenuItem.tsx";
import SubMenu from "../../kit/SubMenu.tsx";
import CopyPayloadItem from "./CopyPayloadItem.tsx";
import type { CardEdit } from "../user-card/index.ts";

type UserContextTarget = {
  userId: string;
  userLogin: string;
  userDisplayName: string;
};

export type ModAction = "ban" | "warn";

type Props = UserContextTarget & {
  x: number;
  y: number;
  isMod: boolean;
  broadcasterId: string;
  developerMode: boolean;
  onClose: () => void;
  onModerate: (
    action: ModAction,
    target: { userId: string; userName: string },
  ) => void;
  onShowProfile: (
    x: number,
    y: number,
    userId: string,
    edit?: CardEdit,
  ) => void;
  onMention: (login: string) => void;
};

export default function UserContextMenu(props: Props) {
  const moderate = (action: ModAction) => () =>
    props.onModerate(action, {
      userId: props.userId,
      userName: props.userDisplayName,
    });

  const editCard = (edit: CardEdit) => () =>
    props.onShowProfile(props.x, props.y, props.userId, edit);

  const failed = (error: unknown) =>
    noticeOnFailure(props.broadcasterId)(error);

  const suspicious = (status: SuspiciousStatus) => () =>
    setSuspiciousStatus({
      broadcasterId: props.broadcasterId,
      userId: props.userId,
      status,
    }).catch(failed);

  return (
    <Menu x={props.x} y={props.y} onClose={props.onClose}>
      <MenuItem
        label={t("MENU_PROFILE_LABEL")}
        icon={<User />}
        onClick={() => props.onShowProfile(props.x, props.y, props.userId)}
      />
      <MenuItem
        label={t("MENU_MENTION_LABEL")}
        icon={<AtSign />}
        onClick={() => props.onMention(props.userLogin)}
      />
      <Show when={currentUser()?.id !== props.userId}>
        <MenuItem
          label={t("MENU_WHISPER_LABEL")}
          icon={<MessageCircle />}
          onClick={() => {
            inbox.openWhisper({
              id: props.userId,
              login: props.userLogin,
              displayName: props.userDisplayName,
            });
            showInbox();
          }}
        />
      </Show>
      <MenuItem
        label={t("MENU_OPEN_IN_BROWSER_LABEL")}
        icon={<ExternalLink />}
        onClick={() => browser.openChannel(props.userLogin)}
      />
      <MenuDivider />
      <MenuItem
        label={t("MENU_SET_NICKNAME_LABEL")}
        icon={<Pencil />}
        onClick={editCard("nickname")}
      />
      <MenuItem
        label={t("MENU_NOTE_LABEL", { has: String(!!note(props.userId)) })}
        icon={<NotebookPen />}
        onClick={editCard("note")}
      />
      <MenuDivider />
      <MenuItem
        label={t("MENU_COPY_LOGIN_LABEL")}
        icon={<Copy />}
        onClick={() => clipboard.copy(props.userLogin)}
      />
      <MenuItem
        label={t("MENU_COPY_USER_ID_LABEL")}
        icon={<Hash />}
        onClick={() => clipboard.copy(props.userId)}
      />
      <Show when={props.isMod}>
        <MenuDivider />
        <MenuItem
          label={t("MENU_SHOUTOUT_LABEL")}
          icon={<Megaphone />}
          onClick={() =>
            sendShoutout({
              fromBroadcasterId: props.broadcasterId,
              toBroadcasterId: props.userId,
            }).catch(failed)
          }
        />
        <SubMenu label={t("SUSPICIOUS_MENU_LABEL")} icon={<ShieldAlert />}>
          <MenuItem
            label={t("SUSPICIOUS_MONITOR_LABEL")}
            icon={<Eye />}
            onClick={suspicious("active_monitoring")}
          />
          <MenuItem
            label={t("SUSPICIOUS_RESTRICT_LABEL")}
            icon={<EyeOff />}
            tone="caution"
            onClick={suspicious("restricted")}
          />
          <MenuItem
            label={t("SUSPICIOUS_CLEAR_LABEL")}
            icon={<UserCheck />}
            onClick={suspicious("none")}
          />
        </SubMenu>
        <MenuItem
          label={t("MENU_WARN_LABEL")}
          icon={<TriangleAlert />}
          tone="caution"
          onClick={moderate("warn")}
        />
        <MenuItem
          label={t("MENU_BAN_TIMEOUT_LABEL")}
          tone="negative"
          icon={<Ban />}
          onClick={moderate("ban")}
        />
      </Show>
      <Show when={props.userId !== currentUser()?.id}>
        <MenuDivider />
        <MenuItem
          label={t("MENU_BLOCK_LABEL")}
          icon={<UserX />}
          tone="negative"
          onClick={() =>
            blocks
              .block({
                id: props.userId,
                login: props.userLogin,
                displayName: props.userDisplayName,
              })
              .then(
                () =>
                  appendLocalNotice(
                    props.broadcasterId,
                    t("FEED_USER_BLOCKED_LINE", {
                      name: props.userDisplayName,
                    }),
                  ),
                failed,
              )
          }
        />
      </Show>
      <CopyPayloadItem
        show={props.developerMode}
        data={{
          userId: props.userId,
          userLogin: props.userLogin,
          userDisplayName: props.userDisplayName,
        }}
      />
    </Menu>
  );
}
