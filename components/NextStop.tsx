import { GlideLink } from "./GlideLink";

/** Every page hands you to the next one, so there is always a way forward. */
export function NextStop({ href, name, line }: { href: string; name: string; line: string }) {
  return (
    <nav className="wrap next-stop" data-glide-scope aria-label="Next">
      <GlideLink href={href}>
        <span className="next-label">Next</span>
        <span className="next-name" data-glide>
          {name}
        </span>
        <span className="next-line">{line}</span>
      </GlideLink>
    </nav>
  );
}
