export function SectionHeading({
  eyebrow,
  title,
  text,
  align = 'center',
}: {
  eyebrow: string;
  title: string;
  text?: string;
  align?: 'center' | 'left';
}) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-xl'}>
      <div className="text-xs font-semibold tracking-wide text-[#b45309] uppercase sm:text-sm">
        {eyebrow}
      </div>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-balance sm:text-3xl md:text-4xl">
        {title}
      </h2>
      {text && (
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:mt-4 sm:text-base">{text}</p>
      )}
    </div>
  );
}
