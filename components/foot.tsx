import { menu, person } from "@/lib/content";
import { channels, Icon } from "./channels";
import { ResumeLink } from "./resume";

export function Foot() {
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
          <ResumeLink className="link">Résumé</ResumeLink>
        </nav>
        <p>
          © {person.name}, {person.location}
        </p>
      </div>
    </footer>
  );
}
