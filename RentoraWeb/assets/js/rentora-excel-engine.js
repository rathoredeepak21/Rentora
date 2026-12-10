/**
 * RENTORA PREMIUM OPENXML (.xlsx) REPORT ENGINE
 * Shared across PG Management & Normal Property Management.
 * Builds native ECMA-376 .xlsx workbooks with:
 * - Embedded Rentora PNG logo
 * - Branded Cover Headers & Colorful KPI Summary Cards
 * - Editable Native Excel Charts (Clustered Bar & Doughnut) referencing real cell ranges
 * - Styled Data Tables (Navy/Royal Blue headers, Zebra rows, ₹ formatting, Formulas, Conditional Formatting)
 * - Freeze Panes, AutoFilters, Landscape/Portrait Print Areas, Page Headers/Footers
 */

(function () {
  'use strict';

  // Compact 96x96 Rentora logo PNG (resized from RentoraWeb/assets/images/rentora-logo.png)
  const RENTORA_LOGO_PNG_B64 = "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";

  // -------------------------------------------------------------------------
  // MINIMAL ZERO-DEPENDENCY UTF-8 + CRC32 + ZIP (STORE) WRITER
  // -------------------------------------------------------------------------
  const textEncoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

  function toUtf8Bytes(str) {
    if (textEncoder) return textEncoder.encode(String(str));
    const s = unescape(encodeURIComponent(String(str)));
    const arr = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i);
    return arr;
  }

  function base64ToUint8(b64) {
    if (!b64 || b64.indexOf('PLACEHOLDER') !== -1) return null;
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(b64, 'base64'));
    }
    if (typeof atob !== 'undefined') {
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const clean = b64.replace(/[^A-Za-z0-9+/=]/g, '');
    const bytes = [];
    for (let i = 0; i < clean.length; i += 4) {
      const e1 = chars.indexOf(clean[i]);
      const e2 = chars.indexOf(clean[i + 1]);
      const e3 = chars.indexOf(clean[i + 2]);
      const e4 = chars.indexOf(clean[i + 3]);
      bytes.push((e1 << 2) | (e2 >> 4));
      if (e3 !== -1 && clean[i + 2] !== '=') bytes.push(((e2 & 15) << 4) | (e3 >> 2));
      if (e4 !== -1 && clean[i + 3] !== '=') bytes.push(((e3 & 3) << 6) | e4);
    }
    return new Uint8Array(bytes);
  }

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function buildZipArchive(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    entries.forEach(entry => {
      const nameBytes = toUtf8Bytes(entry.name);
      const dataBytes = entry.data instanceof Uint8Array ? entry.data : toUtf8Bytes(entry.data);
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      // Local File Header (30 bytes + filename)
      const lfh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lfh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);       // version needed
      lv.setUint16(6, 0x0800, true);   // UTF-8 flag
      lv.setUint16(8, 0, true);        // compression: STORE (0)
      lv.setUint16(10, 0, true);       // mod time
      lv.setUint16(12, 0x5421, true);  // mod date
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lfh.set(nameBytes, 30);

      localParts.push(lfh, dataBytes);

      // Central Directory Header (46 bytes + filename)
      const cdh = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(cdh.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5421, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cdh.set(nameBytes, 46);

      centralParts.push(cdh);
      offset += lfh.length + dataBytes.length;
    });

    const cdSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const totalLen = offset + cdSize + eocd.length;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    localParts.forEach(p => { out.set(p, pos); pos += p.length; });
    centralParts.forEach(p => { out.set(p, pos); pos += p.length; });
    out.set(eocd, pos);
    return out;
  }

  // -------------------------------------------------------------------------
  // HELPERS: XML ESCAPING & CELL COORDINATES
  // -------------------------------------------------------------------------
  function escXml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function colNumToLetter(num) {
    let n = Number(num);
    let s = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s || 'A';
  }

  function colLetterToNum(col) {
    let n = 0;
    const s = String(col).toUpperCase();
    for (let i = 0; i < s.length; i++) {
      n = n * 26 + (s.charCodeAt(i) - 64);
    }
    return n;
  }

  function cellCoord(colNum, rowNum) {
    return `${colNumToLetter(colNum)}${rowNum}`;
  }

  function parseRef(ref) {
    const m = /^([A-Z]+)(\d+)$/i.exec(String(ref || '').trim());
    if (!m) return { col: 1, row: 1 };
    return { col: colLetterToNum(m[1]), row: Number(m[2]) };
  }

  function sanitizeSheetName(raw) {
    const cleaned = String(raw || 'Sheet').replace(/[\\/*?:[\]]/g, ' ').trim();
    return cleaned.slice(0, 31) || 'Sheet';
  }

  // -------------------------------------------------------------------------
  // STYLES REGISTRY (Rentora Branded Palette & Conditional DXFs)
  // -------------------------------------------------------------------------
  const STYLE_INDEX = {
    default: 0,
    coverTitle: 1,
    coverSubtitle: 2,
    metaLabel: 3,
    metaValue: 4,
    sectionHeading: 5,
    kpiLabelBlue: 6,
    kpiValBlue: 7,
    kpiValBlueCurr: 8,
    kpiLabelGreen: 9,
    kpiValGreen: 10,
    kpiValGreenCurr: 11,
    kpiLabelOrange: 12,
    kpiValOrange: 13,
    kpiValOrangeCurr: 14,
    kpiLabelRed: 15,
    kpiValRed: 16,
    kpiValRedCurr: 17,
    kpiLabelPurple: 18,
    kpiValPurple: 19,
    kpiValPurpleCurr: 20,
    tableHeader: 21,
    tableHeaderRight: 22,
    tableHeaderCenter: 23,
    dataEven: 24,
    dataEvenRight: 25,
    dataEvenCenter: 26,
    dataEvenCurr: 27,
    dataOdd: 28,
    dataOddRight: 29,
    dataOddCenter: 30,
    dataOddCurr: 31,
    totalLabel: 32,
    totalVal: 33,
    totalCurr: 34,
    statusPaid: 35,
    statusPartial: 36,
    statusUnpaid: 37,
    statusNeutral: 38,
    noteBanner: 39,
    dataEvenCurrGreen: 40,
    dataOddCurrGreen: 41,
    dataEvenCurrRed: 42,
    dataOddCurrRed: 43,
    dataEvenPct: 44,
    dataOddPct: 45,
    dataEvenWrap: 46,
    dataOddWrap: 47
  };

  function buildStylesXml() {
    // Palette:
    // Navy Branding: FF0F172A, FF1E293B
    // Royal Blue: FF2563EB, FF4F46E5
    // Green: FFD1FAE5 / FF15803D
    // Orange: FFFFEDD5 / FFC2410C
    // Red: FFFEE2E2 / FFB91C1C
    // Soft Tints: FFEFF6FF, FFF8FAFC, FFF1F5F9, FFE0E7FF
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="3">
    <numFmt numFmtId="164" formatCode="&quot;₹&quot;#,##0"/>
    <numFmt numFmtId="165" formatCode="#,##0"/>
    <numFmt numFmtId="166" formatCode="0%"/>
  </numFmts>
  <fonts count="14">
    <font><sz val="10"/><color rgb="FF1E293B"/><name val="Calibri"/></font><!-- 0 default -->
    <font><b/><sz val="16"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><!-- 1 cover title -->
    <font><sz val="10"/><color rgb="FFCBD5E1"/><name val="Calibri"/></font><!-- 2 cover sub -->
    <font><b/><sz val="9"/><color rgb="FF475569"/><name val="Calibri"/></font><!-- 3 meta lbl -->
    <font><b/><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font><!-- 4 meta val -->
    <font><b/><sz val="11"/><color rgb="FF1E3A8A"/><name val="Calibri"/></font><!-- 5 section heading -->
    <font><b/><sz val="9"/><color rgb="FF1D4ED8"/><name val="Calibri"/></font><!-- 6 kpi lbl blue -->
    <font><b/><sz val="14"/><color rgb="FF1E3A8A"/><name val="Calibri"/></font><!-- 7 kpi val blue -->
    <font><b/><sz val="9"/><color rgb="FF15803D"/><name val="Calibri"/></font><!-- 8 kpi lbl green -->
    <font><b/><sz val="14"/><color rgb="FF14532D"/><name val="Calibri"/></font><!-- 9 kpi val green -->
    <font><b/><sz val="9"/><color rgb="FFC2410C"/><name val="Calibri"/></font><!-- 10 kpi lbl orange -->
    <font><b/><sz val="14"/><color rgb="FF7C2D12"/><name val="Calibri"/></font><!-- 11 kpi val orange -->
    <font><b/><sz val="9"/><color rgb="FFB91C1C"/><name val="Calibri"/></font><!-- 12 kpi lbl red -->
    <font><b/><sz val="14"/><color rgb="FF7F1D1D"/><name val="Calibri"/></font><!-- 13 kpi val red -->
  </fonts>
  <fills count="14">
    <fill><patternFill patternType="none"/></fill><!-- 0 -->
    <fill><patternFill patternType="gray125"/></fill><!-- 1 -->
    <fill><patternFill patternType="solid"><fgColor rgb="FF0F172A"/></patternFill></fill><!-- 2 navy cover -->
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E3A8A"/></patternFill></fill><!-- 3 royal navy -->
    <fill><patternFill patternType="solid"><fgColor rgb="FF2563EB"/></patternFill></fill><!-- 4 royal blue header -->
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/></patternFill></fill><!-- 5 zebra light grey -->
    <fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/></patternFill></fill><!-- 6 meta bar bg -->
    <fill><patternFill patternType="solid"><fgColor rgb="FFEFF6FF"/></patternFill></fill><!-- 7 kpi blue bg -->
    <fill><patternFill patternType="solid"><fgColor rgb="FFECFDF5"/></patternFill></fill><!-- 8 kpi green bg -->
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFF7ED"/></patternFill></fill><!-- 9 kpi orange bg -->
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF2F2"/></patternFill></fill><!-- 10 kpi red bg -->
    <fill><patternFill patternType="solid"><fgColor rgb="FFF5F3FF"/></patternFill></fill><!-- 11 kpi purple bg -->
    <fill><patternFill patternType="solid"><fgColor rgb="FFE0E7FF"/></patternFill></fill><!-- 12 total row indigo -->
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/></patternFill></fill><!-- 13 white -->
  </fills>
  <borders count="6">
    <border/>
    <border><!-- 1 table cell thin -->
      <left style="thin"><color rgb="FFE2E8F0"/></left><right style="thin"><color rgb="FFE2E8F0"/></right>
      <top style="thin"><color rgb="FFE2E8F0"/></top><bottom style="thin"><color rgb="FFE2E8F0"/></bottom>
    </border>
    <border><!-- 2 header border -->
      <left style="thin"><color rgb="FF1D4ED8"/></left><right style="thin"><color rgb="FF1D4ED8"/></right>
      <top style="medium"><color rgb="FF1E3A8A"/></top><bottom style="medium"><color rgb="FF1E3A8A"/></bottom>
    </border>
    <border><!-- 3 total row border -->
      <left style="thin"><color rgb="FFC7D2FE"/></left><right style="thin"><color rgb="FFC7D2FE"/></right>
      <top style="thin"><color rgb="FF4F46E5"/></top><bottom style="double"><color rgb="FF1E3A8A"/></bottom>
    </border>
    <border><!-- 4 kpi card subtle -->
      <left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
    </border>
    <border><!-- 5 section bottom rule -->
      <bottom style="medium"><color rgb="FF2563EB"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="48">
    <!-- 0 default -->
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <!-- 1 coverTitle -->
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <!-- 2 coverSubtitle -->
    <xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <!-- 3 metaLabel -->
    <xf numFmtId="0" fontId="3" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" shrinkToFit="1"/></xf>
    <!-- 4 metaValue -->
    <xf numFmtId="0" fontId="4" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" shrinkToFit="1"/></xf>
    <!-- 5 sectionHeading -->
    <xf numFmtId="0" fontId="5" fillId="0" borderId="5" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <!-- 6 kpiLabelBlue -->
    <xf numFmtId="0" fontId="6" fillId="7" borderId="4" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 7 kpiValBlue -->
    <xf numFmtId="165" fontId="7" fillId="7" borderId="4" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 8 kpiValBlueCurr -->
    <xf numFmtId="164" fontId="7" fillId="7" borderId="4" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 9 kpiLabelGreen -->
    <xf numFmtId="0" fontId="8" fillId="8" borderId="4" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 10 kpiValGreen -->
    <xf numFmtId="165" fontId="9" fillId="8" borderId="4" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 11 kpiValGreenCurr -->
    <xf numFmtId="164" fontId="9" fillId="8" borderId="4" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 12 kpiLabelOrange -->
    <xf numFmtId="0" fontId="10" fillId="9" borderId="4" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 13 kpiValOrange -->
    <xf numFmtId="165" fontId="11" fillId="9" borderId="4" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 14 kpiValOrangeCurr -->
    <xf numFmtId="164" fontId="11" fillId="9" borderId="4" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 15 kpiLabelRed -->
    <xf numFmtId="0" fontId="12" fillId="10" borderId="4" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 16 kpiValRed -->
    <xf numFmtId="165" fontId="13" fillId="10" borderId="4" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 17 kpiValRedCurr -->
    <xf numFmtId="164" fontId="13" fillId="10" borderId="4" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 18 kpiLabelPurple -->
    <xf numFmtId="0" fontId="5" fillId="11" borderId="4" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 19 kpiValPurple -->
    <xf numFmtId="165" fontId="7" fillId="11" borderId="4" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 20 kpiValPurpleCurr -->
    <xf numFmtId="164" fontId="7" fillId="11" borderId="4" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 21 tableHeader -->
    <xf numFmtId="0" fontId="1" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <!-- 22 tableHeaderRight -->
    <xf numFmtId="0" fontId="1" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>
    <!-- 23 tableHeaderCenter -->
    <xf numFmtId="0" fontId="1" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <!-- 24 dataEven -->
    <xf numFmtId="0" fontId="0" fillId="13" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <!-- 25 dataEvenRight -->
    <xf numFmtId="165" fontId="0" fillId="13" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 26 dataEvenCenter -->
    <xf numFmtId="0" fontId="0" fillId="13" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 27 dataEvenCurr -->
    <xf numFmtId="164" fontId="4" fillId="13" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 28 dataOdd -->
    <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <!-- 29 dataOddRight -->
    <xf numFmtId="165" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 30 dataOddCenter -->
    <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 31 dataOddCurr -->
    <xf numFmtId="164" fontId="4" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 32 totalLabel -->
    <xf numFmtId="0" fontId="4" fillId="12" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <!-- 33 totalVal -->
    <xf numFmtId="165" fontId="4" fillId="12" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 34 totalCurr -->
    <xf numFmtId="164" fontId="4" fillId="12" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 35 statusPaid -->
    <xf numFmtId="0" fontId="8" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 36 statusPartial -->
    <xf numFmtId="0" fontId="10" fillId="9" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 37 statusUnpaid -->
    <xf numFmtId="0" fontId="12" fillId="10" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 38 statusNeutral -->
    <xf numFmtId="0" fontId="6" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 39 noteBanner -->
    <xf numFmtId="0" fontId="3" fillId="6" borderId="4" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <!-- 40 dataEvenCurrGreen -->
    <xf numFmtId="164" fontId="8" fillId="13" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 41 dataOddCurrGreen -->
    <xf numFmtId="164" fontId="8" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 42 dataEvenCurrRed -->
    <xf numFmtId="164" fontId="12" fillId="13" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 43 dataOddCurrRed -->
    <xf numFmtId="164" fontId="12" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <!-- 44 dataEvenPct -->
    <xf numFmtId="166" fontId="4" fillId="13" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 45 dataOddPct -->
    <xf numFmtId="166" fontId="4" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <!-- 46 dataEvenWrap -->
    <xf numFmtId="0" fontId="0" fillId="13" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <!-- 47 dataOddWrap -->
    <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
  <dxfs count="3">
    <!-- 0: Paid / Green -->
    <dxf><font><b/><color rgb="FF15803D"/></font><fill><patternFill patternType="solid"><bgColor rgb="FFDCFCE7"/></patternFill></fill></dxf>
    <!-- 1: Partial / Orange -->
    <dxf><font><b/><color rgb="FFC2410C"/></font><fill><patternFill patternType="solid"><bgColor rgb="FFFFEDD5"/></patternFill></fill></dxf>
    <!-- 2: Unpaid / Red -->
    <dxf><font><b/><color rgb="FFB91C1C"/></font><fill><patternFill patternType="solid"><bgColor rgb="FFFEE2E2"/></patternFill></fill></dxf>
  </dxfs>
</styleSheet>`;
  }

  // Note: Style index 21-23 used fontId="1" (16pt white bold!) — let's adjust tableHeader font down to clean 10pt white bold!
  // Let's keep fontId="14" in <fonts> specifically for crisp 10pt white bold table headers!
  function buildStylesXmlClean() {
    const raw = buildStylesXml();
    return raw
      .replace('<fonts count="14">', '<fonts count="15">')
      .replace('</fonts>', '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><!-- 14 table hdr white 10pt -->\n  </fonts>')
      .replace('<!-- 21 tableHeader -->\n    <xf numFmtId="0" fontId="1"', '<!-- 21 tableHeader -->\n    <xf numFmtId="0" fontId="14"')
      .replace('<!-- 22 tableHeaderRight -->\n    <xf numFmtId="0" fontId="1"', '<!-- 22 tableHeaderRight -->\n    <xf numFmtId="0" fontId="14"')
      .replace('<!-- 23 tableHeaderCenter -->\n    <xf numFmtId="0" fontId="1"', '<!-- 23 tableHeaderCenter -->\n    <xf numFmtId="0" fontId="14"');
  }

  // -------------------------------------------------------------------------
  // NATIVE EDITABLE OPENXML CHART GENERATOR (Bar + Doughnut/Pie)
  // -------------------------------------------------------------------------
  function buildChartXml(chartSpec) {
    const title = escXml(chartSpec.title || 'Analytics Chart');
    const isDoughnut = chartSpec.type === 'doughnut' || chartSpec.type === 'pie';

    if (isDoughnut) {
      const s = (chartSpec.series && chartSpec.series[0]) || {};
      const sliceColors = chartSpec.sliceColors || ['10B981', 'F59E0B', 'EF4444', '2563EB', '7C3AED', '06B6D4'];
      const sliceCount = Math.max(2, Number(chartSpec.sliceCount) || sliceColors.length);
      let dPts = '';
      for (let i = 0; i < sliceCount; i++) {
        const col = sliceColors[i % sliceColors.length];
        dPts += `<c:dPt><c:idx val="${i}"/><c:invertIfNegative val="0"/><c:spPr><a:solidFill><a:srgbClr val="${col}"/></a:solidFill></c:spPr></c:dPt>`;
      }
      const tag = chartSpec.type === 'pie' ? 'pieChart' : 'doughnutChart';
      const holeXml = tag === 'doughnutChart' ? '<c:firstSliceAng val="0"/><c:holeSize val="52"/>' : '';
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <c:roundedCorners val="1"/>
  <c:chart>
    <c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1150" b="1"><a:solidFill><a:srgbClr val="0F172A"/></a:solidFill></a:defRPr></a:pPr><a:r><a:rPr lang="en-IN" sz="1150" b="1"/><a:t>${title}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>
    <c:plotArea>
      <c:layout/>
      <c:${tag}>
        <c:varyColors val="1"/>
        <c:ser>
          <c:idx val="0"/><c:order val="0"/>
          <c:tx><c:v>${escXml(s.name || 'Distribution')}</c:v></c:tx>
          ${dPts}
          <c:dLbls>
            <c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="1"/><c:showLeaderLines val="1"/>
          </c:dLbls>
          <c:cat><c:strRef><c:f>${escXml(chartSpec.categoriesRange)}</c:f></c:strRef></c:cat>
          <c:val><c:numRef><c:f>${escXml(s.valuesRange)}</c:f></c:numRef></c:val>
        </c:ser>
        ${holeXml}
      </c:${tag}>
    </c:plotArea>
    <c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>
    <c:plotVisOnly val="1"/>
  </c:chart>
</c:chartSpace>`;
    }

    // Clustered Column / Bar Chart
    const seriesXml = (chartSpec.series || []).map((s, idx) => `
      <c:ser>
        <c:idx val="${idx}"/><c:order val="${idx}"/>
        <c:tx><c:v>${escXml(s.name || `Series ${idx + 1}`)}</c:v></c:tx>
        <c:spPr><a:solidFill><a:srgbClr val="${escXml(s.color || (idx === 0 ? '2563EB' : '10B981'))}"/></a:solidFill></c:spPr>
        <c:invertIfNegative val="0"/>
        <c:cat><c:strRef><c:f>${escXml(chartSpec.categoriesRange)}</c:f></c:strRef></c:cat>
        <c:val><c:numRef><c:f>${escXml(s.valuesRange)}</c:f></c:numRef></c:val>
      </c:ser>`).join('');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <c:roundedCorners val="1"/>
  <c:chart>
    <c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1150" b="1"><a:solidFill><a:srgbClr val="0F172A"/></a:solidFill></a:defRPr></a:pPr><a:r><a:rPr lang="en-IN" sz="1150" b="1"/><a:t>${title}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>
    <c:plotArea>
      <c:layout/>
      <c:barChart>
        <c:barDir val="col"/>
        <c:grouping val="clustered"/>
        <c:varyColors val="0"/>
        ${seriesXml}
        <c:gapWidth val="120"/>
        <c:overlap val="-15"/>
        <c:axId val="1001"/>
        <c:axId val="1002"/>
      </c:barChart>
      <c:catAx>
        <c:axId val="1001"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="0"/>
        <c:axPos val="b"/>
        <c:majorTickMark val="none"/>
        <c:minorTickMark val="none"/>
        <c:tickLblPos val="nextTo"/>
        <c:crossAx val="1002"/>
        <c:crosses val="autoZero"/>
        <c:auto val="1"/>
        <c:lblAlgn val="ctr"/>
      </c:catAx>
      <c:valAx>
        <c:axId val="1002"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="0"/>
        <c:axPos val="l"/>
        <c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E2E8F0"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>
        <c:numFmt formatCode="${escXml(chartSpec.valNumFmt || (chartSpec.currency === false ? '#,##0' : '"₹"#,##0'))}" sourceLinked="0"/>
        <c:majorTickMark val="none"/>
        <c:minorTickMark val="none"/>
        <c:tickLblPos val="nextTo"/>
        <c:crossAx val="1001"/>
        <c:crosses val="autoZero"/>
      </c:valAx>
    </c:plotArea>
    <c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>
    <c:plotVisOnly val="1"/>
  </c:chart>
</c:chartSpace>`;
  }

  function buildDrawingXml(anchorsSpec) {
    let shapeId = 1;
    const anchorsXml = anchorsSpec.map(item => {
      const id = shapeId++;
      if (item.kind === 'image') {
        const cx = (item.widthPx || 44) * 9525;
        const cy = (item.heightPx || 44) * 9525;
        return `
  <xdr:oneCellAnchor>
    <xdr:from><xdr:col>${item.col}</xdr:col><xdr:colOff>114300</xdr:colOff><xdr:row>${item.row}</xdr:row><xdr:rowOff>57150</xdr:rowOff></xdr:from>
    <xdr:ext cx="${cx}" cy="${cy}"/>
    <xdr:pic>
      <xdr:nvPicPr><xdr:cNvPr id="${id}" name="RentoraLogo${id}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>
      <xdr:blipFill><a:blip r:embed="${item.rId}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>
      <xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr>
    </xdr:pic>
    <xdr:clientData/>
  </xdr:oneCellAnchor>`;
      }
      return `
  <xdr:twoCellAnchor>
    <xdr:from><xdr:col>${item.col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${item.row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>
    <xdr:to><xdr:col>${item.colEnd}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${item.rowEnd}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>
    <xdr:graphicFrame macro="">
      <xdr:nvGraphicFramePr><xdr:cNvPr id="${id}" name="Chart${id}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>
      <xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>
      <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="${item.rId}"/></a:graphicData></a:graphic>
    </xdr:graphicFrame>
    <xdr:clientData/>
  </xdr:twoCellAnchor>`;
    }).join('');

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${anchorsXml}
</xdr:wsDr>`;
  }

  // -------------------------------------------------------------------------
  // WORKSHEET XML BUILDER
  // -------------------------------------------------------------------------
  function buildWorksheetXml(sheet, sheetIndex, drawingRId, footerTitle) {
    const cells = sheet.cells || {};
    const merges = sheet.merges || [];
    const colWidths = sheet.colWidths || [];
    const rowHeights = sheet.rowHeights || {};

    // Determine bounding dimensions
    let maxRow = 1;
    let maxCol = Math.max(1, colWidths.length);
    const rowsMap = new Map();

    Object.keys(cells).forEach(ref => {
      const { col, row } = parseRef(ref);
      if (row > maxRow) maxRow = row;
      if (col > maxCol) maxCol = col;
      if (!rowsMap.has(row)) rowsMap.set(row, []);
      rowsMap.get(row).push({ col, ref: ref.toUpperCase(), cell: cells[ref] });
    });

    merges.forEach(m => {
      const parts = String(m).split(':');
      if (parts.length === 2) {
        const e = parseRef(parts[1]);
        if (e.row > maxRow) maxRow = e.row;
        if (e.col > maxCol) maxCol = e.col;
      }
    });

    const dimRef = `A1:${colNumToLetter(maxCol)}${maxRow}`;

    // Sheet Views (Freeze panes if configured)
    let sheetViewsXml = '<sheetViews><sheetView workbookViewId="0"';
    if (sheet.showGridLines === false) sheetViewsXml += ' showGridLines="0"';
    if (sheet.freezeRow && sheet.freezeRow > 0) {
      const topLeft = `A${sheet.freezeRow + 1}`;
      sheetViewsXml += `><pane ySplit="${sheet.freezeRow}" topLeftCell="${topLeft}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="${topLeft}" sqref="${topLeft}"/></sheetView></sheetViews>`;
    } else {
      sheetViewsXml += '/></sheetViews>';
    }

    // Columns
    let colsXml = '';
    if (colWidths.length > 0) {
      colsXml = `<cols>${colWidths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${Number(w) || 14}" customWidth="1"/>`).join('')}</cols>`;
    }

    // Rows & Cells
    const sortedRows = Array.from(rowsMap.keys()).sort((a, b) => a - b);
    const sheetDataRows = sortedRows.map(rNum => {
      const rowCells = rowsMap.get(rNum).slice().sort((a, b) => a.col - b.col);
      const ht = rowHeights[rNum];
      const htAttr = ht ? ` ht="${ht}" customHeight="1"` : '';
      const cellsXml = rowCells.map(({ ref, cell }) => {
        const sIdx = typeof cell.s === 'number' ? cell.s : (STYLE_INDEX[cell.s] ?? 0);
        if (cell.f) {
          const cached = cell.v !== undefined && cell.v !== null ? `<v>${Number(cell.v) || 0}</v>` : '';
          return `<c r="${ref}" s="${sIdx}"><f>${escXml(cell.f)}</f>${cached}</c>`;
        }
        if (cell.t === 'n' || typeof cell.v === 'number') {
          const numVal = Number(cell.v);
          return `<c r="${ref}" s="${sIdx}" t="n"><v>${Number.isFinite(numVal) ? numVal : 0}</v></c>`;
        }
        const txt = cell.v == null ? '' : String(cell.v);
        if (txt === '') {
          return `<c r="${ref}" s="${sIdx}"/>`;
        }
        return `<c r="${ref}" s="${sIdx}" t="inlineStr"><is><t xml:space="preserve">${escXml(txt)}</t></is></c>`;
      }).join('');
      return `<row r="${rNum}"${htAttr}>${cellsXml}</row>`;
    }).join('');

    const autoFilterXml = sheet.autoFilter ? `<autoFilter ref="${escXml(sheet.autoFilter)}"/>` : '';
    const mergesXml = merges.length > 0
      ? `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${escXml(m)}"/>`).join('')}</mergeCells>`
      : '';

    // Conditional formatting (Paid = Green, Partial = Orange, Unpaid = Red)
    let cfXml = '';
    if (Array.isArray(sheet.conditionalFormats) && sheet.conditionalFormats.length > 0) {
      let prio = 1;
      cfXml = sheet.conditionalFormats.map(cf => {
        const sqref = escXml(cf.sqref);
        const firstCell = String(cf.sqref).split(':')[0].split(' ')[0];
        return `<conditionalFormatting sqref="${sqref}">
          <cfRule type="expression" dxfId="0" priority="${prio++}"><formula>NOT(ISERROR(SEARCH("paid",LOWER(${firstCell}))))*ISERROR(SEARCH("unpaid",LOWER(${firstCell})))</formula></cfRule>
          <cfRule type="expression" dxfId="1" priority="${prio++}"><formula>NOT(ISERROR(SEARCH("partial",LOWER(${firstCell}))))</formula></cfRule>
          <cfRule type="expression" dxfId="2" priority="${prio++}"><formula>NOT(ISERROR(SEARCH("unpaid",LOWER(${firstCell}))))</formula></cfRule>
        </conditionalFormatting>`;
      }).join('');
    }

    const orientation = sheet.orientation === 'portrait' ? 'portrait' : 'landscape';
    const drawingXml = drawingRId ? `<drawing r:id="${drawingRId}"/>` : '';

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
  <dimension ref="${dimRef}"/>
  ${sheetViewsXml}
  <sheetFormatPr defaultRowHeight="19"/>
  ${colsXml}
  <sheetData>${sheetDataRows}</sheetData>
  ${autoFilterXml}
  ${mergesXml}
  ${cfXml}
  <pageMargins left="0.4" right="0.4" top="0.55" bottom="0.55" header="0.28" footer="0.28"/>
  <pageSetup paperSize="9" orientation="${orientation}" fitToWidth="1" fitToHeight="${sheet.fitToHeight ?? 0}"/>
  <headerFooter>
    <oddHeader>&amp;L&amp;"Calibri,Bold"&amp;9Rentora Business Analytics&amp;R&amp;"Calibri,Regular"&amp;9${escXml(footerTitle || sheet.name)}</oddHeader>
    <oddFooter>&amp;L&amp;"Calibri,Regular"&amp;8Confidential Owner Report&amp;R&amp;"Calibri,Regular"&amp;8Page &amp;P of &amp;N</oddFooter>
  </headerFooter>
  ${drawingXml}
</worksheet>`;
  }

  // -------------------------------------------------------------------------
  // HIGH-LEVEL HIGHLIGHT / KPI / TABLE PLACEMENT DSL FOR CONSUMERS
  // -------------------------------------------------------------------------
  function createSheetBuilder(name, options) {
    const opts = options || {};
    const sheet = {
      name: sanitizeSheetName(name),
      orientation: opts.orientation || 'landscape',
      fitToHeight: opts.fitToHeight ?? 0,
      freezeRow: opts.freezeRow || 0,
      showGridLines: opts.showGridLines !== undefined ? opts.showGridLines : true,
      colWidths: opts.colWidths || [22, 18, 18, 18, 18, 18],
      rowHeights: {},
      merges: [],
      cells: {},
      autoFilter: null,
      conditionalFormats: [],
      charts: [],
      logo: null,
      printArea: null
    };
    let cursorRow = 1;

    function addCover(spec) {
      const span = Math.max(4, spec.spanCols || sheet.colWidths.length || 6);
      const endCol = colNumToLetter(span);
      const r1 = cursorRow;
      const r2 = cursorRow + 1;
      sheet.rowHeights[r1] = 28;
      sheet.rowHeights[r2] = 20;

      // Paint full navy banner background across columns 1..span with clean clearance for embedded Rentora logo
      const padSpaces = spec.includeLogo !== false ? '          ' : '';
      for (let c = 1; c <= span; c++) {
        sheet.cells[cellCoord(c, r1)] = { v: c === 1 ? `${padSpaces}${spec.brand || 'RENTORA PG MANAGEMENT'}` : '', s: 'coverTitle' };
        sheet.cells[cellCoord(c, r2)] = { v: c === 1 ? `${padSpaces}    ${spec.subtitle || spec.title || ''}` : '', s: 'coverSubtitle' };
      }
      sheet.merges.push(`A${r1}:${endCol}${r1}`, `A${r2}:${endCol}${r2}`);
      if (spec.includeLogo !== false) {
        sheet.logo = { col: 0, row: r1 - 1, widthPx: 34, heightPx: 34 };
      }

      // Metadata bar row
      const r3 = cursorRow + 2;
      sheet.rowHeights[r3] = 22;
      const mid = Math.max(2, Math.floor(span * 0.36));
      sheet.cells[`A${r3}`] = { v: `Report: ${spec.title || ''}`, s: 'metaValue' };
      for (let c = 2; c <= mid; c++) sheet.cells[cellCoord(c, r3)] = { v: '', s: 'metaValue' };
      if (mid > 1) sheet.merges.push(`A${r3}:${colNumToLetter(mid)}${r3}`);

      const rightStartCol = mid + 1;
      sheet.cells[cellCoord(rightStartCol, r3)] = { v: `Scope: ${spec.scopeLabel || ''}   |   Period: ${spec.periodLabel || ''}   |   Generated: ${spec.generatedAt || ''}`, s: 'metaLabel' };
      for (let c = rightStartCol + 1; c <= span; c++) sheet.cells[cellCoord(c, r3)] = { v: '', s: 'metaLabel' };
      if (span > rightStartCol) sheet.merges.push(`${colNumToLetter(rightStartCol)}${r3}:${endCol}${r3}`);

      cursorRow = r3 + 2;
      return r3;
    }

    function addSectionHeading(text, spanCols) {
      const span = Math.max(3, spanCols || sheet.colWidths.length || 6);
      const r = cursorRow;
      sheet.rowHeights[r] = 22;
      sheet.cells[`A${r}`] = { v: text, s: 'sectionHeading' };
      for (let c = 2; c <= span; c++) sheet.cells[cellCoord(c, r)] = { v: '', s: 'sectionHeading' };
      sheet.merges.push(`A${r}:${colNumToLetter(span)}${r}`);
      cursorRow = r + 1;
      return r;
    }

    function addKpiCards(cards, colsPerCard) {
      if (!Array.isArray(cards) || cards.length === 0) return;
      const step = colsPerCard || 1;
      const rLbl = cursorRow;
      const rVal = cursorRow + 1;
      sheet.rowHeights[rLbl] = 19;
      sheet.rowHeights[rVal] = 28;

      cards.forEach((card, idx) => {
        const cStart = idx * step + 1;
        const cEnd = cStart + step - 1;
        const theme = ['Blue', 'Green', 'Orange', 'Red', 'Purple'].includes(card.theme) ? card.theme : 'Blue';
        const lblStyle = `kpiLabel${theme}`;
        const valStyle = card.currency ? `kpiVal${theme}Curr` : `kpiVal${theme}`;

        for (let c = cStart; c <= cEnd; c++) {
          sheet.cells[cellCoord(c, rLbl)] = { v: c === cStart ? card.label : '', s: lblStyle };
          if (c === cStart && card.formula) {
            sheet.cells[cellCoord(c, rVal)] = {
              f: card.formula,
              v: typeof card.value === 'number' ? card.value : 0,
              s: valStyle
            };
          } else {
            sheet.cells[cellCoord(c, rVal)] = {
              v: c === cStart ? card.value : '',
              t: (c === cStart && typeof card.value === 'number') ? 'n' : 's',
              s: valStyle
            };
          }
        }
        if (step > 1) {
          sheet.merges.push(`${colNumToLetter(cStart)}${rLbl}:${colNumToLetter(cEnd)}${rLbl}`);
          sheet.merges.push(`${colNumToLetter(cStart)}${rVal}:${colNumToLetter(cEnd)}${rVal}`);
        }
      });

      cursorRow = rVal + 2;
    }

    function addTable(spec) {
      const headers = spec.headers || [];
      const rows = spec.rows || [];
      const hRow = cursorRow;
      sheet.rowHeights[hRow] = 24;

      const colRanges = [];
      let nextCol = 1;
      headers.forEach(h => {
        const spanN = Math.max(1, Number(h.span) || 1);
        colRanges.push({ start: nextCol, end: nextCol + spanN - 1 });
        nextCol += spanN;
      });
      const totalCols = Math.max(1, nextCol - 1);

      headers.forEach((h, i) => {
        const align = h.align || 'left';
        const hs = align === 'right' ? 'tableHeaderRight' : (align === 'center' ? 'tableHeaderCenter' : 'tableHeader');
        const rng = colRanges[i];
        for (let c = rng.start; c <= rng.end; c++) {
          sheet.cells[cellCoord(c, hRow)] = { v: c === rng.start ? h.label : '', s: hs };
        }
        if (rng.end > rng.start) {
          sheet.merges.push(`${colNumToLetter(rng.start)}${hRow}:${colNumToLetter(rng.end)}${hRow}`);
        }
      });

      const dataStartRow = hRow + 1;
      rows.forEach((rowArr, rIdx) => {
        const rNum = dataStartRow + rIdx;
        const isOdd = rIdx % 2 === 1;
        sheet.rowHeights[rNum] = spec.rowHeight || 21;
        rowArr.forEach((cellVal, cIdx) => {
          const colSpec = headers[cIdx] || {};
          const rng = colRanges[cIdx] || { start: cIdx + 1, end: cIdx + 1 };
          const coord = cellCoord(rng.start, rNum);
          if (cellVal && typeof cellVal === 'object' && !Array.isArray(cellVal)) {
            const fmtObj = colSpec.format || 'text';
            let defaultObjStyle = isOdd ? 'dataOdd' : 'dataEven';
            if (fmtObj === 'currency') {
              defaultObjStyle = isOdd ? 'dataOddCurr' : 'dataEvenCurr';
              if (colSpec.tone === 'green') defaultObjStyle = isOdd ? 'dataOddCurrGreen' : 'dataEvenCurrGreen';
              if (colSpec.tone === 'red') defaultObjStyle = isOdd ? 'dataOddCurrRed' : 'dataEvenCurrRed';
            } else if (fmtObj === 'number') {
              defaultObjStyle = isOdd ? 'dataOddRight' : 'dataEvenRight';
            } else if (fmtObj === 'percent') {
              defaultObjStyle = isOdd ? 'dataOddPct' : 'dataEvenPct';
            }
            const objStyle = cellVal.s || defaultObjStyle;
            for (let c = rng.start; c <= rng.end; c++) {
              sheet.cells[cellCoord(c, rNum)] = c === rng.start ? { ...cellVal, s: objStyle } : { v: '', s: objStyle };
            }
            if (rng.end > rng.start) sheet.merges.push(`${colNumToLetter(rng.start)}${rNum}:${colNumToLetter(rng.end)}${rNum}`);
            return;
          }
          const fmt = colSpec.format || 'text';
          let sName = isOdd ? 'dataOdd' : 'dataEven';
          let cellType = 's';
          let finalVal = cellVal;

          if (fmt === 'currency') {
            sName = isOdd ? 'dataOddCurr' : 'dataEvenCurr';
            if (colSpec.tone === 'green') sName = isOdd ? 'dataOddCurrGreen' : 'dataEvenCurrGreen';
            if (colSpec.tone === 'red') sName = isOdd ? 'dataOddCurrRed' : 'dataEvenCurrRed';
            cellType = 'n';
            finalVal = Number(cellVal || 0);
          } else if (fmt === 'number') {
            sName = isOdd ? 'dataOddRight' : 'dataEvenRight';
            cellType = 'n';
            finalVal = Number(cellVal || 0);
          } else if (fmt === 'percent') {
            sName = isOdd ? 'dataOddPct' : 'dataEvenPct';
            cellType = 'n';
            finalVal = Number(cellVal || 0) / 100;
          } else if (fmt === 'status') {
            const low = String(cellVal || '').toLowerCase();
            if (low.includes('paid') && !low.includes('unpaid')) sName = 'statusPaid';
            else if (low.includes('partial')) sName = 'statusPartial';
            else if (low.includes('unpaid') || low.includes('pending')) sName = 'statusUnpaid';
            else sName = 'statusNeutral';
          } else if (fmt === 'wrap') {
            sName = isOdd ? 'dataOddWrap' : 'dataEvenWrap';
          } else if (colSpec.align === 'center') {
            sName = isOdd ? 'dataOddCenter' : 'dataEvenCenter';
          } else if (colSpec.align === 'right') {
            sName = isOdd ? 'dataOddRight' : 'dataEvenRight';
          }

          sheet.cells[coord] = { v: finalVal, t: cellType, s: sName };
          for (let c = rng.start + 1; c <= rng.end; c++) {
            sheet.cells[cellCoord(c, rNum)] = { v: '', s: sName };
          }
          if (rng.end > rng.start) {
            sheet.merges.push(`${colNumToLetter(rng.start)}${rNum}:${colNumToLetter(rng.end)}${rNum}`);
          }
        });
      });

      const dataEndRow = rows.length > 0 ? dataStartRow + rows.length - 1 : dataStartRow;

      // Conditional formatting on status columns
      if (rows.length > 0) {
        headers.forEach((h, cIdx) => {
          if (h.format === 'status') {
            const rng = colRanges[cIdx] || { start: cIdx + 1, end: cIdx + 1 };
            const colL = colNumToLetter(rng.start);
            sheet.conditionalFormats.push({ sqref: `${colL}${dataStartRow}:${colL}${dataEndRow}` });
          }
        });
      }

      if (spec.autoFilter !== false && rows.length > 0) {
        sheet.autoFilter = `A${hRow}:${colNumToLetter(totalCols)}${dataEndRow}`;
      }
      if (spec.freezeHeader && !sheet.freezeRow) {
        sheet.freezeRow = hRow;
      }

      let lastRow = rows.length > 0 ? dataEndRow : hRow;
      let totalRow = null;

      // Clear empty-state notice row when table has zero records (no fake rows, preserves 0 totals)
      if (rows.length === 0 && spec.emptyMessage) {
        const emptyRow = hRow + 1;
        sheet.rowHeights[emptyRow] = 26;
        sheet.cells[`A${emptyRow}`] = { v: spec.emptyMessage, s: 'noteBanner' };
        for (let c = 2; c <= totalCols; c++) {
          sheet.cells[cellCoord(c, emptyRow)] = { v: '', s: 'noteBanner' };
        }
        if (totalCols > 1) {
          sheet.merges.push(`A${emptyRow}:${colNumToLetter(totalCols)}${emptyRow}`);
        }
        lastRow = emptyRow;
      }

      // Optional dynamic formula total row (supports zero totals when table is empty)
      if (spec.totalsRow && (rows.length > 0 || (spec.emptyMessage && spec.preserveZeroTotalRow !== false))) {
        const totRow = lastRow + 1;
        sheet.rowHeights[totRow] = 24;
        headers.forEach((h, cIdx) => {
          const rng = colRanges[cIdx] || { start: cIdx + 1, end: cIdx + 1 };
          const coord = cellCoord(rng.start, totRow);
          const colL = colNumToLetter(rng.start);
          const override = spec.totalsRow[cIdx];
          if (rows.length === 0) {
            if (h.sumFormula && (h.format === 'currency' || h.format === 'number')) {
              sheet.cells[coord] = {
                v: (override && typeof override === 'number') ? override : 0,
                t: 'n',
                s: h.format === 'currency' ? 'totalCurr' : 'totalVal'
              };
            } else {
              sheet.cells[coord] = { v: override != null ? override : (cIdx === 0 ? 'TOTAL' : ''), s: 'totalLabel' };
            }
          } else if (override && typeof override === 'object' && override.formula) {
            sheet.cells[coord] = { f: override.formula(dataStartRow, dataEndRow), v: override.v ?? 0, s: override.s || 'totalCurr' };
          } else if (h.sumFormula && (h.format === 'currency' || h.format === 'number')) {
            const cachedSum = rows.reduce((s, r) => s + (Number(r[cIdx]) || 0), 0);
            sheet.cells[coord] = {
              f: `SUM(${colL}${dataStartRow}:${colL}${dataEndRow})`,
              v: cachedSum,
              s: h.format === 'currency' ? 'totalCurr' : 'totalVal'
            };
          } else {
            sheet.cells[coord] = { v: override != null ? override : (cIdx === 0 ? 'TOTAL' : ''), s: 'totalLabel' };
          }
          for (let c = rng.start + 1; c <= rng.end; c++) {
            sheet.cells[cellCoord(c, totRow)] = { v: '', s: sheet.cells[coord].s };
          }
          if (rng.end > rng.start) {
            sheet.merges.push(`${colNumToLetter(rng.start)}${totRow}:${colNumToLetter(rng.end)}${totRow}`);
          }
        });
        lastRow = totRow;
        totalRow = totRow;
      }

      cursorRow = lastRow + 2;
      return { headerRow: hRow, dataStartRow, dataEndRow, lastRow, totalRow };
    }

    function addNote(text, spanCols) {
      const span = Math.max(3, spanCols || sheet.colWidths.length || 6);
      const r = cursorRow;
      sheet.rowHeights[r] = 22;
      sheet.cells[`A${r}`] = { v: text, s: 'noteBanner' };
      for (let c = 2; c <= span; c++) sheet.cells[cellCoord(c, r)] = { v: '', s: 'noteBanner' };
      sheet.merges.push(`A${r}:${colNumToLetter(span)}${r}`);
      cursorRow = r + 2;
      return r;
    }

    function addChart(chartSpec) {
      sheet.charts.push(chartSpec);
      if (chartSpec.anchor && chartSpec.anchor.rowEnd + 2 > cursorRow) {
        cursorRow = chartSpec.anchor.rowEnd + 2;
      }
    }

    return {
      sheet,
      getRow: () => cursorRow,
      setRow: (r) => { cursorRow = r; },
      addCover,
      addSectionHeading,
      addKpiCards,
      addTable,
      addNote,
      addChart
    };
  }

  // -------------------------------------------------------------------------
  // FULL WORKBOOK COMPILER -> Uint8Array (.xlsx)
  // -------------------------------------------------------------------------
  function compileWorkbookToBytes(workbookSpec) {
    const sheets = (workbookSpec && Array.isArray(workbookSpec.sheets) ? workbookSpec.sheets : [])
      .map(s => (s && s.sheet ? s.sheet : s));
    if (sheets.length === 0) throw new Error('Workbook requires at least one worksheet.');

    const footerTitle = workbookSpec.title || 'Rentora Report';
    const logoBytes = base64ToUint8(RENTORA_LOGO_PNG_B64);

    const zipEntries = [];
    const contentOverrides = [
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    ];
    const workbookSheetsXml = [];
    const workbookRelsXml = [];
    const definedNamesXml = [];

    let hasAnyImage = false;
    let chartCounter = 0;
    let drawingCounter = 0;

    sheets.forEach((sheet, idx) => {
      const sheetNo = idx + 1;
      const sheetRId = `rId${sheetNo}`;
      const sheetFile = `xl/worksheets/sheet${sheetNo}.xml`;

      let drawingRId = null;
      const sheetRelEntries = [];

      const hasLogo = Boolean(sheet.logo && logoBytes);
      const hasCharts = Array.isArray(sheet.charts) && sheet.charts.length > 0;

      if (hasLogo || hasCharts) {
        drawingCounter += 1;
        const drawingFile = `xl/drawings/drawing${drawingCounter}.xml`;
        const drawingRelsFile = `xl/drawings/_rels/drawing${drawingCounter}.xml.rels`;
        drawingRId = 'rId1';

        const drawingRels = [];
        const anchorSpecs = [];
        let dRelNo = 1;

        if (hasLogo) {
          hasAnyImage = true;
          const imgRId = `rId${dRelNo++}`;
          drawingRels.push(`<Relationship Id="${imgRId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/>`);
          anchorSpecs.push({ kind: 'image', rId: imgRId, ...sheet.logo });
        }

        (sheet.charts || []).forEach(cSpec => {
          chartCounter += 1;
          const chartFile = `xl/charts/chart${chartCounter}.xml`;
          const chartRId = `rId${dRelNo++}`;
          drawingRels.push(`<Relationship Id="${chartRId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${chartCounter}.xml"/>`);
          anchorSpecs.push({
            kind: 'chart',
            rId: chartRId,
            col: cSpec.anchor.col,
            row: cSpec.anchor.row,
            colEnd: cSpec.anchor.colEnd,
            rowEnd: cSpec.anchor.rowEnd
          });

          zipEntries.push({ name: chartFile, data: buildChartXml(cSpec) });
          contentOverrides.push(`<Override PartName="/${chartFile}" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`);
        });

        zipEntries.push({ name: drawingFile, data: buildDrawingXml(anchorSpecs) });
        zipEntries.push({
          name: drawingRelsFile,
          data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${drawingRels.join('')}</Relationships>`
        });
        contentOverrides.push(`<Override PartName="/${drawingFile}" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);

        sheetRelEntries.push(`<Relationship Id="${drawingRId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${drawingCounter}.xml"/>`);
      }

      if (sheetRelEntries.length > 0) {
        zipEntries.push({
          name: `xl/worksheets/_rels/sheet${sheetNo}.xml.rels`,
          data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheetRelEntries.join('')}</Relationships>`
        });
      }

      zipEntries.push({ name: sheetFile, data: buildWorksheetXml(sheet, idx, drawingRId, footerTitle) });
      contentOverrides.push(`<Override PartName="/${sheetFile}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);

      workbookSheetsXml.push(`<sheet name="${escXml(sanitizeSheetName(sheet.name))}" sheetId="${sheetNo}" r:id="${sheetRId}"/>`);
      workbookRelsXml.push(`<Relationship Id="${sheetRId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${sheetNo}.xml"/>`);

      if (sheet.printArea) {
        const escapedSheet = sanitizeSheetName(sheet.name).replace(/'/g, "''");
        definedNamesXml.push(`<definedName name="_xlnm.Print_Area" localSheetId="${idx}">'${escXml(escapedSheet)}'!${escXml(sheet.printArea)}</definedName>`);
      }
    });

    if (hasAnyImage && logoBytes) {
      zipEntries.push({ name: 'xl/media/image1.png', data: logoBytes });
    }

    const stylesRelId = `rId${sheets.length + 1}`;
    workbookRelsXml.push(`<Relationship Id="${stylesRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`);

    zipEntries.push({ name: 'xl/styles.xml', data: buildStylesXmlClean() });
    zipEntries.push({
      name: 'xl/workbook.xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${workbookSheetsXml.join('')}</sheets>
  ${definedNamesXml.length > 0 ? `<definedNames>${definedNamesXml.join('')}</definedNames>` : ''}
</workbook>`
    });
    zipEntries.push({
      name: 'xl/_rels/workbook.xml.rels',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${workbookRelsXml.join('')}</Relationships>`
    });
    const nowIso = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const sheetTitlesXml = sheets.map(s => `<vt:lpstr>${escXml(sanitizeSheetName(s.name))}</vt:lpstr>`).join('');

    zipEntries.push({
      name: 'docProps/core.xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${escXml(footerTitle)}</dc:title>
  <dc:creator>Rentora Business Analytics</dc:creator>
  <cp:lastModifiedBy>Rentora Business Analytics</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:modified>
</cp:coreProperties>`
    });
    zipEntries.push({
      name: 'docProps/app.xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">
  <Application>Microsoft Excel</Application>
  <DocSecurity>0</DocSecurity>
  <ScaleCrop>false</ScaleCrop>
  <HeadingPairs><vt:vector size="2" baseType="variant"><vt:variant><vt:lpstr>Worksheets</vt:lpstr></vt:variant><vt:variant><vt:i4>${sheets.length}</vt:i4></vt:variant></vt:vector></HeadingPairs>
  <TitlesOfParts><vt:vector size="${sheets.length}" baseType="lpstr">${sheetTitlesXml}</vt:vector></TitlesOfParts>
  <Company>Rentora</Company>
  <LinksUpToDate>false</LinksUpToDate>
  <SharedDoc>false</SharedDoc>
  <HyperlinksChanged>false</HyperlinksChanged>
  <AppVersion>16.0300</AppVersion>
</Properties>`
    });

    contentOverrides.push(
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'
    );

    zipEntries.push({
      name: '_rels/.rels',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`
    });
    zipEntries.push({
      name: '[Content_Types].xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${hasAnyImage ? '<Default Extension="png" ContentType="image/png"/>' : ''}${contentOverrides.join('')}</Types>`
    });

    return buildZipArchive(zipEntries);
  }

  function triggerBytesDownload(bytes, filename) {
    if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
    const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try { document.body.removeChild(a); } catch (_) {}
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, 1000);
  }

  function exportWorkbook(workbookSpec, filename) {
    const bytes = compileWorkbookToBytes(workbookSpec);
    triggerBytesDownload(bytes, filename);
    return bytes;
  }

  const api = {
    STYLE_INDEX,
    colNumToLetter,
    cellCoord,
    sanitizeSheetName,
    createSheetBuilder,
    compileWorkbookToBytes,
    exportWorkbook
  };

  if (typeof window !== 'undefined') {
    window.RentoraExcelEngine = api;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
