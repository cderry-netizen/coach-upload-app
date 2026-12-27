export function BeforeNextCallList({
  items,
  empty = "Your coach will add your focus list after your first call",
}: {
  items: string[];
  empty?: string;
}) {
  return (
    <section className="rounded-3xl bg-forest p-5 text-white">
      <h2 className="font-serif text-2xl">Before your next call</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-base leading-6 text-white/90">{empty}</p>
      ) : (
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          {items.map((item) => (
            <li key={item} className="text-base leading-6">
              {item}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
