"use client";

import { useMemo, useState } from "react";

import {
  findTemplate,
  SITUATIONS,
  STRUCTURES,
  structuresAvailableFor,
  type SituationCode,
  type StructureCode,
  type Template,
} from "@/lib/coldEmailTemplates";

type Props = {
  onSelect?: (template: Template | null) => void;
};

export function TemplateSelector({ onSelect }: Props) {
  const [situation, setSituation] = useState<SituationCode | null>(null);
  const [structure, setStructure] = useState<StructureCode | null>(null);

  const availableStructures = useMemo(
    () => (situation ? structuresAvailableFor(situation) : new Set<StructureCode>()),
    [situation],
  );

  const template = situation && structure ? findTemplate(situation, structure) : null;

  function pickSituation(s: SituationCode) {
    setSituation(s);
    if (structure && !structuresAvailableFor(s).has(structure)) {
      setStructure(null);
      onSelect?.(null);
    } else if (structure) {
      onSelect?.(findTemplate(s, structure));
    }
  }

  function pickStructure(f: StructureCode) {
    setStructure(f);
    if (situation) onSelect?.(findTemplate(situation, f));
  }

  function reset() {
    setSituation(null);
    setStructure(null);
    onSelect?.(null);
  }

  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">
            Pick a template ({SITUATIONS.length} × {STRUCTURES.length} matrix)
          </h2>
          <p className="mt-0.5 text-xs text-neutral-600">
            Two questions narrow 12 proven structures down to one. Optional —
            skip if you just want the default.
          </p>
        </div>
        {(situation || structure) && (
          <button
            type="button"
            onClick={reset}
            className="rounded border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-600 hover:bg-neutral-50"
          >
            Reset
          </button>
        )}
      </header>

      <div className="space-y-4">
        <Question
          number={1}
          label="목적이 무엇인가?"
          done={!!situation}
        >
          <div className="grid gap-2 sm:grid-cols-4">
            {SITUATIONS.map((s) => (
              <OptionButton
                key={s.code}
                code={s.code}
                label={s.label}
                helper={s.helper}
                active={situation === s.code}
                onClick={() => pickSituation(s.code)}
              />
            ))}
          </div>
        </Question>

        <Question
          number={2}
          label="상대에 대해 아는 정보는?"
          done={!!structure}
          disabled={!situation}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {STRUCTURES.map((f) => {
              const available = !situation || availableStructures.has(f.code);
              return (
                <OptionButton
                  key={f.code}
                  code={f.code}
                  label={f.label}
                  helper={f.helper}
                  active={structure === f.code}
                  disabled={!situation || !available}
                  dim={situation != null && !available}
                  onClick={() => pickStructure(f.code)}
                  fullWidth
                />
              );
            })}
          </div>
          {situation && (
            <p className="mt-2 text-[11px] text-neutral-500">
              회색 옵션은 <strong>{SITUATIONS.find((s) => s.code === situation)?.label}</strong>{" "}
              매트릭스에 ◎ 조합이 없는 구조 — 다른 목적에서만 권장됨.
            </p>
          )}
        </Question>

        {template && <TemplateCard template={template} />}
      </div>
    </section>
  );
}

function Question({
  number,
  label,
  children,
  done,
  disabled,
}: {
  number: number;
  label: string;
  children: React.ReactNode;
  done?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className={disabled ? "opacity-50" : ""}>
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-700">
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full border text-[11px] ${
            done
              ? "border-emerald-500 bg-emerald-500 text-white"
              : "border-neutral-300 bg-white text-neutral-600"
          }`}
        >
          {done ? "✓" : number}
        </span>
        Q{number}. {label}
      </div>
      {children}
    </div>
  );
}

function OptionButton({
  code,
  label,
  helper,
  active,
  disabled,
  dim,
  onClick,
  fullWidth,
}: {
  code: string;
  label: string;
  helper: string;
  active?: boolean;
  disabled?: boolean;
  dim?: boolean;
  onClick: () => void;
  fullWidth?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      className={`text-left rounded-md border px-3 py-2 transition ${
        fullWidth ? "w-full" : ""
      } ${
        active
          ? "border-neutral-900 bg-neutral-900 text-white"
          : dim
            ? "border-neutral-200 bg-neutral-50 text-neutral-400 cursor-not-allowed"
            : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400"
      } disabled:cursor-not-allowed`}
    >
      <div className="flex items-baseline gap-1.5">
        <span
          className={`text-[10px] font-mono ${
            active ? "text-neutral-300" : "text-neutral-500"
          }`}
        >
          {code}
        </span>
        <span className="text-sm font-semibold">{label}</span>
      </div>
      <div
        className={`mt-0.5 text-xs ${
          active ? "text-neutral-200" : "text-neutral-600"
        }`}
      >
        {helper}
      </div>
    </button>
  );
}

function TemplateCard({ template }: { template: Template }) {
  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-700">
            {template.id}
          </div>
          <div className="text-sm font-semibold text-neutral-900">{template.name}</div>
        </div>
        <span className="rounded-full border border-emerald-300 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
          ◎ matched
        </span>
      </div>

      <p className="mt-2 text-xs text-neutral-700">
        <strong className="font-semibold text-neutral-900">When to use:</strong>{" "}
        {template.whenToUse}
      </p>

      <div className="mt-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-600">
          Subject pattern
        </div>
        <code className="mt-1 block rounded bg-white px-2 py-1 text-xs text-neutral-800">
          {template.subjectPattern}
        </code>
      </div>

      <div className="mt-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-600">
          Required fields ({template.requiredFields.length})
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {template.requiredFields.map((f) => (
            <code
              key={f}
              className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[11px] text-neutral-700"
            >
              {f}
            </code>
          ))}
        </div>
      </div>
    </div>
  );
}
