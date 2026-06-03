import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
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

const styles = StyleSheet.create({
  page: {
    paddingVertical: 56,
    paddingHorizontal: 64,
    fontFamily: "Times-Roman",
    fontSize: 10,
    lineHeight: 1.5,
    color: "#1e293b",
  },
  title: { fontSize: 18, fontFamily: "Times-Bold", textAlign: "center" },
  subtitle: {
    fontSize: 9,
    textAlign: "center",
    color: "#64748b",
    marginTop: 4,
    marginBottom: 24,
  },
  sectionHeading: {
    fontSize: 13,
    fontFamily: "Times-Bold",
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingBottom: 3,
  },
  intro: { marginBottom: 14, color: "#334155" },
  fieldLabel: { fontFamily: "Times-Bold", fontSize: 10 },
  fieldHint: { fontSize: 8, fontStyle: "italic", color: "#64748b" },
  fieldValue: { marginTop: 2, marginBottom: 10 },
  signatureRow: { flexDirection: "row", gap: 24, marginTop: 8 },
  signatureCol: { flex: 1 },
  signatureColTitle: {
    fontSize: 8,
    fontFamily: "Times-Bold",
    textTransform: "uppercase",
    color: "#64748b",
    marginBottom: 4,
  },
  sigCell: { borderBottomWidth: 1, borderBottomColor: "#cbd5e1", paddingVertical: 4 },
  sigCellLabel: { fontSize: 7, textTransform: "uppercase", color: "#94a3b8" },
  sigCellValue: { fontSize: 10, minHeight: 12 },
  clause: { marginBottom: 8 },
  clauseLead: { fontFamily: "Times-Bold" },
  license: { marginTop: 24, fontSize: 8, color: "#94a3b8" },
});

function SigCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.sigCell}>
      <Text style={styles.sigCellLabel}>{label}</Text>
      <Text style={styles.sigCellValue}>{value || " "}</Text>
    </View>
  );
}

function SignatureColumn({ n, party }: { n: number; party: Party }) {
  return (
    <View style={styles.signatureCol}>
      <Text style={styles.signatureColTitle}>Party {n}</Text>
      <SigCell label="Signature" value="" />
      <SigCell label="Print Name" value={party.signatoryName.trim()} />
      <SigCell label="Title" value={party.title.trim()} />
      <SigCell label="Company" value={party.company.trim()} />
      <SigCell label="Notice Address" value={party.noticeAddress.trim()} />
      <SigCell label="Date" value="" />
    </View>
  );
}

export default function NdaPdfDocument({ data }: { data: NdaFormData }) {
  return (
    <Document title="Mutual Non-Disclosure Agreement">
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.title}>Mutual Non-Disclosure Agreement</Text>
        <Text style={styles.subtitle}>
          Common Paper Standard Terms, Version 1.0
        </Text>

        <Text style={styles.sectionHeading}>Cover Page</Text>
        <Text style={styles.intro}>
          This Mutual Non-Disclosure Agreement (the &ldquo;MNDA&rdquo;) consists of
          this Cover Page and the Common Paper Mutual NDA Standard Terms Version 1.0
          set out below. Any modifications of the Standard Terms should be made on
          this Cover Page, which will control over conflicts with the Standard Terms.
        </Text>

        <View>
          <Text style={styles.fieldLabel}>Purpose</Text>
          <Text style={styles.fieldHint}>How Confidential Information may be used</Text>
          <Text style={styles.fieldValue}>
            {orPlaceholder(data.purpose, "Purpose")}
          </Text>
        </View>

        <View>
          <Text style={styles.fieldLabel}>Effective Date</Text>
          <Text style={styles.fieldValue}>
            {formatEffectiveDate(data.effectiveDate)}
          </Text>
        </View>

        <View>
          <Text style={styles.fieldLabel}>MNDA Term</Text>
          <Text style={styles.fieldHint}>The length of this MNDA</Text>
          <Text style={styles.fieldValue}>{mndaTermText(data.mndaTerm)}</Text>
        </View>

        <View>
          <Text style={styles.fieldLabel}>Term of Confidentiality</Text>
          <Text style={styles.fieldHint}>
            How long Confidential Information is protected
          </Text>
          <Text style={styles.fieldValue}>
            {confidentialityTermText(data.confidentialityTerm)}
          </Text>
        </View>

        <View>
          <Text style={styles.fieldLabel}>Governing Law &amp; Jurisdiction</Text>
          <Text style={styles.fieldValue}>
            Governing Law: {orPlaceholder(data.governingLaw, "State")}
            {"\n"}
            Jurisdiction: {orPlaceholder(data.jurisdiction, "City/County & State")}
          </Text>
        </View>

        <Text style={{ marginTop: 8, marginBottom: 4, color: "#334155" }}>
          By signing this Cover Page, each party agrees to enter into this MNDA as
          of the Effective Date.
        </Text>
        <View style={styles.signatureRow}>
          <SignatureColumn n={1} party={data.party1} />
          <SignatureColumn n={2} party={data.party2} />
        </View>

        <View style={{ marginTop: 24 }}>
          <Text style={styles.sectionHeading}>Standard Terms</Text>
          {standardTerms.map((clause) => (
            <Text key={clause.number} style={styles.clause}>
              <Text style={styles.clauseLead}>
                {clause.number}. {clause.title}.{" "}
              </Text>
              {clause.body}
            </Text>
          ))}
          <Text style={styles.license}>{LICENSE_NOTICE}</Text>
        </View>
      </Page>
    </Document>
  );
}
