import { useEffect } from 'react';

/** One-shot typography choreography; no scroll polling or animation dependency. */
export function StudioChoreography({ pathname }: { pathname: string }) {
  useEffect(() => {
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) return;
    const headings = Array.from(document.querySelectorAll<HTMLElement>('main section h2:not([data-no-choreo]), .footer-call h2'));
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-typeset-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15 });

    headings.forEach(heading => {
      heading.classList.add('motion-heading');
      observer.observe(heading);
    });
    return () => {
      observer.disconnect();
      headings.forEach(heading => heading.classList.remove('motion-heading', 'is-typeset-visible'));
    };
  }, [pathname]);
  return null;
}