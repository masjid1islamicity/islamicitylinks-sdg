import React from 'react';

interface MarkdownMessageProps {
  content: string;
  isUser?: boolean;
}

function isSafeHref(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderInline(text: string, isUser: boolean): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  // Match links [text](url), bold **text**, inline code `code`, or italic *text*
  const pattern = /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    if (match[2] && match[3]) {
      const href = match[3];
      if (isSafeHref(href)) {
        tokens.push(
          <a
            key={`lnk-${keyIdx++}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={`underline font-semibold ${
              isUser
                ? 'text-white hover:text-emerald-100'
                : 'text-[#2E7D32] dark:text-[#4CAF50] hover:opacity-80'
            }`}
          >
            {match[2]}
          </a>
        );
      } else {
        tokens.push(match[2]);
      }
    } else if (match[4]) {
      tokens.push(
        <strong key={`b-${keyIdx++}`} className="font-bold">
          {match[4]}
        </strong>
      );
    } else if (match[5]) {
      tokens.push(
        <code
          key={`c-${keyIdx++}`}
          className={`px-1.5 py-0.5 rounded font-mono text-[11px] ${
            isUser
              ? 'bg-white/20 text-white'
              : 'bg-[#DDE6DD] dark:bg-[#141814] text-[#1F3D22] dark:text-[#81C784]'
          }`}
        >
          {match[5]}
        </code>
      );
    } else if (match[6]) {
      tokens.push(
        <em key={`i-${keyIdx++}`} className="italic">
          {match[6]}
        </em>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

export const MarkdownMessage: React.FC<MarkdownMessageProps> = ({ content, isUser = false }) => {
  const lines = content.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i++;
      continue;
    }

    // Markdown table block
    if (line.startsWith('|') && line.endsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }

      if (tableLines.length >= 2) {
        const parseRow = (row: string) =>
          row
            .slice(1, -1)
            .split('|')
            .map((cell) => cell.trim());

        const headers = parseRow(tableLines[0]);
        const hasSeparator = /^[\s|:-]+$/.test(tableLines[1]);
        const dataRows = tableLines.slice(hasSeparator ? 2 : 1).map(parseRow);

        elements.push(
          <div key={`tbl-${i}`} className="my-2 overflow-x-auto rounded-lg border border-[#D8DFD8] dark:border-[#2D332D]">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#DDE6DD] dark:bg-[#141814] font-bold">
                  {headers.map((h, idx) => (
                    <th key={idx} className="px-2.5 py-1.5 border-b border-[#D8DFD8] dark:border-[#2D332D]">
                      {renderInline(h, isUser)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dataRows.map((row, rIdx) => (
                  <tr key={rIdx} className="border-b last:border-b-0 border-[#D8DFD8]/60 dark:border-[#2D332D]/60">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-2.5 py-1.5">
                        {renderInline(cell, isUser)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    // Headings
    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={`h3-${i}`} className="font-bold text-xs mt-2.5 mb-1 text-[#1F3D22] dark:text-[#81C784]">
          {renderInline(line.slice(4), isUser)}
        </h4>
      );
      i++;
      continue;
    }
    if (line.startsWith('## ')) {
      elements.push(
        <h3 key={`h2-${i}`} className="font-extrabold text-[13px] mt-2.5 mb-1 text-[#1F3D22] dark:text-[#81C784]">
          {renderInline(line.slice(3), isUser)}
        </h3>
      );
      i++;
      continue;
    }
    if (line.startsWith('# ')) {
      elements.push(
        <h2 key={`h1-${i}`} className="font-extrabold text-sm mt-2.5 mb-1 text-[#1F3D22] dark:text-[#81C784]">
          {renderInline(line.slice(2), isUser)}
        </h2>
      );
      i++;
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        listItems.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      elements.push(
        <ul key={`ul-${i}`} className="list-disc pl-4 space-y-1 my-1.5">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item, isUser)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        listItems.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      elements.push(
        <ol key={`ol-${i}`} className="list-decimal pl-4 space-y-1 my-1.5">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item, isUser)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line)) {
      elements.push(<hr key={`hr-${i}`} className="my-2 border-[#D8DFD8] dark:border-[#2D332D]" />);
      i++;
      continue;
    }

    // Regular paragraph
    elements.push(
      <p key={`p-${i}`} className="leading-relaxed my-1">
        {renderInline(line, isUser)}
      </p>
    );
    i++;
  }

  return <div className="space-y-0.5 text-xs">{elements}</div>;
};
