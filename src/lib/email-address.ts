import { z } from "zod";

const emailSchema = z.email();

export function isValidEmailFrom(value: string): boolean {
  const sender = value.trim();
  if (!sender || /[\r\n]/.test(sender)) return false;

  const displayMailbox = sender.match(/^(?:"[^"\r\n]*"|[^<>\r\n]*)\s*<([^<>\s]+)>$/);
  const mailbox = displayMailbox?.[1] ?? sender;
  return emailSchema.safeParse(mailbox).success;
}
