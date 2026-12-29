import React from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Clock } from "lucide-react";
import {
  getArticleBySlug,
  getPublicArticles,
  getRelatedArticles,
} from "@/lib/repositories/content";
import { buildPageMetadata, getArticleJsonLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { JournalArticleClient } from "@/components/pages/JournalArticleClient";

export function generateStaticParams() {
  return getPublicArticles().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) {
    return buildPageMetadata({
      title: "Article Not Found",
      description: "Requested BEIBAC journal article could not be found.",
      path: `/journal/${slug}`,
    });
  }
  return buildPageMetadata({
    title: `${article.title} — BEIBAC Journal`,
    description: article.description,
    path: `/journal/${article.slug}`,
    keywords: article.tags,
    ogImage: article.coverImage?.src,
  });
}

export default async function JournalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  const related = getRelatedArticles(article);
  const articleJsonLd = getArticleJsonLd(article);

  return (
    <article className="pt-28 sm:pt-32 pb-24 bg-ivory text-charcoal">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12 space-y-12">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Journal", href: "/journal" },
            { name: article.title, href: `/journal/${article.slug}` },
          ]}
        />

        <header className="space-y-6 pb-10 hairline-b max-w-4xl">
          <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.18em]">
            <span className="px-3 py-1 bg-burgundy text-ivory font-medium">
              {article.category}
            </span>
            <span className="text-charcoal-soft">{article.editorialLabel}</span>
            <span className="inline-flex items-center gap-1 text-charcoal-soft">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {article.readingTimeMinutes} min read
            </span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-charcoal leading-[1.06]">
            {article.title}
          </h1>

          <p className="text-lg text-charcoal-soft leading-relaxed">
            {article.excerpt}
          </p>

          <p className="text-xs uppercase tracking-[0.16em] text-charcoal-soft">
            By {article.authorLabel} · Original BEIBAC Editorial
          </p>

          <JournalArticleClient article={article} />
        </header>

        {article.coverImage && (
          <figure className="space-y-2">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-ivory-warm border border-[var(--beibac-border)]">
              <Image
                src={article.coverImage.src}
                alt={article.coverImage.alt}
                fill
                priority
                sizes="(max-width: 1200px) 100vw, 1100px"
                className="object-cover"
              />
            </div>
            {article.coverImage.caption && (
              <figcaption className="text-xs text-charcoal-soft">
                {article.coverImage.caption}
              </figcaption>
            )}
          </figure>
        )}

        {/* Body + Sticky Table of Contents */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Table of Contents */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28 bg-ivory-warm border border-[var(--beibac-border)] p-6 space-y-4 no-print">
            <p className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
              Contents
            </p>
            <nav aria-label="Table of contents">
              <ol className="space-y-2.5 text-sm">
                {article.sections.map((sec, idx) => (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      className="text-charcoal-soft hover:text-burgundy transition-colors flex items-baseline gap-2.5"
                    >
                      <span className="text-xs font-mono text-gold-muted">
                        0{idx + 1}
                      </span>
                      <span>{sec.heading}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          {/* Editorial Sections */}
          <div className="lg:col-span-8 space-y-12">
            {article.sections.map((sec) => (
              <section
                key={sec.id}
                id={sec.id}
                className="space-y-4 scroll-mt-28"
              >
                <h2 className="font-serif text-3xl sm:text-4xl text-charcoal leading-snug">
                  {sec.heading}
                </h2>
                {sec.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-base sm:text-[1.06rem] text-charcoal-soft leading-[1.8]"
                  >
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>

        {/* Related Articles */}
        {related.length > 0 && (
          <section className="pt-14 hairline-t space-y-6 no-print">
            <h2 className="font-serif text-3xl text-charcoal">
              Further Reading
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {related.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/journal/${rel.slug}`}
                  className="group p-6 bg-ivory-warm border border-[var(--beibac-border)] hover:border-burgundy transition-colors space-y-2"
                >
                  <p className="text-xs uppercase tracking-[0.18em] text-burgundy">
                    {rel.category} · {rel.readingTimeMinutes} min read
                  </p>
                  <h3 className="font-serif text-2xl text-charcoal group-hover:text-burgundy transition-colors">
                    {rel.title}
                  </h3>
                  <p className="text-sm text-charcoal-soft line-clamp-2">
                    {rel.excerpt}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
