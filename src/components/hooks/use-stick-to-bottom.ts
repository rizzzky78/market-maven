"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Distance from the bottom, in px, that still counts as reading the latest message. */
const BOTTOM_SLACK = 64;

/**
 * Keeps a scroll container pinned to its bottom while its content grows (a
 * streaming reply), but only while the user is at the bottom. Scrolling up
 * releases it; `scrollToBottom` re-attaches it.
 *
 * `scrollRef` goes on the scrolling element, `contentRef` on the element whose
 * size changes. Both must stay mounted for the life of the component.
 */
export function useStickToBottom() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const stuck = useRef(true);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const scroller = scrollRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;

    let lastTop = scroller.scrollTop;

    /**
     * Only an upward scroll releases the pin, so a smooth scroll on its way
     * down (or content growing under it) never unpins.
     */
    const onScroll = () => {
      const top = scroller.scrollTop;
      const distance = scroller.scrollHeight - top - scroller.clientHeight;
      if (distance <= BOTTOM_SLACK) stuck.current = true;
      else if (top < lastTop) stuck.current = false;
      lastTop = top;
      setIsAtBottom(stuck.current);
      setIsScrolled(top > 0);
    };

    /** Instant jump: a smooth scroll would lag behind a fast stream. */
    const follow = new ResizeObserver(() => {
      if (stuck.current) scroller.scrollTop = scroller.scrollHeight;
    });

    scroller.addEventListener("scroll", onScroll, { passive: true });
    follow.observe(content);
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      follow.disconnect();
    };
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    stuck.current = true;
    setIsAtBottom(true);
    scroller.scrollTo({ top: scroller.scrollHeight, behavior });
  }, []);

  return { scrollRef, contentRef, isAtBottom, isScrolled, scrollToBottom };
}
