import { marked } from 'marked';
import DOMPurify from 'dompurify';

// Enforce safe external link attributes after sanitization to prevent reverse tabnabbing
if (typeof DOMPurify.addHook === 'function') {
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A' && node.hasAttribute('href')) {
      const href = node.getAttribute('href') || '';
      if (/^https?:\/\//i.test(href)) {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      }
    }
  });
}

marked.setOptions({
  gfm: true,
  breaks: true,
});

/**
 * Renders Markdown into sanitized HTML safe for v-html binding.
 * Replaces marked's removed `sanitize` option with DOMPurify.
 */
export function renderMarkdown(markdown) {
  if (!markdown || typeof markdown !== 'string') {
    return '';
  }
  const rawHtml = marked.parse(markdown);
  return DOMPurify.sanitize(rawHtml, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'iframe', 'object', 'embed', 'form', 'input', 'textarea', 'select', 'button'],
    FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick', 'onmouseover'],
  });
}

/**
 * Strips common Markdown syntax to obtain plain text.
 */
function stripMarkdownSyntax(line) {
  return line
    .replace(/^#{1,6}\s+/, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(`{1,3})([^`]+)\1/g, '$2')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/^>\s?/, '')
    .replace(/^[-*+]\s+/, '')
    .replace(/^\d+\.\s+/, '')
    .trim();
}

/**
 * Deterministically extracts a note title from Markdown without relying on DOM queries.
 */
export function extractTitle(markdown) {
  if (!markdown || typeof markdown !== 'string') {
    return 'Untitled';
  }
  const lines = markdown.split(/\r?\n/);

  // Prefer the first ATX heading (# Title)
  const headingLine = lines.find((line) => /^#{1,6}\s+\S/.test(line.trim()));
  if (headingLine) {
    const cleaned = stripMarkdownSyntax(headingLine.trim());
    if (cleaned) return cleaned.slice(0, 120);
  }

  // Fallback to first non-empty content line
  const firstLine = lines.find((line) => line.trim().length > 0);
  if (firstLine) {
    const cleaned = stripMarkdownSyntax(firstLine.trim());
    if (cleaned) return cleaned.slice(0, 120);
  }

  return 'Untitled';
}

/**
 * Extracts a clean plain-text preview excerpt from unencrypted Markdown.
 */
export function extractExcerpt(markdown, maxLength = 140) {
  if (!markdown || typeof markdown !== 'string') {
    return '';
  }
  const lines = markdown
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^```/.test(l) && !/^---+$/.test(l));

  // Skip the first heading line so the excerpt doesn't duplicate the title
  const bodyLines = lines.length > 1 && /^#{1,6}\s+/.test(lines[0])
    ? lines.slice(1)
    : lines;

  const plain = bodyLines
    .map(stripMarkdownSyntax)
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) {
    return plain;
  }
  return `${plain.slice(0, maxLength - 1).trimEnd()}…`;
}

/**
 * Computes word count, character count, and estimated reading time (handles Latin + CJK).
 */
export function estimateReadingStats(markdown) {
  if (!markdown || typeof markdown !== 'string') {
    return { words: 0, chars: 0, readingMinutes: 0 };
  }
  const trimmed = markdown.trim();
  if (!trimmed) {
    return { words: 0, chars: 0, readingMinutes: 0 };
  }
  const cjkMatches = trimmed.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || [];
  const withoutCjk = trimmed.replace(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, ' ');
  const latinWords = withoutCjk.split(/\s+/).filter(Boolean).length;
  const words = cjkMatches.length + latinWords;
  const readingMinutes = Math.max(1, Math.ceil(words / 220));

  return {
    words,
    chars: markdown.length,
    readingMinutes,
  };
}
