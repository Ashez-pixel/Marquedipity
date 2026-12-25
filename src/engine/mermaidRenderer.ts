import mermaid from 'mermaid';
import type { PdfTheme } from '../themes/types';

let renderSeq = 0;

export async function renderMermaidInContainer(
  container: HTMLElement,
  theme: PdfTheme,
  inkSaver: boolean,
): Promise<void> {
  const blocks = Array.from(container.querySelectorAll<HTMLElement>('.mermaid-block[data-mermaid]'));
  if (blocks.length === 0) return;

  const paperBg = inkSaver ? '#FFFFFF' : theme.paperBg;
  const surfaceBg = inkSaver ? '#F8FAFC' : theme.surfaceBg;

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'loose',
    theme: 'base',
    fontFamily: theme.mermaidFont,
    flowchart: { htmlLabels: true, curve: 'basis' },
    themeVariables: {
      background: paperBg,
      primaryColor: surfaceBg,
      primaryBorderColor: theme.accentPrimary,
      primaryTextColor: theme.inkPrimary,
      secondaryColor: paperBg,
      secondaryBorderColor: theme.accentSecondary,
      secondaryTextColor: theme.inkPrimary,
      tertiaryColor: surfaceBg,
      lineColor: theme.accentPrimary,
      textColor: theme.inkPrimary,
      mainBkg: surfaceBg,
      nodeBorder: theme.accentPrimary,
      clusterBkg: paperBg,
      clusterBorder: theme.ruleColor,
      edgeLabelBackground: paperBg,
      fontFamily: theme.mermaidFont,
      fontSize: '13px',
    },
  });

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  for (const block of blocks) {
    const encoded = block.getAttribute('data-mermaid');
    if (!encoded) continue;
    let code = '';
    try {
      code = decodeURIComponent(encoded);
    } catch {
      continue;
    }

    const id = `marquedipity-mermaid-${++renderSeq}`;
    try {
      const { svg } = await mermaid.render(id, code);
      block.innerHTML = svg;
      block.setAttribute('data-rendered', 'true');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      block.innerHTML = `<div class="mermaid-error">Mermaid 语法错误：${msg.replace(/</g, '&lt;')}</div>`;
      // Clean up any stray temp element Mermaid may have appended to body
      document.getElementById(`d${id}`)?.remove();
    }
  }
}
