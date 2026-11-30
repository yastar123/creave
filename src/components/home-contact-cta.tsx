import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

export function HomeContactCta() {
  return (
    <section className="hv-home-contact hv-light" aria-labelledby="hv-home-contact-title">
      <div className="hv-home-contact-copy">
        <span className="hv-eyebrow">Start a conversation</span>
        <h2 id="hv-home-contact-title">Have a project in mind?</h2>
      </div>
      <div className="hv-home-contact-actions">
        <Link className="hv-btn hv-btn-dark" to="/contact">
          Contact us <ArrowUpRight size={18} />
        </Link>
      </div>
    </section>
  );
}
