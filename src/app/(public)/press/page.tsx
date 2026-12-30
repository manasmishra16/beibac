import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Newspaper } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const instant = false;

export const metadata: Metadata = {
  title: "Press & Media Coverage | BEIBAC",
  description:
    "Verified press features, interviews, awards, and institutional recognitions of BEIBAC — India's adaptive clothing and inclusive fashion brand.",
};

interface PublicPressRow {
  id: string;
  publication_name: string;
  headline: string;
  publication_date: string | null;
  source_url: string;
  summary: string;
  category: string;
}

export default async function PublicPressPage() {
  let items: PublicPressRow[] = [];

  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase
        .from("press_coverage")
        .select("id, publication_name, headline, publication_date, source_url, summary, category")
        .eq("workflow_status", "PUBLISHED")
        .eq("visibility", "PUBLIC")
        .eq("verification_status", "VERIFIED")
        .is("deleted_at", null)
        .order("publication_date", { ascending: false, nullsFirst: false });

      items = (data ?? []) as PublicPressRow[];
    }
  } catch {
    items = [];
  }

  return (
    <main className="min-h-screen bg-ivory pt-28 pb-24 px-6 sm:px-10">
      <div className="max-w-5xl mx-auto">
        <p className="text-xs uppercase tracking-[0.22em] text-burgundy font-semibold mb-3">
          Official Press &amp; Recognition
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-charcoal tracking-tight">
          News &amp; Media Coverage
        </h1>
        <p className="mt-4 text-base text-charcoal/75 max-w-2xl leading-relaxed">
          Verified features, interviews, institutional recognitions, and public mentions of BEIBAC&apos;s adaptive fashion journey in India.
        </p>

        {items.length === 0 ? (
          <div className="mt-12 border border-charcoal/12 bg-white p-10 text-center">
            <Newspaper className="w-8 h-8 text-burgundy mx-auto mb-3" aria-hidden="true" />
            <h2 className="font-serif text-2xl text-charcoal">Verified Press Archive</h2>
            <p className="text-sm text-charcoal/70 mt-2 max-w-md mx-auto">
              Published media features and institutional recognitions will appear here as soon as they are verified and approved by the BEIBAC editorial team.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/journey"
                className="px-5 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.16em] hover:bg-burgundy-deep transition-colors"
              >
                Explore Brand Journey
              </Link>
              <Link
                href="/contact"
                className="px-5 py-2.5 border border-charcoal/25 text-charcoal text-xs uppercase tracking-[0.16em] hover:border-burgundy transition-colors"
              >
                Media Enquiries
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
            {items.map((item) => (
              <article key={item.id} className="bg-white border border-charcoal/12 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs uppercase tracking-[0.16em] text-burgundy font-semibold">
                    <span>{item.publication_name}</span>
                    <span className="text-charcoal/60">{item.category.replace(/_/g, " ")}</span>
                  </div>
                  <h2 className="font-serif text-2xl text-charcoal mt-2 leading-snug">{item.headline}</h2>
                  {item.publication_date && (
                    <p className="text-xs text-charcoal/60 mt-1.5">
                      {new Date(item.publication_date).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  )}
                  {item.summary && (
                    <p className="text-sm text-charcoal/75 mt-3 leading-relaxed">{item.summary}</p>
                  )}
                </div>
                <div className="mt-5 pt-4 border-t border-charcoal/10">
                  <a
                    href={item.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] font-semibold text-burgundy hover:underline"
                  >
                    Read Original Source <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
