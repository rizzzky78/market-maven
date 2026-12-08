"use client";

/* eslint-disable @next/next/no-img-element */
import { Circle, Grip, Plus } from "lucide-react";
import Link from "next/link";
import { Fragment, JSX } from "react";

const sanitizeKeyName = (input: string) =>
  input
    ? input
        .split("_")
        .filter(Boolean)
        .map(
          (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        )
        .join(" ")
    : "there-is-no-keys";

const sanitizeStr = (url: string) => {
  const isUrl = url.includes("https://");
  if (isUrl) {
    return (
      <div className="rounded-2xl block my-1 w-fit px-4 hover:rotate-6 transition-all">
        <Link href={url} target="_blank" rel="noopener noreferrer">
          <img
            src={url}
            alt={`review-${url}`}
            className="size-32 object-cover rounded-xl" />
        </Link>
      </div>
    );
  }
  return (
    <div className="rounded-2xl my-0.5 w-fit bg-muted py-1 pl-2 pr-3">
      <div className="flex items-center">
        <Circle className="size-4 shrink-0 mr-2" /> <p>{url}</p>
      </div>
    </div>
  );
};

export const dynamicObjectRender = (value: any, key: string): JSX.Element => {
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    const content = String(value);

    return (
      <div className="ml-2 px-4 mb-1 flex lg:items-center flex-wrap">
        <div className="rounded-lg bg-muted py-1 px-3 text-muted-foreground shrink-0 mr-1">
          <p className="font-medium">{sanitizeKeyName(key)}:</p>
        </div>
        <div className="bg-muted/50 py-1 px-3"
          style={{
            borderRadius: content.length > 60 ? "1rem" : "2rem",
          }}
        >
          <p>{String(value)}</p>
        </div>
      </div>
    );
  } else if (Array.isArray(value)) {
    return (
      <div className="ml-2 my-3">
        <div className="w-fit py-1 my-1">
          <div className="flex items-center text-sm font-semibold text-foreground">
            <Plus className="size-4 mr-2" />
            <p className="font-semibold text-sm">{sanitizeKeyName(key)}:</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-1">
          {value.map((item, index) => (
            <div key={`${key}-${index}`}>
              {typeof item === "object" ? (
                <div className="">
                  {Object.entries(item).map(([subKey, subValue]) => (
                    <Fragment key={`${key}-${index}-${subKey}`}>
                      {dynamicObjectRender(subValue, subKey)}
                    </Fragment>
                  ))}
                </div>
              ) : (
                <div className="flex items-start">
                  {sanitizeStr(String(item))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  } else if (typeof value === "object" && value !== null) {
    return (
      <div className="my-3">
        <div className="w-fit py-1 my-2">
          <div className="flex items-center text-sm font-semibold text-foreground">
            <Grip className="size-4 mr-2" />
            <p className="font-semibold text-sm">{sanitizeKeyName(key)}:</p>
          </div>
        </div>
        <div className="my-1">
          {Object.entries(value).map(([subKey, subValue]) => (
            <Fragment key={`${key}-${subKey}`}>
              {dynamicObjectRender(subValue, subKey)}
            </Fragment>
          ))}
        </div>
      </div>
    );
  }
  return <p className="text-sm text-destructive">{key}: (Unsupported data type)</p>;
};
