export function ErrorView({ code, fullScreen = false }: { code: string; fullScreen?: boolean }) {
  return (
    <main
      className={`flex items-center justify-center px-4 ${
        fullScreen ? 'min-h-svh bg-background' : 'min-h-[65svh]'
      }`}
    >
      <h1
        aria-label={`Kode error ${code}`}
        className="font-mono text-7xl font-bold tracking-tight text-muted-foreground sm:text-8xl"
      >
        {code}
      </h1>
    </main>
  );
}
