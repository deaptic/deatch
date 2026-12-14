import { expect, test } from "vite-plus/test";
import {
  modelInput,
  parseAnswer,
  TranslateRequestSchema,
} from "./translate.ts";

const parseRequest = (body: unknown) =>
  TranslateRequestSchema.safeParse(body).data ?? null;
test("keeps a trimmed message and a language code", () => {
  expect(parseRequest({ text: "  hola  ", target: "fi" })).toStrictEqual({
    text: "hola",
    target: "fi",
  });
  expect(parseRequest({ text: "hola", target: "en-GB" })?.target).toBe("en-GB");
});

test("rejects empty or long text and odd languages", () => {
  expect(parseRequest(null)).toBeNull();
  expect(parseRequest({ text: "   ", target: "fi" })).toBeNull();
  expect(parseRequest({ text: "a".repeat(501), target: "fi" })).toBeNull();
  expect(parseRequest({ text: "hola", target: "finnish" })).toBeNull();
  expect(parseRequest({ text: "hola", target: 3 })).toBeNull();
});

test("asks the model for the target language by name, with the message fenced", () => {
  const input = modelInput({ text: "hola", target: "fi" });
  expect(input.messages[0]?.content).toContain("into Finnish");
  expect(input.messages[1]?.content).toBe("<message>hola</message>");
});

const reply = (content: unknown) => ({
  choices: [{ message: { role: "assistant", content } }],
});

test("reads the language code from the first line and the translation after it", () => {
  expect(parseAnswer(reply("ES\nHello,\nhow are you? "))).toStrictEqual({
    from: "es",
    text: "Hello,\nhow are you?",
  });
});

test("rejects answers without a language code or text", () => {
  expect(parseAnswer(null)).toBeNull();
  expect(parseAnswer({ choices: [] })).toBeNull();
  expect(parseAnswer(reply(null))).toBeNull();
  expect(parseAnswer(reply("N/A - likely 'es'\nHello"))).toBeNull();
  expect(parseAnswer(reply("In twilight's hush\nthe moon"))).toBeNull();
  expect(parseAnswer(reply("es\n  "))).toBeNull();
});
