function textBlock(text: string): { type: "text"; text: string } {
  return { type: "text", text };
}

export function success(content: string): { content: { type: "text"; text: string }[] } {
  return { content: [textBlock(content)] };
}

export function error(message: string): {
  content: { type: "text"; text: string }[];
  isError: boolean;
} {
  return { content: [textBlock(message)], isError: true };
}
