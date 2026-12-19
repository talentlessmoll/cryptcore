import React, { useMemo, useState } from 'react';
import { ArrowUpLeft } from 'lucide-react';
import { TEXT_TRANSFORMS } from '../../lib/transforms';
import { utf8ToBytes } from '../../lib/bytes';
import {
  CopyButton,
  FieldLabel,
  MetricChip,
  Panel,
  SegmentedControl,
} from '../ui/Primitives';

export function TextTransform() {
  const [input, setInput] = useState('CryptCore Local Cryptographic Workbench');
  const [group, setGroup] = useState<'all' | 'case' | 'format' | 'lines'>('all');

  const stats = useMemo(() => {
    const trimmed = input.trim();
    return {
      chars: input.length,
      bytes: utf8ToBytes(input).length,
      words: trimmed ? trimmed.split(/\s+/).length : 0,
      lines: input ? input.split(/\r?\n/).length : 0,
    };
  }, [input]);

  const items = useMemo(
    () =>
      group === 'all'
        ? TEXT_TRANSFORMS
        : TEXT_TRANSFORMS.filter((t) => t.group === group),
    [group],
  );

  return (
    <div className="space-y-5 cc-rise">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Transform category"
          value={group}
          onChange={setGroup}
          options={[
            { value: 'all', label: 'All (14)' },
            { value: 'case', label: 'Case' },
            { value: 'format', label: 'Identifiers' },
            { value: 'lines', label: 'Lines' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <MetricChip label="chars" value={stats.chars} />
          <MetricChip label="words" value={stats.words} />
          <MetricChip label="lines" value={stats.lines} />
          <MetricChip label="bytes" value={stats.bytes} />
        </div>
      </div>

      <Panel className="p-4 sm:p-5">
        <FieldLabel htmlFor="transform-input">Input Text</FieldLabel>
        <textarea
          id="transform-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={4}
          placeholder="Type or paste text to transform..."
          className="w-full rounded-md border border-line bg-rail px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none resize-y"
        />
      </Panel>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {items.map((item) => {
          const result = input ? item.fn(input) : '';
          return (
            <Panel key={item.id} className="p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold font-mono text-ink">{item.label}</span>
                <div className="flex items-center gap-1.5">
                  {result && (
                    <button
                      type="button"
                      onClick={() => setInput(result)}
                      title="Use as input"
                      aria-label={`Apply ${item.label} back to input`}
                      className="p-1.5 rounded-md border border-line bg-surface-elevated text-ink-subtle hover:text-ink cursor-pointer"
                    >
                      <ArrowUpLeft className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <CopyButton value={result} size="xs" />
                </div>
              </div>
              <div className="rounded-md border border-line bg-rail px-3 py-2 font-mono text-xs text-ink-muted whitespace-pre-wrap break-all max-h-28 overflow-y-auto min-h-[2.75rem] select-all">
                {result || <span className="text-ink-subtle italic">No output</span>}
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
