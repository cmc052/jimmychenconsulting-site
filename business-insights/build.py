#!/usr/bin/env python3
"""Generate the static Business Insights landing page and article routes.

Edit articles.json, then run: python business-insights/build.py
Article sections support headings, paragraphs, lists, tables, figures, chart and
calculator widgets (small local ES modules), downloads, references, acknowledgments,
and related links.
"""

from __future__ import annotations

import html
import json
import re
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DATA_PATH = HERE / "articles.json"
MANIFEST_PATH = HERE / ".generated-pages.json"
DISCLAIMER = (
    "The business cases presented here are developed for educational and illustrative "
    "purposes. Unless otherwise indicated, business scenarios and datasets are fictional "
    "and do not represent actual client engagements. Illustrative photographs are "
    "generated using OpenAI's image generation capabilities."
)


def esc(value: Any) -> str:
    return html.escape(str(value or ""), quote=True)


def nav_link(href: str, label: str, active: bool = False) -> str:
    current = ' aria-current="page"' if active else ""
    return f'<a href="{esc(href)}"{current}>{esc(label)}</a>'


def render_header() -> str:
    links = [
        nav_link("/#services", "Services"),
        nav_link("/#experience", "Selected Work"),
        nav_link("/#process", "How I Work"),
        nav_link("/#about", "About"),
        nav_link("/research.html", "Research"),
        nav_link("/business-insights", "Business Insights", active=True),
        nav_link("/#contact", "Contact"),
        '<a class="social-link" href="https://www.linkedin.com/in/chun-miin-jimmy-chen-91302421/" aria-label="LinkedIn profile" target="_blank" rel="noopener"><i class="fa-brands fa-linkedin" aria-hidden="true"></i></a>',
    ]
    return f"""
<header class="site-header">
  <div class="container site-nav">
    <a href="/" aria-label="Jimmy Chen Consulting home"><img class="site-logo" src="/images/JCC_logo.png" alt="Jimmy Chen Consulting logo" width="270" height="70"></a>
    <nav class="nav-links" aria-label="Main navigation">{''.join(links)}</nav>
  </div>
</header>"""


def render_footer() -> str:
    return """
<footer class="site-footer"><div class="container">© 2026 Jimmy Chen Consulting. All rights reserved.</div></footer>"""


def page_shell(
    title: str,
    description: str,
    content: str,
    *,
    page_class: str,
    extra_stylesheet: str = "",
) -> str:
    extra_stylesheet_html = (
        f'  <link rel="stylesheet" href="{esc(extra_stylesheet)}">\n'
        if extra_stylesheet
        else ""
    )
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(description)}">
  <link rel="icon" type="image/png" href="/images/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&amp;display=swap" rel="stylesheet">
  <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" rel="stylesheet">
  <link rel="stylesheet" href="/business-insights/insights.css">
{extra_stylesheet_html}</head>
<body class="{esc(page_class)}">
{render_header()}
{content}
{render_footer()}
</body>
</html>
"""


def render_landing(articles: list[dict[str, Any]]) -> str:
    cards = []
    for index, article in enumerate(articles):
        loading = 'loading="eager" fetchpriority="high"' if index == 0 else 'loading="lazy"'
        cards.append(
            f"""<a class="insight-card" href="/business-insights/{esc(article['slug'])}" aria-label="{esc(article['title'])}">
  <img src="{esc(article['image'])}" alt="{esc(article['imageAlt'])}" width="1672" height="941" {loading}>
  <div class="insight-card__body">
    <p class="insight-card__category">{esc(article['category'])}</p>
    <h2>{esc(article['title'])}</h2>
    <p class="insight-card__description">{esc(article['description'])}</p>
  </div>
</a>"""
        )
    content = f"""<main class="container page-main">
  <section class="page-intro" aria-labelledby="insights-title">
    <h1 id="insights-title">Better Business Decisions Start with Better Questions.</h1>
    <p>Explore practical business challenges and discover how data and analytical thinking can help solve them.</p>
  </section>
  <section class="insights-grid" aria-label="Business insights articles">
    {''.join(cards)}
  </section>
  <p class="page-disclaimer"><em>{esc(DISCLAIMER)}</em></p>
