import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Copy, Check, Pin, PinOff, Dices } from 'lucide-react';

/** Shows the seed of the current manifest, with copy and pin (a pinned seed repeats on regenerate). */
export default function SeedBadge({ seed, pinned, onTogglePin }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(seed);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked (insecure context / permissions): the seed is still on screen to copy by hand
    }
  };

  return (
    <div className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 rounded-lg border border-slate-700" data-testid="seed-badge">
      <Dices className="w-4 h-4 text-slate-500" />
      <span className="text-xs text-slate-400 mr-1">Seed</span>
      <span className="text-xs font-mono text-slate-200 select-all">{seed}</span>
      <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400 hover:text-white" onClick={copy} aria-label="Copy seed" title="Copy seed">
        {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={`h-6 w-6 ${pinned ? 'text-blue-400' : 'text-slate-400 hover:text-white'}`}
        onClick={onTogglePin}
        aria-label={pinned ? 'Unpin seed' : 'Pin seed'}
        title={pinned ? 'Pinned: regenerating repeats this manifest. Click to unpin.' : 'Pin: regenerating repeats this manifest'}
      >
        {pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
      </Button>
    </div>
  );
}
