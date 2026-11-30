import {
  renderMarkdown,
  extractTitle,
  extractExcerpt,
  estimateReadingStats,
} from '@/utils/markdown';

describe('Markdown Utils & XSS Sanitization', () => {
  it('sanitizes XSS script tags and inline event handlers', () => {
    const malicious = '# Title\n\n<script>alert("xss")</script><img src="x" onerror="alert(1)">';
    const html = renderMarkdown(malicious);

    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
    expect(html).toContain('<h1>Title</h1>');
  });

  it('blocks javascript: protocol links and hardens external links', () => {
    const md = '[bad](javascript:alert(1)) and [good](https://example.com)';
    const html = renderMarkdown(md);

    expect(html).not.toContain('javascript:');
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
  });

  it('extracts title deterministically from headings or plain text', () => {
    expect(extractTitle('# Hello **World**\nBody text')).toBe('Hello World');
    expect(extractTitle('First line without heading\nSecond line')).toBe('First line without heading');
    expect(extractTitle('   \n  ')).toBe('Untitled');
  });

  it('extracts clean excerpt skipping the title heading', () => {
    const md = '# My Title\n\nThis is **bold** body text with a [link](https://example.com).';
    expect(extractExcerpt(md)).toBe('This is bold body text with a link.');
  });

  it('computes reading stats for both Latin and CJK text', () => {
    const stats = estimateReadingStats('Hello world 你好世界');
    expect(stats.words).toBe(6);
    expect(stats.readingMinutes).toBe(1);
  });
});