</main>"""
    return page_shell(
        "Business Insights | Jimmy Chen Consulting",
        "Practical business challenges explored through data and analytical thinking.",
        content,
        page_class="insights-landing",
    )


def render_section(block: dict[str, Any]) -> str:
    """Render an optional content block; empty sections keep launch pages concise."""
    kind = block.get("type")
    text = esc(block.get("text"))
    if kind == "heading":
        level = 3 if block.get("level") == 3 else 2
        return f"<h{level}>{text}</h{level}>"
    if kind == "paragraph":
        return f"<p>{text}</p>"
    if kind == "list":
        tag = "ol" if block.get("ordered") else "ul"
        items = "".join(f"<li>{esc(item)}</li>" for item in block.get("items", []))
        return f"<{tag}>{items}</{tag}>"
    if kind == "table":
        headers = "".join(f"<th scope=\"col\">{esc(cell)}</th>" for cell in block.get("headers", []))
        rows = "".join(
            "<tr>" + "".join(f"<td>{esc(cell)}</td>" for cell in row) + "</tr>"
            for row in block.get("rows", [])
        )
        caption = f"<caption>{esc(block.get('caption'))}</caption>" if block.get("caption") else ""
        return f'<div class="table-scroll"><table>{caption}<thead><tr>{headers}</tr></thead><tbody>{rows}</tbody></table></div>'
    if kind == "figure":
        caption = f"<figcaption>{esc(block.get('caption'))}</figcaption>" if block.get("caption") else ""
        return f'<figure><img src="{esc(block.get("src"))}" alt="{esc(block.get("alt"))}" loading="lazy">{caption}</figure>'
    if kind in ("chart", "calculator"):
        module = esc(block.get("module"))
        config = esc(json.dumps(block.get("config", {}), separators=(",", ":")))
        label = esc(block.get("label") or kind.capitalize())
        return (
            f'<section class="article-widget" aria-label="{label}">'
            f'<div class="article-widget__mount" data-widget-type="{kind}" '
            f'data-widget-module="{module}" data-widget-config="{config}"></div></section>'
        )
    if kind == "download":
        return f'<p><a href="{esc(block.get("url"))}" download>{text or esc(block.get("label") or "Download resource")}</a></p>'
    if kind == "embed":
        # Trusted HTML is allowed only in this maintainer-edited static content file.
        return f'<div class="article-embed">{block.get("html", "")}</div>'
    return ""


def render_article(article: dict[str, Any], articles_by_slug: dict[str, dict[str, Any]]) -> str:
    sections = "".join(render_section(section) for section in article.get("sections", []))
    content_file = article.get("contentFile")
    if content_file:
        content_path = (HERE / content_file).resolve()
        if not content_path.is_relative_to(HERE.resolve()):
            raise ValueError(f"Article content must stay inside {HERE}: {content_file!r}")
        if not content_path.is_file():
            raise FileNotFoundError(f"Missing article content: {content_file}")
        sections = content_path.read_text(encoding="utf-8")
    calculators = "".join(
        render_section({"type": "calculator", **calculator})
        for calculator in article.get("calculators", [])
    )
    downloads = "".join(
        render_section({"type": "download", **resource})
        for resource in article.get("downloads", [])
    )
    references = article.get("references", [])
    if references:
        references_html = (
            '<section class="article-references"><h2>References</h2><ol>'
            + "".join(f"<li>{esc(reference)}</li>" for reference in references)
            + "</ol></section>"
        )
    else:
        references_html = ""
    acknowledgments = article.get("acknowledgments", [])
    acknowledgments_html = (
        '<section class="article-references"><h2>Acknowledgments</h2><ul>'
        + "".join(f"<li>{esc(item)}</li>" for item in acknowledgments)
        + "</ul></section>"
        if acknowledgments
        else ""
    )
    related = []
    for slug in article.get("relatedArticles", []):
        item = articles_by_slug.get(slug)
        if item and item.get("status") == "published":
            related.append(
                f'<li><a href="/business-insights/{esc(slug)}">{esc(item["title"])}</a></li>'
            )
    related_html = (
        '<nav class="article-related" aria-label="Related articles"><h2>Related articles</h2><ul>'
        + "".join(related)
        + "</ul></nav>"
        if related
        else ""
    )
    metadata = []
    if article.get("showAuthor") and article.get("author"):
        metadata.append(f"By {esc(article['author'])}")
    if article.get("publishedDate"):
        metadata.append(f"Published {esc(article['publishedDate'])}")
    if article.get("updatedDate"):
        metadata.append(f"Updated {esc(article['updatedDate'])}")
    metadata_html = (
        f'      <p class="article-metadata">{" · ".join(metadata)}</p>'
        if metadata
        else ""
    )
    soon_html = (
        '    <p class="coming-soon"><strong>Full analysis coming soon.</strong></p>'
        if article.get("comingSoon", False)
        else ""
    )
    article_open = '<article class="case-study">' if content_file else "<article>"
    module_script = ""
    module_path = article.get("module")
    if module_path:
        local_module = (ROOT / module_path.lstrip("/")).resolve()
        if not local_module.is_relative_to(ROOT.resolve()) or not local_module.is_file():
            raise FileNotFoundError(f"Missing or invalid article module: {module_path}")
        module_script = f'<script type="module" src="{esc(module_path)}"></script>'
    article_category = esc(article.get("articleCategory") or article["category"])
    article_subtitle = esc(article.get("subtitle") or article["description"])
    header_description = (
        f'      <p class="article-description">{article_subtitle}</p>'
        if content_file
        else ""
    )
    header_extra_html = "\n".join(
        item for item in (header_description, metadata_html) if item
    )
    if not content_file and not header_extra_html:
        header_extra_html = "      "
    image_description = (
        ""
        if content_file
        else f'    <p class="article-description">{esc(article["description"])}</p>'
    )
    widget_script = ""
    if "data-widget-module=" in sections + calculators:
        widget_script = """<script type="module">
  for (const mount of document.querySelectorAll("[data-widget-module]")) {
    const modulePath = mount.dataset.widgetModule;
    if (!modulePath) continue;
    import(modulePath).then(({ mountWidget }) => {
      if (typeof mountWidget === "function") mountWidget(mount, JSON.parse(mount.dataset.widgetConfig || "{}"));
    }).catch((error) => console.error("Article widget failed to load.", error));
  }
