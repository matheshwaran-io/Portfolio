import { menu, person } from "@/lib/content";
import { channels, Icon } from "./channels";
import { ResumeActions } from "./resume-viewer";

export function Foot({ hasResume }: { hasResume: boolean }) {
  return (
    <footer className="foot">
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
        <img src="/about/card.avif" alt="" width={800} height={1000} loading="lazy" />
        <p>Full stack developer who builds the screen and the system behind it</p>
        <ul>
          {channels.map(({ name, href, icon }) => (
            <li key={name}>
              <a href={href} aria-label={name} className="disc">
                <Icon path={icon} />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <nav aria-label="Footer">
          {menu.map(({ title, href }) => (
            <a key={title} className="link" href={href}>
              {title}
            </a>
          ))}
          {hasResume && <ResumeActions />}
        </nav>
        <p>
          © {person.name}, {person.location}
        </p>
      </div>
    </footer>
  );
}
