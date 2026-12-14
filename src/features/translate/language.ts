export const isSameLanguage = (from: string, target: string) =>
  target.toLowerCase().split("-")[0] === from.toLowerCase();
