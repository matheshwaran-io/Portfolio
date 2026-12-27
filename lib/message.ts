export const topics = ["a job", "an internship", "a project", "something else"] as const;
export type Topic = (typeof topics)[number];

/** Turns the form into an email. Every field may be empty, and the sentence still has to read well. */
export function message(name: string, company: string, topic: Topic) {
  const who = name.trim();
  const from = company.trim();
  const intro = who && from ? `I'm ${who} from ${from}. ` : who ? `I'm ${who}. ` : from ? `I'm writing from ${from}. ` : "";
  const about = topic === "something else" ? "I'd like to get in touch." : `I'd like to talk to you about ${topic}.`;
  const subject = topic === "something else" ? "Hello" : topic.replace(/^an? (.)/, (_, first: string) => first.toUpperCase());
  return { subject: from ? `${subject} at ${from}` : subject, body: `Hi Matheshwaran,\n\n${intro}${about}\n\n` };
}

export const mailto = (to: string, { subject, body }: { subject: string; body: string }) =>
  `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, "\r\n"))}`;
