import Link from "next/link";
import { channels, closing, site } from "@/content/site";
import { BrandIcon, Icon } from "./Icon";
import { Loose } from "./Loose";

/** Ends every page. The hands are drawn behind it, inside `.hands`, by components/Cosmos.tsx. */
export function Closing() {
  return (
    <footer className="closing" id="hello" data-stop="Hello">
      <div className="wrap">
        <div className="closing-top">
          <div className="closing-copy">
            <Loose text={closing.line} />
            <p className="lead">{closing.body}</p>
          </div>
          <div className="hands" role="img" aria-label="Two human hands holding a small world of connected ideas together." />
        </div>
        <p className="closing-invite">{closing.invite}</p>
        <ul className="channels">
          {channels.map((c) => (
            <li key={c.id}>
              <a href={c.url} target="_blank" rel="noopener noreferrer">
                <BrandIcon id={c.id} />
                <span className="channel-name">
                  {c.name}
                  <Icon name="out" />
                </span>
                <span className="channel-use">{c.use}</span>
              </a>
            </li>
          ))}
        </ul>
        <div className="base">
          <p>
            {site.name}, {site.location}
          </p>
          <Link href="/">
            Back to the start
            <Icon name="up" />
          </Link>
        </div>
      </div>
    </footer>
  );
}
