import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  PIPELINE_OPS,
  PIPELINE_PRESETS,
  PipelineOpId,
} from '../../lib/transforms';
import { CopyButton, FieldLabel, Panel, StatusBadge } from '../ui/Primitives';

interface Step {
  uid: string;
  opId: PipelineOpId;
  enabled: boolean;
}

interface SavedRecipe {
  id: string;
  name: string;
  ops: PipelineOpId[];
}

interface StepResult {
  uid: string;
  label: string;
  output: string;
  error?: string;
  enabled: boolean;
}

const STORAGE_KEY = 'cryptcore_recipes_v2';

const makeStep = (opId: PipelineOpId): Step => ({
  uid: `${opId}-${crypto.randomUUID().slice(0, 8)}`,
  opId,
  enabled: true,
});

export function PipelineStudio({
  notify,
}: {
  notify: (msg: string, tone?: 'signal' | 'caution' | 'danger') => void;
}) {
  const [input, setInput] = useState(PIPELINE_PRESETS[0].sampleInput);
  const [steps, setSteps] = useState<Step[]>(() =>
    PIPELINE_PRESETS[0].ops.map(makeStep),
  );
  const [results, setResults] = useState<StepResult[]>([]);
  const [finalOutput, setFinalOutput] = useState('');
  const [opFilter, setOpFilter] = useState('');
  const [saveName, setSaveName] = useState('');
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let cancelled = false;
    async function execute() {
      let current = input;
      const trace: StepResult[] = [];
      let failed = false;

      for (const step of steps) {
        const def = PIPELINE_OPS.find((o) => o.id === step.opId);
        if (!def) continue;
        if (!step.enabled) {
          trace.push({ uid: step.uid, label: def.label, output: current, enabled: false });
          continue;
        }
        if (failed) {
          trace.push({ uid: step.uid, label: def.label, output: '', error: 'Skipped due to earlier error', enabled: true });
          continue;
        }
        try {
          current = await def.run(current);
          trace.push({ uid: step.uid, label: def.label, output: current, enabled: true });
        } catch (e) {
          failed = true;
          trace.push({
            uid: step.uid,
            label: def.label,
            output: '',
            error: e instanceof Error ? e.message : 'Transform failed',
            enabled: true,
          });
        }
      }

      if (!cancelled) {
        setResults(trace);
        setFinalOutput(failed ? '' : current);
      }
    }
    execute();
    return () => {
      cancelled = true;
    };
  }, [input, steps]);

  const moveStep = (index: number, dir: -1 | 1) => {
    const next = [...steps];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setSteps(next);
  };

  const toggleStep = (uid: string) => {
    setSteps((prev) =>
      prev.map((s) => (s.uid === uid ? { ...s, enabled: !s.enabled } : s)),
    );
  };

  const removeStep = (uid: string) => {
    setSteps((prev) => prev.filter((s) => s.uid !== uid));
  };

  const loadPreset = (ops: PipelineOpId[], sample?: string) => {
    setSteps(ops.map(makeStep));
    if (sample !== undefined) setInput(sample);
  };

  const saveCurrentRecipe = () => {
    const name = saveName.trim();
    if (!name || steps.length === 0) return;
    const recipe: SavedRecipe = {
      id: crypto.randomUUID().slice(0, 8),
      name,
      ops: steps.map((s) => s.opId),
    };
    const next = [recipe, ...savedRecipes].slice(0, 12);
    setSavedRecipes(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSaveName('');
    notify(`Saved recipe "${name}".`, 'signal');
  };

  const deleteSaved = (id: string) => {
    const next = savedRecipes.filter((r) => r.id !== id);
    setSavedRecipes(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const filteredOps = PIPELINE_OPS.filter(
    (o) =>
      o.label.toLowerCase().includes(opFilter.trim().toLowerCase()) ||
      o.category.toLowerCase().includes(opFilter.trim().toLowerCase()),
  );

  return (
    <div className="space-y-5 cc-rise">
      {/* Presets bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-subtle mr-1">
          Presets:
        </span>
        {PIPELINE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => loadPreset(p.ops, p.sampleInput)}
            title={p.description}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-line bg-surface text-xs text-ink-muted hover:text-ink hover:border-line-strong cursor-pointer transition-colors"
          >
            <Zap className="w-3 h-3 text-signal" />
            {p.label}
          </button>
        ))}
        {savedRecipes.map((r) => (
          <div
            key={r.id}
            className="inline-flex items-center rounded-md border border-line bg-rail overflow-hidden"
          >
            <button
              type="button"
              onClick={() => loadPreset(r.ops)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-ink-muted hover:text-ink cursor-pointer"
            >
              <Bookmark className="w-3 h-3 text-caution" />
              {r.name}
            </button>
            <button
              type="button"
              onClick={() => deleteSaved(r.id)}
              aria-label={`Delete recipe ${r.name}`}
              className="px-1.5 py-1.5 text-ink-subtle hover:text-danger border-l border-line cursor-pointer"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Main 3-column instrument layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Operation Library */}
        <Panel className="xl:col-span-3 p-4 space-y-3">
          <FieldLabel htmlFor="op-search">Operations</FieldLabel>
          <input
            id="op-search"
            type="text"
            value={opFilter}
            onChange={(e) => setOpFilter(e.target.value)}
            placeholder="Filter (e.g. hex, gzip)..."
            className="w-full rounded-md border border-line bg-rail px-3 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none"
          />
          <div className="space-y-1 max-h-64 xl:max-h-[420px] overflow-y-auto pr-1">
            {filteredOps.map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => setSteps((s) => [...s, makeStep(op.id)])}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border border-transparent hover:border-line hover:bg-surface-elevated text-left transition-colors cursor-pointer group"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-ink truncate">{op.label}</div>
                  <div className="text-[10px] font-mono text-ink-subtle">{op.category}</div>
                </div>
                <Plus className="w-3.5 h-3.5 text-ink-subtle group-hover:text-signal shrink-0" />
              </button>
            ))}
          </div>
        </Panel>

        {/* Active Recipe Stack */}
        <Panel className="xl:col-span-4 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <FieldLabel>Active Pipeline ({steps.length})</FieldLabel>
            {steps.length > 0 && (
              <button
                type="button"
                onClick={() => setSteps([])}
                className="text-[11px] text-ink-subtle hover:text-danger cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {steps.length === 0 ? (
            <div className="rounded-md border border-dashed border-line-strong bg-rail px-4 py-10 text-center text-xs text-ink-subtle">
              Click any operation on the left to add steps. Outputs flow top-to-bottom.
            </div>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {steps.map((step, idx) => {
                const trace = results[idx];
                return (
                  <div
                    key={step.uid}
                    className={`rounded-md border p-2.5 space-y-1.5 ${
                      !step.enabled
                        ? 'border-line bg-rail/50 opacity-55'
                        : trace?.error
                        ? 'border-danger/40 bg-danger-soft/40'
                        : 'border-line bg-rail'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] font-mono text-ink-subtle w-4">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-xs font-medium text-ink truncate">
                          {trace?.label ?? step.opId}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveStep(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move step up"
                          className="p-1 text-ink-subtle hover:text-ink disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveStep(idx, 1)}
                          disabled={idx === steps.length - 1}
                          aria-label="Move step down"
                          className="p-1 text-ink-subtle hover:text-ink disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStep(step.uid)}
                          aria-label={step.enabled ? 'Disable step' : 'Enable step'}
                          className="p-1 text-ink-subtle hover:text-ink cursor-pointer"
                        >
                          {step.enabled ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeStep(step.uid)}
                          aria-label="Remove step"
                          className="p-1 text-ink-subtle hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {trace?.error ? (
                      <p className="text-[11px] font-mono text-danger truncate pl-6">
                        {trace.error}
                      </p>
                    ) : (
                      <p className="text-[11px] font-mono text-ink-subtle truncate pl-6">
                        {trace?.output || '—'}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Save recipe locally */}
          <div className="pt-2 border-t border-line flex gap-2">
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Save recipe name..."
              className="flex-1 min-w-0 rounded-md border border-line bg-rail px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none"
            />
            <button
              type="button"
              onClick={saveCurrentRecipe}
              disabled={!saveName.trim() || steps.length === 0}
              className="px-3 py-1.5 rounded-md border border-line bg-surface-elevated text-xs font-medium text-ink hover:border-signal/50 disabled:opacity-40 cursor-pointer"
            >
              Save
            </button>
          </div>
        </Panel>

        {/* Input / Output */}
        <Panel className="xl:col-span-5 p-4 space-y-4">
          <div>
            <FieldLabel htmlFor="pipe-input">Pipeline Input</FieldLabel>
            <textarea
              id="pipe-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={5}
              placeholder="Enter source text..."
              className="w-full rounded-md border border-line bg-rail px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-none resize-y"
            />
          </div>

          <div>
            <FieldLabel
              htmlFor="pipe-output"
              right={
                <div className="flex items-center gap-2">
                  {steps.length > 0 && (
                    <StatusBadge tone={finalOutput || !results.some((r) => r.error) ? 'signal' : 'danger'}>
                      {results.some((r) => r.error) ? 'Error' : `${steps.filter((s) => s.enabled).length} steps`}
                    </StatusBadge>
                  )}
                  <CopyButton value={finalOutput} size="xs" />
                </div>
              }
            >
              Final Output
            </FieldLabel>
            <textarea
              id="pipe-output"
              readOnly
              value={finalOutput}
              rows={6}
              placeholder="Pipeline result appears here..."
              className="w-full rounded-md border border-line bg-rail px-3.5 py-2.5 font-mono text-sm text-ink focus:outline-none resize-y"
            />
          </div>
        </Panel>
      </div>
    </div>
  );
}
