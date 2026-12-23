import type { HTMLAttributes } from "react";

/** A heading whose letters can be pushed around. Reads as normal text to screen readers and search engines. */
export function Loose({
  as: Tag = "h2",
  text,
  ...rest
}: { as?: "h1" | "h2" | "h3"; text: string } & HTMLAttributes<HTMLHeadingElement>) {
  return (
    <Tag aria-label={text.replace("\n", " ")} {...rest} data-loose="">
      {text.split(/(?=\n)| /).map((part, i) => {
        const word = part.trim();
        return (
          <span key={i} aria-hidden="true">
            {part.startsWith("\n") ? <br /> : i > 0 && " "}
            <span className="word" data-word={word.toLowerCase()}>
              {[...word].map((c, k) => (
                <span key={k} className="ltr">
                  {c}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </Tag>
  );
}
