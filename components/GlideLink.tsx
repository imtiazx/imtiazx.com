"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ComponentProps, type MouseEvent } from "react";

let arrived: (() => void) | null = null;

/**
 * A normal link that also glides the nearest [data-glide] title into the next
 * page's heading, in browsers with view transitions. Elsewhere it just links.
 */
export function GlideLink({ href, onClick, ...rest }: ComponentProps<typeof Link> & { href: string }) {
  const router = useRouter();

  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    const title = e.currentTarget.closest("[data-glide-scope]")?.querySelector<HTMLElement>("[data-glide]");
    // Only one element may hold the name, so the current page heading gives it up.
    const heading = document.querySelector<HTMLElement>("h1[data-glide-target]");
    if (title && heading) heading.style.viewTransitionName = "none";
    if (title) title.style.viewTransitionName = "glide";
    document.startViewTransition(
      () =>
        new Promise<void>((done) => {
          const finish = () => {
            if (title) title.style.viewTransitionName = "";
            arrived = null;
            done();
          };
          arrived = finish;
          setTimeout(finish, 900);
          router.push(href);
        }),
    );
  };

  return <Link href={href} onClick={click} {...rest} />;
}

/** Tells a waiting transition that the new page is on screen. */
export function GlideArrival() {
  const path = usePathname();
  useEffect(() => {
    arrived?.();
  }, [path]);
  return null;
}
