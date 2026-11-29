import Callout from "./Callout.tsx";
import Text from "./Text.tsx";

export default function ErrorBanner(props: { message: string }) {
  return (
    <div role="alert">
      <Callout tone="negative">
        <Text tone="primary">{props.message}</Text>
      </Callout>
    </div>
  );
}
