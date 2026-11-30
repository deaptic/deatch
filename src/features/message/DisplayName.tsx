import { feedUserShowDisplayName, nickname } from "../preferences/index.ts";
import { knownChatterColor } from "../users/index.ts";
import { nameStyle } from "../cosmetics/index.ts";
import { nameColor } from "./nameColor.ts";
import Text from "../../kit/Text.tsx";
import { type UserActions, userLink, userLinkHover } from "./userLink.ts";

type Props = UserActions & {
  login: string;
  displayName: string;
  color?: string;
  userId?: string;
  truncate?: boolean;
  prefix?: string;
};

export default function DisplayName(props: Props) {
  const name = () =>
    feedUserShowDisplayName() === false ? props.login : props.displayName;
  const nicknamed = () => (props.userId ? nickname(props.userId) : undefined);

  const style = () => (props.userId ? nameStyle(props.userId) : undefined);

  const known = () =>
    props.color || (props.userId ? knownChatterColor(props.userId) : "");

  return (
    <span
      data-name
      class={`font-semibold text-(--name) ${userLinkHover(props)} ${
        props.truncate ? "truncate min-w-0" : ""
      } ${style()?.class ?? ""}`}
      style={{
        "--name": nameColor(known()),
        "--name-paint": style()?.paint?.background,
        "--name-paint-position": style()?.paint?.position,
        "--name-paint-size": style()?.paint?.size,
        "--name-paint-repeat": style()?.paint?.repeat,
        "--name-paint-shadow": style()?.paint?.shadow,
      }}
      data-tip={nicknamed() ? name() : undefined}
      {...userLink(
        () => ({
          id: props.userId,
          login: props.login,
          displayName: props.displayName,
        }),
        props,
      )}
    >
      {props.prefix}
      <Text italic={!!nicknamed()}>{nicknamed() ?? name()}</Text>
    </span>
  );
}
