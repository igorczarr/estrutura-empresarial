import { clientManifest } from "@/client";

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface BrandedEmailContent {
  title: string;
  previewText: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export function renderBrandedEmailHtml(content: BrandedEmailContent): string {
  const { brand } = clientManifest;
  const safeTitle = escapeHtml(content.title);
  const safeName = escapeHtml(brand.commercialName);
  const safeFooter = escapeHtml(brand.emailFooter);
  const safePreview = escapeHtml(content.previewText);

  const ctaBlock =
    content.ctaLabel && content.ctaHref
      ? `<div style="margin:24px 0 8px;">
           <a href="${escapeHtml(content.ctaHref)}" style="display:inline-block;padding:12px 20px;background:${brand.palette.primary};color:${brand.palette.primaryForeground};text-decoration:none;border-radius:6px;font-weight:600;font-size:14px;">
             ${escapeHtml(content.ctaLabel)}
           </a>
         </div>`
      : "";

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>${safeTitle}</title>
  </head>
  <body style="margin:0;padding:24px;background:${brand.palette.canvas};color:${brand.palette.ink};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <span style="display:none;max-height:0;overflow:hidden;">${safePreview}</span>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:${brand.palette.surface};border:1px solid ${brand.palette.border};border-radius:8px;overflow:hidden;">
      <tr>
        <td style="padding:20px 28px;border-bottom:1px solid ${brand.palette.border};">
          <strong style="font-size:16px;color:${brand.palette.primary};letter-spacing:-0.01em;">${safeName}</strong>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;font-size:15px;line-height:1.6;color:${brand.palette.ink};">
          <h1 style="margin:0 0 16px;font-size:20px;font-weight:600;color:${brand.palette.ink};">${safeTitle}</h1>
          ${content.bodyHtml}
          ${ctaBlock}
        </td>
      </tr>
      <tr>
        <td style="padding:18px 28px;background:${brand.palette.surfaceMuted};font-size:12px;color:${brand.palette.inkMuted};border-top:1px solid ${brand.palette.border};">
          ${safeFooter}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
