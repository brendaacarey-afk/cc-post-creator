import { toPng } from "html-to-image";
import JSZip from "jszip";

const filter = (node: HTMLElement) => !(node instanceof HTMLElement && node.dataset && "exportHide" in node.dataset);

export async function nodeToPng(node: HTMLElement): Promise<string> {
  // Render twice: the first pass warms image and font caches (a known html-to-image quirk on Safari).
  await toPng(node, { pixelRatio: 3, cacheBust: false, filter }).catch(() => undefined);
  return toPng(node, { pixelRatio: 3, cacheBust: false, filter });
}

export function downloadUrl(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function downloadZip(files: { name: string; dataUrl: string }[], filename: string) {
  const zip = new JSZip();
  for (const f of files) zip.file(f.name, f.dataUrl.split(",")[1], { base64: true });
  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  downloadUrl(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "mockup"
  );
}
