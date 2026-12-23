import { channels, closing } from "@/content/site";
import { Act } from "./Act";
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
            <Act />
          </div>
          <div className="hands">
            <span className="sr">
              Two human hands holding ten strings. On them hangs a shape that keeps changing: a dot, a universe, DNA, a brain, a neural network, a chip, a
              bitcoin, a price chart and a lock.
            </span>
          </div>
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
      </div>
    </footer>
  );
}
