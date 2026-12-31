"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent, TouchEvent } from "react";

type LinkProps = ComponentProps<typeof NextLink>;

/**
 * next/link, but a page's data is fetched when the visitor points at or touches
 * the link instead of as soon as the link scrolls into view.
 *
 * Next prefetches every visible link by default. A home page visit was fetching
 * ~100 pages' data (190 KB, ~85% of what the server sent), and the host meters
 * bandwidth. Hover/touch still warms the page just before the click, so
 * navigation stays quick. Pass prefetch explicitly to get Next's behaviour.
 */
export default function Link({ prefetch, onMouseEnter, onTouchStart, onFocus, href, ...props }: LinkProps) {
  const router = useRouter();

  if (prefetch !== undefined) {
    return (
      <NextLink
        href={href}
        prefetch={prefetch}
        onMouseEnter={onMouseEnter}
        onTouchStart={onTouchStart}
        onFocus={onFocus}
        {...props}
      />
    );
  }

  const path = typeof href === "string" ? href : href.pathname ?? "";
  const warm = () => {
    // Only pages on this site; external and hash links have nothing to prefetch.
    if (path.startsWith("/") && !path.startsWith("//")) {
      router.prefetch(typeof href === "string" ? href : `${path}${href.search ?? ""}`);
    }
  };

  return (
    <NextLink
      href={href}
      prefetch={false}
      onMouseEnter={(event: MouseEvent<HTMLAnchorElement>) => {
        warm();
        onMouseEnter?.(event);
      }}
      onTouchStart={(event: TouchEvent<HTMLAnchorElement>) => {
        warm();
        onTouchStart?.(event);
      }}
      onFocus={(event) => {
        warm();
        onFocus?.(event);
      }}
      {...props}
    />
  );
}
