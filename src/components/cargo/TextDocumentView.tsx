import React from 'react';

/** A text document on screen: the exact string that is printed and copied, in a fixed-width block. */
export default function TextDocumentView({ text, id }: { text: string; id: string }) {
  return (
    <pre id={id} className="bg-white text-black p-6 font-mono text-[12px] leading-tight whitespace-pre overflow-x-auto">
      {text}
    </pre>
  );
}
