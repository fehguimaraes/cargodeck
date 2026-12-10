import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { formatQuantity, labelsOf } from './DangerousGoods';
import type { DgLine } from './DangerousGoods';

/** The dangerous goods a ULD carries: UN number, name, class, quantity, and what the NOTOC will say about it. */
export default function DgLines({ lines }: { lines?: DgLine[] }) {
  if (!lines || lines.length === 0) return null;

  return (
    <div className="bg-amber-900/30 border border-amber-800 rounded p-2 space-y-2" data-testid="dg-lines">
      <div className="flex items-center gap-2 text-xs text-amber-400">
        <AlertTriangle className="w-3 h-3" />
        DANGEROUS GOODS
      </div>
      {lines.map((line, i) => (
        <div key={i} className="text-xs text-amber-100 space-y-0.5">
          <p>
            <span className="font-mono font-bold">{line.un}</span> {line.psn}
          </p>
          <p className="text-amber-300">
            Class {labelsOf(line).join(' + ')}
            {line.pg ? ` · PG ${line.pg}` : ''}
            {' · '}{formatQuantity(line)}
            {' · '}PI {line.pi}
            {' · '}ERG {line.erg}
            {line.cao ? ' · CARGO AIRCRAFT ONLY' : ''}
          </p>
          <p className="text-amber-400/80">{line.notoc ? 'On the NOTOC' : 'Not on the NOTOC'}{line.note ? `: ${line.note}` : ''}</p>
        </div>
      ))}
    </div>
  );
}
