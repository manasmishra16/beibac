import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const instant = false;

interface PublishedBlock {
  id: string;
  type: string;
  heading?: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export default async function CustomCmsPublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: page } = await supabase
    .from("cms_pages")
    .select("title, slug, category, published_blocks, scheduled_publish_at")
    .eq("slug", slug)
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .is("deleted_at", null)
    .maybeSingle();

  if (!page) notFound();
  if (page.scheduled_publish_at && new Date(page.scheduled_publish_at) > new Date()) {
    notFound();
  }

  const blocks = (page.published_blocks as PublishedBlock[]) ?? [];

  return (
    <div className="pt-28 sm:pt-32 pb-24 bg-ivory text-charcoal">
      <div className="mx-auto max-w-4xl px-5 sm:px-8 space-y-12">
        <header className="space-y-3 border-b border-[var(--beibac-border)] pb-8">
          <p className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
            BEIBAC · {page.category}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl leading-tight">{page.title}</h1>
        </header>

        <div className="space-y-10">
          {blocks.map((blk) => (
            <section key={blk.id} className="space-y-3">
              {blk.heading && <h2 className="font-serif text-2xl sm:text-3xl">{blk.heading}</h2>}
              {blk.body && <p className="text-base text-charcoal-soft leading-relaxed whitespace-pre-wrap">{blk.body}</p>}
              {blk.ctaLabel && blk.ctaHref && (
                <Link href={blk.ctaHref} className="inline-block px-6 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em]">
                  {blk.ctaLabel}
                </Link>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
