import { useTranslation } from "react-i18next";
import { Building2, Calendar, MapPin, Zap } from "lucide-react";
import { getExperienceData } from "@/data/experienceData";
import { Reveal } from "./Reveal";

// Each featured project points at its role in the experience timeline,
// so company, place and dates stay in one place.
const FEATURED = [
  { key: "p1", experienceIndex: 0, tags: ["400kV", "OHL", "EPC"] },
  { key: "p2", experienceIndex: 1, tags: ["33kV", "11kV", "Substations"] },
  { key: "p3", experienceIndex: 2, tags: ["132kV", "Cable", "OHL"] },
  { key: "p4", experienceIndex: 4, tags: ["400kV", "132kV", "EHV cable"] },
];

export const FeaturedProjects = () => {
  const { t } = useTranslation();
  const experiences = getExperienceData(t);

  return (
    <section id="featured-projects" className="section-padding relative z-10">
      <div className="container mx-auto px-4 sm:px-6">
        <Reveal>
          <p className="eyebrow mb-4 text-center">{t("projects.featured.eyebrow")}</p>
          <h2 className="display-title text-center">{t("projects.featured.title")}</h2>
          <div className="gold-rule mx-auto my-8" />
        </Reveal>

        <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
          {FEATURED.map(({ key, experienceIndex, tags }, index) => {
            const job = experiences[experienceIndex];
            return (
              <Reveal key={key} delay={index * 0.08} className="h-full">
                <article className="glass group flex h-full flex-col p-6 transition-colors duration-300 hover:border-gold/40">
                  <div className="mb-4 flex items-start gap-3">
                    <span className="mt-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gold/10 text-gold">
                      <Zap className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-xl font-semibold leading-snug text-ivory">
                        {t(`projects.featured.${key}.name`)}
                      </h3>
                      <p className="mt-1 text-sm text-gold">{t(`projects.featured.${key}.role`)}</p>
                    </div>
                  </div>

                  <ul className="mb-4 space-y-1.5 font-mono text-xs text-stone">
                    <li className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {job.company}
                    </li>
                    {job.location && (
                      <li className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {job.location}
                      </li>
                    )}
                    <li className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {job.period}
                    </li>
                  </ul>

                  <p className="mb-5 flex-1 text-sm leading-relaxed text-ivory/80">
                    <span className="sr-only">{t("projects.featured.scopeLabel")}: </span>
                    {t(`projects.featured.${key}.scope`)}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-gold/25 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-gold-soft"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
