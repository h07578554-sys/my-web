export function SectionHeading({
  eyebrow,
  title,
  text,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
}) {
  return (
    <div className="max-w-3xl">
      {eyebrow ? (
        <p className="mb-4 text-xs font-semibold tracking-[0.22em] text-neon">{eyebrow}</p>
      ) : null}
      <h2 className="font-display text-3xl font-semibold leading-[1.15] tracking-tight text-balance text-white sm:text-4xl md:text-[2.7rem]">
        {title}
      </h2>
      {text ? <p className="mt-5 text-base leading-relaxed text-silver sm:text-lg">{text}</p> : null}
    </div>
  );
}
