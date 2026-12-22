import { Loose } from "@/components/Loose";
import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="page">
      <div className="wrap case-head">
        <Loose as="h1" text="This page is an outlier." />
        <p className="lead">Statistically, you should have landed somewhere useful. Let&rsquo;s fix that.</p>
        <div className="actions">
          <Link className="btn" href="/">
            Go to the home page
          </Link>
          <Link className="btn quiet" href="/#builds">
            See what I build at night
          </Link>
        </div>
      </div>
    </main>
  );
}
