"use client";

import {
  createContext,
  FC,
  ReactNode,
  RefObject,
  useContext,
  useState,
} from "react";
import {
  DURATION,
  gsap,
  prefersReducedMotion,
  STAGGER,
  useGSAP,
} from "@/lib/motion/gsap";

/**
 * Motion memory of one live message. Views of a reply are replaced in place
 * while it streams (a streaming view becomes its final view and remounts), so
 * the number of items already animated is kept here per channel instead of in
 * the view, and a remounted view does not animate the same items again.
 */
type LiveScope = { counts: Map<string, number> };

const LiveMotionContext = createContext<LiveScope | null>(null);

/**
 * Marks its children as live content: messages streamed in this session.
 * Everything outside (restored history, shared chats) renders static.
 */
export const LiveMotion: FC<{ children: ReactNode }> = ({ children }) => {
  const [scope] = useState<LiveScope>(() => ({ counts: new Map() }));
  return (
    <LiveMotionContext.Provider value={scope}>
      {children}
    </LiveMotionContext.Provider>
  );
};

/** Whether the caller renders inside live content. */
export const useIsLive = () => useContext(LiveMotionContext) !== null;

/** Tween options shared by every enter animation. */
const enterVars = {
  opacity: 0,
  duration: DURATION.base,
  ease: "maven.out",
  willChange: "transform, opacity",
  clearProps: "transform,opacity,willChange",
} satisfies gsap.TweenVars;

/**
 * Fades and lifts the element in once, when it mounts inside live content
 * and the user allows motion.
 */
export function useEnter<T extends HTMLElement>(
  ref: RefObject<T | null>,
  from: gsap.TweenVars = { y: 8 }
) {
  const live = useIsLive();
  useGSAP(
    () => {
      if (!live || !ref.current || prefersReducedMotion()) return;
      gsap.from(ref.current, { ...enterVars, ...from });
    },
    { scope: ref }
  );
}

interface StaggerOptions {
  /** Items to animate, matched inside the scope element. */
  selector: string;
  /** Number of items rendered now; the hook re-checks when it changes. */
  count: number;
  /** Name shared by the streaming and final view of the same list. */
  channel: string;
  /** Start offset of each item. */
  from?: gsap.TweenVars;
}

/**
 * Staggers list items in the first time they appear in a live message
 * (40ms apart, capped at 8 steps). Items already animated in this message,
 * also by an earlier view on the same channel, never animate again, so
 * streamed value updates do not replay the entrance.
 */
export function useStaggerIn<T extends HTMLElement>(
  scope: RefObject<T | null>,
  { selector, count, channel, from = { y: 6 } }: StaggerOptions
) {
  const live = useContext(LiveMotionContext);
  useGSAP(
    () => {
      if (!live || !scope.current) return;
      const items = gsap.utils.toArray<HTMLElement>(selector, scope.current);
      const done = live.counts.get(channel) ?? 0;
      live.counts.set(channel, Math.max(done, items.length));
      const fresh = items.slice(done);
      if (!fresh.length || prefersReducedMotion()) return;
      gsap.from(fresh, {
        ...enterVars,
        ...from,
        stagger: (index: number) => Math.min(index, STAGGER.cap) * STAGGER.each,
      });
    },
    { scope, dependencies: [count] }
  );
}
