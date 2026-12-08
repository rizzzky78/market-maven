"use client";

import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { Flip } from "gsap/Flip";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { SplitText } from "gsap/SplitText";

/**
 * Single GSAP entry point of the app. Importing from here guarantees the
 * plugins and the Maven eases are registered exactly once, on the client.
 */
if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, CustomEase, Flip, ScrambleTextPlugin, SplitText);
  /** Enter and settle, CSS fallback `cubic-bezier(0.2, 0, 0, 1)`. */
  CustomEase.create("maven.out", "M0,0 C0.2,0 0,1 1,1");
  /** Moves between two places, CSS fallback `cubic-bezier(0.4, 0, 0.2, 1)`. */
  CustomEase.create("maven.inOut", "M0,0 C0.4,0 0.2,1 1,1");
  gsap.defaults({ ease: "maven.out", duration: 0.2, overwrite: "auto" });
}

/** DESIGN.md motion durations in seconds. */
export const DURATION = { fast: 0.12, base: 0.2, slow: 0.32 } as const;

/** Delay between list items, and the item index after which the delay stops growing. */
export const STAGGER = { each: 0.04, cap: 8 } as const;

/**
 * Whether the user asked for reduced motion. Read at animation time, so a
 * change of the OS setting applies to the next animation.
 */
export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export { gsap, useGSAP, Flip, SplitText };
