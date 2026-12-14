import Text from "../../kit/Text.tsx";
import Timestamp from "../../kit/Timestamp.tsx";

export default function RowTime(props: { at: string | number }) {
  return (
    <Text size="sm" tone="faint">
      <Timestamp ts={props.at} format="r" />
    </Text>
  );
}
