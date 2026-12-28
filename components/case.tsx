import { systems } from "@/lib/architecture";
import { proofUrl, repoUrl, type Project } from "@/lib/content";
import { CaseScreen } from "./case-screen";
import { CodeLayer } from "./code-layer";

/** One project on one card: what it is for on the left, its screen on the right, and the whole story in a sheet. */
export function Case({ project, i }: { project: Project; i: number }) {
  const { id, name, summary, role, stack, notes, sample, spots, live } = project;
  const [problem, ...rest] = notes;
  const order = { "--i": i } as React.CSSProperties;
  return (
    <>
      {/* The card itself stays pinned while the next one slides over it, so links need a place that does not move. */}
      <div id={id} className="case-anchor" style={order} />
      <article className="case" style={order} aria-labelledby={`${id}-title`}>
        <div className="case-text">
          <h3 id={`${id}-title`} className="display">
            {name}
          </h3>
          <p className="case-summary">{summary}</p>
          <p className="text-steel">{problem.text}</p>
          <ul className="case-stack" aria-label="Built with">
            {stack.map((skill) => (
              <li key={skill} className="chip">
                {skill}
              </li>
            ))}
          </ul>
          <p className="case-links">
            {live ? (
              <a href={live} className="button bg-snow text-page hover:bg-silver">
                Open {name}
              </a>
            ) : (
              <a href={repoUrl(project)} className="button bg-snow text-page hover:bg-silver" aria-label={`${name} code on GitHub`}>
                Code on GitHub
              </a>
            )}
            <button type="button" popoverTarget={`${id}-story`} className="button border border-edge hover:border-snow" aria-label={`The story of ${name}`}>
              The story
            </button>
            {live && (
              <a href={repoUrl(project)} className="link" aria-label={`${name} code on GitHub`}>
                Code on GitHub
              </a>
            )}
            {systems.some((system) => system.id === id) && (
              <a href={`/architecture#${id}`} className="link" aria-label={`Architecture of ${name}`}>
                Architecture
              </a>
            )}
          </p>
        </div>

        <CaseScreen
          name={name}
          src={`/work/${id}`}
          alt={project.alt}
          stops={spots.map(({ x, y, title, text, file, lines }) => ({ x, y, title, text, file, href: proofUrl(project, file, lines) }))}
        >
          <CodeLayer project={id} />
        </CaseScreen>
      </article>

      <div id={`${id}-story`} popover="auto" className="story" role="dialog" aria-labelledby={`${id}-story-title`}>
        <button type="button" popoverTarget={`${id}-story`} popoverTargetAction="hide" className="head-link cursor-pointer">
          Close
        </button>
        <h3 id={`${id}-story-title`} className="display">
          {name}
        </h3>
        {role && <p className="text-steel">{role}</p>}
        <dl>
          {[problem, ...rest, ...(sample ? [{ label: "About the screen", text: sample }] : [])].map(({ label, text }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{text}</dd>
            </div>
          ))}
          <div>
            <dt>Read the code</dt>
            <dd>
              <ul>
                {spots.map(({ title, file, lines }) => (
                  <li key={title}>
                    {title}
                    <a href={proofUrl(project, file, lines)} className="file">
                      {file.split("/").at(-1)}
                    </a>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>
      </div>
    </>
  );
}
