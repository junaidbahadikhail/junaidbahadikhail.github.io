# Kasni Coffee House: type

Concept, made-up business. Made by Claude, checked by Junaid.

The kit uses three kinds of lettering. Two are fonts from Google Fonts under the SIL Open Font License
1.1 (OFL). The third is lettering drawn for this kit, so it needs no licence at all.

## 1. Young Serif (headings in running text)

- Designer: Bastien Sozeau, NoirBlancRouge. Licence: SIL OFL 1.1.
- Source: https://fonts.google.com/specimen/Young+Serif , https://github.com/noirblancrouge/YoungSerif
- One weight (Regular). It is heavy and round, close in feel to old shop signs.
- Use for: menu section titles, page headings, the case-study page headings, names of drinks in
  running text.
- Sizes: 24 px and up on screen, 14 pt and up in print. Sentence case. Never all caps.
- Do not: set body text in it, add fake bold or italic, track it out.

## 2. Figtree (body and small text)

- Designer: Erik Kennedy. Licence: SIL OFL 1.1.
- Source: https://fonts.google.com/specimen/Figtree , https://github.com/erikdkennedy/figtree
- A clean, friendly sans with weights 300 to 900.
- Use for: menu descriptions, captions, the website body, opening hours, small print.
- Weights: 400 for body, 600 for labels, 800 for short calls to action. 16 px minimum for body on screen.
- Line length 45 to 70 characters. Line height 1.5 for body.

## 3. Kasni Line (the logo and poster lettering)

- A monoline capital alphabet with round ends, drawn as SVG paths in `build/make_kit.py`.
- Made for this kit, so the logo and every post and thumbnail carry no font file and no font licence.
- Capitals only. Used for the logo, headlines on posts and thumbnails, and short labels.
- Stroke weight scales with size: about 12 to 18 units on a 100-unit cap height.
- The offset shadow (the "print" look) is a second copy shifted down and right by about 6 percent of
  the cap height.
- Covers A to Z and . , : - / and the middle dot. No digits yet; draw them before using prices or times.

## Pairing rules

- A layout uses Kasni Line for the headline, then Figtree for everything else. Young Serif replaces Kasni
  Line only in long documents (menus, the website) where a headline needs lower-case letters.
- Never mix Young Serif and Kasni Line in the same line.
- Fallbacks on the web: Young Serif falls back to Georgia, serif; Figtree falls back to
  "Segoe UI", system-ui, sans-serif.

## Note on the rendered images

The PNG posts and thumbnails were rendered on this PC with every network lookup blocked, so no font was
fetched. They use only Kasni Line, which is drawn as paths, so they look the same anywhere.
The case-study page `index.html` asks Google Fonts for Young Serif and Figtree when it is opened online,
and falls back to the system fonts above when it is offline.
