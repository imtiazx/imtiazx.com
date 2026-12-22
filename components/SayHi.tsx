import { Loose } from "@/components/Loose";
import { channels } from "@/content/site";
import { Icon } from "./Icon";
import { Terminal } from "./Terminal";

export function SayHi() {
  return (
    <footer className="contact" id="hello">
      <div className="wrap">
        <Loose text="Say hi. I don’t bite. My agents are being tested for it." />
        <ul className="channels">
          {channels.map((c) => (
            <li key={c.id}>
              <a href={c.url} target="_blank" rel="noopener noreferrer">
                <span className="channel-name">{c.name}</span>
                <span className="channel-use">{c.use}</span>
                <Icon name="out" />
              </a>
            </li>
          ))}
        </ul>
        <Terminal />
        <p className="signoff">
          Every shape on this site is the same handful of dots, changing their mind about what to be.
        </p>
      </div>
    </footer>
  );
}
