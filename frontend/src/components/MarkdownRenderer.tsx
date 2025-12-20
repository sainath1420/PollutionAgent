import React from 'react';

interface MarkdownRendererProps {
  content: string;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  // Simple markdown parser for basic formatting
  const parseMarkdown = (text: string): React.ReactNode[] => {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let currentParagraph: string[] = [];

    const processParagraph = () => {
      if (currentParagraph.length === 0) return;
      
      const paragraphText = currentParagraph.join(' ');
      const processed = processInlineMarkdown(paragraphText);
      elements.push(
        <p key={elements.length} className="mb-2 last:mb-0">
          {processed}
        </p>
      );
      currentParagraph = [];
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();
      
      // Empty line - end paragraph
      if (trimmed === '') {
        processParagraph();
        return;
      }

      // Headers
      if (trimmed.startsWith('## ')) {
        processParagraph();
        elements.push(
          <h2 key={elements.length} className="text-sm font-semibold text-slate-900 mt-3 mb-2 first:mt-0">
            {trimmed.substring(3)}
          </h2>
        );
        return;
      }

      if (trimmed.startsWith('### ')) {
        processParagraph();
        elements.push(
          <h3 key={elements.length} className="text-xs font-semibold text-slate-800 mt-2 mb-1">
            {trimmed.substring(4)}
          </h3>
        );
        return;
      }

      // List items
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        processParagraph();
        const listItem = trimmed.substring(2);
        elements.push(
          <li key={elements.length} className="ml-4 list-disc text-xs">
            {processInlineMarkdown(listItem)}
          </li>
        );
        return;
      }

      // Regular text
      currentParagraph.push(trimmed);
    });

    processParagraph();
    return elements;
  };

  const processInlineMarkdown = (text: string): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let key = 0;

    // Match **bold**, *italic*, and `code`
    const patterns = [
      { regex: /\*\*(.+?)\*\*/g, component: (match: string) => <strong key={key++} className="font-semibold">{match}</strong> },
      { regex: /\*(.+?)\*/g, component: (match: string) => <em key={key++} className="italic">{match}</em> },
      { regex: /`(.+?)`/g, component: (match: string) => <code key={key++} className="bg-slate-100 px-1 py-0.5 rounded text-xs font-mono">{match}</code> },
      { regex: /⚠️/g, component: () => <span key={key++} className="text-yellow-600">⚠️</span> },
    ];

    let currentText = text;
    const matches: Array<{ start: number; end: number; component: React.ReactNode; original: string }> = [];

    patterns.forEach(({ regex, component }) => {
      let match;
      regex.lastIndex = 0;
      while ((match = regex.exec(text)) !== null) {
        matches.push({
          start: match.index,
          end: match.index + match[0].length,
          component: component(match[1] || match[0]),
          original: match[0],
        });
      }
    });

    // Sort matches by start position
    matches.sort((a, b) => a.start - b.start);

    // Build the result
    matches.forEach((match) => {
      if (match.start > lastIndex) {
        parts.push(text.substring(lastIndex, match.start));
      }
      parts.push(match.component);
      lastIndex = match.end;
    });

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts.length > 0 ? parts : [text];
  };

  return (
    <div className="markdown-content">
      {parseMarkdown(content)}
    </div>
  );
}

