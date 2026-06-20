import { toPng } from 'html-to-image';

export interface ExportOptions {
  scale?: number;
  quality?: number;
  filename?: string;
}

export async function exportCanvasToPng(
  element: HTMLElement | SVGElement,
  options: ExportOptions = {},
): Promise<void> {
  const { scale = 2, quality = 0.95, filename = `作文导图_${new Date().toISOString().slice(0, 10)}.png` } = options;

  try {
    const dataUrl = await toPng(element as HTMLElement, {
      pixelRatio: scale,
      quality,
      backgroundColor: '#f5f0e6',
      cacheBust: true,
    });

    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error('导出 PNG 失败：', err);
    throw err;
  }
}
