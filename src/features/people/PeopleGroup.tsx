import type { JSX } from "solid-js";
import Text from "../../kit/Text.tsx";

export default function PeopleGroup(props: {
  title: string;
  children: JSX.Element;
}) {
  return (
    <section>
      <div class="px-2 pt-3 pb-1">
        <Text as="h3" size="sm" tone="faint">
          {props.title}
        </Text>
      </div>
      {props.children}
    </section>
  );
}
