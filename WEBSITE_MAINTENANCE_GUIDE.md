# Jimmy Chen Consulting Website Maintenance Guide

This guide describes the current static website and how to make local changes safely. It does not change the live website, GitHub branches, Netlify settings, or the GoDaddy domain.

## 1. How the site is organized

- `index.html` contains the homepage, including the consultation form and the Business Insights cards.
- `research.html` is the research page.
- `styles.css` styles the homepage and research page.
- `images/` contains the site's logo, favicon, article photographs, and other images.
- `business-insights/articles.json` stores Business Insights card details and each article's page configuration.
- `business-insights/build.py` generates the Business Insights landing page and published article pages.
- `business-insights/insights.css` styles the shared Business Insights pages.
- `business-insights/product-profitability/content.html` contains the product-profitability article narrative and exhibit markup.
- `business-insights/product-profitability/case-data.json` contains the case's illustrative values, chart anchors, example transaction matrix, financial defaults, network, and synthetic dashboard rows.
- `business-insights/product-profitability/visuals.js` builds the SVG figures, interactive calculators, matrix, and dashboard in the browser.
- `business-insights/case-study.css` styles the long-form article and its responsive exhibits.
- `business-insights/product-profitability/index.html` is generated output. Edit the source files above, then rebuild it; do not use the generated page as the main editing source.

The Business Insights pages are static files. The article uses browser-native JavaScript and SVG; it does not add a framework, database, or charting dependency.

## 2. Edit the product-profitability case

1. Make a working copy or create a Git branch before changing files.
2. Edit the article wording, section order, references, captions, or non-interactive exhibit markup in `business-insights/product-profitability/content.html`.
3. Edit the illustrative chart points, basket values, financial defaults, network, example transaction matrix, or synthetic dashboard rows in `business-insights/product-profitability/case-data.json`.
4. Edit chart drawing, interaction behavior, validation, or calculations in `business-insights/product-profitability/visuals.js`.
5. Edit article layout and responsive styling in `business-insights/case-study.css`. Shared Business Insights page styles belong in `business-insights/insights.css`.
6. Keep the repeated figures in the narrative and no-JavaScript fallback tables consistent with `case-data.json`. In particular, changing a number may require updating both the dataset and the explanatory copy in `content.html`.
7. From the repository root, regenerate the static pages:

   ```sh
   python business-insights/build.py
   ```

8. Open the product-profitability route in Replit Preview and verify the desktop, tablet, and phone layouts. Also test the calculators, matrix-cell controls, dashboard filters and sorting, article table of contents, and consultation link.

The main discontinuation calculator's default values are in `case-data.json` under `financialDefaults`. The matching initial values shown when JavaScript is disabled are in the calculator markup in `content.html`.

## 3. Numerical checks to repeat after data edits

The example currently uses illustrative assumptions, not a transaction-level dataset:

- The Pareto anchors imply 80% of revenue from the first 1,000 of 5,000 products and 5% from the last 2,500. The generated 5,000-item illustration is descending and is constructed to match those segment totals; it is not presented as observed retailer data.
- The $8 item is shown in an illustrative $120 average basket. Across 24 associated baskets, that is $192 direct revenue, $2,688 associated other-product revenue, and $2,880 total basket revenue.
- The default financial calculator uses $192 direct revenue, $2,688 associated other-product revenue, margins of 35% and 40%, $180 avoidable savings, and 15% associated sales lost. The modeled net annual impact is −$48.48 and the break-even associated sales-loss level is about 10.49%.
- The standalone association-rule example uses 10,000 hypothetical transactions and yields 0.4% joint support, 40% confidence A → B, 8% confidence B → A, and lift 8.
- The default five-row binary transaction matrix must produce the co-occurrence matrix shown in the article.

Do not describe synthetic values, conceptual network links, or scenario estimates as measured customer behavior or paid consulting results. Do not interpret co-purchasing as causal impact.

## 4. Maintain the other Business Insights cards and pages

Card titles, descriptions, image paths, categories, and article metadata are in `business-insights/articles.json`. The landing page displays entries whose `status` is `published`, in the order they appear in that file. Keep each article's `slug` unique and use lowercase letters, numbers, and hyphens.

The existing landing page includes four cards:

- `product-profitability`
- `inventory-management`
- `employee-scheduling`
- `sales-and-profitability`

The article title on the product-profitability card remains in `articles.json`; its full article body is kept in `product-profitability/content.html`.

The generator currently creates output for published articles. A draft with `status: "draft"` will not appear in the generated landing page. To preview a draft with this generator, change its status locally to `published`, rebuild, and do not push that temporary change until you intend the card to be included.

Changing an article's slug changes its URL. If you remove an entry, `build.py` removes generated routes previously recorded in `business-insights/.generated-pages.json`; review that change before proceeding.

The generic generator also supports section blocks such as headings, paragraphs, lists, tables, figures, chart/calculator mounts, downloads, and maintainer-authored HTML embeds. The product-profitability page uses its dedicated HTML content file and local JavaScript module.

## 5. Add or replace images and downloadable resources

- Keep website images under `images/` unless a resource belongs specifically to a Business Insights article.
- Use a descriptive filename and update the relevant image path and alt text in `business-insights/articles.json`.
- Keep the original existing logo and image paths unless you deliberately intend to replace an asset.
- Use an optimized image format and check it at desktop and mobile sizes. Do not use the supplied screenshots of charts as chart artwork; the article draws its charts from local illustrative data.
- Do not add a download link until the file exists at the linked path and has been checked. The current article lists future resources as planned and has no empty download buttons.

To add a real downloadable workbook, dataset, or script, place the finished file in the site repository, add a working link in the article, and test the link in Preview. Avoid putting confidential business or customer data in public website files.

## 6. References and source changes

The references are listed in `business-insights/product-profitability/content.html`. Check the publication record, authors, year, page range, and DOI or publisher link before changing a citation. The case's fictional values and proposed screening framework are not sourced from those references.

## 7. Preview and publishing safely

The Replit project workflow serves the repository as static files with:

```sh
python -m http.server 5000 --bind 0.0.0.0
```

Use the Replit Preview pane to review local changes after rebuilding the Business Insights pages. A successful Replit Preview does not confirm that Netlify accepts a production submission or that a GitHub branch is connected to a deployment.

The repository contains no `netlify.toml` and no `.github/workflows` deployment workflow. Those files being absent does not prove that Netlify is disconnected; deployment may be configured in the Netlify account. Before pushing or merging any change:

1. Open the website's Netlify project and verify the connected GitHub repository, production branch, build command, publish directory, deploy-preview settings, and form settings.
2. Confirm whether a push to the working branch creates only a deploy preview or can update production.
3. Review the Replit Preview and any Netlify deploy preview.
4. Only push, merge, or publish after receiving explicit approval for that step.

The project does not contain enough information to confirm the live Netlify site's settings or production branch. Do not assume that a GitHub push is harmless or that it automatically publishes; check the Netlify account first. The GoDaddy domain and DNS configuration are managed outside these files and should not be changed as part of article maintenance.

## 8. GitHub and recovery

- Check the branch name and changed-file list before committing.
- Keep article development on a non-production branch until the preview is approved.
- Avoid committing unrelated or confidential files.
- Review generated HTML along with the source changes before a commit.
- Do not push, merge into the production branch, or trigger a production deploy without explicit approval.
- If an edit breaks a page, restore the affected files from the last known-good Git commit or Replit checkpoint. Rebuild and preview again before continuing.

This guide and the local article changes do not themselves publish or deploy the site.
