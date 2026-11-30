// Nishan 3.0 — Deterministic Real Document Renderer
// AUTHORITATIVE SOURCE: geometry derived 1:1 from sampleDocuments.ts bounding boxes.
// Fixture rows and visual rows MUST match exactly in order and y-coordinates.
// If the fixture changes, update this file. Never invent rows not in the fixture.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../theme/tokens';
import { DetectedDocType } from '../store/appStore';

interface SampleDocumentPageProps {
  docType: DetectedDocType | null;
  sampleId?: string | null;
  width: number;
  height: number;
}

export const SampleDocumentPage: React.FC<SampleDocumentPageProps> = ({
  docType,
  sampleId,
  width,
  height,
}) => {
  if (width <= 0 || height <= 0) return null;

  const isBill = docType === 'hospital_bill' || sampleId?.includes('bill');
  const isNotice = docType === 'official_notice' || sampleId?.includes('notice');

  if (isBill) {
    return <HospitalBillPage width={width} height={height} />;
  }

  if (isNotice) {
    return <OfficialNoticePage width={width} height={height} />;
  }

  return <BloodReportPage width={width} height={height} />;
};

// ============================================================
// 1. APEX DIAGNOSTICS BLOOD REPORT
// MUST MATCH sampleDocuments.ts apexLabRows exactly (7 rows, same y-coords)
// rowIndex → y: 1→0.220, 2→0.274, 3→0.328, 4→0.382, 5→0.436, 6→0.490, 7→0.544
// ============================================================
const BloodReportPage: React.FC<{ width: number; height: number }> = ({ width, height }) => {
  // 7 rows — MUST stay in sync with apexLabRows in sampleDocuments.ts
  const labItems = [
    { name: 'Hemoglobin',           val: '10.8',  unit: 'g/dL',   range: '13 – 17',        abnormal: true,  y: 0.220 },
    { name: 'Fasting Blood Glucose',val: '148',   unit: 'mg/dL',  range: '70 – 100',       abnormal: true,  y: 0.274 },
    { name: 'HbA1c',                val: '7.1',   unit: '%',      range: '4.0 – 5.6',      abnormal: true,  y: 0.328 },
    { name: 'Total Cholesterol',    val: '238',   unit: 'mg/dL',  range: '125 – 200',      abnormal: true,  y: 0.382 },
    { name: 'Platelet Count',       val: '245000',unit: '/cumm',  range: '150000 – 410000',abnormal: false, y: 0.436 },
    { name: 'WBC Count',            val: '7400',  unit: '/cumm',  range: '4000 – 11000',   abnormal: false, y: 0.490 },
    { name: 'Serum Creatinine',     val: '0.9',   unit: 'mg/dL',  range: '0.7 – 1.3',      abnormal: false, y: 0.544 },
  ];

  const scale = width / 360;

  return (
    <View style={[styles.pageContainer, { width, height }]}>
      {/* Clinic Header (y: 0.00 → 0.14) */}
      <View style={[styles.clinicHeader, { height: height * 0.13, paddingHorizontal: width * 0.05 }]}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={[styles.labName, { fontSize: Math.max(12, 16 * scale) }]}>APEX DIAGNOSTICS</Text>
            <Text style={[styles.labSub, { fontSize: Math.max(8, 10 * scale) }]}>RESEARCH & CLINICAL LABORATORY</Text>
          </View>
          <View style={styles.accreditationBadge}>
            <Text style={[styles.accredText, { fontSize: Math.max(7, 8 * scale) }]}>NABL ACCREDITED</Text>
            <Text style={[styles.accredSub, { fontSize: Math.max(6, 7 * scale) }]}>ISO 15189:2022</Text>
          </View>
        </View>
        <View style={styles.headerDivider} />
        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { fontSize: Math.max(8, 9 * scale) }]}>
            <Text style={styles.metaBold}>Patient: </Text>Rajesh Kumar (48 / M)
          </Text>
          <Text style={[styles.metaText, { fontSize: Math.max(8, 9 * scale) }]}>
            <Text style={styles.metaBold}>Ref: </Text>Dr. A. Sharma, MD
          </Text>
          <Text style={[styles.metaText, { fontSize: Math.max(8, 9 * scale) }]}>
            <Text style={styles.metaBold}>Date: </Text>24-Nov-2026
          </Text>
        </View>
      </View>

      {/* Table Header (y: 0.17 → 0.21) */}
      <View style={[styles.tableHeader, { top: height * 0.17, left: width * 0.05, width: width * 0.90 }]}>
        <Text style={[styles.colHeader, { width: '38%', fontSize: Math.max(8, 9.5 * scale) }]}>TEST NAME</Text>
        <Text style={[styles.colHeader, { width: '15%', textAlign: 'center', fontSize: Math.max(8, 9.5 * scale) }]}>RESULT</Text>
        <Text style={[styles.colHeader, { width: '15%', textAlign: 'center', fontSize: Math.max(8, 9.5 * scale) }]}>UNITS</Text>
        <Text style={[styles.colHeader, { width: '32%', textAlign: 'right', fontSize: Math.max(8, 9.5 * scale) }]}>REFERENCE RANGE</Text>
      </View>

      {/* Laboratory Rows — exact y-coords from sampleDocuments.ts apexLabRows */}
      {labItems.map((item, idx) => (
        <View
          key={`lab-row-${idx}`}
          style={[
            styles.printedRow,
            {
              top: height * item.y,
              height: height * 0.047,
              left: width * 0.05,
              width: width * 0.90,
            },
          ]}
        >
          <Text
            style={[
              styles.testNameText,
              { width: '38%', fontSize: Math.max(8, 10 * scale) },
              item.abnormal && styles.boldText,
            ]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          <Text
            style={[
              styles.resultValueText,
              { width: '15%', textAlign: 'center', fontSize: Math.max(8, 10.5 * scale) },
              item.abnormal && styles.abnormalValueText,
            ]}
          >
            {item.val}
          </Text>
          <Text style={[styles.unitText, { width: '15%', textAlign: 'center', fontSize: Math.max(7, 9 * scale) }]}>
            {item.unit}
          </Text>
          <Text style={[styles.rangeText, { width: '32%', textAlign: 'right', fontSize: Math.max(7, 9 * scale) }]}>
            {item.range}
          </Text>
        </View>
      ))}

      {/* Sign-off footer (y: 0.82) */}
      <View style={[styles.docFooter, { top: height * 0.82, left: width * 0.05, width: width * 0.90 }]}>
        <View style={styles.signatureLine} />
        <View style={styles.footerRow}>
          <Text style={[styles.signDoctor, { fontSize: Math.max(8, 9.5 * scale) }]}>Dr. Sunita Rao, MD (Pathology)</Text>
          <Text style={[styles.fictionalWatermark, { fontSize: Math.max(7, 8 * scale) }]}>FICTIONAL CLINICAL SAMPLE</Text>
        </View>
      </View>
    </View>
  );
};

