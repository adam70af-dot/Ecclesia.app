export function SectionIntro({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-16 sm:px-6">
      <p className="text-sm font-medium tracking-wide text-sage uppercase">ecclesia.app</p>
      <h1 className="mt-3 font-serif text-4xl text-sage-deep">{title}</h1>
      <p className="mt-4 max-w-xl text-lg leading-8 text-sage-deep/75">{description}</p>
    </main>
  );
}
