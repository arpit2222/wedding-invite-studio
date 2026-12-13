export default function Loading({ dark = true }: { dark?: boolean }) {
  return (
    <div className={`flex min-h-[100svh] items-center justify-center ${dark ? "bg-black text-neutral-500" : "bg-stone-50 text-stone-400"}`}>
      <span className="animate-pulse text-xs tracking-[0.4em] uppercase">Loading</span>
    </div>
  );
}
