"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useFiltered } from "@/lib/selectors";
import { useStore } from "@/lib/store";
import { SignalItem } from "../SignalItem";
import { Button, Empty, inputCls } from "../ui";

// Bodies for the overview panels (the Panel wrapper supplies the card and header).

export function SignalsBody() {
  const { signals } = useFiltered();
  return (
    <>
      {signals.length === 0 ? (
        <Empty title="No signals" hint="Nothing matches the current filters." />
      ) : (
        <ul className="divide-y divide-line">
          {signals.slice(0, 6).map((s) => (
            <li key={s.id}>
              <SignalItem s={s} compact />
            </li>
          ))}
        </ul>
      )}
      <Link href="/market-intelligence" className="mt-2 inline-flex items-center gap-1 text-[15px] font-medium text-primary-deep hover:underline">
        View all signals ({signals.length}) <ArrowRight size={16} />
      </Link>
    </>
  );
}

export function PipelineBody() {
  const { opps } = useFiltered();
  const stages = useStore((s) => s.stages);
  const max = Math.max(1, ...stages.map((st) => opps.filter((o) => o.stage === st.id).length));
  return (
    <>
      <ul className="space-y-1.5">
        {stages.map((st) => {
          const n = opps.filter((o) => o.stage === st.id).length;
          return (
            <li key={st.id}>
              <Link href={`/pipeline?stage=${st.id}`} className="group relative flex items-center justify-between overflow-hidden rounded-xl border border-line px-3 py-2 text-[15px] hover:border-line-strong">
                <span className="absolute inset-y-0 left-0 opacity-20 transition-opacity group-hover:opacity-30" style={{ width: `${(n / max) * 100}%`, background: st.color }} aria-hidden />
                <span className="relative flex items-center gap-2 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: st.color }} aria-hidden />
                  {st.name}
                </span>
                <span className="relative font-semibold tabular-nums">{n}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href="/pipeline" className="mt-3 inline-flex items-center gap-1 text-[15px] font-medium text-primary-deep hover:underline">
        Open Pipeline <ArrowRight size={16} />
      </Link>
    </>
  );
}

export function WhiteboardBody() {
  const boards = useStore((s) => s.boards);
  const add = useStore((s) => s.addWhiteboardItem);
  const [text, setText] = useState("");
  const [board, setBoard] = useState(boards[0]);
  return (
    <>
      <p className="mb-3 text-sm text-muted">Turn market signals into opportunities, briefs and plans.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          const [title, ...rest] = text.trim().split("\n");
          add({ board, kind: "note", title: title.slice(0, 80), body: rest.join("\n") || (title.length > 80 ? title : "") });
          setText("");
        }}
        className="space-y-2"
      >
        <label className="sr-only" htmlFor="wb-quick">
          Quick note
        </label>
        <textarea id="wb-quick" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Quick note — first line becomes the title" className={inputCls} />
        <div className="flex gap-2">
          <select aria-label="Board" value={board} onChange={(e) => setBoard(e.target.value)} className={inputCls}>
            {boards.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <Button type="submit" disabled={!text.trim()}>
            Add
          </Button>
        </div>
      </form>
      <Link href="/whiteboard" className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-primary px-4 py-2.5 font-medium text-white hover:bg-primary-deep">
        Open Whiteboard <ArrowRight size={16} />
      </Link>
    </>
  );
}
