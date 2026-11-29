import { type JSX, Show } from "solid-js";
import Card from "./Card.tsx";
import Button from "./Button.tsx";
import Text from "./Text.tsx";

type Action = { label: string; onClick: () => void };

type Props = {
  title: string;
  description: string;
  action: Action;
  dismiss: Action;
  aside?: JSX.Element;
};

export default function PromoCard(props: Props) {
  return (
    <Card tone="feature">
      <div class="flex flex-wrap items-center gap-x-8 gap-y-5 p-6">
        <div class="flex-1 min-w-64 flex flex-col gap-4">
          <div class="flex flex-col gap-1.5">
            <Text size="lg" bold tone="inverse">
              {props.title}
            </Text>
            <Text size="md" tone="inverse">
              {props.description}
            </Text>
          </div>
          <div class="flex flex-wrap gap-2">
            <Button variant="inverse" onClick={() => props.action.onClick()}>
              {props.action.label}
            </Button>
            <Button variant="media" onClick={() => props.dismiss.onClick()}>
              {props.dismiss.label}
            </Button>
          </div>
        </div>
        <Show when={props.aside}>
          <div aria-hidden="true" class="flex">
            {props.aside}
          </div>
        </Show>
      </div>
    </Card>
  );
}
