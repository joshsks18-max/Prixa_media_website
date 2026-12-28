import { onboardingSteps } from "@/config/services";

export function OnboardingSteps({ title = "How we get started", lead, muted = false, cards = "cream" }: { title?: string; lead?: string; muted?: boolean; cards?: "cream" | "blue" }) {
  return (
    <section aria-labelledby="onboarding-heading" className={`section-y ${muted ? "bg-bg-2" : ""}`}>
      <div className="container-x">
        <div className="max-w-3xl">
          <h2 id="onboarding-heading" className="text-h2">
            {title}
          </h2>
          <p className="text-lead mt-5">
            {lead ??
              "Every engagement starts with understanding your business. You are never asked to buy a predefined package."}
          </p>
        </div>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-[var(--radius-md)] border border-line bg-line md:grid-cols-2 lg:grid-cols-4">
          {onboardingSteps.map((s, i) => (
            <li key={s.title} className={`${cards === "cream" ? "paper" : "bg-bg-2"} p-7 md:p-8`}>
              <span className="font-display text-sm font-bold text-primary">Step {i + 1}</span>
              <h3 className="text-h3 mt-3">{s.title}</h3>
              <p className="mt-3 text-[0.9375rem] text-ink-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
