# Kasni Coffee House: palette

Concept, made-up business. Made by Claude, checked by Junaid.

"Kasni" is the Urdu word for chicory, and also for the lilac colour of its flower. The palette starts
there: a dark plum ground, the lilac of the flower, a milk white, one turmeric yellow, and a little leaf
green.

| Name | Hex | Role |
|---|---|---|
| Kasni Plum | `#3A2240` | Main dark ground, main text colour on light grounds, the logo disc |
| Kasni Lilac | `#C3AEE6` | The flower; secondary ground; text on plum |
| Doodh | `#FBF6EE` | Light ground (menus, the case-study page), headline text on plum |
| Haldi | `#F2C14E` | The one warm accent: flower centre, rules, one word per layout |
| Neem | `#2F6A4F` | Leaves and small text on Doodh only; never large areas |
| Roast | `#1F1422` | Deepest tone for long body text on Doodh |

## Contrast ratios (computed, WCAG 2 formula)

Relative luminance from sRGB, ratio = (L1 + 0.05) / (L2 + 0.05). Computed on 2026-11-28 with a short
Python check (the same formula WCAG 2.2 uses). AA needs 4.5 for body text and 3.0 for large text
(24 px and up, or 18.66 px bold).

| Text on ground | Ratio | Use |
|---|---|---|
| Roast on Doodh | 16.52 | Body text. Passes AAA |
| Kasni Plum on Doodh | 13.16 | Headlines and body text. Passes AAA |
| Doodh on Kasni Plum | 13.16 | Headlines on plum. Passes AAA |
| Haldi on Kasni Plum | 8.44 | Accent words on plum. Passes AAA |
| Kasni Plum on Haldi | 8.44 | Text on the yellow post. Passes AAA |
| Kasni Lilac on Kasni Plum | 7.09 | Small text on plum. Passes AAA |
| Kasni Plum on Kasni Lilac | 7.09 | Text on lilac bands. Passes AAA |
| Neem on Doodh | 5.92 | Small notes and labels. Passes AA |
| Doodh on Neem | 5.92 | Buttons or tags in green. Passes AA |
| Neem on Haldi | 3.80 | Large text only (AA large) |
| Neem on Kasni Lilac | 3.19 | Large text only (AA large) |
| Neem on Kasni Plum | 2.22 | Fails. Do not set text this way |
| Kasni Lilac on Doodh | 1.86 | Fails. Decoration only |
| Haldi on Doodh | 1.56 | Fails. Decoration only, never text |

## Rules

- One ground per layout: Plum, Doodh, Lilac or Haldi. Never two light grounds side by side.
- Haldi is the accent. Use it for one word, one rule or one shape per layout, not for paragraphs.
- Neem is for leaves and small notes on Doodh. It fails on plum, so it never sits there as text.
- The offset "print" shadow behind headlines uses Lilac on plum or Doodh, or a mid plum `#7A5A8A`.
  It is decoration and is not counted in the contrast table.
