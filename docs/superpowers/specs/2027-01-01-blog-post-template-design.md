# Blog post template: Carbon article layout

Status: approved

## Why

The blog post page (`themes/bs-carbon/layouts/blog/single.html`) doesn't follow Carbon. The posts are long guides (9 to 14 sections, 7 to 16 code blocks), so readers jump around and need a good overview, readable code and sources to check.

Carbon has no blog post pattern. This design uses its typography and component rules, plus Carbon for IBM.com for the table of contents, page header and related cards.

## Goals

- Contents on the left that stay in view and mark the current section.
- A list of references for every post, under the contents.
- Code, tables and text styled as Carbon does, in all four themes.
- Works on phones and in English, Spanish and Romanian.

## Not part of this

- The blog list page, project pages and comments.
- Translating the posts, changing their text, or publishing them (all 13 are drafts).
- New cover images and publishing dates. The owner adds those.
- A share button. Carbon has none.

## Approaches

| | Trade-off |
|---|---|
| **A. Contents on the left (chosen)** | Carbon's own position. The text starts further right than the title. |
| B. One centred column | Calmest, but no overview while reading. |
| C. Contents on the right | Smallest change, but not where Carbon puts it. |

## Design

### Layout

Desktop (992 px and wider):

```
Home / Blog /
[Security] [Backend] [Web Development]
Web Security Fundamentals: OWASP Top 10 Explained
Short description of the post
9 April 2026 · 7 min read
--------------------------------------------------------
On this page            Introduction
| Introduction
# A01: Broken Access
| A02: Cryptographic    Text, code and tables in a
| ...                   the full width of the column
| Conclusion

References
OWASP Top 10:2021 ↗
owasp.org
MDN: Content Security Policy ↗
developer.mozilla.org
--------------------------------------------------------
Related posts           [card]  [card]
                                        [back to top]
```

Smaller screens, in this order: header, contents (folded, opens on tap), text, references, related posts.

### Header

- Path: Home / Blog. Replaces the "All writing" link and the "BLOG" label.
- Tags are labels, not links, as Carbon says.
- Description from the post's `description`.
- The cover (`media`) fills the header behind the text, under a black gradient that is solid on the left. The header is dark in every theme. Posts without a cover keep the site's grid background. Visitors who ask for less motion see a still of Giphy covers.
- The date is hidden when a post has none. Today it shows "1 January 0001".

### Contents

- Second-level headings only, as now.
- The current section is marked while scrolling.
- Left out when a post has fewer than two sections.

### References

Written at the top of each post:

```yaml
references:
  - title: OWASP Top 10:2021
    url: https://owasp.org/Top10/
```

- Each entry shows the title as a link, with the site's name below it. Plain addresses without a title keep working.
- Contents and references stay in view together. If they are taller than the screen, that column scrolls by itself.
- On smaller screens they come after the text, where readers expect sources.
- Without references, the heading is left out.
- First content: 3 to 5 sources for each of the 13 posts, mainly official documentation. Every link is opened and checked against the post. The owner reviews the list.

### Text, code and tables

- Body text 16/24 px. Headings 28/36 px and 20/28 px, regular weight.
- Code blocks: Carbon's layer background, 16 px padding, language name, copy button that confirms "Copied". Colours follow the site theme. They scroll sideways when needed. Works for the `highlight` shortcode, which all posts use, and for normal Markdown code blocks.
- Tables: Carbon data table style. They scroll sideways on phones.
- Quotes and inline code use Carbon colours.

### End of post

- Two related posts, chosen by shared tags and keywords, using the existing post card. Left out when fewer than two match.
- Back to top button, bottom right, on pages longer than three screens. It stays clear of the cookie dialog.

### Search and sharing

Each post gets its own page title and description, and its cover as preview image. Today every post uses the site's general ones.

## Constraints

- Hugo 0.111.2, locally and on Netlify.
- New styles go in `static/css/site.css`. `styles.min.css` is overwritten by `copy.sh`.
- No new libraries. Interface texts go in the three `i18n` files.
- Works with the keyboard, and contents, text and references work without JavaScript. Respects reduced motion.

## Left to the builder

File structure, exact code colours within Carbon's palette (readable contrast in all four themes), and how the current section is detected.

## Done when

- All 13 posts look right in the four themes, from 320 to 1920 px wide, without sideways page scrolling.
- Every reference link opens, and the production build has no errors.
- Project pages look the same as before. The blog list only gets the new pagination (see the end).

## Added later: pagination of the lists

- Carbon pagination bar with page numbers, attached to the cards as one block. Used by the blog and project lists.
- Left: which posts are shown, out of how many. Right: previous, page numbers, next. More than seven pages are shortened with "…".
- 9 posts or 3 projects per page. Left out when everything fits on one page.
- No "Items per page" menu: it would need JavaScript and adds little for a short list.
