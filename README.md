# Test & County Cricket Stats

A statistics website for men's Tests since 2020 (England, South Africa, Australia, New Zealand and India) and the County Championship since 2022.

It's a plain static site with no build step: GitHub Pages serves these files as they are.

| File | What it is |
|---|---|
| `index.html` | The page: home, competition pages, player pages and the How it works guide |
| `style.css`, `site.css` | Shared table and chart styles; site layout |
| `app.js` | Tables, Compare, Best XI and charts, shared by both competitions. The rules that differ are in `COMP` near the top |
| `site.js` | Home page, player pages, search and page links |
| `tests.json` | Test figures, one entry per player per Test. The site works out every total from these |
| `county.json` | County Championship figures, one entry per player per match |

Mostly built from [Cricsheet](https://cricsheet.org) data, plus published scorecards for the latest Tests.
