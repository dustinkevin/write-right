interface HighlightedDraftProps {
  text: string;
  targetSpan: string;
}

export function HighlightedDraft({ text, targetSpan }: HighlightedDraftProps) {
  const trimmedSpan = targetSpan.trim();
  if (!trimmedSpan) {
    return <p className="text-base text-slate-900 leading-relaxed whitespace-pre-wrap">{text}</p>;
  }

  let matchIndex = text.indexOf(trimmedSpan);
  if (matchIndex === -1) {
    matchIndex = text.toLowerCase().indexOf(trimmedSpan.toLowerCase());
  }

  if (matchIndex === -1) {
    return <p className="text-base text-slate-900 leading-relaxed whitespace-pre-wrap">{text}</p>;
  }

  const before = text.slice(0, matchIndex);
  const match = text.slice(matchIndex, matchIndex + trimmedSpan.length);
  const after = text.slice(matchIndex + trimmedSpan.length);

  return (
    <p className="text-base text-slate-900 leading-relaxed whitespace-pre-wrap">
      {before}
      <mark className="bg-amber-100 text-slate-950 px-1 py-0.5 rounded border-b-2 border-amber-600 font-medium">
        {match}
      </mark>
      {after}
    </p>
  );
}
