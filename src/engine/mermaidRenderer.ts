import mermaid from 'mermaid';
import type { PdfTheme } from '../themes/types';

let renderSeq = 0;

export interface MermaidColorOverrides {
  paperBg: string;
  inkPrimary: string;
  inkMuted: string;
  ruleColor: string;
}

export async function renderMermaidInContainer(
  container: HTMLElement,
  theme: PdfTheme,
  colors: MermaidColorOverrides,
): Promise<void> {
  const blocks = Array.from(container.querySelectorAll<HTMLElement>('.mermaid-block[data-mermaid]'));
  if (blocks.length === 0) return;

  const { paperBg, inkPrimary, inkMuted, ruleColor } = colors;

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'loose',
    theme: 'base',
    fontFamily: theme.mermaidFont,
    flowchart: { htmlLabels: true, curve: 'basis' },
    themeVariables: {
      background: paperBg,
      primaryColor: paperBg,
      primaryBorderColor: inkPrimary,
      primaryTextColor: inkPrimary,
      secondaryColor: paperBg,
      secondaryBorderColor: inkMuted,
      secondaryTextColor: inkPrimary,
      tertiaryColor: paperBg,
      lineColor: inkMuted,
      textColor: inkPrimary,
      mainBkg: paperBg,
      nodeBorder: inkPrimary,
      clusterBkg: paperBg,
      clusterBorder: ruleColor,
      edgeLabelBackground: paperBg,
      fontFamily: theme.mermaidFont,
      fontSize: '12.5px',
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
      document.getElementById(`d${id}`)?.remove();
    }
  }
}
