# Marquedipity

Paste AI Markdown responses and turn them into publication-grade, searchable PDFs for both **desktop** and **mobile** reading.

把 AI 回答直接粘贴为可印刷、可检索、支持电脑与手机双版式的精美 PDF。

## Features

- **7 curated themes + custom CSS**: `极简灵动` (Google Sans Flex Light), `学术论文` (three-line booktabs, theorem/proof), `素雅信笺` (warm rice paper & vermilion seal), `复古铅印` (archival double rules), `瑞士杂志` (high-contrast grid & pull quotes), `咨询简报` (navy header & KPI cards), `精装典籍` (ivory monograph & fleurons).
- **Stepless variable font weights**: Continuous `100–900` sliders for heading and body weights plus `ROND` roundness (`0–100`) when variable fonts (`Google Sans Flex`, `Noto Sans SC`) are present.
- **Desktop + Mobile PDF output**:
  - `电脑版`: `A4 / B5 / Letter`
  - `手机分页`: `105 × 186mm` (9:16 portrait, reflowed multi-column & KPI cards)
  - `手机长页`: continuous single-page vector PDF
- **Rich Markdown gadgets**: Smart HTML → Markdown paste, KaTeX math (`$...$`, `\(...\)`, `$$...$$`, `\[...\]`) + `mhchem` chemistry, Mermaid inline SVG diagrams, 15 callout boxes, `:::kpi`, `:::columns`, `:::timeline`, `:::card`, `<details>` auto-open on print, badges, footnotes, and manual page breaks.

## Development

```bash
npm install
npm run dev       # Browser studio (Vite + local API)
npm run build     # Typecheck + production bundle
npm run start     # Serve built dist/ + PDF export server
```

## Desktop Packaging

```bash
npm run build:win      # Windows portable .exe
npm run build:win:dir  # Fast unpacked Windows build (release/win-unpacked)
npm run build:mac      # macOS .dmg (arm64 + x64, run on macOS or GitHub Actions)
```

> Local variable fonts placed under `resources/fonts/` are bundled automatically into desktop builds. Binary font files are ignored by Git to keep the repository lightweight.

## Adding New Themes

See [`src/themes/README.md`](./src/themes/README.md), or paste/import custom CSS directly inside **风格库 → 自定义样式（CSS）**.

## License

[MIT](./LICENSE) © 2026 Ashez-pixel
