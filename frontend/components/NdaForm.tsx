"use client";

import type {
  ConfidentialityTerm,
  MndaTerm,
  NdaFormData,
  Party,
} from "@/lib/nda";

interface NdaFormProps {
  data: NdaFormData;
  onChange: (next: NdaFormData) => void;
}

const labelClass = "block text-sm font-medium text-navy mb-1.5";
const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy shadow-sm outline-none transition focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/30 placeholder:text-slate-400";
const sectionHeadingClass =
  "text-xs font-bold uppercase tracking-wider text-brand-blue";

function Field(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className={labelClass}>{props.label}</span>
      <input
        type={props.type ?? "text"}
        className={inputClass}
        value={props.value}
        placeholder={props.placeholder}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </label>
  );
}

function PartyFieldset(props: {
  legend: string;
  party: Party;
  onChange: (next: Party) => void;
}) {
  const { party, onChange } = props;
  const set = (patch: Partial<Party>) => onChange({ ...party, ...patch });
  return (
    <fieldset className="space-y-3">
      <legend className={sectionHeadingClass}>{props.legend}</legend>
      <Field
        label="Company"
        value={party.company}
        placeholder="Acme, Inc."
        onChange={(company) => set({ company })}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Signatory name"
          value={party.signatoryName}
          placeholder="Jane Doe"
          onChange={(signatoryName) => set({ signatoryName })}
        />
        <Field
          label="Title"
          value={party.title}
          placeholder="CEO"
          onChange={(title) => set({ title })}
        />
      </div>
      <Field
        label="Notice address (email or postal)"
        value={party.noticeAddress}
        placeholder="legal@acme.com"
        onChange={(noticeAddress) => set({ noticeAddress })}
      />
    </fieldset>
  );
}

export default function NdaForm({ data, onChange }: NdaFormProps) {
  const set = (patch: Partial<NdaFormData>) => onChange({ ...data, ...patch });

  const setMndaTerm = (term: MndaTerm) => set({ mndaTerm: term });
  const setConfidentiality = (term: ConfidentialityTerm) =>
    set({ confidentialityTerm: term });

  return (
    <form className="space-y-8" onSubmit={(event) => event.preventDefault()}>
      <section className="grid gap-6 sm:grid-cols-2">
        <PartyFieldset
          legend="Party 1"
          party={data.party1}
          onChange={(party1) => set({ party1 })}
        />
        <PartyFieldset
          legend="Party 2"
          party={data.party2}
          onChange={(party2) => set({ party2 })}
        />
      </section>

      <section className="space-y-4 border-t border-slate-200 pt-7">
        <h2 className={sectionHeadingClass}>Agreement details</h2>
        <label className="block">
          <span className={labelClass}>Purpose — how confidential information may be used</span>
          <textarea
            className={`${inputClass} min-h-20 resize-y`}
            value={data.purpose}
            onChange={(event) => set({ purpose: event.target.value })}
          />
        </label>
        <Field
          label="Effective date"
          type="date"
          value={data.effectiveDate}
          onChange={(effectiveDate) => set({ effectiveDate })}
        />
      </section>

      <section className="space-y-4 border-t border-slate-200 pt-7">
        <h2 className={sectionHeadingClass}>Term</h2>

        <div className="space-y-2">
          <span className={labelClass}>MNDA term — how long this MNDA lasts</span>
          <div className="flex flex-wrap items-center gap-3 text-sm text-navy">
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                className="h-4 w-4 accent-brand-blue"
                name="mndaTerm"
                checked={data.mndaTerm.kind === "expires"}
                onChange={() => setMndaTerm({ kind: "expires", years: 1 })}
              />
              Expires after
            </label>
            <input
              type="number"
              min={1}
              className={`${inputClass} w-20`}
              disabled={data.mndaTerm.kind !== "expires"}
              value={data.mndaTerm.kind === "expires" ? data.mndaTerm.years : 1}
              onChange={(event) =>
                setMndaTerm({
                  kind: "expires",
                  years: Math.max(1, Number(event.target.value) || 1),
                })
              }
            />
            <span>year(s) from the effective date</span>
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                className="h-4 w-4 accent-brand-blue"
                name="mndaTerm"
                checked={data.mndaTerm.kind === "untilTerminated"}
                onChange={() => setMndaTerm({ kind: "untilTerminated" })}
              />
              Continues until terminated
            </label>
          </div>
        </div>

        <div className="space-y-2">
          <span className={labelClass}>
            Term of confidentiality — how long information stays protected
          </span>
          <div className="flex flex-wrap items-center gap-3 text-sm text-navy">
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                className="h-4 w-4 accent-brand-blue"
                name="confidentialityTerm"
                checked={data.confidentialityTerm.kind === "years"}
                onChange={() => setConfidentiality({ kind: "years", years: 1 })}
              />
              For
            </label>
            <input
              type="number"
              min={1}
              className={`${inputClass} w-20`}
              disabled={data.confidentialityTerm.kind !== "years"}
              value={
                data.confidentialityTerm.kind === "years"
                  ? data.confidentialityTerm.years
                  : 1
              }
              onChange={(event) =>
                setConfidentiality({
                  kind: "years",
                  years: Math.max(1, Number(event.target.value) || 1),
                })
              }
            />
            <span>year(s) from the effective date</span>
            <label className="inline-flex items-center gap-2">
              <input
                type="radio"
                className="h-4 w-4 accent-brand-blue"
                name="confidentialityTerm"
                checked={data.confidentialityTerm.kind === "perpetuity"}
                onChange={() => setConfidentiality({ kind: "perpetuity" })}
              />
              In perpetuity
            </label>
          </div>
        </div>
      </section>

      <section className="space-y-4 border-t border-slate-200 pt-7">
        <h2 className={sectionHeadingClass}>Governing law &amp; jurisdiction</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            label="Governing law (state)"
            value={data.governingLaw}
            placeholder="Delaware"
            onChange={(governingLaw) => set({ governingLaw })}
          />
          <Field
            label="Jurisdiction (city/county & state)"
            value={data.jurisdiction}
            placeholder="New Castle, Delaware"
            onChange={(jurisdiction) => set({ jurisdiction })}
          />
        </div>
      </section>
    </form>
  );
}
