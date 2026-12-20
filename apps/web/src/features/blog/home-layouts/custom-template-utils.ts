const FORBIDDEN_TAGS = new Set([
  'SCRIPT',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'LINK',
  'META',
  'BASE',
  'STYLE',
  'FORM',
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'BUTTON',
]);

function escapeHtml(raw: unknown): string {
  const s = raw == null ? '' : String(raw);
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getByPath(ctx: Record<string, unknown>, path: string): unknown {
  const parts = path.trim().split('.');
  let cur: unknown = ctx;
  for (const part of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

export function renderTemplate(template: string, ctx: Record<string, unknown>): string {
  let out = template;
  const blockRe = /\{\{([#^])([a-zA-Z0-9_.]+)\}\}([\s\S]*?)\{\{\/\2\}\}/g;
  for (let pass = 0; pass < 6 && blockRe.test(out); pass += 1) {
    out = out.replace(blockRe, (_match, mode: string, key: string, inner: string) => {
      const val = getByPath(ctx, key);
      if (mode === '^') {
        const empty =
          val === undefined ||
          val === null ||
          val === false ||
          val === '' ||
          (Array.isArray(val) && val.length === 0);
        return empty ? renderTemplate(inner, ctx) : '';
      }
      if (Array.isArray(val)) {
        return val
          .map((item, idx) => {
            const itemCtx =
              item && typeof item === 'object'
                ? { ...ctx, ...(item as Record<string, unknown>), index: idx + 1 }
                : { ...ctx, value: item, index: idx + 1 };
            return renderTemplate(inner, itemCtx);
          })
          .join('');
      }
      if (val && typeof val === 'object') {
        return renderTemplate(inner, { ...ctx, ...(val as Record<string, unknown>) });
      }
      return val ? renderTemplate(inner, ctx) : '';
    });
  }

  return out.replace(/\{\{([a-zA-Z0-9_.]+)\}\}/g, (_match, key: string) => {
    const val = getByPath(ctx, key);
    return escapeHtml(val);
  });
}

export function sanitizeHtml(rawHtml: string): string {
  if (typeof window === 'undefined' || !rawHtml) return '';
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');

  const cleanNode = (el: Element) => {
    for (const child of Array.from(el.children)) {
      if (FORBIDDEN_TAGS.has(child.tagName.toUpperCase())) {
        child.remove();
        continue;
      }
      for (const attr of Array.from(child.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim();
        if (name.startsWith('on') || name === 'srcdoc') {
          child.removeAttribute(attr.name);
          continue;
        }
        if (
          (name === 'href' || name === 'src' || name === 'poster') &&
          (/^\s*javascript:/i.test(val) || /^\s*data:text\/html/i.test(val))
        ) {
          child.removeAttribute(attr.name);
        }
      }
      cleanNode(child);
    }
  };

  cleanNode(doc.body);
  return doc.body.innerHTML;
}

export function sanitizeAndScopeSiteCss(
  rawCss: string,
  colors?: { primaryColor?: string | null; accentColor?: string | null },
): string {
  if (!rawCss.trim()) return '';
  const primary = colors?.primaryColor || '#172554';
  const accent = colors?.accentColor || '#d97706';
  const withColors = rawCss
    .replace(/\{\{\s*school\.primaryColor\s*\}\}/g, primary)
    .replace(/\{\{\s*school\.accentColor\s*\}\}/g, accent);
  const cleaned = withColors
    .replace(/@import[^;]*;/gi, '')
    .replace(/expression\s*\(/gi, '')
    .replace(/url\(\s*(['"]?)\s*javascript:[^)]*\)/gi, 'none')
    .replace(/(^|[\s,}])(:root|html|body)(?=[\s,{:])/gi, '$1.simschool-custom-site');
  return `@scope (.simschool-custom-site) {\n${cleaned}\n}`;
}

export function renderSanitizedCustomBlock(rawHtml: string, ctx: Record<string, unknown>): string {
  if (!rawHtml.trim()) return '';
  return sanitizeHtml(renderTemplate(rawHtml, ctx));
}
