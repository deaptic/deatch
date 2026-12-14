import { expect, test } from "vite-plus/test";
import { discordMessage, FeedbackSchema } from "./feedback.ts";
import { MAX_MESSAGE } from "../../src/shared/feedback.ts";

const parseFeedback = (body: unknown) =>
  FeedbackSchema.safeParse(body).data ?? null;
const valid = {
  kind: "bug",
  message: "  The chat froze  ",
  appVersion: "0.5.1",
  os: "Windows 11 Pro",
  language: "fi",
};

test("keeps valid feedback, trimmed, with or without a sender", () => {
  expect(parseFeedback(valid)).toStrictEqual({
    ...valid,
    message: "The chat froze",
    page: null,
    sender: null,
  });
  expect(
    parseFeedback({ ...valid, sender: { id: "123", login: "viewer1" } })
      ?.sender,
  ).toStrictEqual({ id: "123", login: "viewer1" });
});

test("rejects unknown kinds, empty or long text and odd senders", () => {
  expect(parseFeedback(null)).toBeNull();
  expect(parseFeedback({ ...valid, kind: "rant" })).toBeNull();
  expect(parseFeedback({ ...valid, message: "   " })).toBeNull();
  expect(
    parseFeedback({ ...valid, message: "a".repeat(MAX_MESSAGE + 1) }),
  ).toBeNull();
  expect(
    parseFeedback({ ...valid, sender: { id: "12a", login: "viewer1" } }),
  ).toBeNull();
  expect(
    parseFeedback({ ...valid, sender: { id: "1", login: "a](evil)" } }),
  ).toBeNull();
});

test("the post is the message with a details list, and never pings", () => {
  const plain = discordMessage(parseFeedback(valid)!);
  expect(plain.allowed_mentions).toStrictEqual({ parse: [] });
  expect(plain.content).toBe(
    [
      "The chat froze",
      "",
      "**Details**",
      "- App: Deatch 0.5.1",
      "- Windows: Windows 11 Pro",
      "- Language: fi",
    ].join("\n"),
  );
  const named = discordMessage(
    parseFeedback({ ...valid, sender: { id: "123", login: "viewer1" } })!,
  );
  expect(named.content).toContain(
    "- Twitch: [viewer1](<https://twitch.tv/viewer1>) · `123`",
  );
});

test("the longest message with every detail at its longest fits one post", () => {
  const longest = parseFeedback({
    kind: "feature",
    message: "a".repeat(MAX_MESSAGE),
    appVersion: "1".repeat(32),
    os: "w".repeat(100),
    language: "l".repeat(16),
    page: "p".repeat(40),
    sender: { id: "1".repeat(20), login: "a".repeat(25) },
  })!;
  expect(longest.page).toBe("p".repeat(40));
  expect(discordMessage(longest).content.length).toBeLessThanOrEqual(2000);
});

test("a tagged post is titled by its message, cut to Discord's limit", () => {
  const long = parseFeedback({ ...valid, message: "word ".repeat(40) })!;
  const post = discordMessage(long, { bug: "111" });
  expect(post.thread_name.length).toBe(100);
  expect(post.thread_name.startsWith("word word")).toBe(true);
  expect(post.thread_name.endsWith("…")).toBe(true);
  expect(post.applied_tags).toStrictEqual(["111"]);
  expect(
    discordMessage(parseFeedback(valid)!, { bug: "111" }).thread_name,
  ).toBe("The chat froze");
});

test("without a tag the title names the type instead", () => {
  expect(discordMessage(parseFeedback(valid)!).thread_name).toBe(
    "Bug: The chat froze",
  );
  const lines = parseFeedback({
    ...valid,
    message: "Streams lag\n\nsometimes",
  })!;
  expect(discordMessage(lines).thread_name).toBe("Bug: Streams lag sometimes");
  expect(discordMessage(parseFeedback(valid)!).applied_tags).toStrictEqual([]);
});

test("the page the user was on is listed when it looks like a page", () => {
  const onWidgets = parseFeedback({ ...valid, page: "settings/widgets" })!;
  expect(discordMessage(onWidgets).content).toContain(
    "- Page: settings/widgets",
  );
  expect(
    parseFeedback({ ...valid, page: "[click](https://evil)" })?.page,
  ).toBeNull();
});
