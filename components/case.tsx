import { proofUrl, repoUrl, type Project } from "@/lib/content";
import { CaseScreen } from "./case-screen";
import { CodeLayer } from "./code-layer";

export function Case({ project }: { project: Project }) {
  return (
    <article id={project.id} className="case gutter" aria-labelledby={`${project.id}-title`}>
      <header className="case-head">
        <h3 id={`${project.id}-title`} className="display focus-in">
          {project.name}
        </h3>
        <div>
          <p className="case-summary">{project.summary}</p>
          {project.role && <p className="mt-3 text-steel">{project.role}</p>}
        </div>
      </header>

      <CaseScreen
        name={project.name}
        src={`/work/${project.id}`}
        alt={project.alt}
        stops={project.spots.map(({ x, y, title, text, file, lines }) => ({ x, y, title, text, file, href: proofUrl(project, file, lines) }))}
      >
        <CodeLayer project={project.id} />
      </CaseScreen>

      <footer className="case-foot">
        <p>
          <span className="text-steel">Built with</span> {project.stack.join(", ")}
        </p>
        <p className="case-links">
          {project.live && (
            <a href={project.live} className="link">
              Open {project.name}
            </a>
          )}
          <a href={repoUrl(project)} className="link" aria-label={`${project.name} code on GitHub`}>
            Code on GitHub
          </a>
        </p>
        <details>
          <summary>Case notes</summary>
          <dl>
            {project.notes.map((note) => (
              <div key={note.label}>
                <dt>{note.label}</dt>
                <dd>{note.text}</dd>
              </div>
            ))}
            {project.sample && (
              <div>
                <dt>About the screen</dt>
                <dd>{project.sample}</dd>
              </div>
            )}
          </dl>
        </details>
      </footer>
    </article>
  );
}
