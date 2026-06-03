"use client";

import {
  confidentialityTermText,
  formatEffectiveDate,
  mndaTermText,
  orPlaceholder,
  standardTerms,
  LICENSE_NOTICE,
  type NdaFormData,
  type Party,
} from "@/lib/nda";

function CoverField(props: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h3 className="text-sm font-bold text-navy">{props.label}</h3>
      {props.hint ? (
        <p className="text-xs italic text-slate-500">{props.hint}</p>
      ) : null}
      <div className="mt-1 text-sm text-slate-800">{props.children}</div>
    </div>
  );
}

function SignatureColumn({ party, n }: { party: Party; n: number }) {
  const row = (label: string, value: string) => (
    <div className="border-b border-slate-300 py-1">
      <span className="text-[10px] uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <div className="min-h-5 text-sm text-slate-800">{value}</div>
    </div>
  );
  return (
    <div className="flex-1">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        Party {n}
      </p>
      {row("Signature", "")}
      {row("Print Name", party.signatoryName.trim())}
      {row("Title", party.title.trim())}
      {row("Company", party.company.trim())}
      {row("Notice Address", party.noticeAddress.trim())}
      {row("Date", "")}
    </div>
  );
}

export default function NdaPreview({ data }: { data: NdaFormData }) {
  return (
    <article className="mx-auto max-w-[8.5in] rounded-sm bg-white px-12 py-14 font-serif text-slate-900 shadow-md ring-1 ring-slate-200">
      <h1 className="mb-1 text-center text-2xl font-bold text-navy">
        Mutual Non-Disclosure Agreement
      </h1>
      <p className="mb-10 text-center text-xs uppercase tracking-widest text-brand-gray">
        Common Paper Standard Terms, Version 1.0
      </p>

      <section className="mb-10">
        <h2 className="mb-4 border-b-2 border-brand-blue pb-1.5 text-lg font-bold text-navy">
          Cover Page
        </h2>
        <p className="mb-5 text-sm text-slate-700">
          This Mutual Non-Disclosure Agreement (the &ldquo;MNDA&rdquo;) consists of
          this Cover Page and the Common Paper Mutual NDA Standard Terms Version 1.0
          set out below. Any modifications of the Standard Terms should be made on
          this Cover Page, which will control over conflicts with the Standard Terms.
        </p>

        <CoverField label="Purpose" hint="How Confidential Information may be used">
          {orPlaceholder(data.purpose, "Purpose")}
        </CoverField>

        <CoverField label="Effective Date">
          {formatEffectiveDate(data.effectiveDate)}
        </CoverField>

        <CoverField label="MNDA Term" hint="The length of this MNDA">
          {mndaTermText(data.mndaTerm)}
        </CoverField>

        <CoverField
          label="Term of Confidentiality"
          hint="How long Confidential Information is protected"
        >
          {confidentialityTermText(data.confidentialityTerm)}
        </CoverField>

        <CoverField label="Governing Law & Jurisdiction">
          <p>
            Governing Law: {orPlaceholder(data.governingLaw, "State")}
          </p>
          <p>
            Jurisdiction: {orPlaceholder(data.jurisdiction, "City/County & State")}
          </p>
        </CoverField>

        <p className="mb-3 mt-6 text-sm text-slate-700">
          By signing this Cover Page, each party agrees to enter into this MNDA as
          of the Effective Date.
        </p>
        <div className="flex gap-8">
          <SignatureColumn party={data.party1} n={1} />
          <SignatureColumn party={data.party2} n={2} />
        </div>
      </section>

      <section>
        <h2 className="mb-4 border-b-2 border-brand-blue pb-1.5 text-lg font-bold text-navy">
          Standard Terms
        </h2>
        <ol className="space-y-3">
          {standardTerms.map((clause) => (
            <li key={clause.number} className="text-sm leading-relaxed text-slate-800">
              <span className="font-bold">
                {clause.number}. {clause.title}.
              </span>{" "}
              {clause.body}
            </li>
          ))}
        </ol>
        <p className="mt-8 text-xs text-slate-400">{LICENSE_NOTICE}</p>
      </section>
    </article>
  );
}