</script>"""
    content = f"""<main class="article-main">
  <a class="back-link" href="/business-insights">← Business Insights</a>
  {article_open}
    <header class="article-header">
      <p class="article-category">{article_category}</p>
      <h1>{esc(article['title'])}</h1>
{header_extra_html}
    </header>
    <img class="article-featured-image" src="{esc(article['image'])}" alt="{esc(article['imageAlt'])}" width="1672" height="941" fetchpriority="high">
{image_description}
{soon_html}
    <div class="article-content">{sections}{calculators}{downloads}{references_html}{acknowledgments_html}{related_html}</div>
  </article>
</main>
{widget_script}"""
    if module_script:
        content = content.replace("</main>", f"</main>\n{module_script}", 1)
    return page_shell(
        f"{article['title']} | Business Insights | Jimmy Chen Consulting",
        article["description"],
        content,
        page_class="insight-article",
        extra_stylesheet=article.get("stylesheet", ""),
    )


def build() -> None:
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    articles = data.get("articles", [])
    slugs = [article.get("slug", "") for article in articles]
    if len(slugs) != len(set(slugs)):
        raise ValueError("Article slugs must be unique.")
    for article in articles:
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", article.get("slug", "")):
            raise ValueError(f"Invalid article slug: {article.get('slug')!r}")
        if article.get("status") not in ("draft", "published"):
            raise ValueError(f"Invalid status for {article['slug']!r}")
        if not (ROOT / article["image"].lstrip("/")).is_file():
            raise FileNotFoundError(f"Missing article image: {article['image']}")

    published = [article for article in articles if article["status"] == "published"]
    by_slug = {article["slug"]: article for article in articles}
    pages: dict[str, str] = {
        "business-insights/index.html": render_landing(published)
    }
    for article in published:
        relative = f"business-insights/{article['slug']}/index.html"
        pages[relative] = render_article(article, by_slug)

    previous: set[str] = set()
    if MANIFEST_PATH.exists():
        previous = set(json.loads(MANIFEST_PATH.read_text(encoding="utf-8")))
    for stale in previous - pages.keys():
        stale_path = ROOT / stale
        if stale_path.is_file() and stale_path.parent != HERE:
            stale_path.unlink()
            try:
                stale_path.parent.rmdir()
            except OSError:
                pass

    for relative, page in pages.items():
        destination = ROOT / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(page, encoding="utf-8")
    MANIFEST_PATH.write_text(json.dumps(sorted(pages), indent=2) + "\n", encoding="utf-8")
    print(f"Generated {len(pages)} static Business Insights pages.")


if __name__ == "__main__":
    build()
