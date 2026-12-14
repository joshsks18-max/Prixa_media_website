import Link from "next/link";
import { heroConcepts } from "./concepts";

export default function HeroLabIndex() {
  return (
    <section className="container-x section-y">
      <h1 className="text-h2">Hero concepts</h1>
      <ul className="mt-8 space-y-3">
        {heroConcepts.map((c) => (
          <li key={c.slug}>
            <Link className="text-lg font-semibold text-primary underline" href={`/hero-lab/${c.slug}`}>
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