// ============================================================
// 2. PRIYA MEMORIAL HOSPITAL INVOICE
// MUST MATCH sampleDocuments.ts priyaBillingRows exactly (8 rows including Total)
// rowIndex → description → y:
//   1 → Consultation           → y: 0.220
//   2 → Room Charges           → y: 0.274
//   3 → Laboratory Services    → y: 0.328
//   4 → Pharmacy               → y: 0.382
//   5 → Nursing Care           → y: 0.436
//   6 → Diagnostic Imaging     → y: 0.490
//   7 → Diagnostic Imaging     → y: 0.544
//   8 → Total                  → y: 0.598
//
// "Charges above ₹1500" matches rows 2,3,6,7 → highlighted at y: 0.274, 0.328, 0.490, 0.544
// ============================================================
const HospitalBillPage: React.FC<{ width: number; height: number }> = ({ width, height }) => {
  // 7 line items + 1 total — MUST stay in sync with priyaBillingRows in sampleDocuments.ts
  const billItems = [
    { sno: '1', name: 'Consultation',         amount: '800',    y: 0.220 },
    { sno: '2', name: 'Room Charges',          amount: '3,000',  y: 0.274 },
    { sno: '3', name: 'Laboratory Services',   amount: '1,800',  y: 0.328 },
    { sno: '4', name: 'Pharmacy',              amount: '1,250',  y: 0.382 },
    { sno: '5', name: 'Nursing Care',          amount: '650',    y: 0.436 },
    { sno: '6', name: 'Diagnostic Imaging',    amount: '2,000',  y: 0.490 },
    { sno: '7', name: 'Diagnostic Imaging',    amount: '2,000',  y: 0.544 },
  ];

  const scale = width / 360;

  return (
    <View style={[styles.pageContainer, { width, height }]}>
      {/* Hospital Invoice Header */}
      <View style={[styles.clinicHeader, { height: height * 0.13, paddingHorizontal: width * 0.05 }]}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={[styles.labName, { fontSize: Math.max(12, 16 * scale), color: '#1B365D' }]}>
              PRIYA MEMORIAL HOSPITAL
            </Text>
            <Text style={[styles.labSub, { fontSize: Math.max(8, 10 * scale) }]}>
              MULTI-SPECIALITY HEALTHCARE & RESEARCH
            </Text>
          </View>
          <View style={styles.invoiceMetaRight}>
            <Text style={[styles.invoiceNum, { fontSize: Math.max(8, 10 * scale) }]}>INVOICE #8841</Text>
            <Text style={[styles.accredSub, { fontSize: Math.max(7, 8 * scale) }]}>IPD Services</Text>
          </View>
        </View>
        <View style={styles.headerDivider} />
        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { fontSize: Math.max(8, 9 * scale) }]}>
            <Text style={styles.metaBold}>Patient: </Text>Mrs. Shanti V. (52/F)
          </Text>
          <Text style={[styles.metaText, { fontSize: Math.max(8, 9 * scale) }]}>
            <Text style={styles.metaBold}>IPD No: </Text>4412
          </Text>
          <Text style={[styles.metaText, { fontSize: Math.max(8, 9 * scale) }]}>
            <Text style={styles.metaBold}>Date: </Text>20-Nov-2026
          </Text>
        </View>
      </View>

      {/* Bill Table Header (y: 0.17) */}
      <View style={[styles.tableHeader, { top: height * 0.17, left: width * 0.05, width: width * 0.90 }]}>
        <Text style={[styles.colHeader, { width: '10%', fontSize: Math.max(8, 9.5 * scale) }]}>#</Text>
        <Text style={[styles.colHeader, { width: '60%', fontSize: Math.max(8, 9.5 * scale) }]}>PARTICULARS / CHARGES</Text>
        <Text style={[styles.colHeader, { width: '30%', textAlign: 'right', fontSize: Math.max(8, 9.5 * scale) }]}>AMOUNT (₹)</Text>
      </View>

      {/* Line Items — exact y-coords from priyaBillingRows */}
      {billItems.map((item, idx) => (
        <View
          key={`bill-row-${idx}`}
          style={[
            styles.printedRow,
            {
              top: height * item.y,
              height: height * 0.047,
              left: width * 0.05,
              width: width * 0.90,
            },
          ]}
        >
          <Text style={[styles.unitText, { width: '10%', fontSize: Math.max(8, 9.5 * scale) }]}>{item.sno}</Text>
          <Text style={[styles.testNameText, { width: '60%', fontSize: Math.max(8, 10 * scale) }]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={[styles.resultValueText, { width: '30%', textAlign: 'right', fontSize: Math.max(8, 10.5 * scale) }]}>
            ₹{item.amount}
          </Text>
        </View>
      ))}

      {/* Total Row — y: 0.598, matches fixture rowIndex 8 */}
      <View
        style={[
          styles.totalRow,
          {
            top: height * 0.598,
            height: height * 0.055,
            left: width * 0.05,
            width: width * 0.90,
          },
        ]}
      >
        <Text style={[styles.totalLabel, { fontSize: Math.max(9, 12 * scale) }]}>TOTAL AMOUNT DUE</Text>
        <Text style={[styles.totalValue, { fontSize: Math.max(11, 14 * scale) }]}>₹11,500</Text>
      </View>

      {/* Sign-off footer */}
      <View style={[styles.docFooter, { top: height * 0.82, left: width * 0.05, width: width * 0.90 }]}>
        <View style={styles.signatureLine} />
        <View style={styles.footerRow}>
          <Text style={[styles.signDoctor, { fontSize: Math.max(8, 9.5 * scale) }]}>Accounts Officer: Anand K.</Text>
          <Text style={[styles.fictionalWatermark, { fontSize: Math.max(7, 8 * scale) }]}>FICTIONAL HOSPITAL INVOICE</Text>
        </View>
      </View>
    </View>
  );
};

