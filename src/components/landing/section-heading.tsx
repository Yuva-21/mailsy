import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      data-reveal
      className={cn(
        "max-w-3xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {eyebrow ? (
        <p
          className={cn(
            "eyebrow",
            align === "center" && "justify-center",
          )}
        >
          <span className="size-1.5 rounded-full bg-[#ff5c35]" />
          {eyebrow}
        </p>
      ) : null}
      <h2 data-split-reveal className="mt-3 text-[#1d1b16] [perspective:700px]">
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-4 max-w-2xl text-[0.98rem] leading-[1.75] text-[#6f6a5f] sm:text-[1.03rem]",
            align === "center" && "mx-auto",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
