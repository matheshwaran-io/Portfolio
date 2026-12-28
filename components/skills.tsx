import { additionalSkills, course, projects, proofUrl, skillLayers } from "@/lib/content";
import { lensPath } from "@/lib/glasses";
import { SectionHead } from "./section-head";

const Mark = () => (
  <svg viewBox="0 0 1 1" preserveAspectRatio="none" className="mark" aria-hidden>
    <path d={lensPath} />
  </svg>
);

export function Skills() {
  return (
    <section id="skills" tabIndex={-1} aria-labelledby="skills-title" data-ground="light" className="section gutter">
      <SectionHead id="skills" title="Skills">Every solid mark opens a file where I used the skill. Hollow marks are from my MERN course.</SectionHead>

      <table className="matrix">
        <caption className="sr-only">Skills, and the project files that show them</caption>
        <thead>
          <tr>
            <td />
            {projects.map((project) => (
              <th key={project.id} scope="col">
                <span>{project.name}</span>
              </th>
            ))}
            <th scope="col">
              <span>MERN course</span>
            </th>
          </tr>
        </thead>
        {skillLayers.map((layer) => (
          <tbody key={layer.name}>
            <tr>
              <th scope="rowgroup" colSpan={6} className="layer">
                {layer.name}
              </th>
            </tr>
            {layer.skills.map((skill) => {
              const inCourse = course.stack.includes(skill.name);
              if (!inCourse && !Object.keys(skill.seen).length)
                return (
                  <tr key={skill.name}>
                    <th scope="row">{skill.name}</th>
                    <td colSpan={5} className="none">
                      No public project yet
                    </td>
                  </tr>
                );
              return (
                <tr key={skill.name}>
                  <th scope="row">{skill.name}</th>
                  {projects.map((project) => {
                    const proof = skill.seen[project.id];
                    const label = proof?.startsWith("https:") ? new URL(proof).host : proof?.split("/").at(-1);
                    return (
                      <td key={project.id}>
                        {proof && (
                          <a href={proofUrl(project, proof)} aria-label={`${skill.name} in ${project.name}: ${label}`}>
                            <Mark />
                            <span className="proof-file" aria-hidden>
                              {label}
                            </span>
                          </a>
                        )}
                      </td>
                    );
                  })}
                  <td>
                    {inCourse && (
                      <span className="hollow">
                        <Mark />
                        <span className="sr-only">Studied</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>

      <dl className="extra-skills" aria-label="Additional technical skills">
        {additionalSkills.map((group) => (
          <div key={group.label}>
            <dt>{group.label}</dt>
            <dd>{group.items.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
