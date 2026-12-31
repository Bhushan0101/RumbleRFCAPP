export function ReleaseBanner() {
  return (
    <div className="bg-black text-gold border-b border-gold/40 py-1.5 px-4 text-center text-[10px] font-display tracking-[0.2em] uppercase">
      <span className="inline-flex items-center gap-2 flex-wrap justify-center">
        <span className="inline-block px-2 py-0.5 bg-gold text-black rounded font-bold">
          New version released
        </span>
        <span>31/12/2026 · Please contact support with any queries</span>
      </span>
    </div>
  );
}
