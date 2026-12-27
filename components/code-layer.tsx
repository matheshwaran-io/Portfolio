import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ProjectId } from "@/lib/content";

const KEYWORD =
  /\b(import|from|export|const|let|return|if|else|for|of|async|await|function|new|throw|try|catch|class|extends|implements|constructor|super|private|readonly|null|true|false|undefined)\b|\b([\w$]+)(?=\()/g;

function Line({ text }: { text: string }) {
  if (/^\s*(\/\/|\/\*|\*|…)/.test(text)) return <i>{text}</i>;
  const parts: React.ReactNode[] = [];
  let from = 0;
  for (const m of text.matchAll(KEYWORD)) {
    parts.push(text.slice(from, m.index), m[1] ? <em key={m.index}>{m[1]}</em> : <b key={m.index}>{m[2]}</b>);
    from = m.index + m[0].length;
  }
  return [...parts, text.slice(from)];
}

/** Line height, and the height of a screen, as shares of its width. The styles use the same numbers. */
const LINE = 0.0173;
const SCREEN = 0.625;

/**
 * The source files behind a screen, in three columns. Every line comes from the project's repository;
 * only line breaks were changed, and … marks what was left out.
 * In content/code, `=== 0.42` starts a column whose marked lines (between `>>`) sit at that height of the screen.
 */
export function CodeLayer({ project }: { project: ProjectId }) {
  const columns = readFileSync(join(process.cwd(), "content/code", `${project}.txt`), "utf8")
    .split(/^=== /m)
    .slice(1)
    .map((column) => {
      const [height, ...rows] = column.trimEnd().split("\n");
      const lines: { text: string; key: boolean }[] = [];
      let key = false;
      for (const text of rows) {
        if (text === ">>") key = !key;
        else lines.push({ text, key });
      }
      const middle = (lines.findIndex((l) => l.key) + lines.findLastIndex((l) => l.key) + 1) / 2;
      return { lines, top: Number(height) * SCREEN - middle * LINE };
    });

  return columns.map(({ lines, top }, i) => (
    <pre key={i} style={{ "--top": top.toFixed(4) } as React.CSSProperties}>
      {lines.map(({ text, key }, n) => (
        <span key={n} data-key={key || undefined}>
          <Line text={text} />
          {"\n"}
        </span>
      ))}
    </pre>
  ));
}