// ============================================================
// 3. ANNA UNIVERSITY OFFICIAL NOTICE
// MUST MATCH sampleDocuments.ts annaNoticeRows (7 rows, same y-coords)
// ============================================================
const OfficialNoticePage: React.FC<{ width: number; height: number }> = ({ width, height }) => {
  const noticeItems = [
    { label: 'Registration Deadline:', val: '15th January 2025',                              y: 0.220 },
    { label: 'Event Date:',            val: '23rd–25th January 2025',                         y: 0.274 },
    { label: 'Reporting Time:',        val: '8:30 AM on 23rd January',                        y: 0.328 },
    { label: 'Venue:',                 val: 'Main Auditorium, Block C',                        y: 0.382 },
    { label: 'Required Documents:',    val: 'Student ID card, Fee receipt, Department NOC',   y: 0.436, tall: true },
    { label: 'Contact:',               val: 'notices@annauniv.edu.fake',                       y: 0.506 },
    { label: 'Important Instructions:',val: 'Late registrations will not be accepted. Formal attire.', y: 0.560, tall: true },
  ];

  const scale = width / 360;

  return (
    <View style={[styles.pageContainer, { width, height }]}>
      {/* University Header */}
      <View style={[styles.clinicHeader, { height: height * 0.13, paddingHorizontal: width * 0.05 }]}>
        <Text style={[styles.univName, { fontSize: Math.max(12, 16 * scale) }]}>ANNA UNIVERSITY, CHENNAI</Text>
        <Text style={[styles.univSub, { fontSize: Math.max(8, 10 * scale) }]}>OFFICE OF THE CONTROLLER OF EXAMINATIONS</Text>
        <View style={styles.headerDivider} />
        <Text style={[styles.noticeTitle, { fontSize: Math.max(9, 11 * scale) }]}>
          OFFICIAL CIRCULAR — SPECIAL EXAMINATION 2026
        </Text>
      </View>

      {/* Notice Rows — exact y-coords from annaNoticeRows */}
      {noticeItems.map((item, idx) => (
        <View
          key={`notice-row-${idx}`}
          style={[
            styles.printedRow,
            styles.noticeRow,
            {
              top: height * item.y,
              height: height * (item.tall ? 0.060 : 0.047),
              left: width * 0.05,
              width: width * 0.90,
            },
          ]}
        >
          <Text style={[styles.noticeLabel, { width: '42%', fontSize: Math.max(8, 9.5 * scale) }]}>{item.label}</Text>
          <Text style={[styles.noticeVal, { width: '58%', fontSize: Math.max(8, 10 * scale) }]} numberOfLines={2}>
            {item.val}
          </Text>
        </View>
      ))}

      {/* Footer */}
      <View style={[styles.docFooter, { top: height * 0.82, left: width * 0.05, width: width * 0.90 }]}>
        <View style={styles.signatureLine} />
        <View style={styles.footerRow}>
          <Text style={[styles.signDoctor, { fontSize: Math.max(8, 9.5 * scale) }]}>Controller of Examinations</Text>
          <Text style={[styles.fictionalWatermark, { fontSize: Math.max(7, 8 * scale) }]}>FICTIONAL NOTICE SAMPLE</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  pageContainer: {
    backgroundColor: '#FFFFFF',
    position: 'relative',
    overflow: 'hidden',
  },
  clinicHeader: {
    paddingTop: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: '#2B3A4A',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  labName: {
    fontWeight: '800',
    color: '#0F1A36',
    letterSpacing: 0.5,
  },
  labSub: {
    fontWeight: '600',
    color: '#556377',
    marginTop: 1,
    letterSpacing: 0.2,
  },
  accreditationBadge: {
    borderWidth: 1,
    borderColor: '#0F1A36',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 2,
    alignItems: 'center',
  },
  accredText: {
    fontWeight: '700',
    color: '#0F1A36',
  },
  accredSub: {
    color: '#666',
  },
  invoiceMetaRight: {
    alignItems: 'flex-end',
  },
  invoiceNum: {
    fontWeight: '700',
    color: '#1B365D',
  },
  univName: {
    fontWeight: '800',
    color: '#6B1F1F',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  univSub: {
    fontWeight: '600',
    color: '#444',
    textAlign: 'center',
    marginTop: 2,
  },
  noticeTitle: {
    fontWeight: '700',
    color: '#0F1A36',
    textAlign: 'center',
    marginTop: 2,
  },
  headerDivider: {
    height: 1,
    backgroundColor: '#D1D7E0',
    marginVertical: 3,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaText: {
    color: '#334155',
  },
  metaBold: {
    fontWeight: '700',
    color: '#0F1A36',
  },
  tableHeader: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAEFF5',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderBottomWidth: 1,
    borderBottomColor: '#B0C0D0',
  },
  colHeader: {
    fontWeight: '700',
    color: '#0F1A36',
    letterSpacing: 0.3,
  },
  printedRow: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E2E8F0',
  },
  testNameText: {
    fontWeight: '500',
    color: '#1E293B',
  },
  boldText: {
    fontWeight: '700',
    color: '#0F1A36',
  },
  resultValueText: {
    fontWeight: '700',
    color: '#0F1A36',
  },
  abnormalValueText: {
    color: '#991B1B',
    fontWeight: '800',
  },
  unitText: {
    color: '#64748B',
  },
  rangeText: {
    color: '#475569',
    fontWeight: '500',
  },
  totalRow: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    backgroundColor: '#E8F0FE',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#0F1A36',
  },
  totalLabel: {
    fontWeight: '800',
    color: '#0F1A36',
    letterSpacing: 0.5,
  },
  totalValue: {
    fontWeight: '900',
    color: '#0F1A36',
  },
  noticeRow: {
    borderBottomColor: '#CBD5E1',
  },
  noticeLabel: {
    fontWeight: '700',
    color: '#0F1A36',
  },
  noticeVal: {
    fontWeight: '600',
    color: '#1E293B',
  },
  docFooter: {
    position: 'absolute',
    paddingTop: 6,
  },
  signatureLine: {
    height: 1,
    backgroundColor: '#64748B',
    width: '45%',
    marginBottom: 4,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  signDoctor: {
    fontWeight: '600',
    color: '#334155',
  },
  fictionalWatermark: {
    color: '#94A3B8',
    fontStyle: 'italic',
    fontWeight: '500',
  },
});
