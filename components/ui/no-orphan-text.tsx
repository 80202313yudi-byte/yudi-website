import type { ReactNode } from "react";

type NoOrphanTextProps = {
  text: string | string[];
  tailLength?: number;
};

export function NoOrphanText({
  text,
  tailLength = 4,
}: NoOrphanTextProps): ReactNode {
  if (Array.isArray(text)) {
    return text.map((phrase, index) => (
      <span key={index} className="inline-block max-w-full">
        {phrase}
      </span>
    ));
  }

  if (text.length <= tailLength) {
    return <span className="whitespace-nowrap">{text}</span>;
  }

  const splitAt = text.length - tailLength;

  return (
    <>
      {text.slice(0, splitAt)}
      <span className="whitespace-nowrap">{text.slice(splitAt)}</span>
    </>
  );
}
