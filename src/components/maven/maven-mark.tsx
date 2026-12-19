import { FC, useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Maven brand mark (hexagon with a blurred violet and cyan fill). The
 * artwork keeps its fixed colors in every theme. Mask and filter ids come
 * from `useId`, so several marks on one page never share an id.
 */
export const MavenMark: FC<{ className?: string }> = ({ className }) => {
  const id = useId();
  const mask = `${id}-mask`;
  const blur = `${id}-blur`;

  return (
    <svg
      className={cn("size-6 shrink-0", className)}
      aria-hidden="true"
      fill="none"
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
    >
      <mask
        id={mask}
        style={{ maskType: "alpha" }}
        x="9"
        y="0"
        width="182"
        height="200"
        maskUnits="userSpaceOnUse"
      >
        <path
          d="M86.449 3.601a27.296 27.296 0 0127.102 0l63.805 36.514C185.796 44.945 191 53.9 191 63.594v72.812c0 9.694-5.204 18.649-13.644 23.479l-63.805 36.514a27.3 27.3 0 01-27.102 0l-63.805-36.514C14.204 155.055 9 146.1 9 136.406V63.594c0-9.694 5.204-18.649 13.644-23.48L86.45 3.602z"
          fill="#fff"
        />
      </mask>
      <g mask={`url(#${mask})`}>
        <path d="M200 0H0v200h200V0z" fill="#0E6FFF" />
        <g filter={`url(#${blur})`}>
          <path d="M209 126H-9v108h218V126z" fill="#8F5BFF" />
          <ellipse cx="87" cy="57.5" rx="59" ry="34.5" fill="#00F0FF" />
        </g>
      </g>
      <defs>
        <filter
          id={blur}
          x="-69"
          y="-37"
          width="338"
          height="331"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation="30" />
        </filter>
      </defs>
    </svg>
  );
};
