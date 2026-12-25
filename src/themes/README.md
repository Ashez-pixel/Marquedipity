# 风格包扩展指南

新增一套 PDF 风格只需 2 步：

1. 在 `src/themes/styles/` 下新建 `<theme-id>.css`，所有规则限定在 `.pdf-document[data-theme='<theme-id>']` 下，优先使用 CSS 变量覆盖 `--bg-paper`、`--ink-primary`、`--accent-primary`、`--font-display`、`--font-body` 等。
2. 在 `src/themes/index.ts` 导入 CSS（`import xxxCss from './styles/<theme-id>.css?raw';`）并追加到 `BUILTIN_THEMES` 数组。

临时微调或导入他人分享的 CSS 样式，也可直接在界面右上角 **风格库 → 自定义样式** 中粘贴保存（自动缓存在本地浏览器）。
