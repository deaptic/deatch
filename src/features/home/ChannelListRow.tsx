import type { JSX } from "solid-js";
import ListRow from "../../kit/ListRow.tsx";
import { createChannelLink } from "../menus/index.ts";
import type { User } from "../../shared/types/index.ts";

export default function ChannelListRow(props: {
  channel: User;
  onSelect: (channel: User) => void;
  children: JSX.Element;
}) {
  const open = () => props.onSelect(props.channel);
  const link = createChannelLink(() => props.channel, open);
  return (
    <>
      <ListRow
        onClick={open}
        onContextMenu={link.handlers.onContextMenu}
        onAuxClick={link.handlers.onAuxClick}
        onMouseDown={link.handlers.onMouseDown}
      >
        {props.children}
      </ListRow>
      {link.menu()}
    </>
  );
}
