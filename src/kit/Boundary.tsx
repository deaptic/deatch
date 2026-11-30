import {
  createContext,
  ErrorBoundary,
  type JSX,
  Show,
  useContext,
} from "solid-js";
import Button from "./Button.tsx";
import { t } from "../shared/i18n/index.ts";

const messageOf = (err: unknown) =>
  err instanceof Error ? err.message : String(err);

export const ReportError = createContext<(error: string) => void>();

type Props = {
  label?: string;
  silent?: boolean;
  children: JSX.Element;
};

export default function Boundary(props: Props) {
  const report = useContext(ReportError);
  return (
    <ErrorBoundary
      fallback={(err, reset) => {
        console.error("view crashed", err);
        if (props.silent) return null;
        return (
          <div class="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
            <p class="text-base font-semibold text-ink">
              {props.label ?? t("UI_BOUNDARY_ERROR")}
            </p>
            <p class="text-sm text-ink-soft max-w-90 break-words">
              {messageOf(err)}
            </p>
            <div class="mt-2 flex gap-2">
              <Button variant="neutral" size="sm" onClick={reset}>
                {t("UI_BOUNDARY_RETRY_LABEL")}
              </Button>
              <Show when={report}>
                {(send) => (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => send()(messageOf(err))}
                  >
                    {t("UI_BOUNDARY_REPORT_LABEL")}
                  </Button>
                )}
              </Show>
            </div>
          </div>
        );
      }}
    >
      {props.children}
    </ErrorBoundary>
  );
}
