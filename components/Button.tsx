export function Button({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
}) {
  const styles =
    variant === "primary"
      ? "bg-purple text-white hover:bg-violet"
      : "border border-silver/30 bg-white/[0.04] text-white hover:border-neon/70";

  return (
    <a
      href={href}
      className={`pointer-events-auto inline-flex min-h-12 items-center justify-center rounded-full px-6 text-sm font-semibold tracking-wide transition ${styles}`}
    >
      {children}
    </a>
  );
}
