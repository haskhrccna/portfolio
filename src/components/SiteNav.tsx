import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const SECTIONS = [
  { id: "about", labelKey: "navigation.about" },
  { id: "experience", labelKey: "navigation.experience" },
  { id: "skills", labelKey: "navigation.skills" },
  { id: "certifications", labelKey: "navigation.certifications" },
  { id: "projects", labelKey: "navigation.projects" },
];

export const SiteNav = () => {
  const { t } = useTranslation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        scrolled ? "border-b border-gold/10 bg-ink/80 backdrop-blur-md" : "bg-transparent"
      }`}
    >
      {/* Right padding leaves room for the language switcher, which is fixed top-right */}
      <nav
        aria-label="Main"
        className="container-width flex h-16 items-center justify-between gap-6 pr-20 sm:pr-24"
      >
        <a
          href="#home"
          className="font-display text-2xl text-ivory transition-colors hover:text-gold-soft"
          aria-label={t("navigation.home")}
        >
          HA
        </a>

        <ul className="hidden items-center gap-6 md:flex">
          {SECTIONS.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="font-mono text-xs uppercase tracking-[0.16em] text-stone transition-colors hover:text-gold-soft"
              >
                {t(section.labelKey)}
              </a>
            </li>
          ))}
        </ul>

        <Link
          to="/contact"
          className="rounded-full border border-gold/40 px-4 py-1.5 font-mono text-xs uppercase tracking-[0.16em] text-gold-soft transition-colors hover:bg-gold hover:text-ink"
        >
          {t("navigation.contact")}
        </Link>
      </nav>
    </header>
  );
};

export default SiteNav;
