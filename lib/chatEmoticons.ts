const emoticons: Record<string, string> = {
  ":)": "🙂",
  ":-)": "🙂",
  ":(": "🙁",
  ":-(": "🙁",
  ";)": "😉",
  ";-)": "😉",
  ":d": "😄",
  ":-d": "😄",
  ":p": "😛",
  ":-p": "😛",
  ":o": "😮",
  ":-o": "😮",
  "<3": "❤️",
};

export function displayChatEmoticons(text: string): string {
  return text.replace(
    /https?:\/\/\S+|(?:[:;]-?[)(dpo]|<3)(?![\p{L}\p{N}])/giu,
    (match) => emoticons[match.toLowerCase()] ?? match,
  );
}
