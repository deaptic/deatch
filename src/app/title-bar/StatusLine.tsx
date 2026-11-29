import * as status from "../../kit/status.ts";
import Text from "../../kit/Text.tsx";

export default function StatusLine() {
  return (
    <span
      role="status"
      class={`min-w-0 pr-2 pointer-events-none transition-opacity duration-settle ${
        status.visible() ? "" : "opacity-0"
      }`}
    >
      <Text size="xs" tone="faint" truncate>
        {status.text()}
      </Text>
    </span>
  );
}
