
import * as React from "react";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className = "",
}: SectionHeadingProps) {
  const isCentered = align === "center";

  return (
    <div
      className={`
        w-full max-w-2xl
        ${isCentered ? "mx-auto text-center" : "text-left"}
        ${className}
      `}
    >
      {eyebrow && (
        <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary sm:text-xs">
          {eyebrow}
        </p>
      )}

      <h2 className="text-balance text-3xl font-semibold leading-[1.2] tracking-[-0.035em] text-foreground sm:text-4xl lg:text-[42px]">
        {title}
      </h2>

      {description && (
        <p
          className={`
            mt-5 text-sm leading-7 text-muted sm:text-base sm:leading-8
            ${isCentered ? "mx-auto max-w-xl" : "max-w-xl"}
          `}
        >
          {description}
        </p>
      )}
    </div>
  );
}
