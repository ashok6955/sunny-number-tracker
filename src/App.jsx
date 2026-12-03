import React, { useState, useEffect, useMemo, useRef } from 'react';
import mqtt from 'mqtt';
import { fbGetRoom, fbPatch, fbFlushOfflineQueue, fbSubscribeRoom } from './firebaseSync';
import {
  ClipboardPaste,
  Plus,
  Undo2,
  Trash2,
  Copy,
  Check,
  X,
  LayoutGrid,
  History,
  Lock,
  Unlock,
  Sun,
  Moon,
  Wrench,
  Flame,
  ArrowLeft,
  Sparkles,
  Share2,
  Download,
  Image as ImageIcon,
  AlertTriangle,
  Wifi,
  RefreshCw,
  Trophy,
  Users,
  Shield,
  Cloud,
  Wallet,
  UserX,
  Layers,
  ChevronRight,
  BadgeIndianRupee,
  TrendingUp,
} from 'lucide-react';

const CATEGORIES = ['DB', 'SG', 'FD', 'GB', 'GL', 'DS'];
const CATEGORY_NAMES = {
  DB: 'Delhi Bazar',
  SG: 'Shree Ganesh',
  FD: 'Faridabad',
  GB: 'Ghaziabad',
  GL: 'Gali',
  DS: 'Disawar',
};
const PARSER_VERSION = 'v10';
const DEFAULT_SYNC_ROOM = 'sunny-live-8899';
const STORAGE_KEYS = {
  ENTRIES: 'sunny_tracker_entries_v1',
  CATEGORY: 'sunny_tracker_active_category_v1',
  LOCKED: 'sunny_tracker_is_locked_v1',
  DRAFT: 'sunny_tracker_draft_v1',
  COLUMNS: 'sunny_tracker_columns_v1',
  THEME: 'sunny_tracker_theme_v1',
  BATCH_SOURCES: 'sunny_tracker_batch_sources_v1',
};

/**
 * Normalizes a 1-2 digit token into 1..100 ("00" -> 100). Returns null if invalid.
 */
function generateCustomerBillDataUrl({
  partyName,
  partyPhone,
  customerType = 'morning',
  dateKey,
  rangeLabel,
  openingBal = 0,
  custPaidAmt = 0,
  wePaidAmt = 0,
  ratePer10 = 950,
  rows = [],
}) {
  try {
    const canvas = document.createElement('canvas');
    const W = 1280;
    const rowH = 56;
    const headerH = 220;
    const tableHeaderH = 48;
    const totalRowH = 54;
    const settlementH = 186;
    const H = headerH + tableHeaderH + rows.length * rowH + totalRowH + settlementH + 46;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const rRect = (x, y, w, h, r = 12) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    // Crisp Ice-White & Royal Sapphire Executive Background
    ctx.fillStyle = '#eff6ff';
    ctx.fillRect(0, 0, W, H);

    // Main Elevated White Sheet
    rRect(24, 20, W - 48, H - 40, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#bfdbfe';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top Royal Sapphire & Ocean Teal Executive Banner (Zero Black, Zero Yellow)
    ctx.save();
    rRect(24, 20, W - 48, 92, 18);
    ctx.clip();
    const navGrad = ctx.createLinearGradient(24, 20, W - 24, 112);
    navGrad.addColorStop(0, '#1e3a8a');
    navGrad.addColorStop(0.55, '#1d4ed8');
    navGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = navGrad;
    ctx.fillRect(24, 20, W - 48, 92);
    // Crisp Cyan-Teal bottom accent bar
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(24, 107, W - 48, 5);
    ctx.restore();

    // Brand Title & Rate Pill
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px system-ui, -apple-system, sans-serif';
    ctx.fillText('SUNNY GROUP', 54, 67);

    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(`DIGITAL STATEMENT  •  ${rangeLabel || 'SHIFT REPORT'}`, 56, 93);

    // Customer Type Official Stamp ("मोहर": Hand to Hand Payment vs Morning Hisab)
    const isH2H = customerType === 'h2h';
    const stampX = W - 498;
    const stampY = 39;
    const stampW = 260;
    const stampH = 50;
    rRect(stampX, stampY, stampW, stampH, 10);
    ctx.fillStyle = isH2H ? 'rgba(16, 185, 129, 0.22)' : 'rgba(56, 189, 248, 0.20)';
    ctx.fill();
    ctx.strokeStyle = isH2H ? '#6ee7b7' : '#bae6fd';
    ctx.lineWidth = 2;
    ctx.stroke();
    rRect(stampX + 4, stampY + 4, stampW - 8, stampH - 8, 7);
    ctx.strokeStyle = isH2H ? 'rgba(110, 231, 183, 0.55)' : 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 14.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(isH2H ? '★ HAND TO HAND PAYMENT ★' : '★ MORNING HISAB ★', stampX + stampW / 2, stampY + 24);
    ctx.fillStyle = isH2H ? '#a7f3d0' : '#e0f2fe';
    ctx.font = 'bold 10.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(isH2H ? 'हैंड टू हैंड पेमेंट • OFFICIAL SEAL' : 'मॉर्निंग हिसाब • OFFICIAL SEAL', stampX + stampW / 2, stampY + 40);

    // Rate Badge on Top Right (RATE: 950)
    rRect(W - 220, 42, 166, 44, 10);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(`RATE: ${Math.round(Number(ratePer10) || 950)}`, W - 137, 70);

    // Party Info Strip
    const [yy, mm, dd] = String(dateKey || '').split('-');
    const dateDisp = yy && mm && dd ? `${dd}-${mm}-${yy}` : dateKey;
    const repTime = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    rRect(46, 128, W - 92, 74, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('PARTY NAME', 68, 152);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '900 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(partyName || 'Customer').toUpperCase(), 68, 183);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('USER NUMBER / ID', W / 2, 152);
    ctx.fillStyle = '#0369a1';
    ctx.font = '900 21px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(partyPhone || '-'), W / 2, 183);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(`BILL DATE: ${dateDisp}`, W - 68, 152);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(`GENERATED: ${repTime}`, W - 68, 182);

    // Table
    const tX = 46;
    const tW = W - 92;
    let y = 220;
    const cols = [
      { label: '#', w: 66, align: 'center' },
      { label: 'GAME (RESULT)', w: 382, align: 'left' },
      { label: 'PLAYED (₹)', w: 185, align: 'right' },
      { label: 'PASS JODI (₹)', w: 185, align: 'right' },
      { label: 'WINNING (₹)', w: 185, align: 'right' },
      { label: 'NET HISAB (₹)', w: 185, align: 'right' },
    ];

    // Table Header (Royal Blue)
    ctx.fillStyle = '#1e40af';
    ctx.fillRect(tX, y, tW, tableHeaderH);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    let cx = tX;
    for (const c of cols) {
      ctx.textAlign = c.align;
      const px = c.align === 'left' ? cx + 16 : c.align === 'right' ? cx + c.w - 16 : cx + c.w / 2;
      ctx.fillText(c.label, px, y + 30);
      cx += c.w;
    }

    y += tableHeaderH;
    let totSale = 0;
    let totDara = 0;
    let totWin = 0;
    let totFinal = 0;

    rows.forEach((r, idx) => {
      totSale += r.sale;
      totDara += r.dara;
      totWin += r.winAmt;
      totFinal += r.finalAmt;

      ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
      ctx.fillRect(tX, y, tW, rowH);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.strokeRect(tX, y, tW, rowH);

      const resBadge = r.resNum ? `[ ${String(r.resNum).padStart(2, '0')} ]` : '[ -- ]';
      const vals = [
        String(idx + 1),
        `${r.gameName}   ${resBadge}`,
        `₹${r.sale.toLocaleString('en-IN')}`,
        r.dara > 0 ? `₹${r.dara.toLocaleString('en-IN')}` : '-',
        r.winAmt > 0 ? `₹${r.winAmt.toLocaleString('en-IN')}` : '-',
        `${r.finalAmt >= 0 ? '+' : '-'}₹${Math.abs(r.finalAmt).toLocaleString('en-IN')}`,
      ];

      let rx = tX;
      vals.forEach((val, vIdx) => {
        const col = cols[vIdx];
        ctx.textAlign = col.align;
        const px = col.align === 'left' ? rx + 16 : col.align === 'right' ? rx + col.w - 16 : rx + col.w / 2;
        if (vIdx === 5) {
          ctx.fillStyle = r.finalAmt >= 0 ? '#047857' : '#be123c';
          ctx.font = '900 18px system-ui, -apple-system, sans-serif';
        } else if (vIdx === 1) {
          ctx.fillStyle = '#1e293b';
          ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
        } else if (vIdx === 3 && r.dara > 0) {
          ctx.fillStyle = '#1d4ed8';
          ctx.font = '900 17px system-ui, -apple-system, sans-serif';
        } else if (vIdx === 4 && r.winAmt > 0) {
          ctx.fillStyle = '#be123c';
          ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
        } else {
          ctx.fillStyle = '#334155';
          ctx.font = '600 17px system-ui, -apple-system, sans-serif';
        }
        ctx.fillText(val, px, y + 34);
        rx += col.w;
      });
      y += rowH;
    });

    // TOTAL HISAB ROW (Soft Ice-Blue Tint)
    ctx.fillStyle = '#dbeafe';
    ctx.fillRect(tX, y, tW, totalRowH);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tX, y, tW, totalRowH);
    const totVals = [
      String(rows.length),
      'TOTAL GAME HISAB',
      `₹${totSale.toLocaleString('en-IN')}`,
      `₹${totDara.toLocaleString('en-IN')}`,
      `₹${totWin.toLocaleString('en-IN')}`,
      `${totFinal >= 0 ? '+' : '-'}₹${Math.abs(totFinal).toLocaleString('en-IN')}`,
    ];
    let tx = tX;
    totVals.forEach((val, vIdx) => {
      const col = cols[vIdx];
      ctx.textAlign = col.align;
      const px = col.align === 'left' ? tx + 16 : col.align === 'right' ? tx + col.w - 16 : tx + col.w / 2;
      ctx.fillStyle = vIdx === 5 ? (totFinal >= 0 ? '#047857' : '#be123c') : '#1e3a8a';
      ctx.font = '900 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(val, px, y + 34);
      tx += col.w;
    });

    // Bottom Two-Card Settlement Section
    y += totalRowH + 20;
    const openNum = Number(openingBal) || 0;
    const gotNum = Number(custPaidAmt) || 0;
    const paidNum = Number(wePaidAmt) || 0;
    const closingBal = openNum + totFinal - gotNum + paidNum;

    const leftW = 660;
    const gapW = 20;
    const rightX = tX + leftW + gapW;
    const rightW = tW - leftW - gapW;
    const cardH = 148;

    // Left Card: Clear Payment & Balance Breakdown
    rRect(tX, y, leftW, cardH, 14);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e40af';
    ctx.font = '900 13px system-ui, -apple-system, sans-serif';
    ctx.fillText('PAYMENT & HISAB BREAKDOWN', tX + 20, y + 26);

    const drawBreakdownRow = (ry, label, valText, valColor, highlightBg = null) => {
      if (highlightBg) {
        rRect(tX + 14, ry - 19, leftW - 28, 28, 6);
        ctx.fillStyle = highlightBg;
        ctx.fill();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
      ctx.fillText(label, tX + 22, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = valColor;
      ctx.font = '900 16px system-ui, -apple-system, sans-serif';
      ctx.fillText(valText, tX + leftW - 22, ry);
    };

    drawBreakdownRow(
      y + 56,
      '1. Game Net Hisab (खेल का हिसाब)',
      `${totFinal >= 0 ? '+' : '-'}₹${Math.abs(totFinal).toLocaleString('en-IN')}`,
      totFinal >= 0 ? '#047857' : '#be123c'
    );
    drawBreakdownRow(
      y + 84,
      '2. Opening Balance (पिछला बाकी)',
      `₹${openNum.toLocaleString('en-IN')}`,
      '#334155'
    );
    drawBreakdownRow(
      y + 114,
      '3. Payment Received (कस्टमर जमा)',
      gotNum > 0 ? `-₹${gotNum.toLocaleString('en-IN')}` : '₹0',
      gotNum > 0 ? '#047857' : '#64748b',
      gotNum > 0 ? '#dcfce7' : null
    );
    if (paidNum > 0) {
      drawBreakdownRow(
        y + 139,
        '4. Payment Paid (हमने दिए)',
        `+₹${paidNum.toLocaleString('en-IN')}`,
        '#be123c',
        '#ffe4e6'
      );
    }

    // Right Card: Final Closing Balance Hero Box (Royal Blue / Emerald / Rose - No Black/Yellow)
    rRect(rightX, y, rightW, cardH, 14);
    ctx.fillStyle = closingBal === 0 ? '#ecfdf5' : closingBal > 0 ? '#eff6ff' : '#fff1f2';
    ctx.fill();
    ctx.strokeStyle = closingBal === 0 ? '#10b981' : closingBal > 0 ? '#2563eb' : '#f43f5e';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = closingBal === 0 ? '#047857' : closingBal > 0 ? '#1d4ed8' : '#be123c';
    ctx.font = '900 14px system-ui, -apple-system, sans-serif';
    ctx.fillText('FINAL CLOSING BALANCE', rightX + rightW / 2, y + 34);

    ctx.fillStyle = closingBal === 0 ? '#047857' : closingBal > 0 ? '#1e3a8a' : '#be123c';
    ctx.font = '900 38px system-ui, -apple-system, sans-serif';
    ctx.fillText(`₹${Math.abs(closingBal).toLocaleString('en-IN')}`, rightX + rightW / 2, y + 84);

    const balTag =
      closingBal === 0
        ? 'बराबर (SETTLED)'
        : closingBal > 0
          ? 'लेना है (TO RECEIVE)'
          : 'देना है (TO PAY)';
    rRect(rightX + 44, y + 102, rightW - 88, 32, 8);
    ctx.fillStyle = closingBal === 0 ? '#059669' : closingBal > 0 ? '#1d4ed8' : '#be123c';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(balTag, rightX + rightW / 2, y + 123);

    return canvas.toDataURL('image/png');
  } catch {
    return '';
  }
}

function buildDetailedGameBreakdown(items = []) {
  const map = Array(101).fill(0);
  (items || []).forEach((it) => {
    const n = Number(it?.number);
    const amt = Number(it?.amount) || 0;
    if (n >= 1 && n <= 100 && amt > 0) {
      map[n] = Math.round((map[n] + amt) * 100) / 100;
    }
  });
  const fmtNum = (n) => String(n === 100 ? 0 : n).padStart(2, '0');

  const baharHarufs = [];
  for (let d = 0; d <= 9; d++) {
    const nums = [];
    for (let t = 0; t <= 9; t++) {
      const val = t * 10 + d;
      nums.push(val === 0 ? 100 : val);
    }
    const minAmt = Math.min(...nums.map((n) => map[n]));
    if (minAmt > 0) {
      const rate = Math.round(minAmt * 100) / 100;
      baharHarufs.push({
        type: 'बाहर हरुफ',
        digit: d,
        rate,
        count: 10,
        total: Math.round(rate * 10 * 100) / 100,
        nums: nums.map(fmtNum),
      });
      nums.forEach((n) => {
        map[n] = Math.max(0, Math.round((map[n] - rate) * 100) / 100);
      });
    }
  }

  const anderHarufs = [];
  for (let d = 0; d <= 9; d++) {
    const nums = [];
    for (let u = 0; u <= 9; u++) {
      const val = d * 10 + u;
      nums.push(val === 0 ? 100 : val);
    }
    const minAmt = Math.min(...nums.map((n) => map[n]));
    if (minAmt > 0) {
      const rate = Math.round(minAmt * 100) / 100;
      anderHarufs.push({
        type: 'अंदर हरुफ',
        digit: d,
        rate,
        count: 10,
        total: Math.round(rate * 10 * 100) / 100,
        nums: nums.map(fmtNum),
      });
      nums.forEach((n) => {
        map[n] = Math.max(0, Math.round((map[n] - rate) * 100) / 100);
      });
    }
  }

  const byAmt = new Map();
  for (let n = 1; n <= 100; n++) {
    if (map[n] > 0) {
      const amt = Math.round(map[n] * 100) / 100;
      if (!byAmt.has(amt)) byAmt.set(amt, []);
      byAmt.get(amt).push(fmtNum(n));
    }
  }
  const jodiGroups = [...byAmt.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([amt, nums]) => ({
      amt,
      count: nums.length,
      total: Math.round(amt * nums.length * 100) / 100,
      nums,
    }));

  return { jodiGroups, baharHarufs, anderHarufs };
}

function generateDetailedGameBillDataUrl({
  partyName,
  partyPhone,
  customerType = 'morning',
  dateKey,
  rangeLabel,
  rows = [],
}) {
  try {
    const playedRows = (rows || []).filter((r) => (Number(r.sale) || 0) > 0);
    const W = 1280;
    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d');
    if (!mCtx) return '';

    const wrapNums = (nums, maxW, font) => {
      mCtx.font = font;
      const lines = [];
      let cur = '';
      for (const n of nums) {
        const next = cur ? `${cur}, ${n}` : n;
        if (mCtx.measureText(next).width > maxW && cur) {
          lines.push(cur);
          cur = n;
        } else {
          cur = next;
        }
      }
      if (cur) lines.push(cur);
      return lines;
    };

    const numFont = '800 18px system-ui, -apple-system, sans-serif';
    const blocks = playedRows.map((r) => {
      const bd = buildDetailedGameBreakdown(r.playedItems || []);
      const lines = [];
      bd.jodiGroups.forEach((g) => {
        lines.push({
          kind: 'jodi',
          label: `₹${g.amt.toLocaleString('en-IN')} × ${g.count} जोड़ी = ₹${g.total.toLocaleString('en-IN')}`,
          numLines: wrapNums(g.nums, 720, numFont),
        });
      });
      bd.baharHarufs.forEach((h) => {
        lines.push({
          kind: 'bahar',
          label: `बाहर हरुफ [${h.digit}] • ₹${h.rate}×10 = ₹${h.total.toLocaleString('en-IN')}`,
          numLines: wrapNums(h.nums, 720, numFont),
        });
      });
      bd.anderHarufs.forEach((h) => {
        lines.push({
          kind: 'ander',
          label: `अंदर हरुफ [${h.digit}] • ₹${h.rate}×10 = ₹${h.total.toLocaleString('en-IN')}`,
          numLines: wrapNums(h.nums, 720, numFont),
        });
      });
      let blockH = 54; // game header
      lines.forEach((ln) => {
        blockH += Math.max(38, ln.numLines.length * 24 + 14);
      });
      if (lines.length === 0) blockH += 38;
      blockH += 16;
      return { ...r, lines, blockH };
    });

    const headerH = 210;
    const footerH = 88;
    const contentH = blocks.length > 0 ? blocks.reduce((s, b) => s + b.blockH + 14, 0) : 90;
    const H = headerH + contentH + footerH + 36;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const rRect = (x, y, w, h, r = 12) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    ctx.fillStyle = '#eff6ff';
    ctx.fillRect(0, 0, W, H);
    rRect(24, 20, W - 48, H - 40, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#bfdbfe';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Header banner
    ctx.save();
    rRect(24, 20, W - 48, 90, 18);
    ctx.clip();
    const grad = ctx.createLinearGradient(24, 20, W - 24, 110);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#1d4ed8');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(24, 20, W - 48, 90);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px system-ui, -apple-system, sans-serif';
    ctx.fillText('SUNNY GROUP — DETAIL HISAB (कैसे खेला)', 54, 68);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.fillText('छोटी जोड़ी से बड़ी जोड़ी • बाहर हरुफ पहले • पूरा नंबर ब्रेकअप', 54, 94);

    const isH2H = customerType === 'h2h';
    rRect(W - 350, 42, 296, 38, 10);
    ctx.fillStyle = isH2H ? '#059669' : '#0284c7';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(isH2H ? '★ HAND TO HAND PAYMENT ★' : '★ MORNING HISAB ★', W - 202, 66);

    // Party info bar
    rRect(44, 124, W - 88, 72, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    ctx.fillText('PARTY / CUSTOMER NAME', 66, 148);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${partyName || 'Customer'}${partyPhone ? ` (${partyPhone})` : ''}`, 66, 180);

    const [yy, mm, dd] = (dateKey || '').split('-');
    const dateDisp = yy && mm && dd ? `${dd}/${mm}/${yy}` : dateKey || '';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(`DATE: ${dateDisp} • ${rangeLabel || 'DB TO DS'}`, W - 66, 152);
    const grandSale = playedRows.reduce((s, r) => s + (Number(r.sale) || 0), 0);
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '900 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(`TOTAL SALE: ₹${grandSale.toLocaleString('en-IN')}`, W - 66, 182);

    let y = headerH + 6;
    if (blocks.length === 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('इस तारीख में कोई गेम नहीं खेली गई', W / 2, y + 48);
      y += 90;
    } else {
      for (const blk of blocks) {
        rRect(44, y, W - 88, blk.blockH, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Game bar header
        ctx.save();
        rRect(44, y, W - 88, 46, 14);
        ctx.clip();
        ctx.fillStyle = '#dbeafe';
        ctx.fillRect(44, y, W - 88, 46);
        ctx.restore();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#1e3a8a';
        ctx.font = '900 20px system-ui, -apple-system, sans-serif';
        ctx.fillText(`${blk.gameName} (${blk.cat})`, 64, y + 30);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 19px system-ui, -apple-system, sans-serif';
        const resTag = blk.resNum
          ? `Result: [${String(blk.resNum === 100 ? 0 : blk.resNum).padStart(2, '0')}]${blk.winAmt > 0 ? ` • पास ₹${blk.winAmt.toLocaleString('en-IN')}` : ''}   |   `
          : '';
        ctx.fillText(`${resTag}कुल टोटल: ₹${blk.sale.toLocaleString('en-IN')}`, W - 64, y + 30);

        let ly = y + 54;
        blk.lines.forEach((ln, idx) => {
          const rowH = Math.max(38, ln.numLines.length * 24 + 14);
          if (idx % 2 === 1) {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(46, ly - 4, W - 92, rowH);
          }
          // Left badge (rate & count = subtotal)
          const badgeBg = ln.kind === 'bahar' ? '#fef3c7' : ln.kind === 'ander' ? '#e0e7ff' : '#ecfdf5';
          const badgeCol = ln.kind === 'bahar' ? '#92400e' : ln.kind === 'ander' ? '#3730a3' : '#065f46';
          rRect(62, ly + 2, 370, 30, 8);
          ctx.fillStyle = badgeBg;
          ctx.fill();
          ctx.textAlign = 'left';
          ctx.fillStyle = badgeCol;
          ctx.font = '900 16px system-ui, -apple-system, sans-serif';
          ctx.fillText(ln.label, 74, ly + 22);

          // Right numbers list
          ctx.fillStyle = '#0f172a';
          ctx.font = numFont;
          ln.numLines.forEach((txtLine, li) => {
            ctx.fillText(txtLine, 450, ly + 22 + li * 24);
          });
          ly += rowH;
        });

        y += blk.blockH + 14;
      }
    }

    // Footer Total Bar
    rRect(44, y + 4, W - 88, 62, 12);
    ctx.fillStyle = '#1e3a8a';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#bae6fd';
    ctx.font = '800 17px system-ui, -apple-system, sans-serif';
    ctx.fillText(`खेल का पूरा विवरण (${playedRows.length} गेम्स)`, 66, y + 41);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(`GRAND TOTAL: ₹${grandSale.toLocaleString('en-IN')}`, W - 66, y + 43);

    return canvas.toDataURL('image/png');
  } catch {
    return '';
  }
}

function formatGameJodisCopy(cat, items, labelSuffix = '') {
  const gameTitle = (CATEGORY_NAMES[cat] || cat || '').toUpperCase();
  const total = Math.round(
    items.reduce((s, it) => s + (Number(it.amount) || 0), 0) * 100
  ) / 100;
  const tag = labelSuffix ? ` ${labelSuffix.trim()}` : '';
  const body = items.map((it) => `${String(it.number).padStart(2, '0')} = ${it.amount}`).join('\n');
  return `${body}\n\n${gameTitle}${tag} GRAND TOTAL = ${total}`;
}

async function copyTextReliable(text) {
  if (!text) return false;
  try {
    if (window.SunnyNativeBridge?.copyTextToClipboard?.(text)) {
      return true;
    }
  } catch {}
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return Boolean(ok);
  } catch {
    return false;
  }
}

function normalizeJodiNumber(token) {
  const n = parseInt(token, 10);
  if (Number.isNaN(n)) return null;
  if (token === '00' || n === 100) return 100;
  if (n >= 1 && n <= 99) return n;
  return null;
}

/**
 * Extracts valid 1..100 numbers from a string of digits separated by spaces/punctuation.
 * Ignores 3+ digit numbers (like 111, 999 haruf or phone numbers).
 */
function extractJodiList(str) {
  const tokens = str.match(/\d+/g) || [];
  const nums = [];
  for (const tok of tokens) {
    if (tok.length >= 4 && tok.length % 2 === 0 && tok.length <= 12) {
      for (let idx = 0; idx < tok.length; idx += 2) {
        const n = normalizeJodiNumber(tok.slice(idx, idx + 2));
        if (n !== null) nums.push(n);
      }
      continue;
    }
    if (tok.length > 3 || (tok.length === 3 && tok !== '100')) continue;
    const n = normalizeJodiNumber(tok);
    if (n !== null) nums.push(n);
  }
  return nums;
}

/**
 * Returns the reversed 2-digit number (e.g. 34 -> 43, 01 -> 10),
 * or null for doubles (11, 22..99) and 100/00 which have no palat.
 */
function getPalatNumber(num) {
  if (num === 100 || num < 1 || num > 99) return null;
  const padded = String(num).padStart(2, '0');
  if (padded[0] === padded[1]) return null;
  return parseInt(padded[1] + padded[0], 10);
}

/**
 * Parses Haruf lines:
 * - "111/400 haruf bahar" -> digit 1 Bahar (01,11..91) @ 400/10 = ₹40 each
 * - "999 AB into 100" -> digit 9 Andar & Bahar @ 100/10 = ₹10 each
 * - "A2.3(300)" -> digits 2,3 Andar @ 300/10 = ₹30 each
 * - "7.AB.(50)" -> digit 7 Andar & Bahar @ 50/10 = ₹5 each
 */
function tryParseHarufLine(line, defaultSide = 'B', forceHaruf = false) {
  if (!/\d/.test(line)) return null;
  const hasHarufWord =
    /(?:\b|(?<=\d))(?:haru+f|harf|harup|haroop|harap|hrf|bahar|bahr|bhar|andar|ander)\b/i.test(line) ||
    /(?:हरूफ|हरफ|बाहर|अंदर|अन्दर)/.test(line);
  const hasABToken =
    /(?:^|[\s.,(/)]|\d)(?:AB|BA|A\s*[./,\s]\s*B|B\s*[./,\s]\s*A)(?:$|[\s.,)/=(])/i.test(line);
  const hasAttachedSide =
    /(?:^|[\s.,])(?:[AB][\s.,]*\d|\d[\s.,]*[AB])(?:$|[\s.,(/\d])/i.test(line) ||
    /(\d)\1{2,}\s*[AB]\s*\d+/i.test(line);
  // 3+ repeated identical digits (e.g. "222=100", "1111 into 400") without A/B defaults to Bahar Haruf
  const hasRepeatedHarufDigits = /\b(\d)\1{2,}/.test(line);
  const isSingleDigitHaruf = forceHaruf && /^\s*[*×x]?\s*\d\s*[*×x=/\-\s.]+\d+(?:\.\d+)?\s*$/i.test(line);
  if (!hasHarufWord && !hasABToken && !hasAttachedSide && !hasRepeatedHarufDigits && !isSingleDigitHaruf) return null;

  const hasAB =
    /(?:^|[\s.,(/)]|\d)(?:ab|ba|a\s*[./,\s]\s*b|b\s*[./,\s]\s*a)(?:$|[\s.,)/=(])/i.test(line) ||
    /(?:^|[\s.,])(?:ab|ba)[\s.,]*\d/i.test(line) ||
    (/\b(?:andar|ander)\b/i.test(line) && /\b(?:bahar|bahr|bhar)\b/i.test(line)) ||
    (/(?:अंदर|अन्दर)/.test(line) && /बाहर/.test(line));
  let hasA =
    hasAB ||
    /\b(?:andar|ander)\b/i.test(line) ||
    /(?:अंदर|अन्दर)/.test(line) ||
    /(?:^|[\s.,])a[\s.,]*\d|\d[\s.,]*a(?:$|[\s.,(/\d])/i.test(line);
  let hasB =
    hasAB ||
    /\b(?:bahar|bahr|bhar)\b/i.test(line) ||
    /बाहर/.test(line) ||
    /(?:^|[\s.,])b[\s.,]*\d|\d[\s.,]*b(?:$|[\s.,(/\d])/i.test(line);
  const hadExplicitSide = hasA || hasB;
  // If neither Andar nor Bahar is specified, use defaultSide ('B' by default, or 'A'/'AB' from context)
  if (!hadExplicitSide) {
    if (defaultSide === 'AB') {
      hasA = true;
      hasB = true;
    } else if (defaultSide === 'A') {
      hasA = true;
      hasB = false;
    } else {
      hasA = false;
      hasB = true;
    }
  }

  // Extract total haruf amount and divide by 10 (e.g. 400 -> ₹40 per jodi, 100 -> ₹10)
  let amt = 0;
  let digitPart = line;
  const parenAmt = line.match(/\(\s*@?\s*₹?\s*(\d+(?:\.\d+)?)\s*(?:into|in|rs|₹)?\s*\)?/i);
  const intoAmt =
    line.match(/(?:into|intu|ento|in|rs\.?|inr|r|₹|@|=|#|×|x|\*|\[)\s*[.=*:₹\[\s]*(\d+(?:\.\d+)?)/i) ||
    line.match(/(?:-|:)\s*[.=*:₹\[\s]*(\d+(?:\.\d+)?)/i);
  const slashAmt = line.match(/\/\s*₹?\s*(\d+(?:\.\d+)?)(?:\s+(?:haruf|harf|harup|haroop|harap|hrf|bahar|bahr|andar|ander|ab|ba|a|b))*\s*$/i);
  const sideEndAmt = line.match(/(?:ab|ba|a|b)\s*[.=*:₹\s]*(\d+(?:\.\d+)?)\s*(?:₹|rs\.?|inr|\/-|रुपये|रुपए)?\s*$/i);
  const dotSepHaruf = line.match(/^(\d)\1{2,}[.\s]+(\d+)(?!\.\d)(?:\s+(?:haruf|harf|harup|haroop|harap|hrf|bahar|bahr|andar|ander|ab|ba|a|b|rs\.?|₹))*\s*$/i);
  const beforeIntoAmt = line.match(/[.\s,=*\-/](\d+(?:\.\d+)?)\s*(?:into|intu|ento|int0|nto|inti|rs\.?|inr)\b/i);

  if (parenAmt) {
    amt = parseFloat(parenAmt[1]);
    digitPart = line.slice(0, parenAmt.index);
  } else if (intoAmt) {
    amt = parseFloat(intoAmt[1]);
    digitPart = line.slice(0, intoAmt.index);
  } else if (beforeIntoAmt) {
    amt = parseFloat(beforeIntoAmt[1]);
    digitPart = line.slice(0, beforeIntoAmt.index);
  } else if (slashAmt) {
    amt = parseFloat(slashAmt[1]);
    digitPart = line.slice(0, slashAmt.index);
  } else if (sideEndAmt) {
    amt = parseFloat(sideEndAmt[1]);
    digitPart = line.slice(0, sideEndAmt.index);
  } else if (dotSepHaruf) {
    digitPart = dotSepHaruf[1];
    amt = parseFloat(dotSepHaruf[2]);
  } else {
    const trailingAmt = line.match(/(\d+(?:\.\d+)?)\s*(?:₹|rs\.?|inr|\/-|रुपये|रुपए)?\s*$/i);
    if (trailingAmt) {
      amt = parseFloat(trailingAmt[1]);
      digitPart = line.slice(0, trailingAmt.index);
    }
  }

  if (!amt || amt <= 0) return [];
  const perJodi = Math.round((amt / 10) * 100) / 100;

  // Extract unique haruf digits per numeric token (so "111" -> [1], "2.3" -> [2, 3])
  const digitTokens = digitPart.match(/\d+/g) || [];
  const digits = [];
  for (const tok of digitTokens) {
    for (const ch of new Set(tok.split(''))) {
      digits.push(parseInt(ch, 10));
    }
  }
  if (digits.length === 0) return [];

  const out = [];
  for (const d of digits) {
    if (hasA) {
      for (let k = 0; k <= 9; k++) {
        out.push({ number: d === 0 && k === 0 ? 100 : d * 10 + k, amount: perJodi });
      }
    }
    if (hasB) {
      for (let k = 0; k <= 9; k++) {
        out.push({ number: k === 0 && d === 0 ? 100 : k * 10 + d, amount: perJodi });
      }
    }
  }
  return out;
}

/**
 * Parses Crossing & Joda Cut (JC) lines:
 * - "jc" / "joda cut": all 2-digit combinations excluding doubles (d1 !== d2)
 * - "crossing" / "cwj" / "cwz": all 2-digit combinations including doubles (N x N)
 * Examples: "2346789= 5 in jc", "123 crossing 10", "123 (10) cwj", "123 cwz 20"
 */
function tryParseCrossingLine(line) {
  if (!/\d/.test(line)) return null;
  const isJodaCut = /\b(?:jc|j\.c|joda\s*cut|jode\s*cat|jodi\s*cut|jodi\s*(?:nahi|nhi|na|not)(?:\s*hai)?|joda\s*(?:nahi|nhi|na|not)(?:\s*hai)?)\b/i.test(line);
  const hasExplicitCrossing = /\b(?:cwj|cwz|wj|crocing|corsing|corssing|crosing|crossing|with\s*jod[ai]|joda\s*sahit)\b/i.test(line);
  const hasHarufHint =
    /\b(?:haruf|harf|harup|haroop|harap|hrf|bahar|bahr|andar|ander|ab|ba)\b/i.test(line) ||
    /(?:हरूफ|हरफ|बाहर|अंदर|अन्दर)/.test(line);
  const lineWithoutAmts = line
    .replace(/\(\s*@?\s*\d+(?:\.\d+)?\s*(?:\*|into|intu|ento|in|rs|r)?\s*\)/gi, ' ')
    .replace(/(?:@|into|intu|ento|in|rs|r|=|\*|×|x)\s*\d+(?:\.\d+)?/gi, ' ');
  const stuckTokens = lineWithoutAmts.match(/\b\d{4,9}\b/g) || [];
  // Only treat stuck tokens as Crossing when all 4+ digits are unique AND it's the sole number token on the line (e.g. 1469@10, 8350@15),
  // so comma/dot-separated jodi lists like "8223,,3298,,40,47,7442" are never misread as Crossing.
  const otherJodiTokens = (lineWithoutAmts.match(/\b\d{2,3}\b/g) || []).length;
  const hasStuckCrossingDigits =
    !hasHarufHint &&
    stuckTokens.length === 1 &&
    otherJodiTokens === 0 &&
    stuckTokens.some((tok) => new Set(tok.split('')).size >= 4 && !/^[1-9]\d?00+$/.test(tok));
  const isFullCrossing = hasExplicitCrossing || (!isJodaCut && hasStuckCrossingDigits);
  if (!isJodaCut && !isFullCrossing) return null;

  const normLine = line
    .replace(/[₹]/g, ' ')
    .replace(
      /(\d+(?:\.\d+)?)\s*(?:into|intu|ento|intoo|rs\.?|inr|rupe)\s*[/\-.,]*\s*$/i,
      ' into $1'
    )
    .trim();

  let amt = 0;
  let digitPart = normLine;

  const parenAmt = normLine.match(
    /\(\s*@?\s*(\d+(?:\.\d+)?)\s*(?:into|intu|ento|in|rs|jc|j\.c|joda\s*cut|jode\s*cat|jodi\s*cut|crossing|cwj|cwz)?\s*\)/i
  );
  const eqOrIntoAmt = normLine.match(
    /(?:=|into|intu|ento|in|rs|r|@|×|x)\s*[.=*:\s]*(\d+(?:\.\d+)?)/i
  );
  const afterKwAmt = normLine.match(
    /\b(?:jc|j\.c|joda\s*cut|jode\s*cat|jodi\s*cut|cwj|cwz|crocing|corsing|corssing|crosing|crossing)\b\s*[.=*:\s]*(\d+(?:\.\d+)?)/i
  );
  const beforeIntoAmt = normLine.match(
    /(?:^|[\s.,\-=*\/])(\d+(?:\.\d+)?)\s*(?:into|intu|ento|intoo|rs\.?|inr|rupe)\b/i
  );

  if (parenAmt) {
    amt = parseFloat(parenAmt[1]);
    digitPart = normLine.slice(0, parenAmt.index);
  } else if (eqOrIntoAmt) {
    amt = parseFloat(eqOrIntoAmt[1]);
    digitPart = normLine.slice(0, eqOrIntoAmt.index);
  } else if (afterKwAmt) {
    amt = parseFloat(afterKwAmt[1]);
    digitPart = normLine.slice(0, afterKwAmt.index);
  } else if (beforeIntoAmt) {
    amt = parseFloat(beforeIntoAmt[1]);
    digitPart = normLine.slice(0, beforeIntoAmt.index);
  } else {
    const trailingAmt = normLine.match(/(\d+(?:\.\d+)?)\s*$/);
    if (trailingAmt) {
      amt = parseFloat(trailingAmt[1]);
      digitPart = normLine.slice(0, trailingAmt.index);
    }
  }

  if (!amt || amt <= 0) return [];

  const digits = [...new Set((digitPart.match(/\d/g) || []).map(Number))];
  if (digits.length === 0) return [];

  const out = [];
  for (const d1 of digits) {
    for (const d2 of digits) {
      if (isJodaCut && d1 === d2) continue;
      out.push({ number: d1 === 0 && d2 === 0 ? 100 : d1 * 10 + d2, amount: amt });
    }
  }
  return out;
}

/**
 * Parses real-world WhatsApp number/amount patterns:
 * - Strips WhatsApp timestamps, <Media omitted>, phone numbers, Total/Balance lines
 * - Supports "00" as 100
 * - Supports Palat ("with palat", "palt k sath", "wp", "plt", "into 30 palt 20") — doubles/100 are not reversed
 * - Supports Haruf ("111/400 haruf bahar", "999 AB into 100", "A2.3(300)", "7.AB.(50)") at amount / 10 per jodi
 * - Supports single pairs, multi-number groups, inline groups, and multi-line blocks
 */
function normalizeFancyText(str) {
  const smallCapsMap = {
    'ᴀ': 'a', 'ʙ': 'b', 'ᴄ': 'c', 'ᴅ': 'd', 'ᴇ': 'e', 'ꜰ': 'f', 'ɢ': 'g', 'ʜ': 'h',
    'ɪ': 'i', 'ᴊ': 'j', 'ᴋ': 'k', 'ʟ': 'l', 'ᴍ': 'm', 'ɴ': 'n', 'ᴏ': 'o', 'ᴘ': 'p',
    'ǫ': 'q', 'ʀ': 'r', 'ꜱ': 's', 'ᴛ': 't', 'ᴜ': 'u', 'ᴠ': 'v', 'ᴡ': 'w', 'ʏ': 'y', 'ᴢ': 'z',
  };
  return str
    .normalize('NFKC')
    .replace(/[ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡʏᴢ]/g, (ch) => smallCapsMap[ch] || ch);
}

function analyzeWhatsAppText(raw) {
  const results = [];
  const normalResults = [];
  const specialPreviews = [];
  const failed = [];
  const lineBreakdown = [];
  if (!raw || !raw.trim()) {
    return { results, normalResults, specialPreviews, failed, lineBreakdown };
  }

  const lines = raw
    .replace(/\*\s*\.\s{2,}\*/g, '*\n*')
    .split(/\r?\n|;|\|/);
  let pendingNumbers = [];
  let pendingRawLines = [];
  let pendingLineRefs = [];
  let lastBatchNums = [];
  let lastBatchAmt = 0;
  let pendingHarufSide = null; // 'A' | 'B' | 'AB' | null
  let recentDefaultHarufs = []; // [{ digit, perJodi }] for trailing "A/B" line expansion

  const pushEntries = (nums, straightAmt, palatAmt) => {
    lastBatchNums = [...nums];
    lastBatchAmt = straightAmt;
    for (const n of nums) {
      results.push({ number: n, amount: straightAmt });
      normalResults.push({ number: n, amount: straightAmt });
      if (palatAmt > 0) {
        const rev = getPalatNumber(n);
        if (rev !== null) {
          results.push({ number: rev, amount: palatAmt });
          normalResults.push({ number: rev, amount: palatAmt });
        }
      }
    }
  };

  let lastPalatIndex = 0;

  for (let i = 0; i < lines.length; i++) {
    const originalLine = lines[i].trim();
    let line = normalizeFancyText(originalLine);
    if (!line) continue;

    const lbEntry = {
      lineNo: lineBreakdown.length + 1,
      raw: originalLine,
      count: 0,
      total: 0,
      status: 'skipped',
      note: '',
    };
    lineBreakdown.push(lbEntry);
    const startResIdx = results.length;
    const startPendingCount = pendingNumbers.length;
    const startFailedCount = failed.length;
    try {

    // Merge next line if it is a standalone Crossing modifier (e.g. "0167245...rs5intu\nCrossing")
    // or if current line is "34587 Crossing" and next line is "5 in to Jc"
    const nextRaw = (lines[i + 1] || '').trim().normalize('NFKC');
    if (
      nextRaw &&
      ((/^(?:crossing|crocing|cwj|cwz|jc|joda\s*cut)\s*$/i.test(nextRaw) && /\d{4,}/.test(line)) ||
        (/\b(?:crossing|crocing)\b/i.test(line) &&
          /\d{3,}/.test(line) &&
          !/\b(?:into|intu|ento|int0|nto|rs|@|=)\s*\d+/i.test(line) &&
          /^\s*\d+(?:\.\d+)?\s*(?:in\s*to|into|intu|ento|int0|nto|in|rs|@)?\s*(?:jc|j\.c|joda\s*cut|cwj|cwz|crossing|crocing)?\s*$/i.test(nextRaw)))
    ) {
      line = `${line} ${nextRaw}`;
      i++;
    }

    // Normalize ",,,,,,,,5" (3+ commas before amount) -> " into 5", and "inti" -> "into"
    line = line
      .replace(/,{3,}\s*(\d+(?:\.\d+)?)\b/g, ' into $1')
      .replace(/\binti\b/gi, 'into');

    // Split multiple inline "nums=amt into [jc]" segments on a single line (e.g. "14679=10into jc 17.71=50into 38.83.33.88=10into")
    if (
      /(?:into|intu|ento|int0|nto|inti)\b.*?\d.*?(?:into|intu|ento|int0|nto|inti)\b/i.test(line) &&
      !/\(\s*\d+(?:\.\d+)?\s*(?:into|intu|ento|int0|nto|inti)/i.test(line)
    ) {
      const segs = line.match(/[\d.,\-/]+\s*=?\s*\d+(?:\.\d+)?\s*(?:into|intu|ento|int0|nto|inti)(?:\s*(?:jc|j\.c|crossing|crocing|cwj|cwz|ab|[ab]))?/gi);
      if (segs && segs.length >= 2) {
        const rest = line.replace(/[\d.,\-/]+\s*=?\s*\d+(?:\.\d+)?\s*(?:into|intu|ento|int0|nto|inti)(?:\s*(?:jc|j\.c|crossing|crocing|cwj|cwz|ab|[ab]))?/gi, '').trim();
        line = segs[0];
        for (let si = segs.length - 1; si >= 1; si--) {
          lines.splice(i + 1, 0, segs[si]);
        }
        if (rest && !/^(?:t|tot|total)\s*\d*$/i.test(rest)) {
          lines.splice(i + segs.length, 0, rest);
        }
      }
    }

    // Split pipe-separated bet segments (e.g. "*FB=08,31 Into 20* | *FB=17,... Into 15*")
    if (/\|/.test(line) && !/\btotal\s*\|/i.test(line)) {
      const pipeParts = line.split(/\s*\|\s*/).map((p) => p.trim()).filter(Boolean);
      if (pipeParts.length >= 2 && pipeParts.every((p) => /(?:into|intu|ento|in|rs|@|=|\()/i.test(p))) {
        line = pipeParts[0];
        for (let pi = pipeParts.length - 1; pi >= 1; pi--) {
          lines.splice(i + 1, 0, pipeParts[pi]);
        }
      }
    }

    // Split multiple "*15into ... *20into" segments on the same line (e.g. "28.82.27.72*15into 44*20into")
    const multiIntoInline = line.match(/^(.*?\*\s*\d+(?:\.\d+)?\s*(?:into|intu|ento|intoo|nitu)\b)\s+(.+)$/i);
    if (multiIntoInline && /\d+(?:\.\d+)?\s*(?:into|intu|ento|intoo|nitu)\b/i.test(multiIntoInline[2])) {
      line = multiIntoInline[1].trim().replace(/\*?\s*(\d+(?:\.\d+)?)\s*(?:into|intu|ento|intoo|nitu)\s*$/i, ' into $1');
      lines.splice(i + 1, 0, multiIntoInline[2].trim());
    }

    // 1. Strip WhatsApp copy-paste & export timestamp + sender prefix:
    //    - "[22/11, 4:07 am] tg 3: 72.78.79.70.... into25"
    //    - "03/11/26, 4:01 am - Sunny: 00=50"
    line = line
      .replace(
        /^\[\d{1,2}\/\d{1,2}(?:\/\d{2,4})?,\s*\d{1,2}:\d{2}(?::\d{2})?(?:[\s\u00a0\u202f]*[ap]m)?\]\s*[^:]+:\s*/i,
        ''
      )
      .replace(
        /^\d{1,2}\/\d{1,2}\/\d{2,4},\s*\d{1,2}:\d{2}(?:[\s\u00a0\u202f]*[ap]m)?\s*-\s*[^:]+:\s*/i,
        ''
      )
      .trim();
    if (!line) continue;

    // Skip WhatsApp system lines, media, deleted messages, phone numbers, last time alerts
    if (
      /^\d{1,2}\/\d{1,2}\/\d{2,4},\s*\d{1,2}:\d{2}/.test(line) ||
      /<Media omitted>/i.test(line) ||
      /This message was deleted/i.test(line) ||
      /last\s*time|powered\s*by/i.test(line) ||
      /^\s*https?:\/\/\S+\s*$/i.test(line) ||
      /paytm|phonepe|gpay|qr code|scanner/i.test(line) ||
      /^(?:\+?91)?[6-9]\d{9}$/.test(line.replace(/[\s\-()]/g, ''))
    ) {
      continue;
    }

    // Skip Total / Balance / Grand Total lines (only when the line doesn't contain actual bet groups like "(200)" or "jc")
    const hasInlineBetSyntax = /\(\s*\d+|\bjc\b|\bse\b|\binto\b|\bintu\b/i.test(line);
    const nextNonEmptyForSkip = lines.slice(i + 1).find((l) => l.trim()) || '';
    const nextIsCrossingLine = /\b(?:crossing|crosing|crocing|corsing|corssing|cross|cr|jc|j\.c|joda\s*cut|jode\s*cat|jodi\s*cut|jodi\s*(?:nahi|nhi|na|not)(?:\s*hai)?|cwj|cwz)\b/i.test(nextNonEmptyForSkip);
    if (nextIsCrossingLine && /^\d{2,10}$/.test(line)) {
      const nextIdx = lines.findIndex((l, idx) => idx > i && l.trim());
      if (nextIdx !== -1) {
        lines[nextIdx] = `${line} ${lines[nextIdx].trim()}`;
        continue;
      }
    }
    // If line is just "Tt" / "Total" and next line is a bare number (e.g. "Tt\n200"), skip both!
    if (/^(?:tt|tot|total|tol+a|toatal|totel|totl)\s*[:=\-.]*$/i.test(line)) {
      const nxtBare = (lines[i + 1] || '').trim();
      if (/^\d+(?:\.\d+)?$/.test(nxtBare)) i++;
      pendingNumbers = [];
      pendingRawLines = [];
      continue;
    }
    if (
      /^(?:total|ttoal|toatl|tol+a\s*\d*|totel|totl|toatal|tot|tol|ttl|tlt|t{2,}\d*|t\d+|t|gt|all\s*total|hisab|balance|blnce|grand\s*total|टोटल|कुल)(?:\b|[.\s:=]*\d)/i.test(
        line
      ) ||
      /^to\s*\(+\s*\d+(?:\.\d+)?\s*\)?\s*$/i.test(line) ||
      /^(?:db|sb|sg|s\.g|fd|fb|f\.b|f\.d|gb|gzb|gz|gl|gali|ds|desawar|disawar)\s*[-:=.(\s]*\d+(?:\.\d+)?\s*(?:₹|rs\.?|inr|\/-|\))*\s*$/i.test(
        line
      ) ||
      /^#[a-z]+\s*\d+\s*$/i.test(line) ||
      (/^\*?\(?\d+\s*₹?\]?\)*\s*[+\-*/=]*$/.test(line) &&
        !(pendingNumbers.length > 0 && /^\d{4,16}$/.test(line) && line.length % 2 === 0 && line.length / 2 === pendingNumbers.length) &&
        (/[₹*()+=]/.test(line) ||
          (line.replace(/\D/g, '').length >= 3 && line.trim() !== '100'))) ||
      (!hasInlineBetSyntax && (/\b\d{3,}\s*[-+]\s*\d+\s*=|\d+\s*\+\s*\d+\s*=|\b\d{3,}\s*[-–—]{2,}\s*\d+\b/.test(line.replace(/['"]/g, '')) || /\b\d+\s*\+{2,}/.test(line))) ||
      /^\s*[+]+\d+/.test(line)
    ) {
      pendingNumbers = [];
      pendingRawLines = [];
      continue;
    }

    // Strip trailing/leading total & balance clauses like "टोटल 100", "Total = 200", "210,total=410++...", "*2000--340=1660+++*"
    // Also strip game tags (gb, gali, ds, fd, fb, sg, db, gzb, gaziyabad, फरीदाबाद, दिसावर) anywhere & normalize "in to" -> "into"
    line = line
      .replace(/={2,}/g, '=')
      .replace(/,{2,}/g, ',')
      .replace(/\s*\btotal\s*\|\s*\d+.*$/i, ' ')
      .replace(/\*?\s*\d{3,}\s*--?\s*\d+\s*=\s*\d+\+{2,}\*?/gi, ' ')
      .replace(
        /[,\s=]+(?:टोटल|कुल|grand\s*total|total(?:\s+amount)?|tolla|totel|totl|toatal|tot|tol|ttl|tlt|sum|\bto\.)\s*[-:=*>₹|.\s]*\d+(?:\.\d+)?(?:\s*(?:₹|rs\.?|inr|\/-|रुपये|रुपए))?.*$/gi,
        ' '
      )
      .replace(/[,\s=]+(?:टोटल|कुल|grand\s*total|total(?:\s+amount)?|tolla)\s*$/gi, ' ')
      .replace(/^\s*(?:https?:\/\/\S+|t\d+(?:gl|gb|ds|fd|sg|db)|\*?total\s*rs\s*=\s*\d+\*?|\d+\s*tt)\s*$/i, '')
      .replace(/\s+\bt\s*\d+(?:\.\d+)?\s*(?=(?:gb|gl|gali|fd|fb|ds|sg|db|gzb|gz)?\s*$)/i, ' ')
      .replace(/(=\s*\d+(?:\.\d+)?)\s*\/\/\s*\d+(?:\.\d+)?(?=\s*(?:plt|pl|palt|palat|with\s*jod|jc|crossing|\*|$))/gi, '$1')
      .replace(/[.\s]*\btt\s*\d+\b.*$/gi, ' ')
      .replace(
        /\b\d+(?:\.\d+)?[,\s]*(?:(?:ka|ke|ki)[,\s]*)?(?:टोटल|कुल|grand\s*total|total|totel|totl|toatal|tot|tol|ttl|tlt)(?:[,\s]*(?:hai|hie|he|h))?\b/gi,
        ' '
      )
      .replace(/\bin\s+to\b/gi, 'into')
      .replace(/\bint\b/gi, 'into')
      .replace(/\binto\s*(\d+(?:\.\d+)?)\s*(?:plt|pl|palt|palat)\s*(\d+(?:\.\d+)?)\b/gi, 'into $1 plt $2')
      .replace(/\(\s*(\d+(?:\.\d+)?)\s*\)\s*(?:plt|pl|palt|palat)\s*\(\s*(\d+(?:\.\d+)?)\s*\)/gi, ' into $1 plt $2')
      .replace(/~+/g, ' ')
      .replace(/(?<=\d)\s*\|\s*(?=\d)/g, ' ')
      .replace(/(\d+)\s*ki\b/gi, ' into $1 ')
      .replace(/(?:फरीदाबाद|दिसावर|दीसावर|देसावर|दसावर|गाजियाबाद|गली|श्री\s*गणेश|दिल्ली\s*बाजार|मॉर्निंग|सुबह)/g, ' ')
      .replace(
        /\b(?:gb|gl|gli|galli|gali|dss|d\.?s|d\/s|des|d[ie]?s[ah]?[wv][aeo]r?|morning|subah|subha|fd|fbd|fddd|fb|faridabad|sg|shree?\s*ganes[h]?(?:\s+m)?|siri\s*ganesh|db|d\.?l|delhi\s*ba[zj]a+r|gzb|gzbd|gazi[ya]*bad|ghaziabad)\b\s*=*/gi,
        ' '
      )
      .replace(/\*+/g, (m, off, str) => (off === 0 || off + m.length === str.length ? ' ' : m))
      .replace(
        /(?<=\d)(?:gb|gl|gli|galli|gali|dss|ds|d[ie]?s[ah]?[wv][aeo]r?|morning|subah|subha|fd|fbd|fb|faridabad|sg|shree?\s*ganesh(?:\s+m)?|siri\s*ganesh|db|dl|delhi\s*ba[zj]a+r|gzb|gzbd|gazi[ya]*bad|ghaziabad)\.?/gi,
        ' '
      )
      .replace(/^[,.\]\s=+/]+/, '')
      .replace(
        /^(?:gb|gl|gli|galli|gali|dss|ds|d[ie]?s[ah]?[wv][aeo]r?|morning|subah|subha|fd|fbd|fb|faridabad|sg|shree?\s*ganesh(?:\s+m)?|siri\s*ganesh|db|dl|delhi\s*ba[zj]a+r|gzb|gzbd|gazi[ya]*bad|ghaziabad)(?=\d)/i,
        ''
      )
      .replace(/["'!]/g, ' ')
      .replace(/\(\s*(\d+(?:\.\d+)?)\s*\/\s*$/g, '($1)')
      .replace(/\.?\(+\s*(\d+(?:\.\d+)?)\s*(?:into|in|@|\*)\s*\d+(?:\.\d+)?\s*$/gi, ' into $1')
      .replace(/=(\d+(?:\.\d+)?)\s*into\b/gi, ' into $1')
      .replace(/^[,.\]\s=+/]+/, '')
      .trim();
    if (!line) continue;

    if (/(?<=\binto\s+\d+(?:\.\d+)?(?:\s*jc)?)\s+(?=\d)/i.test(line)) {
      const segs = line.split(/(?<=\binto\s+\d+(?:\.\d+)?(?:\s*jc)?)\s+(?=\d)/i).map((s) => s.trim()).filter(Boolean);
      if (segs.length > 1) {
        lines.splice(i, 1, ...segs);
        i--;
        continue;
      }
    }

    const crossOnlyMatch = line.match(/^(\d{3,6})\s*(?:crossing|crocing|cross|crosing)\s*$/i);
    if (crossOnlyMatch && i + 1 < lines.length) {
      const nextLn = lines[i + 1].replace(/\bin\s+to\b/gi, 'into').trim();
      const nextCrossAmt = nextLn.match(/^(\d+(?:\.\d+)?)\s*(?:into|in)\s*(jc)?\s*$/i);
      if (nextCrossAmt) {
        line = `${crossOnlyMatch[1]} into ${nextCrossAmt[1]}${nextCrossAmt[2] ? ' jc' : ''}`;
        i++;
      }
    }

    const jcMatch = line.match(/^(\d{3,6})\s*(?:into|=)\s*(\d+(?:\.\d+)?)\s*jc\s*$/i);
    if (jcMatch) {
      const digits = [...new Set(jcMatch[1].split(''))];
      const amt = parseFloat(jcMatch[2]);
      if (digits.length >= 2 && amt > 0) {
        const items = [];
        for (const d1 of digits) {
          for (const d2 of digits) {
            if (d1 === d2) continue;
            items.push(parseInt(`${d1}${d2}`, 10));
          }
        }
        pushEntries(items, amt, 0);
        continue;
      }
    }

    if (/(?<=\bplt\s+\d+(?:\.\d+)?|\))\s+(?=\d)/i.test(line)) {
      const segs = line.split(/(?<=\bplt\s+\d+(?:\.\d+)?|\))\s+(?=\d)/i).map((s) => s.trim()).filter(Boolean);
      if (segs.length > 1) {
        lines.splice(i, 1, ...segs);
        i--;
        continue;
      }
    }

    // Split multi-segment "nums...5 into 30/69/67...10 into" on the same line
    const multiIntoSplit = line.match(
      /^(.+?[,.\s/]+\d+(?:\.\d+)?\s*(?:into|intu|ento|intoo))\s+(\d{2}[/,.\s-]+\d{2}.*)$/i
    );
    if (multiIntoSplit) {
      line = multiIntoSplit[1].trim();
      lines.splice(i + 1, 0, multiIntoSplit[2].trim());
    }

    // Skip standalone 3+ digit total left after stripping game/total words (e.g. "Gaziyabad 150", "Faridabad. 450", "Fb]=190", "Gali+DS]=360", "gali]=65")
    // Do NOT skip if the next non-empty line is a Crossing/JC/Amount line (e.g. "790418\nCrocing 20into jc")
    const nextNonEmpty = lines.slice(i + 1).find((l) => l.trim()) || '';
    const nextIsCrossingOrAmt =
      /\b(?:crossing|crosing|crocing|corsing|corssing|cross|cr|jc|j\.c|joda\s*cut|jode\s*cat|jodi\s*cut|jodi\s*(?:nahi|nhi|na|not)(?:\s*hai)?|cwj|cwz)\b/i.test(nextNonEmpty);
    if (nextIsCrossingOrAmt && /^\d{2,10}$/.test(line)) {
      const nextIdx = lines.findIndex((l, idx) => idx > i && l.trim());
      if (nextIdx !== -1) {
        lines[nextIdx] = `${line} ${lines[nextIdx].trim()}`;
        continue;
      }
    }
    if (
      !nextIsCrossingOrAmt &&
      (/^\d{3,}$/.test(line) || (/^\d+$/.test(line) && /\]\s*=/.test(originalLine))) &&
      pendingNumbers.length === 0
    ) {
      continue;
    }

    // Extract inline Haruf tokens when mixed on the same line with normal bracket groups (e.g. "33(400)A3(150)", "37(350)A3.2(250)A4(150)", "0.AB.(50)")
    const inlineHarufRe =
      /(?<=^|[\s.,)])((?:AB|BA|[AB])[\s.]*\d+(?:[\s.]*\d+)*\s*\(\s*\d+(?:\.\d+)?\s*\)|\d+(?:[\s.]*\d+)*[\s.]*(?:AB|BA|[AB])[\s.]*\(\s*\d+(?:\.\d+)?\s*\))/gi;
    if (/\(\s*\d+(?:\.\d+)?\s*\)/.test(line) && inlineHarufRe.test(line)) {
      inlineHarufRe.lastIndex = 0;
      let strippedLine = line;
      let hm;
      while ((hm = inlineHarufRe.exec(line)) !== null) {
        const hTok = hm[1].trim();
        const hEntries = tryParseHarufLine(hTok);
        if (hEntries && hEntries.length > 0) {
          results.push(...hEntries);
          const hTotal = hEntries.reduce((s, x) => s + x.amount, 0);
          specialPreviews.push({
            kind: 'haruf',
            raw: hTok,
            count: hEntries.length,
            perAmt: hEntries[0].amount,
            total: hTotal,
            items: [...hEntries].sort((a, b) => a.number - b.number),
          });
          strippedLine = strippedLine.replace(hTok, ' ').trim();
        }
      }
      line = strippedLine;
      if (!line) continue;
    }

    // Multi-segment JC + "A se B=amt" range on one line (e.g. "3957=10//120 jc  2468=10//120 jc.  89 se 98=10//100")
    if (/\b\d{1,2}\s+se\s+\d{1,2}\s*=|\b(?:jc|joda\s*cut)\b/i.test(line)) {
      const segs = [];
      let handledMulti = false;
      for (const jm of line.matchAll(/(\d{3,9})\s*=\s*(\d+(?:\.\d+)?)(?:\/\/\d+)?\s*(?:jc|joda\s*cut)\b/gi)) {
        const jcRes = tryParseCrossingLine(`${jm[1]}=${jm[2]} jc`);
        if (jcRes && jcRes.length > 0) {
          handledMulti = true;
          segs.push(...jcRes);
        }
      }
      for (const rm of line.matchAll(/\b(\d{1,2})\s+se\s+(\d{1,2})\s*=\s*(\d+(?:\.\d+)?)(?:\/\/\d+)?/gi)) {
        const a = parseInt(rm[1], 10);
        const b = parseInt(rm[2], 10);
        const amt = parseFloat(rm[3]);
        if (amt > 0 && b >= a && b - a <= 50) {
          handledMulti = true;
          for (let n = a; n <= b; n++) {
            const norm = normalizeJodiNumber(String(n));
            if (norm !== null) segs.push({ number: norm, amount: amt });
          }
        }
      }
      if (handledMulti && segs.length > 0) {
        pendingNumbers = [];
        pendingRawLines = [];
        results.push(...segs);
        continue;
      }
    }

    // Check for Joda Cut (JC) or Full Crossing (crossing / cwj / cwz)
    let crossingEntries = tryParseCrossingLine(line);
    if (crossingEntries !== null && crossingEntries.length === 0 && pendingRawLines.length > 0) {
      const prevDigits = pendingRawLines.join('').replace(/[^\d]/g, '');
      if (prevDigits.length >= 2) {
        const combinedCrossing = tryParseCrossingLine(`${prevDigits} ${line}`);
        if (combinedCrossing && combinedCrossing.length > 0) {
          crossingEntries = combinedCrossing;
        }
      }
    }
    if (crossingEntries !== null) {
      pendingNumbers = [];
      pendingRawLines = [];
      if (crossingEntries.length > 0) {
        results.push(...crossingEntries);
        lastPalatIndex = results.length;
        const cTotal = crossingEntries.reduce((s, x) => s + x.amount, 0);
        const isJcExplicit = /\b(?:jc|j\.c|joda\s*cut|jode\s*cat|jodi\s*cut|jodi\s*(?:nahi|nhi|na|not)(?:\s*hai)?|joda\s*(?:nahi|nhi|na|not)(?:\s*hai)?)\b/i.test(line);
        const digitsUsed = [...new Set(crossingEntries.map((x) => String(x.number === 100 ? '00' : x.number).padStart(2, '0')).join('').split('').map(Number))];
        specialPreviews.push({
          kind: 'crossing',
          raw: originalLine,
          isJodaCut: isJcExplicit,
          digits: digitsUsed,
          count: crossingEntries.length,
          perAmt: crossingEntries[0].amount,
          total: cTotal,
          items: [...crossingEntries].sort((a, b) => a.number - b.number),
        });
      } else {
        failed.push({ rawLine: originalLine, reason: 'क्रॉसिंग/JC में अंक या अमाउंट नहीं मिला' });
      }
      continue;
    }

    // Handle standalone Haruf side lines ("A/B", "AB", "A", "B", "Andar Bahar") before or after Haruf lines
    if (!/\d/.test(line)) {
      const sideOnlyMatch = line.match(/^(?:ab|ba|a\s*\/\s*b|b\s*\/\s*a|andar\s*bahar|अंदर\s*बाहर|a|b|andar|ander|bahar|bahr|अंदर|बाहर)$/i);
      if (sideOnlyMatch) {
        const sLow = line.toLowerCase();
        const isABSide = /ab|ba|\/|andar.*bahar|अंदर.*बाहर/.test(sLow);
        const isASide = !isABSide && /^(?:a|andar|ander|अंदर)$/i.test(sLow);
        const resolvedSide = isABSide ? 'AB' : isASide ? 'A' : 'B';
        if (recentDefaultHarufs.length > 0 && (resolvedSide === 'AB' || resolvedSide === 'A')) {
          // Previously parsed Haruf lines defaulted to Bahar ('B'); if trailing line says A/B, add the missing Andar ('A') side
          for (const hMeta of recentDefaultHarufs) {
            const extra = [];
            for (let k = 0; k <= 9; k++) {
              extra.push({ number: hMeta.digit === 0 && k === 0 ? 100 : hMeta.digit * 10 + k, amount: hMeta.perJodi });
            }
            results.push(...extra);
            specialPreviews.push({
              kind: 'haruf',
              raw: `${hMeta.digit} (Andar from A/B)`,
              count: extra.length,
              perAmt: hMeta.perJodi,
              total: extra.reduce((s, x) => s + x.amount, 0),
              items: [...extra].sort((a, b) => a.number - b.number),
            });
          }
          recentDefaultHarufs = [];
          continue;
        }
        pendingHarufSide = resolvedSide;
        continue;
      }
    }

    // Check for Haruf line (A=Andar, B=Bahar, AB=Both, amount/10 per jodi)
    // Merge header like "1 andar side haruuf" / "6 bhar side haruf" with next line "1×=100" / "×6=100"
    if (
      /(?:haru+f|harf|harup|haroop|harap|hrf|bahar|bahr|bhar|andar|ander|हरूफ|हरफ|बाहर|अंदर|अन्दर)/i.test(line) &&
      i + 1 < lines.length &&
      /^\s*[*×x]?\s*\d\s*[*×x=/\-\s.]+\d+(?:\.\d+)?\s*$/i.test(lines[i + 1].trim())
    ) {
      const preTest = tryParseHarufLine(line, pendingHarufSide || 'B', Boolean(pendingHarufSide));
      if (Array.isArray(preTest) && preTest.length === 0) {
        line = `${line} ${lines[i + 1].trim()}`;
        i++;
      }
    }
    // Also split multi-side Haruf on the same line (e.g. "A /111/100    B. /111/100")
    const multiHarufParts = line.split(/(?=(?:^|\s)[AB]\s*[./]\s*\d+)/i).map((s) => s.trim()).filter(Boolean);
    const harufPartsToTry = multiHarufParts.length > 1 ? multiHarufParts : [line];
    let handledAsHaruf = false;
    for (const hPart of harufPartsToTry) {
      const harufEntries = tryParseHarufLine(hPart, pendingHarufSide || 'B', Boolean(pendingHarufSide));
      if (harufEntries !== null) {
        handledAsHaruf = true;
        pendingNumbers = [];
        pendingRawLines = [];
        if (harufEntries.length > 0) {
          results.push(...harufEntries);
          const hTotal = harufEntries.reduce((s, x) => s + x.amount, 0);
          specialPreviews.push({
            kind: 'haruf',
            raw: harufPartsToTry.length > 1 ? hPart : originalLine,
            count: harufEntries.length,
            perAmt: harufEntries[0].amount,
            total: hTotal,
            items: [...harufEntries].sort((a, b) => a.number - b.number),
          });
          // If this line had no explicit A/B and no pendingHarufSide, remember it in case a trailing "A/B" follows
          const hadOwnSide =
            /(?:^|[\s.,(/]|\d)(?:ab|ba|a\s*\/\s*b|b\s*\/\s*a)(?:$|[\s.,)/=(])/i.test(hPart) ||
            /\b(?:andar|ander|bahar|bahr)\b/i.test(hPart) ||
            /(?:अंदर|बाहर)/.test(hPart) ||
            /(?:^|[\s.,])(?:[AB][\s.,]*\d|\d[\s.,]*[AB])(?:$|[\s.,(/\d])/i.test(hPart);
          if (!hadOwnSide && !pendingHarufSide) {
            const dSet = new Set(
              harufEntries.map((x) => {
                const s = String(x.number === 100 ? '00' : x.number).padStart(2, '0');
                return parseInt(s[1], 10);
              })
            );
            for (const d of dSet) {
              recentDefaultHarufs.push({ digit: d, perJodi: harufEntries[0].amount });
            }
          }
        } else {
          failed.push({ rawLine: originalLine, reason: 'हरूफ में अंक या अमाउंट नहीं मिला' });
        }
      }
    }
    if (handledAsHaruf) continue;
    recentDefaultHarufs = [];
    pendingHarufSide = null;

    // Detect Palat modifiers on this line before cleaning
    let separatePalatAmt = null;
    let hasSamePalat = false;
    line = line.replace(/\.{2,}$/, '').trim();

    const sepPalatMatch = line.match(
      /(?:\b|(?<=\d))(?:with\s+)?(?:palat|palti|palt|plt|ptl|p)(?:\b|(?=\d|\())\s*(?:into|intu|ento|in|rs|@|=|×|x)?\s*[.=*:\s(]*(\d+(?:\.\d+)?)\)?(?:\s*(?:into|intu|ento|rs))?/i
    );
    const hasPalatKeyword =
      /(?:\b|(?<=\d))(?:with\s+palat|palt\s*k\s*sath|palat\s*ke\s*sath|palat|palti|palt|plt|ptl|wp)(?:\b|(?=\d))/i.test(line) ||
      Boolean(sepPalatMatch);

    if (hasPalatKeyword) {
      if (sepPalatMatch) {
        const beforePalat = line.slice(0, sepPalatMatch.index);
        if (/(?:into|intu|ento|in|rs|r|@|=|\(|\*|\/)\s*\d+/i.test(beforePalat)) {
          separatePalatAmt = parseFloat(sepPalatMatch[1]);
          line = beforePalat.trim();
        } else if (!/\d/.test(beforePalat) && pendingNumbers.length === 0 && results.length > 0) {
          const pAmt = parseFloat(sepPalatMatch[1]);
          const targetNums = /\ball\b/i.test(beforePalat)
            ? results.map((r) => r.number)
            : lastBatchNums;
          if (pAmt > 0 && targetNums.length > 0) {
            for (const n of targetNums) {
              const rev = getPalatNumber(n);
              if (rev !== null) results.push({ number: rev, amount: pAmt });
            }
          }
          continue;
        } else {
          hasSamePalat = true;
          line = line.replace(/(?:\b|(?<=\d))(?:with\s+)?(?:palat|palti|palt|plt|ptl)(?:\b|(?=\d))/gi, 'into').trim();
        }
      } else {
        hasSamePalat = true;
        line = line
          .replace(/(?:\b|(?<=\d))(?:with\s+palat|palt\s*k\s*sath|palat\s*ke\s*sath|palat|palti|palt|plt|ptl|wp)(?:\b|(?=\d))/gi, ' ')
          .trim();
        if (!line && results.length > lastPalatIndex) {
          const snapshot = results.slice(lastPalatIndex);
          for (const item of snapshot) {
            const rev = getPalatNumber(item.number);
            if (rev !== null) {
              results.push({ number: rev, amount: item.amount });
              normalResults.push({ number: rev, amount: item.amount });
            }
          }
          lastPalatIndex = results.length;
          continue;
        }
      }
    }

    // 2. Clean common noise words & currency symbols
    line = line.replace(/\s*(\d*)\s*_{3,}\s*\d?\s+(\d+(?:\.\d+)?)\s*$/, ' $1 into $2').trim();

    if (pendingNumbers.length >= 2 && /^[\d\s._,\-]+$/.test(line)) {
      const amtTokens = line.split(/[\s._,\-]+/).filter(Boolean).map(Number);
      if (amtTokens.length === pendingNumbers.length && amtTokens.every((a) => !Number.isNaN(a) && a > 0)) {
        const pairedNums = [...pendingNumbers];
        pendingNumbers = [];
        pendingRawLines = [];
        pairedNums.forEach((num, idx) => {
          pushEntries([num], amtTokens[idx], separatePalatAmt ?? (hasSamePalat ? amtTokens[idx] : 0));
        });
        continue;
      }
    }

    const repeatedAmtMatch = line.match(
      /^\s*(\d+(?:\.\d+)?)\s*[.\-_*=,\s]{2,}\1(?:\s*(?:into|intu|ento|intoo|rs\.?|inr|₹))?\s*$/i
    );
    if (repeatedAmtMatch && pendingNumbers.length > 0) {
      const amt = parseFloat(repeatedAmtMatch[1]);
      const combined = [...pendingNumbers];
      pendingNumbers = [];
      pendingRawLines = [];
      if (amt > 0) {
        pushEntries(combined, amt, separatePalatAmt ?? (hasSamePalat ? amt : 0));
      }
      continue;
    }

    if (/^game\s*[.\s:=]*\d+(?:\.\d+)?\s*(?:rs\.?|inr|₹|\/-)?\s*$/i.test(line)) {
      continue;
    }

    let cleaned = line
      .replace(/[₹]/g, ' ')
      .replace(/\[(\s*@?\s*\.?\s*\d+(?:\.\d+)?\s*)\)/g, '($1)')
      .replace(/\[+/g, ' ')
      .replace(/(^|[\s.,/\-*=]|\d)(?:int0|into|intu|ento|intoo|nitu|nto|inti)(?=[\s.,/\-*=:(]*\d)/gi, '$1 into ')
      .replace(/\binto\s*\.\s*(?=\d)/gi, 'into ')
      .replace(
        /(^|[\s,=*\-/.])rs\.?\s*(\d+(?:\.\d+)?)\s*(?:into|intu|ento|intoo|nitu)\s*[/\-.,]*\s*$/i,
        '$1 into $2'
      )
      .replace(
        /(^|[\s,=*\-/.])(\d+(?:\.\d+)?)[,\s.*]*(?:into|intu|ento|intoo|nitu|rs\.?|inr|rupe|rupay|rupy)\s*[/\-.,]*\s*$/i,
        (_, p1, p2) => (/[=*@]/.test(p1) ? `${p1} ${p2}` : `${p1} into ${p2}`)
      )
      .replace(/\bF\b|\bm\b/gi, ' ')
      .replace(/\b(?:rs\.?|inr)(?!\s*[.=*:\s,(]*\d)\b|\b(?:rupy|ru|ki|ka|me|mai|main|mein|se|tak|all|ok|okk|ookk|clear|ji|bro|bhai|sir|plz|please|h2h|s2h|s2s|m2h)\b/gi, ' ')
      .replace(/(^|[^a-zA-Z])(?:pp|ll)(?=$|[^a-zA-Z])/gi, '$1 ')
      .replace(/\s*\/{2,}\s*(\d+(?:\.\d+)?)(?=\s|$)/g, ' into $1')
      .replace(/\/-/g, ' ')
      .replace(/\]/g, ')')
      .replace(/\)+/g, ')')
      .replace(/\)(?=[\daAbB])/g, ') ')
      .replace(/\(+/g, '(')
      .replace(/\(\s*(\d+(?:\.\d+)?)\s*\(\s*$/g, '($1)')
      // Strip trailing "(Total 200)" / "(ttl 500)"
      .replace(/\s*\(\s*(?:total|tot|tol|ttl|tt|gt|टोटल|कुल)\s*[:=\s-]*(?:rs\.?|₹)?\s*\d+(?:\.\d+)?\s*\)\s*$/i, '')
      .replace(/^(\d+)\s*[-=]\s*(\d+(?:\.\d+)?)\)\s*$/g, '$1 into $2')
      // Fix "68)20)" typo -> "68(20)"
      .replace(/(\d+)\s*\)\s*(\d+(?:\.\d+)?)\s*\)/g, '$1($2)')
      // Strip trailing "=lineTotal" or "Rs=340" or "SG Rs.3750" after a closing ")"
      .replace(/\s*\brs\s*=\s*\d+(?:\.\d+)?\s*$/i, '')
      .replace(/^(.+\))\s*(?:[a-z]{1,5}\s+)?(?:rs\.?|inr)\s*\d+(?:\.\d+)?\s*$/i, '$1')
      // Strip trailing "=lineTotal" when an amount operator (into/@/*/paren) already precedes it (e.g. "17 71 into 50=100", "(83 38)*15=60", "94*@50=50")
      .replace(/^(.+?(?:into|intu|ento|intoo|in|rs\.?|inr|@|\*|\))\s*[.=*:\s]*\d+(?:\.\d+)?)\s*=\s*\d+(?:\.\d+)?\s*$/i, '$1')
      // Normalize "(nums)*amt" into "nums into amt"
      .replace(/^\(([\d\s.,/_+\-\\*]+)\)\s*\*\s*(\d+(?:\.\d+)?)\s*$/, '$1 into $2')
      // Strip orphan trailing "into" with no amount after it (e.g. "39.93.49.94..into")
      .replace(/[.\s]*(?:into|intu|ento|intoo)\s*$/i, '')
      // Normalize "into (370" / "into.(10" -> "into 370" / "into 10" so parenGroups never eats it
      .replace(/\b(into|intu|ento|intoo|rupe|rupay|rs|@)\s*[.=*:\s]*\(\s*(\d+(?:\.\d+)?)\s*\)?\s*$/gi, ' $1 $2')
      .replace(/\.+$/, '')
      .trim();

    if (!cleaned) {
      if (hasSamePalat && results.length > lastPalatIndex) {
        const snapshot = results.slice(lastPalatIndex);
        for (const item of snapshot) {
          const rev = getPalatNumber(item.number);
          if (rev !== null) {
            results.push({ number: rev, amount: item.amount });
            normalResults.push({ number: rev, amount: item.amount });
          }
        }
        lastPalatIndex = results.length;
      }
      continue;
    }

    // 2a. Multiple "nums ... R/rs/@/# ... amt" segments on one line (e.g. "F,, 95,,,R,,,50", "64.59@20rs 95.46@10rs", "28#150 48-8*77# 8")
    if (/\b(?:R|rs)\b|@|#/i.test(cleaned)) {
      const rMatches = [...cleaned.matchAll(/([\d\s.,*\-]+?)\s*(?:[.,\s]*\b(?:R|rs)\b|@|#)\s*[,.\s]*(\d+(?:\.\d+)?)(?:\s*(?:rs\.?|inr))?/gi)];
      if (rMatches.length >= 2) {
        pendingNumbers = [];
        pendingRawLines = [];
        for (const rm of rMatches) {
          const nums = extractJodiList(rm[1]);
          const amt = parseFloat(rm[2]);
          if (nums.length > 0 && amt > 0) {
            pushEntries(nums, amt, separatePalatAmt ?? (hasSamePalat ? amt : 0));
          }
        }
        continue;
      }
    }

    // 2b. Multiple inline "num=amt" or "nums=amt" segments on a single line (e.g. "02=10 12=10" or "86 68=20  31 32 34=10")
    // Skip chained "59=99=09=75" or "11=61=71===35" so sepMatch assigns the last amount to all numbers
    const isChainedEquals = /\d\s*=+\s*\d+\s*=+\s*\d/.test(cleaned);
    const inlinePairs = isChainedEquals ? [] : [...cleaned.matchAll(/([\d\s.,*\-]+?)\s*=+\s*(\d+(?:\.\d+)?)\b/g)];
    if (inlinePairs.length >= 2 && /^[\d\s=.,*\-]+$/.test(cleaned)) {
      pendingNumbers = [];
      pendingRawLines = [];
      for (const pair of inlinePairs) {
        const nums = extractJodiList(pair[1]);
        const amt = parseFloat(pair[2]);
        if (nums.length > 0 && amt > 0) {
          pushEntries(nums, amt, separatePalatAmt ?? (hasSamePalat ? amt : 0));
        }
      }
      continue;
    }

    // 2c. Handle repeated "101010,,101010,,1010" or paired "10101030" amount-only lines when previous line had pending jodis
    if (/^(?:10){2,}(?:[,.\s]+(?:10){2,})*$/.test(cleaned) && pendingNumbers.length > 0) {
      const combined = [...pendingNumbers];
      pendingNumbers = [];
      pendingRawLines = [];
      pushEntries(combined, 10, separatePalatAmt ?? (hasSamePalat ? 10 : 0));
      continue;
    }
    const parenAmtOnly = cleaned.match(
      /^\(*\s*@?\s*(?:int0|into|intu|ento|intoo|nitu|nto|inti|in|rs|r)?\s*(\d+(?:\.\d+)?)\s*(?:int0|into|intu|ento|intoo|nitu|nto|inti|in|rs|r)?\s*\)*$/i
    );
    if (parenAmtOnly && pendingNumbers.length > 0 && (/\(/.test(cleaned) || /[a-z@]/i.test(cleaned))) {
      const amt = parseFloat(parenAmtOnly[1]);
      if (amt > 0) {
        const combined = [...pendingNumbers];
        pendingNumbers = [];
        pendingRawLines = [];
        pushEntries(combined, amt, separatePalatAmt ?? (hasSamePalat ? amt : 0));
        continue;
      }
    }
    const isDotOrCommaJodiList = /^\d{2}(?:[.,\s]+\d{2}){2,}[.,\s]*$/.test(cleaned);
    const hasUpcomingAmtLine =
      isDotOrCommaJodiList &&
      lines.slice(i + 1).some((l) => {
        const lt = l.trim();
        if (!lt) return false;
        if (/^(?:total|tot|tol|ttl|tt|t|gt|टोटल|कुल)\b/i.test(lt)) return false;
        return /(?:into|intu|ento|intoo|rupe|rupay|rs|@|plt|palat)\b|\(\s*\d+/i.test(lt);
      });
    const compactAmts =
      !(isDotOrCommaJodiList && (/\./.test(cleaned) || hasUpcomingAmtLine)) && /^[\d,.\s]+$/.test(cleaned)
        ? cleaned.replace(/[,.\s]+/g, '')
        : '';
    if (/^\d{4,32}$/.test(compactAmts) && compactAmts.length % 2 === 0 && pendingNumbers.length > 0 && compactAmts.length / 2 === pendingNumbers.length) {
      const pairedAmts = compactAmts.match(/.{2}/g).map((x) => parseInt(x, 10));
      if (pairedAmts.every((a) => a > 0)) {
        for (let pi = 0; pi < pendingNumbers.length; pi++) {
          pushEntries([pendingNumbers[pi]], pairedAmts[pi], separatePalatAmt ?? (hasSamePalat ? pairedAmts[pi] : 0));
        }
        pendingNumbers = [];
        pendingRawLines = [];
        continue;
      }
    }

    // 2f. Range bet: "01 to 30 (10)", "01 to 30 into 10", "30se49@10", "50 se 70 @ 20"
    const rangeMatch = cleaned.match(
      /^(\d{1,3})(?:\s+to\s+|\s*se\s*)(\d{1,3})\s*(?:\(\s*@?\s*(\d+(?:\.\d+)?)\s*\)|(?:into|intu|ento|intoo|in|rs|r|@|=|\*|×|x)\s*[.=*:\s]*(\d+(?:\.\d+)?))$/i
    );
    if (rangeMatch) {
      const sNum = parseInt(rangeMatch[1], 10);
      const eNum = parseInt(rangeMatch[2], 10);
      const amt = parseFloat(rangeMatch[3] || rangeMatch[4]);
      if (amt > 0 && sNum >= 0 && eNum >= sNum && eNum <= 100 && eNum - sNum <= 100) {
        const rangeNums = [];
        for (let n = sNum; n <= eNum; n++) {
          const norm = normalizeJodiNumber(String(n).padStart(2, '0'));
          if (norm !== null) rangeNums.push(norm);
        }
        if (rangeNums.length > 0) {
          pushEntries(rangeNums, amt, separatePalatAmt ?? (hasSamePalat ? amt : 0));
          continue;
        }
      }
    }

    // 2d. Extract inline Haruf-paren tokens like "A3.4(250) A5(300)" mixed with jodis (e.g. "61(300)97(200)A3.4(250)A5(300)")
    const inlineHarufParenRe = /\b(ab|ba|[ab])\s*([\d.,\s]+?)\(\s*@?\s*\.?\s*(\d+(?:\.\d+)?)\s*\)/gi;
    if (inlineHarufParenRe.test(cleaned)) {
      inlineHarufParenRe.lastIndex = 0;
      const leftoverAfterHaruf = cleaned.replace(inlineHarufParenRe, (full, sideRaw, digsRaw, amtRaw) => {
        const sLow = sideRaw.toLowerCase();
        const side = sLow === 'ab' || sLow === 'ba' ? 'AB' : sLow === 'a' ? 'A' : 'B';
        const amt = parseFloat(amtRaw);
        const digitChars = digsRaw.replace(/[^\d]/g, '').split('');
        if (amt > 0 && digitChars.length > 0) {
          const perJodi = Math.round((amt / 10) * 100) / 100;
          for (const ch of digitChars) {
            const d = Number(ch);
            const hItems = [];
            if (side === 'A' || side === 'AB') {
              for (let k = 0; k <= 9; k++) hItems.push({ number: d === 0 && k === 0 ? 100 : d * 10 + k, amount: perJodi });
            }
            if (side === 'B' || side === 'AB') {
              for (let t = 0; t <= 9; t++) hItems.push({ number: t === 0 && d === 0 ? 100 : t * 10 + d, amount: perJodi });
            }
            results.push(...hItems);
            specialPreviews.push({
              kind: 'haruf',
              raw: full.trim(),
              count: hItems.length,
              perAmt: perJodi,
              total: hItems.reduce((s, x) => s + x.amount, 0),
              items: [...hItems].sort((a, b) => a.number - b.number),
            });
          }
          return ' ';
        }
        return full;
      }).trim();
      cleaned = leftoverAfterHaruf;
      if (!cleaned) continue;
    }

    // 3. Inline "(amount)" groups (supports (10*), (.10), (30r), (100rs into), (200 nitu), (100)=200, 26=(100), (20.), and unclosed trailing "(300")
    const parenGroups = [...cleaned.matchAll(/([\d\s.,:/_+\-\\*!&=]+?)\(\s*@?\s*\.?\s*(\d+(?:\.\d+)?)\s*\.?\s*(?:(?:\*|into|intu|ento|intoo|int0|inti|nitu|nto|in|rs|r)\s*)*(?:\)|$)/gi)];
    if (parenGroups.length > 0) {
      let addedHere = false;
      let lastEnd = 0;
      for (const grp of parenGroups) {
        const nums = extractJodiList(grp[1]);
        const amt = parseFloat(grp[2]);
        const combined = [...pendingNumbers, ...nums];
        pendingNumbers = [];
        pendingRawLines = [];
        if (amt > 0 && combined.length > 0) {
          pushEntries(combined, amt, separatePalatAmt ?? (hasSamePalat ? amt : 0));
          addedHere = true;
        }
        lastEnd = (grp.index || 0) + grp[0].length;
      }
      const trailingParenRest = cleaned.slice(lastEnd).trim();
      if (trailingParenRest && /^[\d\s.,]+$/.test(trailingParenRest)) {
        const trailingNums = extractJodiList(trailingParenRest);
        if (trailingNums.length > 0) {
          pendingNumbers.push(...trailingNums);
          pendingRawLines.push(originalLine);
        }
      }
      if (!addedHere && /\d/.test(line) && pendingNumbers.length === 0) {
        failed.push({ rawLine: originalLine, reason: 'Could not extract jodi or amount from bracket group' });
      }
      continue;
    }

    // 4. "nums ... into/intu/ento/in/R/rupe/@/× amount" (also supports "into (370", "into.(10", "Rs,10", "=into=35")
    const intoMatch = cleaned.match(
      /^(.*?)(?:into|intu|ento|intoo|nitu|int|in|rupe|rupay|rs|r|@|×|x)\s*[.=*:\s,(]*(\d+(?:\.\d+)?)\)?\s*$/i
    );
    if (intoMatch && !/^\d{1,3}\s*[-:=*#>x×/]+\s*\d+$/.test(cleaned)) {
      const nums = extractJodiList(intoMatch[1]);
      const amt = parseFloat(intoMatch[2]);
      const combined = [...pendingNumbers, ...nums];
      pendingNumbers = [];
      pendingRawLines = [];
      if (amt > 0 && combined.length > 0) {
        pushEntries(combined, amt, separatePalatAmt ?? (hasSamePalat ? amt : 0));
        continue;
      }
    }

    // Lookahead: if line is a multi-number list (e.g. "60*48*75*21*13" or "76=71=26=21=20=70" or "20.70.15") followed later by an amount line, buffer it instead of treating the last number as amount
    let deferToBuffer = false;
    const isDotOnlyJodiList = /^\d{2}(?:\.\d{2}){2,}$/.test(cleaned);
    const eqCount = (cleaned.match(/=/g) || []).length;
    if (isDotOnlyJodiList) {
      deferToBuffer = true;
    } else if (!/(?:\*\*|#|@|×)/.test(cleaned) && /^[\d\s.,/_+\-\\*=]+$/.test(cleaned) && eqCount !== 1) {
      const candidateNums = extractJodiList(cleaned);
      // Do not defer a simple single "num * amt" pair (like "05*50") just because a later line has "(20)"
      const isSingleStarPair = !/\*\s*$/.test(originalLine) && /^\d{1,3}\s*\*\s*\d+(?:\.\d+)?$/.test(cleaned);
      if (candidateNums.length >= 2 && !isSingleStarPair) {
        for (let k = i + 1; k < lines.length; k++) {
          const nxt = lines[k].trim();
          if (!nxt) continue;
          if (/^(?:total|tot|tol|ttl|tt|t|gt|टोटल|कुल)\b/i.test(nxt)) break;
          if (/(?:into|intu|ento|intoo|nitu|int|in|rs|r)\s*[.=*:\s,(]*\d+|\d+\s*(?:into|intu|ento|intoo|nitu|int)|#\s*\d+|\(\s*@?\s*\d+\s*(?:into|in|rs)?\s*(?:\)|$)/i.test(nxt)) {
            deferToBuffer = true;
            break;
          }
          const nxtCleaned = nxt.replace(/\b(?:gb|gl|gali|fd|fbd|fb|ds|sg|db|gzb|gz)\b/gi, ' ').replace(/[-_]+$/g, '').trim();
          if (/^[\d\s._,\-]+$/.test(nxtCleaned)) {
            const nxtTokens = nxtCleaned.split(/[\s._,\-]+/).filter(Boolean);
            if (nxtTokens.length === candidateNums.length) {
              deferToBuffer = true;
              break;
            }
          }
          if (!/^[\d\s.,/_+\-\\*=]+$/.test(nxt)) break;
        }
      }
    }

    // 5. Separator match (never treat ".NN" in a pure 2-digit dot list as a decimal rupee amount)
    const sepMatch = !deferToBuffer && (
      cleaned.match(
        /^([\d\s.,/_+\-\\*=*#]+?)\s*(?:=\/+|=+|\*\*|\*|\/\/|\.\s*\/\s*\+|\/\+|\/|#|:|---|--|-|\+|,{2,}|\.+|@|×|x)\s*(\d+(?:\.\d+)?)$/i
      ) ||
      cleaned.match(/^([\d.,\s]+?)\s{3,}(\d+(?:\.\d+)?)$/)
    );
    if (sepMatch) {
      const nums = extractJodiList(sepMatch[1]);
      const amt = parseFloat(sepMatch[2]);
      const combined = [...pendingNumbers, ...nums];
      pendingNumbers = [];
      pendingRawLines = [];
      if (amt > 0 && combined.length > 0) {
        pushEntries(combined, amt, separatePalatAmt ?? (hasSamePalat ? amt : 0));
        continue;
      }
    }

    // 6. Simple single pair "23 100"
    const nextLine = (lines[i + 1] || '').trim();
    const nextIsAmountOnly =
      /^(?:into|intu|ento|intoo|int|in|rs|r|@|×|x)\s*[.=*:\s]*\d+/i.test(nextLine) ||
      /^\(\s*@?\s*(?:into|intu|ento|in|rs)?\s*\d+(?:\.\d+)?\s*(?:into|in|rs)?\s*\)$/i.test(nextLine);
    const singleSpaceMatch = !deferToBuffer && !nextIsAmountOnly && cleaned.match(/^(\d{1,3})\s+(\d+(?:\.\d+)?)$/);
    if (singleSpaceMatch) {
      const num = normalizeJodiNumber(singleSpaceMatch[1]);
      const amt = parseFloat(singleSpaceMatch[2]);
      if (num !== null && amt > 0) {
        const combined = [...pendingNumbers, num];
        pendingNumbers = [];
        pendingRawLines = [];
        pushEntries(combined, amt, separatePalatAmt ?? (hasSamePalat ? amt : 0));
        continue;
      }
    }

    // 7. Buffer pure number lines for next line's "into X"
    const strippedWords = cleaned.replace(/[\p{L}\p{M}]+/gu, ' ').trim();
    if (strippedWords && /^[\d\s.,/_+\-\\*=!&:]+$/.test(strippedWords)) {
      const buffered = extractJodiList(strippedWords);
      if (buffered.length > 0) {
        pendingNumbers.push(...buffered);
        pendingRawLines.push(originalLine);
        pendingLineRefs.push({ lbIndex: lineBreakdown.length - 1, numCount: buffered.length });
        continue;
      }
    }

    // Line had digits but matched no known pattern -> record as failed pattern
    if (/\d/.test(line)) {
      failed.push({ rawLine: originalLine, reason: 'Could not parse pattern' });
    }
    } finally {
      const addedItems = results.slice(startResIdx);
      if (addedItems.length > 0) {
        lbEntry.count = addedItems.length;
        lbEntry.total = addedItems.reduce((s, x) => s + x.amount, 0);
        lbEntry.status = 'parsed';
        if (pendingLineRefs.length > 0 && pendingNumbers.length === 0) {
          for (const ref of pendingLineRefs) {
            if (lineBreakdown[ref.lbIndex]) {
              lineBreakdown[ref.lbIndex].status = 'included';
              lineBreakdown[ref.lbIndex].note = `${ref.numCount} nos → below`;
            }
          }
          pendingLineRefs = [];
        }
      } else if (pendingNumbers.length > startPendingCount) {
        lbEntry.status = 'buffered';
        lbEntry.note = `${pendingNumbers.length - startPendingCount} nos (pending)`;
      } else if (failed.length > startFailedCount) {
        lbEntry.status = 'failed';
      } else if (pendingNumbers.length === 0 && pendingLineRefs.length > 0) {
        pendingLineRefs = [];
      }
    }
  }

  // If buffered number lines had no following amount line, record them as failed
  if (pendingNumbers.length > 0 && pendingRawLines.length > 0) {
    failed.push({
      rawLine: pendingRawLines.join(' | '),
      reason: 'Amount (into/=/Rs) not found after number',
    });
    for (const ref of pendingLineRefs) {
      if (lineBreakdown[ref.lbIndex]) {
        lineBreakdown[ref.lbIndex].status = 'failed';
        lineBreakdown[ref.lbIndex].note = 'No amount';
      }
    }
  }

  return { results, normalResults, specialPreviews, failed, lineBreakdown };
}

function extractDeclaredTotal(raw) {
  if (!raw) return null;
  const matches = [
    ...raw.matchAll(
      /(?:टोटल|कुल|grand\s*total|\bgt\b|total|tot|ttl|sum|\bto\.|\bt)\s*[-:=*>₹.\s]*(\d+(?:\.\d+)?)/gi
    ),
  ];
  if (matches.length === 0) return null;
  if (matches.length === 1) {
    const val = parseFloat(matches[0][1]);
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  const lastMatch = matches[matches.length - 1];
  if (/(?:grand\s*total|\bgt\b)/i.test(lastMatch[0])) {
    const gtVal = parseFloat(lastMatch[1]);
    return Number.isFinite(gtVal) && gtVal > 0 ? gtVal : null;
  }
  const sum = matches.reduce((acc, m) => {
    const v = parseFloat(m[1]);
    return acc + (Number.isFinite(v) && v > 0 ? v : 0);
  }, 0);
  return sum > 0 ? Math.round(sum * 100) / 100 : null;
}

function parseWhatsAppText(raw) {
  return analyzeWhatsAppText(raw).results;
}

const THEMES = {
  dark: {
    frameBg: '#0b141a',
    frameBorder: '#222e35',
    headerBg: '#202c33',
    cardBg: '#182229',
    cardBorder: '#2a3942',
    inputBg: '#2a3942',
    textPrimary: '#e9edef',
    textSecondary: '#8696a0',
    textMuted: '#667781',
    accent: '#00a884',
    accentSoft: 'rgba(0, 168, 132, 0.16)',
    accentText: '#25d366',
    tabActiveBg: '#005c4b',
    tabActiveBorder: '#00a884',
    lockBadgeBg: 'rgba(245, 158, 11, 0.16)',
    lockBadgeBorder: '#f59e0b',
    lockBadgeText: '#fcd34d',
  },
  light: {
    frameBg: '#efeae2',
    frameBorder: '#d1d7db',
    headerBg: '#ffffff',
    cardBg: '#ffffff',
    cardBorder: '#e2e8f0',
    inputBg: '#f0f2f5',
    textPrimary: '#111b21',
    textSecondary: '#54656f',
    textMuted: '#667781',
    accent: '#00a884',
    accentSoft: 'rgba(0, 168, 132, 0.12)',
    accentText: '#008069',
    tabActiveBg: '#008069',
    tabActiveBorder: '#006e5a',
    lockBadgeBg: '#fef3c7',
    lockBadgeBorder: '#f59e0b',
    lockBadgeText: '#b45309',
  },
};

const KHATA_H2H_REGEX = /\b(?:h2h|s2h|s2s)\b/i;
const KHATA_M2H_REGEX = /\bm2h\b/i;
const KHATA_MODE_STRIP_REGEX = /\b(?:h2h|s2h|s2s|m2h)\b/gi;

function stripKhataModeCodes(text) {
  return String(text || '').replace(KHATA_MODE_STRIP_REGEX, '').replace(/\s+/g, ' ').trim();
}

function findMatchingCustomer(existingCustomers, rawName, rawPhone = '') {
  if (!Array.isArray(existingCustomers) || existingCustomers.length === 0) return null;
  const cleanPhone = String(rawPhone || '').replace(/\D/g, '').slice(-10);
  const normRaw = String(rawName || '').trim().toLowerCase();
  const normClean = stripKhataModeCodes(rawName).toLowerCase();
  return (
    existingCustomers.find((c) => {
      if (cleanPhone && c.phone && c.phone === cleanPhone) return true;
      const cNameRaw = (c.name || '').trim().toLowerCase();
      const cNameClean = stripKhataModeCodes(c.name || '').toLowerCase();
      if (normRaw && (cNameRaw === normRaw || cNameClean === normRaw)) return true;
      if (normClean && (cNameRaw === normClean || cNameClean === normClean)) return true;
      if (Array.isArray(c.aliases)) {
        return c.aliases.some((a) => {
          const aRaw = String(a || '').trim().toLowerCase();
          const aClean = stripKhataModeCodes(a).toLowerCase();
          return (
            (normRaw && (aRaw === normRaw || aClean === normRaw)) ||
            (normClean && (aRaw === normClean || aClean === normClean))
          );
        });
      }
      return false;
    }) || null
  );
}

function extractCustomerFromText(rawText, existingCustomers = []) {
  if (!rawText || typeof rawText !== 'string') {
    return { matchedCustomer: null, detectedName: '', detectedPhone: '' };
  }
  const lines = rawText.split(/\r?\n/);
  let detectedName = '';
  let detectedPhone = '';

  for (const rawLine of lines) {
    const ln = rawLine.trim();
    if (!ln) continue;
    const waBracket = ln.match(
      /^\[?\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?,?\s*\d{1,2}:\d{2}(?:\s*[ap]m)?\]?\s*[-–]?\s*([^:]{1,45}):\s*/i
    );
    if (waBracket && waBracket[1]) {
      const cand = waBracket[1].trim();
      if (cand && !/^\d+$/.test(cand.replace(/\s+/g, ''))) {
        detectedName = cand;
        break;
      } else if (cand) {
        detectedPhone = cand.replace(/\D/g, '').slice(-10);
        detectedName = cand;
        break;
      }
    }
    const dashSender = ln.match(
      /^\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?,?\s*\d{1,2}:\d{2}(?:\s*[ap]m)?\s*-\s*([^:]{1,45}):\s*/i
    );
    if (dashSender && dashSender[1]) {
      detectedName = dashSender[1].trim();
      break;
    }
  }

  if (!detectedName) {
    for (const rawLine of lines) {
      const ln = rawLine.trim().replace(/:$/, '').trim();
      if (!ln || ln.length > 45) continue;
      if (/\d/.test(stripKhataModeCodes(ln))) continue;
      const matchedLineCust = findMatchingCustomer(existingCustomers, ln, '');
      if (matchedLineCust || KHATA_H2H_REGEX.test(ln) || KHATA_M2H_REGEX.test(ln)) {
        detectedName = ln;
        break;
      }
    }
  }

  if (!detectedPhone) {
    const phoneMatch = rawText.match(/(?:^|\n)\s*(?:\+91[\s-]?)?([6-9]\d{9})\s*(?:\n|$)/);
    if (phoneMatch) {
      detectedPhone = phoneMatch[1];
      if (!detectedName) detectedName = detectedPhone;
    }
  }

  const matchedCustomer = findMatchingCustomer(existingCustomers, detectedName, detectedPhone);

  return { matchedCustomer, detectedName, detectedPhone };
}

function getCustomerTier(customer, inactiveDaysLimit = 3) {
  if (!customer) return 'new';
  const lastTs = Number(customer.lastActiveAt || customer.firstSeenAt || 0);
  const diffDays = lastTs > 0 ? Math.floor((Date.now() - lastTs) / (1000 * 60 * 60 * 24)) : 0;
  if (diffDays > inactiveDaysLimit && customer.manualTier !== 'profit' && customer.manualTier !== 'loss') {
    return 'occasional';
  }
  if (customer.manualTier === 'occasional') return 'occasional';
  if (customer.manualTier === 'daily') return 'daily';
  const uniqueDays = Array.isArray(customer.activeDays) ? customer.activeDays.length : 0;
  const gamesCount = Number(customer.totalGamesCount || 0);
  // 1st/2nd game on day 1 = New; 3+ games OR 2+ active days = Regular (Purana)
  return uniqueDays >= 2 || gamesCount >= 3 ? 'daily' : 'new';
}

function openKhataVaultDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('No IndexedDB'));
      return;
    }
    const req = indexedDB.open('SunnyKhataVaultV1', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('kv')) {
        db.createObjectStore('kv');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveKhataVault(key, value) {
  try {
    const db = await openKhataVaultDB();
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(value, key);
  } catch {
    // ignore
  }
}

async function loadKhataVault(key) {
  try {
    const db = await openKhataVaultDB();
    return await new Promise((resolve) => {
      const tx = db.transaction('kv', 'readonly');
      const req = tx.objectStore('kv').get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export default function App() {
  const [activeCategory, setActiveCategory] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CATEGORY);
    return CATEGORIES.includes(saved) ? saved : 'DB';
  });

  // Default to locked on activeCategory so work stays safely in one category
  const [isLocked, setIsLocked] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LOCKED);
    return saved === null ? true : saved === 'true';
  });

  const [entries, setEntries] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [inputText, setInputText] = useState('');

  const [columns, setColumns] = useState(() => {
    const saved = parseInt(localStorage.getItem(STORAGE_KEYS.COLUMNS) || '5', 10);
    return saved === 10 ? 10 : 5;
  });

  const [themeMode, setThemeMode] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    return saved === 'light' ? 'light' : 'dark';
  });

  const [selectedBox, setSelectedBox] = useState(null);
  const [expandedJodi, setExpandedJodi] = useState(null);
  const [expandedEntryId, setExpandedEntryId] = useState(null);
  const [historyCategoryFilter, setHistoryCategoryFilter] = useState(null); // null => activeCategory | 'ALL' | cat
  const [historyWhatsAppPopup, setHistoryWhatsAppPopup] = useState(null);
  const [jodiRatePer10, setJodiRatePer10] = useState(() => {
    const n = Number(localStorage.getItem('sunny_jodi_rate_v1') || '950');
    return Number.isFinite(n) && n > 0 ? n : 950;
  });
  const getTodayDateKey = (ts = Date.now()) => {
    const d = new Date(ts);
    // Business day runs 5:30 AM -> 5:30 AM so late-night GL & early-morning DS stay on the same date
    if (d.getHours() < 5 || (d.getHours() === 5 && d.getMinutes() < 30)) {
      d.setDate(d.getDate() - 1);
    }
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const [gameResults, setGameResults] = useState(() => {
    try {
      const todayKey = getTodayDateKey();
      const savedDate = localStorage.getItem('sunny_game_results_date_v1');
      if (savedDate !== todayKey) {
        // New day (or migrating from legacy undated results): start fresh with 0 / empty results
        localStorage.setItem('sunny_game_results_date_v1', todayKey);
        localStorage.setItem('sunny_game_results_v1', '{}');
        return {};
      }
      const raw = localStorage.getItem('sunny_game_results_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [plHistory, setPlHistory] = useState(() => {
    try {
      const raw = localStorage.getItem('sunny_pl_history_v1');
      const list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return [];
      const byDayCat = new Map();
      for (const h of list) {
        if (!h?.dateKey || !h?.category) continue;
        const k = `${h.dateKey}_${h.category}`;
        const prev = byDayCat.get(k);
        if (!prev || (h.savedAt || 0) >= (prev.savedAt || 0)) {
          byDayCat.set(k, h);
        }
      }
      return [...byDayCat.values()].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    } catch {
      return [];
    }
  });
  const [plTab, setPlTab] = useState('today'); // 'today' | 'final'
  const [plGameFilter, setPlGameFilter] = useState('ALL');
  const [plCopied, setPlCopied] = useState(false);
  const [editingPlCats, setEditingPlCats] = useState({});
  const [motiSelectedNums, setMotiSelectedNums] = useState([]);
  const [customers, setCustomers] = useState(() => {
    try {
      const raw = localStorage.getItem('sunny_customers_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [customerBatches, setCustomerBatches] = useState(() => {
    try {
      const raw = localStorage.getItem('sunny_customer_batches_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [khataInactiveDays, setKhataInactiveDays] = useState(() => {
    const n = Number(localStorage.getItem('sunny_khata_inactive_days_v1') || '3');
    return Number.isFinite(n) && n >= 1 ? n : 3;
  });
  const [khataTab, setKhataTab] = useState('daily'); // 'daily' | 'new' | 'occasional' | 'pnl' | 'all'
  const [khataSortBy, setKhataSortBy] = useState('recent'); // 'recent' | 'name' | 'sale' | 'loss'
  const [khataPnlGame, setKhataPnlGame] = useState('ALL'); // 'ALL' | 'DB' | 'SG' | 'FB' | 'GB' | 'GL' | 'DS'
  const [aagePassBookTab, setAagePassBookTab] = useState('pass'); // 'pass' | 'main' | 'combined'
  const [aagePassLimit, setAagePassLimit] = useState(() => {
    const n = Number(localStorage.getItem('sunny_aage_pass_limit_v1') || '100');
    return Number.isFinite(n) && n >= 0 ? n : 100;
  });
  const [aagePassLimitInput, setAagePassLimitInput] = useState(() => String(localStorage.getItem('sunny_aage_pass_limit_v1') || '100'));
  const [aagePassSentAt, setAagePassSentAt] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sunny_aage_pass_sent_at_v1') || '{}');
    } catch {
      return {};
    }
  });
  const [khataGroupGame, setKhataGroupGame] = useState('ALL'); // 'ALL' | 'DB' | 'SG' | 'FB' | 'GB' | 'GL' | 'DS'
  const [boxViewFilter, setBoxViewFilter] = useState('all'); // 'all' | 'group' | 'new' | 'profit' | 'loss'
  const [khataShowOptions, setKhataShowOptions] = useState(false);
  const [khataDetailMode, setKhataDetailMode] = useState('days'); // 'days' | 'slips'
  const [khataDetailLossOnly, setKhataDetailLossOnly] = useState(false);
  const [khataDetailGameFilter, setKhataDetailGameFilter] = useState('ALL');
  const [dailyReportDateKey, setDailyReportDateKey] = useState('');
  const [expandedPlId, setExpandedPlId] = useState(null);
  const [plBoxFilter, setPlBoxFilter] = useState('all');
  const [failedFilterTab, setFailedFilterTab] = useState('all'); // 'all' | 'pending' | 'fixed'
  const [khataListDateFilter, setKhataListDateFilter] = useState('all'); // 'today' | 'all'
  const [khataDetailDateKey, setKhataDetailDateKey] = useState(() => getTodayDateKey()); // 'ALL' | 'YYYY-MM-DD'
  const [khataDayViewType, setKhataDayViewType] = useState('hisab'); // 'hisab' | 'slips'
  const [cashCutoffTimes, setCashCutoffTimes] = useState(() => {
    const defaults = { DB: '14:40', SG: '16:20', FD: '17:40', GB: '21:20', GL: '23:20', DS: '03:00' };
    try {
      const raw = localStorage.getItem('sunny_cash_cutoff_times_v2');
      return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
    } catch {
      return defaults;
    }
  });
  const [cashUpperRate, setCashUpperRate] = useState(() => localStorage.getItem('sunny_cash_upper_rate_v1') || '90');
  const [cashCommPct, setCashCommPct] = useState(() => localStorage.getItem('sunny_cash_comm_pct_v1') || '10');
  const [cashHissaPct, setCashHissaPct] = useState(() => localStorage.getItem('sunny_cash_hissa_pct_v1') || '50');
  const [cashAlertDismissed, setCashAlertDismissed] = useState(() => {
    try {
      const raw = localStorage.getItem('sunny_cash_alert_dismissed_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [cashHubPage, setCashHubPage] = useState('home'); // 'home' | 'timing' | 'rates' | 'send_ahead'
  const [previewCashCutoffPopup, setPreviewCashCutoffPopup] = useState(false);
  const [billReportModal, setBillReportModal] = useState(null); // { cust, partyName, partyPhone, dateKey, upToGali, openingBal, imgUrl }
  const [nowClockTick, setNowClockTick] = useState(() => Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNowClockTick(Date.now()), 60000);
    return () => clearInterval(iv);
  }, []);
  const markCashAlertConfirmed = (dateKey, cat) => {
    setCashAlertDismissed((prev) => {
      const next = { ...prev, [`${dateKey}_${cat}`]: true };
      try {
        localStorage.setItem('sunny_cash_alert_dismissed_v1', JSON.stringify(next));
      } catch {}
      try {
        window.SunnyNativeBridge?.cancelCashAlertNotification?.(cat);
      } catch {}
      try {
        pushDeltaSync([], {}, [], [], [], [], { cashAlertDismissed: next });
        setTimeout(() => pushSyncSnapshot(entriesRef.current), 100);
      } catch {}
      return next;
    });
  };
  const formatTime12h = (hhmm) => {
    if (!/^\d{2}:\d{2}$/.test(hhmm || '')) return hhmm || '--:--';
    const [hRaw, mRaw] = hhmm.split(':').map(Number);
    const ampm = hRaw >= 12 ? 'PM' : 'AM';
    const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
    return `${String(h12).padStart(2, '0')}:${String(mRaw).padStart(2, '0')} ${ampm}`;
  };
  const isPastCashCutoff = (cat, cutoffMap, ts = Date.now(), strictAfterMinute = false) => {
    const cut = cutoffMap?.[cat] || '';
    if (!/^\d{2}:\d{2}$/.test(cut)) return false;
    const nowD = new Date(ts);
    const nowMin = nowD.getHours() * 60 + nowD.getMinutes();
    const [cH, cM] = cut.split(':').map(Number);
    const cutMin = cH * 60 + cM;
    if (cat === 'DS' && cutMin < 360 && nowMin >= 720) return false;
    return strictAfterMinute ? nowMin > cutMin : nowMin >= cutMin;
  };
  const playCashAlertBeep = () => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([250, 120, 250]);
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [0, 0.22].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = i === 0 ? 880 : 1174;
        gain.gain.setValueAtTime(0.18, ctx.currentTime + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + offset);
        osc.stop(ctx.currentTime + offset + 0.19);
      });
      setTimeout(() => {
        try {
          ctx.close();
        } catch {}
      }, 500);
    } catch {}
  };
  const [editPlResultVal, setEditPlResultVal] = useState('');
  const [rdInputs, setRdInputs] = useState({});
  const [dailyReportSubTab, setDailyReportSubTab] = useState('games'); // 'games' | 'played' | 'absent'
  const [dailyReportAbsentGame, setDailyReportAbsentGame] = useState('ALL'); // 'ALL' | 'DB' | 'SG' | 'FD' | 'GB' | 'GL' | 'DS'
  const [copiedSlips, setCopiedSlips] = useState(() => {
    try {
      const raw = localStorage.getItem('sunny_copied_slips_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [expandedCustBatchId, setExpandedCustBatchId] = useState(null);
  const [khataSearch, setKhataSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [khataNewNameInput, setKhataNewNameInput] = useState('');
  const [khataPayAmt, setKhataPayAmt] = useState('');
  const [khataPayNote, setKhataPayNote] = useState('');
  const khataImportRef = useRef(null);
  // Google Drive & OneDrive auto-backup status
  const [driveStatus, setDriveStatus] = useState(() => {
    try {
      const raw = window.SunnyNativeBridge?.getDriveStatus?.();
      return raw ? JSON.parse(raw) : { connected: false, account: '' };
    } catch { return { connected: false, account: '' }; }
  });
  const [oneDriveStatus, setOneDriveStatus] = useState(() => {
    try {
      const raw = window.SunnyNativeBridge?.getOneDriveStatus?.();
      return raw ? JSON.parse(raw) : { connected: false, account: '', clientId: '' };
    } catch { return { connected: false, account: '', clientId: '' }; }
  });
  const [oneDriveClientIdInput, setOneDriveClientIdInput] = useState(() => oneDriveStatus.clientId || '');
  const [oneDriveCodePrompt, setOneDriveCodePrompt] = useState(null);
  const [cloudBackupMsg, setCloudBackupMsg] = useState('');
  const [backupHistory, setBackupHistory] = useState(() => {
    try {
      const raw = window.SunnyNativeBridge?.getBackupHistory?.();
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  });
  const refreshBackupHistory = () => {
    try {
      const raw = window.SunnyNativeBridge?.getBackupHistory?.();
      const arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) setBackupHistory(arr);
    } catch {
      // ignore
    }
  };
  // Listen for Drive / OneDrive status changes from native
  useEffect(() => {
    window.onDriveStatusChanged = (status) => setDriveStatus(status);
    window.onOneDriveStatusChanged = (status) => {
      setOneDriveStatus(status);
      if (status?.connected) setOneDriveCodePrompt(null);
    };
    window.onOneDriveDeviceCode = (code, url) => {
      setOneDriveCodePrompt({ code, url });
      navigator.clipboard?.writeText(code).catch(() => {});
      showToast(`OneDrive Code copied: ${code}`);
    };
    window.onCloudBackupResult = (_ok, msg) => {
      setCloudBackupMsg(msg || '');
      refreshBackupHistory();
    };
    window.showSunnyToast = (msg) => showToast(msg);
    return () => {
      delete window.onDriveStatusChanged;
      delete window.onOneDriveStatusChanged;
      delete window.onOneDriveDeviceCode;
      delete window.onCloudBackupResult;
      delete window.showSunnyToast;
    };
  }, []);

  // Handle Android system back button / back gesture so it goes to previous screen instead of exiting app
  useEffect(() => {
    window.handleSunnyBack = () => {
      if (showClearConfirm) {
        setShowClearConfirm(false);
        return 'HANDLED';
      }
      if (historyWhatsAppPopup) {
        setHistoryWhatsAppPopup(null);
        return 'HANDLED';
      }
      if (pendingConfirm) {
        handleCancelPendingAdd();
        return 'HANDLED';
      }
      if (selectedCustomerId) {
        setSelectedCustomerId(null);
        return 'HANDLED';
      }
      if (expandedBatchId) {
        setExpandedBatchId(null);
        return 'HANDLED';
      }
      if (selectedBox) {
        setSelectedBox(null);
        return 'HANDLED';
      }
      if (toolsView && toolsView !== 'menu') {
        setToolsView('menu');
        return 'HANDLED';
      }
      if (toolsView === 'menu') {
        setToolsView(null);
        return 'HANDLED';
      }
      return 'EXIT';
    };
    return () => {
      delete window.handleSunnyBack;
    };
  });
  const [batchSources, setBatchSources] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.BATCH_SOURCES);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [pendingConfirm, setPendingConfirm] = useState(null); // { results, failed, sourceLabel, rawText }
  const [quickBoxAmount, setQuickBoxAmount] = useState('');
  const [toolsView, setToolsView] = useState(null); // null | 'menu' | 'moti_jodi' | 'share_image' | 'failed_patterns'
  const [failedPatterns, setFailedPatterns] = useState(() => {
    try {
      if (!localStorage.getItem('sunny_failed_cleared_v15')) {
        localStorage.setItem('sunny_failed_cleared_v15', '1');
        localStorage.removeItem('sunny_tracker_failed_patterns_v1');
        return [];
      }
      const raw = localStorage.getItem('sunny_tracker_failed_patterns_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Auto-prune any stored failedPatterns that the current parser already parses cleanly
  useEffect(() => {
    if (!failedPatterns || failedPatterns.length === 0) return;
    const stillFailing = failedPatterns.filter((fp) => {
      const txt = (fp?.line || fp?.rawLine || '').trim();
      if (!txt) return false;
      try {
        const res = analyzeWhatsAppText(txt);
        return !(res && res.results && res.results.length > 0 && (!res.failed || res.failed.length === 0));
      } catch {
        return true;
      }
    });
    if (stillFailing.length !== failedPatterns.length) {
      setFailedPatterns(stillFailing);
    }
  }, []);
  const [motiMinAmount, setMotiMinAmount] = useState(0);
  const [minAmountFilter, setMinAmountFilter] = useState(0);
  const [filterMode, setFilterMode] = useState('min'); // 'min' (>=) | 'exact' (===)
  const [splitPart, setSplitPart] = useState('selected'); // 'selected' | 'remaining'
  const [customMinFilter, setCustomMinFilter] = useState('');
  const [quickCutOpen, setQuickCutOpen] = useState(false);
  const [quickCutLimit, setQuickCutLimit] = useState('');
  const [gameHistory, setGameHistory] = useState(() => {
    try {
      const raw = localStorage.getItem('sunny_tracker_game_history_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('sunny_tracker_game_history_v1', JSON.stringify(gameHistory.slice(0, 60)));
    } catch {}
  }, [gameHistory]);
  const [ghDateKey, setGhDateKey] = useState('');
  const [ghCat, setGhCat] = useState('DB');
  const [ghFilter, setGhFilter] = useState('all'); // 'all' | 'group' | 'fav' | 'cash'
  const [ghSelectedBox, setGhSelectedBox] = useState(null);
  const [cutApplied, setCutApplied] = useState(false); // 0 = all, 300 = 30K (1%), 1000 = 1L (1%)
  const [chartOwnerName, setChartOwnerName] = useState(() => localStorage.getItem('sunny_tracker_owner_v1') || 'Sunny');
  const [chartImageUrl, setChartImageUrl] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [gameTarget] = useState(30000);
  const [autoPasteEnabled, setAutoPasteEnabled] = useState(
    () => localStorage.getItem('sunny_tracker_auto_paste_v1') !== 'false'
  );
  const [syncRoomId, setSyncRoomId] = useState(
    () => localStorage.getItem('sunny_tracker_sync_room_v2') || DEFAULT_SYNC_ROOM
  );
  const [syncEnabled, setSyncEnabled] = useState(
    () => localStorage.getItem('sunny_tracker_sync_v2_enabled') !== 'false'
  );
  const [syncStatus, setSyncStatus] = useState('off'); // 'off' | 'connecting' | 'live' | 'error'
  const [connectedCount, setConnectedCount] = useState(1);
  const [connectedPeers, setConnectedPeers] = useState([]);
  const [lastSyncTime, setLastSyncTime] = useState('');
  const peersRef = useRef(new Map());
  const [deviceId] = useState(() => {
    let id = localStorage.getItem('sunny_tracker_device_id_v1');
    if (!id) {
      id = `dev-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('sunny_tracker_device_id_v1', id);
    }
    return id;
  });
  const [deviceName, setDeviceName] = useState(() => {
    const saved = localStorage.getItem('sunny_tracker_device_name_v1');
    if (saved && saved.trim()) return saved.trim();
    try {
      const info = JSON.parse(window.SunnyNativeBridge?.getDeviceInfo?.() || '{}');
      if (info.model) return String(info.model).trim();
    } catch {
      // ignore
    }
    return 'Phone';
  });
  const deviceNameRef = useRef(deviceName);
  useEffect(() => {
    deviceNameRef.current = deviceName;
    try {
      if (deviceName && deviceName.trim()) {
        localStorage.setItem('sunny_tracker_device_name_v1', deviceName.trim());
      }
    } catch {
      // ignore
    }
  }, [deviceName]);
  const deletedIdsRef = useRef((() => {
    try {
      const raw = localStorage.getItem('sunny_tracker_deleted_ids_v1');
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  })());
  const categoryClearAtRef = useRef((() => {
    try {
      const raw = localStorage.getItem('sunny_tracker_cat_clear_at_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  })());
  const skipNextPushRef = useRef(false);
  const skipNextResultsPushRef = useRef(false);
  const lastAutoHealAtRef = useRef(0);
  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const customerBatchesRef = useRef(customerBatches);
  customerBatchesRef.current = customerBatches;
  const plHistoryRef = useRef(plHistory);
  plHistoryRef.current = plHistory;
  const customersRef = useRef(customers);
  customersRef.current = customers;
  const batchSourcesRef = useRef(batchSources);
  batchSourcesRef.current = batchSources;
  const gameHistoryRef = useRef(gameHistory);
  gameHistoryRef.current = gameHistory;
  const gameResultsRef = useRef(gameResults);
  gameResultsRef.current = gameResults;
  const copiedSlipsRef = useRef(copiedSlips);
  copiedSlipsRef.current = copiedSlips;
  const activeCategoryRef = useRef(activeCategory);
  activeCategoryRef.current = activeCategory;
  const isLockedRef = useRef(isLocked);
  isLockedRef.current = isLocked;
  const cashAlertDismissedRef = useRef(cashAlertDismissed);
  cashAlertDismissedRef.current = cashAlertDismissed;
  const cashCutoffTimesRef = useRef(cashCutoffTimes);
  cashCutoffTimesRef.current = cashCutoffTimes;
  const cashCutoffUpdatedAtRef = useRef(Number(localStorage.getItem('sunny_cash_cutoff_ts_v1') || '0'));

  // Auto-save today's 2-digit gameResults into plHistory so day rollover at 5:30 AM never loses Yesterday's results
  useEffect(() => {
    const todayKey = getTodayDateKey();
    const rateVal = Number(jodiRatePer10) || 950;
    const rateMult = rateVal / 10;
    const [tY, tM, tD] = todayKey.split('-').map(Number);
    const todayLabel = new Date(tY, tM - 1, tD).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    setPlHistory((prev) => {
      const byDayCat = new Map(prev.map((h) => [`${h.dateKey}_${h.category}`, h]));
      let changed = false;
      for (const cat of CATEGORIES) {
        const rawRes = String(gameResults?.[cat] ?? '').replace(/\D/g, '').slice(0, 2);
        if (rawRes.length !== 2) continue;
        const resNum = normalizeJodiNumber(rawRes);
        const sale = entries.reduce(
          (s, e) => (e.category === cat && entryMatchesBoxFilter(e, 'all') ? s + (Number(e.amount) || 0) : s),
          0
        );
        const k = `${todayKey}_${cat}`;
        const ex = byDayCat.get(k);
        if (sale <= 0) continue; // Never overwrite saved plHistory with 0 after game entries are cleared!
        const betOnRes = entries.reduce(
          (s, e) => (e.category === cat && e.number === resNum && entryMatchesBoxFilter(e, 'all') ? s + (Number(e.amount) || 0) : s),
          0
        );
        const payout = Math.round(betOnRes * rateMult);
        const net = sale - payout;
        if (
          !ex ||
          ex.resultNum !== resNum ||
          Number(ex.totalSale) !== sale ||
          Number(ex.payout) !== payout
        ) {
          byDayCat.set(k, {
            id: ex?.id || `${todayKey}_${cat}_${Date.now()}`,
            dateKey: todayKey,
            dateLabel: todayLabel,
            category: cat,
            totalSale: sale,
            resultNum: resNum,
            betOnResult: betOnRes,
            ratePer10: rateVal,
            rateMult,
            payout,
            net,
            savedAt: Date.now(),
          });
          changed = true;
        }
      }
      return changed
        ? [...byDayCat.values()].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
        : prev;
    });
  }, [gameResults, entries, jodiRatePer10]);
  const [toast, setToast] = useState('');
  const [copied, setCopied] = useState(false);

  const t = THEMES[themeMode];

  // One-time cleanup: clear all entries from before today OR before today's declared result in plHistory (keep today's new work safe)
  useEffect(() => {
    try {
      if (localStorage.getItem('sunny_autoclear_declared_v3_done') === '1') return;
      const todayKey = getTodayDateKey();
      const savedCutoffByCat = {};
      (plHistory || []).forEach((h) => {
        if (h?.dateKey === todayKey && h?.category && Number(h.savedAt) > 0) {
          savedCutoffByCat[h.category] = Math.max(savedCutoffByCat[h.category] || 0, Number(h.savedAt));
        }
      });
      setEntries((prev) =>
        prev.filter((en) => {
          const ts = Number(en.createdAt || 0);
          if (!ts || getTodayDateKey(ts) !== todayKey) return false;
          const cut = savedCutoffByCat[en.category];
          if (cut && ts <= cut) return false;
          return true;
        })
      );
      const catsWithCutoff = Object.keys(savedCutoffByCat);
      if (catsWithCutoff.length > 0) {
        setGameResults((prev) => {
          if (!prev) return prev;
          const next = { ...prev };
          let changed = false;
          catsWithCutoff.forEach((c) => {
            if (c in next) {
              delete next[c];
              changed = true;
            }
          });
          return changed ? next : prev;
        });
        catsWithCutoff.forEach((c) => {
          categoryClearAtRef.current[c] = Math.max(categoryClearAtRef.current[c] || 0, savedCutoffByCat[c]);
        });
        persistSyncMeta();
      }
      localStorage.setItem('sunny_autoclear_declared_v3_done', '1');
      if (localStorage.getItem('sunny_clear_failed_v1_done') !== '1') {
        setFailedPatterns([]);
        localStorage.setItem('sunny_tracker_failed_patterns_v1', '[]');
        localStorage.setItem('sunny_clear_failed_v1_done', '1');
      }
    } catch {}
  }, []);

  // Persist lightweight UI prefs immediately (<0.1ms) without touching heavy data
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORY, activeCategory);
      localStorage.setItem(STORAGE_KEYS.LOCKED, String(isLocked));
      localStorage.setItem(STORAGE_KEYS.DRAFT, inputText);
      localStorage.setItem(STORAGE_KEYS.COLUMNS, String(columns));
      localStorage.setItem(STORAGE_KEYS.THEME, themeMode);
      localStorage.setItem('sunny_jodi_rate_v1', String(jodiRatePer10));
      localStorage.setItem('sunny_khata_inactive_days_v1', String(khataInactiveDays));
      localStorage.setItem('sunny_tracker_owner_v1', chartOwnerName);
      localStorage.setItem('sunny_tracker_auto_paste_v1', String(autoPasteEnabled));
      window.SunnyNativeBridge?.setAutoEnabled?.(autoPasteEnabled);
      localStorage.setItem('sunny_tracker_sync_room_v2', syncRoomId);
      localStorage.setItem('sunny_tracker_sync_v2_enabled', String(syncEnabled));
    } catch {
      // ignore storage quota errors
    }
  }, [activeCategory, isLocked, inputText, columns, themeMode, jodiRatePer10, khataInactiveDays, chartOwnerName, autoPasteEnabled, syncRoomId, syncEnabled]);

  // Persist each heavy store independently (debounced) so copying/syncing never re-serializes unchanged 2800+ entry arrays
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
        saveKhataVault('entries', entries);
      } catch {}
    }, 900);
    return () => clearTimeout(timer);
  }, [entries]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          STORAGE_KEYS.BATCH_SOURCES,
          JSON.stringify(Object.fromEntries(Object.entries(batchSources || {}).slice(-400)))
        );
        saveKhataVault('batchSources', batchSources);
      } catch {}
    }, 900);
    return () => clearTimeout(timer);
  }, [batchSources]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('sunny_copied_slips_v1', JSON.stringify(copiedSlips.slice(0, 100)));
        saveKhataVault('copiedSlips', copiedSlips);
      } catch {}
    }, 900);
    return () => clearTimeout(timer);
  }, [copiedSlips]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('sunny_game_results_v1', JSON.stringify(gameResults));
        localStorage.setItem('sunny_game_results_date_v1', getTodayDateKey());
        localStorage.setItem('sunny_pl_history_v1', JSON.stringify(plHistory));
        saveKhataVault('plHistory', plHistory);
        saveKhataVault('gameResults', { dateKey: getTodayDateKey(), results: gameResults });
      } catch {}
    }, 900);
    return () => clearTimeout(timer);
  }, [gameResults, plHistory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('sunny_customers_v1', JSON.stringify(customers));
        localStorage.setItem('sunny_customer_batches_v1', JSON.stringify(customerBatches));
        saveKhataVault('customers', customers);
        saveKhataVault('customerBatches', customerBatches);
      } catch {}
    }, 900);
    return () => clearTimeout(timer);
  }, [customers, customerBatches]);

  // Persist failedPatterns only when failedPatterns changes (debounced 600ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('sunny_tracker_failed_patterns_v1', JSON.stringify(failedPatterns.slice(0, 150)));
        if (window.SunnyNativeBridge?.saveFailedPatternsJson) {
          const backupPayload = JSON.stringify(
            {
              parserVersion: PARSER_VERSION,
              updatedAt: new Date().toISOString(),
              syncRoomId,
              totalEntries: (entriesRef.current || []).length,
              failedPatterns,
            },
            null,
            2
          );
          window.SunnyNativeBridge.saveFailedPatternsJson(backupPayload);
        }
      } catch {
        // ignore
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [failedPatterns, syncRoomId]);

  // Auto-backup snapshot for 5:30 AM AlarmManager (native only, debounced 2.5s & O(N) Map lookup)
  useEffect(() => {
    if (!window.SunnyNativeBridge?.saveKhataSnapshot) return;
    const timer = setTimeout(() => {
      try {
        const rateValSnap = Number(jodiRatePer10) || 950;
        const resLookup = new Map();
        plHistory.forEach((h) => {
          const k = `${h.dateKey}_${h.category}`;
          const ex = resLookup.get(k);
          if (!ex || (h.savedAt || 0) >= ex.savedAt) {
            resLookup.set(k, { resultNum: h.resultNum, rateMult: Number(h.rateMult) || rateValSnap / 10, savedAt: h.savedAt || 0 });
          }
        });
        const tKey = getTodayDateKey();
        CATEGORIES.forEach((cat) => {
          const r = String(gameResults?.[cat] ?? '').replace(/\D/g, '').slice(0, 2);
          if (r.length === 2) {
            resLookup.set(`${tKey}_${cat}`, { resultNum: normalizeJodiNumber(r), rateMult: rateValSnap / 10, savedAt: Date.now() });
          }
        });
        const batchesByCust = new Map();
        for (const b of customerBatches) {
          if (!b?.customerId) continue;
          let arr = batchesByCust.get(b.customerId);
          if (!arr) {
            arr = [];
            batchesByCust.set(b.customerId, arr);
          }
          arr.push(b);
        }
        const customerSummary = customers.map((c) => {
          const cBatches = batchesByCust.get(c.id) || [];
          let sale = 0;
          let payout = 0;
          cBatches.forEach((b) => {
            sale += Number(b.total) || 0;
            const ri = resLookup.get(`${b.dateKey}_${b.category}`);
            if (ri) {
              const mult = c.ratePer10 ? Number(c.ratePer10) / 10 : ri.rateMult;
              const hit = (b.items || []).reduce((s, it) => (it.number === ri.resultNum ? s + (Number(it.amount) || 0) : s), 0);
              payout += Math.round(hit * mult);
            }
          });
          const pays = Array.isArray(c.payments) ? c.payments : [];
          const paid = pays.filter((p) => p.type === 'paid').reduce((s, p) => s + (Number(p.amount) || 0), 0);
          const got = pays.filter((p) => p.type === 'received').reduce((s, p) => s + (Number(p.amount) || 0), 0);
          const net = sale - payout;
          return {
            id: c.id,
            name: c.name,
            phone: c.phone || '',
            totalSale: sale,
            totalPayout: payout,
            netProfitLoss: net,
            totalPaid: paid,
            totalGot: got,
            remainingBalance: net - got + paid,
          };
        });
        const snapshotPayload = JSON.stringify({
          version: 2,
          exportedAt: new Date().toISOString(),
          customerSummary,
          customers,
          customerBatches,
          plHistory,
          gameResults,
          entries,
          batchSources: Object.fromEntries(Object.entries(batchSources || {}).slice(-300)),
          jodiRatePer10,
          khataInactiveDays,
        });
        window.SunnyNativeBridge.saveKhataSnapshot(snapshotPayload);
      } catch { /* ignore */ }
    }, 2500);
    return () => clearTimeout(timer);
  }, [entries, customers, customerBatches, plHistory, gameResults, batchSources, jodiRatePer10, khataInactiveDays]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [vCust, vBatches, vPl, vRes] = await Promise.all([
        loadKhataVault('customers'),
        loadKhataVault('customerBatches'),
        loadKhataVault('plHistory'),
        loadKhataVault('gameResults'),
      ]);
      if (cancelled) return;
      if (Array.isArray(vCust) && vCust.length > 0 && customers.length === 0) {
        setCustomers(vCust);
      }
      if (Array.isArray(vBatches) && vBatches.length > 0 && customerBatches.length === 0) {
        setCustomerBatches(vBatches);
      }
      if (Array.isArray(vPl) && vPl.length > 0 && plHistory.length === 0) {
        setPlHistory(vPl);
      }
      const savedResDate = localStorage.getItem('sunny_game_results_date_v1');
      if (
        savedResDate === getTodayDateKey() &&
        vRes &&
        typeof vRes === 'object' &&
        vRes.dateKey === savedResDate &&
        Object.keys(vRes.results || {}).length > 0 &&
        Object.keys(gameResults).length === 0
      ) {
        setGameResults(vRes.results);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Automatically reset active results to empty when the calendar day changes (while keeping Final Hisaab safe)
  useEffect(() => {
    const checkDayRollover = () => {
      const todayKey = getTodayDateKey();
      const savedDate = localStorage.getItem('sunny_game_results_date_v1');
      if (savedDate && savedDate !== todayKey) {
        localStorage.setItem('sunny_game_results_date_v1', todayKey);
        localStorage.setItem('sunny_game_results_v1', '{}');
        setGameResults({});
        setEditingPlCats({});
      }
    };
    const timer = setInterval(checkDayRollover, 60000);
    window.addEventListener('focus', checkDayRollover);
    document.addEventListener('visibilitychange', checkDayRollover);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', checkDayRollover);
      document.removeEventListener('visibilitychange', checkDayRollover);
    };
  }, []);

  // Free 4-Phone Live Sync via ntfy.sh (₹0, no account, real-time SSE + poll)
  const cleanSyncTopic = useMemo(() => {
    const cleaned = syncRoomId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    return cleaned ? `sunny_jnt_${cleaned}` : '';
  }, [syncRoomId]);

  const persistSyncMeta = () => {
    try {
      localStorage.setItem('sunny_tracker_deleted_ids_v1', JSON.stringify([...deletedIdsRef.current].slice(-2000)));
      localStorage.setItem('sunny_tracker_cat_clear_at_v1', JSON.stringify(categoryClearAtRef.current));
    } catch {
      // ignore
    }
  };

  const pendingPushRef = useRef(false);

  const mergeRemoteSyncPayload = (payload) => {
    if (!payload) return false;
    if (payload.senderId) {
      const msgTs = Number(payload.sentAt) || Date.now();
      const prevInfo = peersRef.current.get(payload.senderId);
      const prevTs = typeof prevInfo === 'number' ? prevInfo : (prevInfo?.ts || 0);
      if (msgTs >= prevTs) {
        peersRef.current.set(payload.senderId, {
          id: payload.senderId,
          name: payload.senderName || (typeof prevInfo === 'object' ? prevInfo?.name : '') || payload.senderId,
          ts: msgTs,
          entriesCount: typeof payload.entriesCount === 'number' ? payload.entriesCount : (typeof prevInfo === 'object' ? prevInfo?.entriesCount : undefined),
          grandTotal: typeof payload.grandTotal === 'number' ? payload.grandTotal : (typeof prevInfo === 'object' ? prevInfo?.grandTotal : undefined),
        });
      }
      const now = Date.now();
      let active = 1; // include self
      const list = [];
      for (const [pid, info] of peersRef.current.entries()) {
        const ts = typeof info === 'number' ? info : (info?.ts || 0);
        if (pid !== deviceId && now - ts < 180000) active++;
        if (pid !== deviceId) {
          list.push({
            id: pid,
            name: (typeof info === 'object' ? info?.name : '') || pid,
            ts,
            online: now - ts < 180000,
            entriesCount: typeof info === 'object' ? info?.entriesCount : undefined,
            grandTotal: typeof info === 'object' ? info?.grandTotal : undefined,
          });
        }
      }
      list.sort((a, b) => b.ts - a.ts);
      setConnectedCount((prev) => (prev === active ? prev : active));
      setConnectedPeers((prev) => {
        if (
          prev.length === list.length &&
          prev.every(
            (p, idx) =>
              p.id === list[idx].id &&
              p.online === list[idx].online &&
              p.entriesCount === list[idx].entriesCount &&
              p.grandTotal === list[idx].grandTotal
          )
        ) {
          return prev;
        }
        return list;
      });
    }
    if (payload.type === 'SUNNY_BG_PING_V1') {
      return false;
    }
    if ((payload.type === 'SUNNY_PING_V1' || payload.type === 'SUNNY_SYNC_REQ_V1') && payload.senderId !== deviceId && typeof payload.entriesCount === 'number') {
      const localList = entriesRef.current || [];
      const localBatches = customerBatchesRef.current || [];
      const localPl = plHistoryRef.current || [];
      const localTot = Math.round(localList.reduce((s, e) => s + Number(e.amount || 0), 0));
      const peerCnt = Number(payload.entriesCount || 0);
      const peerTot = Number(payload.grandTotal || 0);
      const peerBatches = typeof payload.batchesCount === 'number' ? Number(payload.batchesCount) : localBatches.length;
      const peerPl = typeof payload.plCount === 'number' ? Number(payload.plCount) : localPl.length;
      const nowHeal = Date.now();
      const needsEntryHeal = localList.length > peerCnt || localTot !== peerTot;
      const needsKhataHeal = localBatches.length > peerBatches || localPl.length > peerPl;
      const cooldown = payload.type === 'SUNNY_SYNC_REQ_V1' ? 4000 : 15000;
      if ((needsEntryHeal || needsKhataHeal) && nowHeal - lastAutoHealAtRef.current > cooldown) {
        lastAutoHealAtRef.current = nowHeal;
        setTimeout(() => pushSyncSnapshotRef.current?.(localList), 100);
        // Always sync latest categoryClearAt & deletedIds first so cleared games clear on peers immediately
        setTimeout(
          () =>
            pushDeltaSync([], {}, [], [], [], [...deletedIdsRef.current].slice(-300), {
              categoryClearAt: categoryClearAtRef.current,
              gameResults: gameResultsRef.current || {},
              gameResultsDate: getTodayDateKey(),
            }),
          60
        );
        // Send the newest 250 entries first (2 fast chunks) so recent differences (e.g. ₹1,400) heal in <1s without flooding broker
        const recentStart = Math.max(0, localList.length - 250);
        const recentSlice = localList.slice(recentStart);
        for (let idx = 0; idx < recentSlice.length; idx += 125) {
          const chunk = recentSlice.slice(idx, idx + 125);
          setTimeout(() => pushDeltaSync(chunk), 150 + Math.floor(idx / 125) * 180);
        }
        // Send older history whenever peer is behind or totals differ so even 1 missing older entry heals automatically
        if ((peerCnt < localList.length || localTot !== peerTot) && recentStart > 0) {
          const olderSlice = localList.slice(0, recentStart);
          for (let idx = 0; idx < olderSlice.length; idx += 150) {
            const chunk = olderSlice.slice(idx, idx + 150);
            setTimeout(() => pushDeltaSync(chunk), 600 + Math.floor(idx / 150) * 320);
          }
        }
        if (needsKhataHeal) {
          const custSnap = customersRef.current || [];
          const maxBatchesToSend = peerBatches < localBatches.length - 100 ? localBatches.length : Math.min(localBatches.length, 150);
          const batchSlice = localBatches.slice(0, maxBatchesToSend);
          for (let bIdx = 0; bIdx < batchSlice.length; bIdx += 100) {
            const bChunk = batchSlice.slice(bIdx, bIdx + 100);
            setTimeout(() => pushDeltaSync([], {}, bIdx === 0 ? custSnap : [], bChunk), 300 + Math.floor(bIdx / 100) * 240);
          }
        }
      }
      return false;
    }
    if (
      payload &&
      payload.type === 'SUNNY_CAT_V1' &&
      payload.senderId !== deviceId &&
      CATEGORIES.includes(payload.category) &&
      Number(payload.sentAt || 0) > lastCatSyncAtRef.current
    ) {
      lastCatSyncAtRef.current = Number(payload.sentAt);
      skipNextCatPushRef.current = true;
      setActiveCategory(payload.category);
      if (typeof payload.isLocked === 'boolean') setIsLocked(payload.isLocked);
      showToast(`🔄 Switched to ${payload.category}`);
      return true;
    }
    if (
      !payload ||
      (payload.type !== 'SUNNY_SYNC_V1' &&
        payload.type !== 'SUNNY_DELTA_V1' &&
        payload.type !== 'SUNNY_KHATA_V1') ||
      payload.senderId === deviceId
    ) {
      return false;
    }
    let changed = false;

    if (Array.isArray(payload.deletedIds)) {
      let deletedAdded = false;
      for (const id of payload.deletedIds) {
        if (!deletedIdsRef.current.has(id)) {
          deletedIdsRef.current.add(id);
          deletedAdded = true;
          changed = true;
        }
      }
      if (deletedAdded) {
        setCopiedSlips((prev) =>
          prev.filter((s) => s && !deletedIdsRef.current.has(s.id) && !(s.batchId && deletedIdsRef.current.has(s.batchId)))
        );
      }
    }

    if (payload && payload.type === 'SUNNY_SYNC_V1') {
      initialSyncDoneRef.current = true;
    }

    // Do NOT overwrite local activeCategory from remote SUNNY_SYNC_V1 so each phone stays on the ghadi the user selected.

    if (Array.isArray(payload.gameHistory) && payload.gameHistory.length > 0) {
      setGameHistory((prev) => {
        const map = new Map();
        prev.forEach((g) => { if (g?.dateKey && g?.category) map.set(`${g.dateKey}_${g.category}`, g); });
        payload.gameHistory.forEach((g) => {
          if (!g?.dateKey || !g?.category) return;
          const k = `${g.dateKey}_${g.category}`;
          const ex = map.get(k);
          if (!ex || (g.savedAt || 0) > (ex.savedAt || 0)) {
            map.set(k, g);
          }
        });
        return [...map.values()].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0)).slice(0, 60);
      });
    }

    if (
      payload.cashCutoffTimes &&
      typeof payload.cashCutoffTimes === 'object' &&
      Number(payload.cashCutoffUpdatedAt || 0) > cashCutoffUpdatedAtRef.current
    ) {
      cashCutoffUpdatedAtRef.current = Number(payload.cashCutoffUpdatedAt);
      setCashCutoffTimes((prev) => {
        const merged = { ...prev, ...payload.cashCutoffTimes };
        try {
          localStorage.setItem('sunny_cash_cutoff_times_v2', JSON.stringify(merged));
          localStorage.setItem('sunny_cash_cutoff_ts_v1', String(cashCutoffUpdatedAtRef.current));
        } catch {}
        return merged;
      });
      changed = true;
    }

    if (payload.cashAlertDismissed && typeof payload.cashAlertDismissed === 'object') {
      const todayK = getTodayDateKey();
      setCashAlertDismissed((prev) => {
        const merged = { ...prev, ...payload.cashAlertDismissed };
        try {
          localStorage.setItem('sunny_cash_alert_dismissed_v1', JSON.stringify(merged));
        } catch {}
        CATEGORIES.forEach((c) => {
          if (merged[`${todayK}_${c}`] && !prev[`${todayK}_${c}`]) {
            try {
              window.SunnyNativeBridge?.cancelCashAlertNotification?.(c);
            } catch {}
          }
        });
        return merged;
      });
      changed = true;
    }

    if (payload.categoryClearAt && typeof payload.categoryClearAt === 'object') {
      const clearedCats = [];
      const nowSafe = Date.now();
      for (const cat of CATEGORIES) {
        // Cap remoteTs at local Date.now() to prevent clock-skew from deleting newer local entries
        const remoteTs = Math.min(Number(payload.categoryClearAt[cat] || 0), nowSafe);
        const localTs = Number(categoryClearAtRef.current[cat] || 0);
        if (remoteTs > localTs) {
          categoryClearAtRef.current[cat] = remoteTs;
          clearedCats.push(cat);
          changed = true;
        }
      }
      if (clearedCats.length > 0) {
        setGameResults((prev) => {
          if (!prev) return prev;
          let updated = false;
          const next = { ...prev };
          for (const c of clearedCats) {
            if (c in next) {
              delete next[c];
              updated = true;
            }
          }
          return updated ? next : prev;
        });
        setEditingPlCats((prev) => {
          if (!prev) return prev;
          const next = { ...prev };
          for (const c of clearedCats) delete next[c];
          return next;
        });
      }
    }

    if (payload.batchSources && typeof payload.batchSources === 'object') {
      setBatchSources((prev) => {
        const cur = prev || {};
        let bsChanged = false;
        for (const [k, v] of Object.entries(payload.batchSources)) {
          if (cur[k] !== v) {
            bsChanged = true;
            break;
          }
        }
        return bsChanged ? { ...cur, ...payload.batchSources } : prev;
      });
    }
    if (Array.isArray(payload.customers) && payload.customers.length > 0) {
      setCustomers((prev) => {
        const map = new Map(prev.map((c) => [c.id, c]));
        let custChanged = false;
        for (const rc of payload.customers) {
          if (!rc?.id) continue;
          const lc = map.get(rc.id);
          if (!lc || (rc.lastActiveAt || 0) > (lc.lastActiveAt || 0) || (rc.paymentsUpdatedAt || 0) > (lc.paymentsUpdatedAt || 0) || (typeof rc.isCashPunter === 'boolean' && rc.isCashPunter !== lc.isCashPunter)) {
            const mergedPayments =
              (rc.paymentsUpdatedAt || 0) >= (lc?.paymentsUpdatedAt || 0)
                ? rc.payments ?? lc?.payments ?? []
                : lc?.payments ?? [];
            const preservedCash =
              typeof rc.isCashPunter === 'boolean'
                ? rc.isCashPunter
                : Boolean(lc?.isCashPunter);
            map.set(rc.id, { ...rc, isCashPunter: preservedCash, payments: mergedPayments });
            custChanged = true;
          }
        }
        return custChanged ? [...map.values()] : prev;
      });
    }
    if (Array.isArray(payload.customerBatches) && payload.customerBatches.length > 0) {
      setCustomerBatches((prev) => {
        const map = new Map(prev.map((b) => [b.id, b]));
        let batchChanged = false;
        for (const rb of payload.customerBatches) {
          if (rb?.id && !map.has(rb.id)) {
            map.set(rb.id, rb);
            batchChanged = true;
          }
        }
        return batchChanged ? [...map.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)) : prev;
      });
    }
    if (Array.isArray(payload.plHistory) && payload.plHistory.length > 0) {
      setPlHistory((prev) => {
        const byDayCat = new Map();
        const addItem = (h) => {
          if (!h?.dateKey || !h?.category) return false;
          const k = `${h.dateKey}_${h.category}`;
          const ex = byDayCat.get(k);
          if (!ex || (h.savedAt || 0) > (ex.savedAt || 0)) {
            byDayCat.set(k, h);
            return true;
          }
          return false;
        };
        prev.forEach(addItem);
        let plChanged = false;
        for (const rh of payload.plHistory) {
          if (addItem(rh)) plChanged = true;
        }
        if (plChanged) skipNextResultsPushRef.current = true;
        return plChanged ? [...byDayCat.values()].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0)) : prev;
      });
    }
    if (
      payload.gameResults &&
      typeof payload.gameResults === 'object' &&
      (!payload.gameResultsDate || payload.gameResultsDate === getTodayDateKey())
    ) {
      setGameResults((prev) => {
        let resChanged = false;
        const next = { ...(prev || {}) };
        for (const cat of CATEGORIES) {
          if (cat in payload.gameResults) {
            const val = payload.gameResults[cat];
            if (next[cat] !== val) {
              if (val === undefined || val === null || val === '') {
                delete next[cat];
              } else {
                next[cat] = val;
              }
              resChanged = true;
            }
          }
        }
        if (resChanged) skipNextResultsPushRef.current = true;
        return resChanged ? next : prev;
      });
    }
    if (Array.isArray(payload.copiedSlips) && payload.copiedSlips.length > 0) {
      setCopiedSlips((prev) => {
        const map = new Map(prev.map((s) => [s.id, s]));
        let slipChanged = false;
        for (const rs of payload.copiedSlips) {
          if (!rs?.id || deletedIdsRef.current.has(rs.id)) continue;
          const ls = map.get(rs.id);
          if (!ls || (!ls.batchId && rs.batchId)) {
            map.set(rs.id, rs);
            slipChanged = true;
          }
        }
        return slipChanged
          ? [...map.values()]
              .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
              .slice(0, 120)
          : prev;
      });
    }

    const byId = new Map();
    for (const item of entriesRef.current) {
      byId.set(item.id, item);
    }
    const remoteIds = new Set();
    const prevCount = byId.size;
    if (Array.isArray(payload.entries)) {
      for (const item of payload.entries) {
        if (item && item.id) {
          remoteIds.add(item.id);
          if (!byId.has(item.id)) {
            byId.set(item.id, item);
          }
        }
      }
    }

    const filtered = [...byId.values()].filter((item) => {
      if (deletedIdsRef.current.has(item.id)) return false;
      const clearTs = Number(categoryClearAtRef.current[item.category] || 0);
      if (clearTs > 0 && Number(item.createdAt || 0) <= clearTs) return false;
      return true;
    });

    const isDeltaOrKhata = payload.type === 'SUNNY_DELTA_V1' || payload.type === 'SUNNY_KHATA_V1';
    const localHasExtra = !isDeltaOrKhata && filtered.slice(-350).some((item) => !remoteIds.has(item.id));
    if (localHasExtra) {
      setTimeout(() => pushSyncSnapshotRef.current?.(filtered), 180);
    }

    if (changed || byId.size !== prevCount || filtered.length !== entriesRef.current.length) {
      filtered.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      skipNextPushRef.current = true;
      setEntries(filtered);
      persistSyncMeta();
      setLastSyncTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
      return true;
    }
    return false;
  };

  const mqttClientRef = useRef(null);
  const lastCatSyncAtRef = useRef(0);
  const skipNextCatPushRef = useRef(false);
  const pendingCatPushRef = useRef(null);

  const pushSyncSnapshot = async (customEntries) => {
    if (!syncEnabled || !cleanSyncTopic) return;
    try {
      const allEntries = customEntries || entriesRef.current || [];
      // Keep retained /sync compact (<~60KB) with the latest 350 entries so public broker never drops it
      const recentEntries = allEntries.slice(-350);
      const compactSources = Object.fromEntries(
        Object.entries(batchSourcesRef.current || {})
          .slice(-35)
          .map(([k, v]) => [k, typeof v === 'string' && v.length > 350 ? v.slice(0, 350) : v])
      );
      const syncBody = JSON.stringify({
        type: 'SUNNY_SYNC_V1',
        senderId: deviceId,
        sentAt: Date.now(),
        entries: recentEntries,
        deletedIds: [...deletedIdsRef.current].slice(-300),
        categoryClearAt: categoryClearAtRef.current,
        activeCategory: activeCategoryRef.current,
        activeCategoryAt: lastCatSyncAtRef.current || Date.now(),
        isLocked: isLockedRef.current,
        cashAlertDismissed: cashAlertDismissedRef.current,
        cashCutoffTimes: cashCutoffTimesRef.current,
        cashCutoffUpdatedAt: cashCutoffUpdatedAtRef.current,
        batchSources: compactSources,
      });
      const khataBody = JSON.stringify({
        type: 'SUNNY_KHATA_V1',
        senderId: deviceId,
        sentAt: Date.now(),
        customers: customersRef.current || [],
        customerBatches: (customerBatchesRef.current || []).slice(0, 120),
        plHistory: (plHistoryRef.current || []).slice(0, 40),
        gameHistory: (gameHistoryRef.current || []).slice(0, 25),
        gameResults: gameResultsRef.current || {},
        gameResultsDate: getTodayDateKey(),
        copiedSlips: (copiedSlipsRef.current || []).slice(0, 25),
      });
      window.SunnyNativeBridge?.saveSyncCache?.(syncBody, khataBody);
      window.SunnyNativeBridge?.publishMqttNative?.(`${cleanSyncTopic}/sync`, syncBody, true);
      window.SunnyNativeBridge?.publishMqttNative?.(`${cleanSyncTopic}/khata`, khataBody, true);
      if (mqttClientRef.current && mqttClientRef.current.connected) {
        mqttClientRef.current.publish(`${cleanSyncTopic}/sync`, syncBody, { retain: true, qos: 1 });
        mqttClientRef.current.publish(`${cleanSyncTopic}/khata`, khataBody, { retain: true, qos: 1 });
        pendingPushRef.current = false;
      } else {
        pendingPushRef.current = true;
      }
      setLastSyncTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
    } catch {
      pendingPushRef.current = true;
    }
  };
  const pushSyncSnapshotRef = useRef(pushSyncSnapshot);
  pushSyncSnapshotRef.current = pushSyncSnapshot;
  const mergeRemoteSyncPayloadRef = useRef(mergeRemoteSyncPayload);
  mergeRemoteSyncPayloadRef.current = mergeRemoteSyncPayload;

  const pushDeltaSync = (newItems = [], newSources = {}, extraCustomers = [], extraBatches = [], extraCopiedSlips = [], extraDeletedIds = [], extraMeta = {}) => {
    if (!syncEnabled || !cleanSyncTopic) return;
    try {
      const deltaBody = JSON.stringify({
        type: 'SUNNY_DELTA_V1',
        senderId: deviceId,
        sentAt: Date.now(),
        entries: newItems,
        batchSources: newSources,
        customers: extraCustomers,
        customerBatches: extraBatches,
        copiedSlips: extraCopiedSlips,
        deletedIds: extraDeletedIds,
        ...extraMeta,
      });
      window.SunnyNativeBridge?.publishMqttNative?.(`${cleanSyncTopic}/delta`, deltaBody, false);
      if (mqttClientRef.current && mqttClientRef.current.connected) {
        mqttClientRef.current.publish(`${cleanSyncTopic}/delta`, deltaBody, { retain: false, qos: 1 });
      } else {
        pendingPushRef.current = true;
      }
      // 1-by-1 Firebase Realtime Database sync (authoritative cloud DB)
      if (Array.isArray(newItems) && newItems.length > 0) {
        const entryPatch = {};
        for (const it of newItems) {
          if (it?.id) entryPatch[it.id] = it;
        }
        if (Object.keys(entryPatch).length > 0) fbPatch(cleanSyncTopic, 'entries', entryPatch);
      }
      if (Array.isArray(extraDeletedIds) && extraDeletedIds.length > 0) {
        const nullPatch = {};
        const delMetaPatch = {};
        for (const did of extraDeletedIds) {
          if (did) {
            nullPatch[did] = null;
            delMetaPatch[did] = 1;
          }
        }
        if (Object.keys(nullPatch).length > 0) {
          fbPatch(cleanSyncTopic, 'entries', nullPatch);
          fbPatch(cleanSyncTopic, 'meta/deletedIds', delMetaPatch);
        }
      }
      if (Array.isArray(extraCustomers) && extraCustomers.length > 0) {
        const custPatch = {};
        for (const c of extraCustomers) {
          if (c?.id) custPatch[c.id] = c;
        }
        if (Object.keys(custPatch).length > 0) fbPatch(cleanSyncTopic, 'customers', custPatch);
      }
      if (Array.isArray(extraBatches) && extraBatches.length > 0) {
        const bPatch = {};
        for (const b of extraBatches) {
          if (b?.id) bPatch[b.id] = b;
        }
        if (Object.keys(bPatch).length > 0) fbPatch(cleanSyncTopic, 'batches', bPatch);
      }
      if (extraMeta && Object.keys(extraMeta).length > 0) {
        const { plHistory: metaPl, ...restMeta } = extraMeta;
        if (Array.isArray(metaPl) && metaPl.length > 0) {
          const plObj = {};
          for (const h of metaPl.slice(0, 60)) {
            if (h?.dateKey && h?.category) plObj[`${h.dateKey}_${h.category}`] = h;
          }
          if (Object.keys(plObj).length > 0) fbPatch(cleanSyncTopic, 'plHistory', plObj);
        }
        if (Object.keys(restMeta).length > 0) fbPatch(cleanSyncTopic, 'meta', restMeta);
      }
    } catch {
      pendingPushRef.current = true;
    }
  };

  const requestSyncFromPeers = () => {
    if (!syncEnabled || !cleanSyncTopic) return;
    try {
      const localList = entriesRef.current || [];
      const localBatches = customerBatchesRef.current || [];
      const localPl = plHistoryRef.current || [];
      const localTot = Math.round(localList.reduce((s, e) => s + Number(e.amount || 0), 0));
      const reqPayload = JSON.stringify({
        type: 'SUNNY_SYNC_REQ_V1',
        senderId: deviceId,
        senderName: deviceNameRef.current || 'Phone',
        entriesCount: localList.length,
        grandTotal: localTot,
        batchesCount: localBatches.length,
        plCount: localPl.length,
        sentAt: Date.now(),
      });
      window.SunnyNativeBridge?.publishMqttNative?.(`${cleanSyncTopic}/req`, reqPayload, false);
      if (mqttClientRef.current && mqttClientRef.current.connected) {
        mqttClientRef.current.publish(`${cleanSyncTopic}/req`, reqPayload, { retain: false, qos: 1 });
      }
    } catch {
      // ignore
    }
  };

  const pullSyncHistory = async (showNotice = false) => {
    if (!cleanSyncTopic) return;
    try {
      if (mqttClientRef.current && mqttClientRef.current.connected) {
        const localList = entriesRef.current || [];
        const localBatches = customerBatchesRef.current || [];
        const localPl = plHistoryRef.current || [];
        const localTot = Math.round(localList.reduce((s, e) => s + Number(e.amount || 0), 0));
        mqttClientRef.current.publish(
          `${cleanSyncTopic}/dev/${deviceId}`,
          JSON.stringify({
            type: 'SUNNY_PING_V1',
            senderId: deviceId,
            senderName: deviceNameRef.current || 'Phone',
            entriesCount: localList.length,
            grandTotal: localTot,
            batchesCount: localBatches.length,
            plCount: localPl.length,
            sentAt: Date.now(),
          }),
          { retain: true, qos: 0 }
        );
        mqttClientRef.current.subscribe([
          `${cleanSyncTopic}/sync`,
          `${cleanSyncTopic}/delta`,
          `${cleanSyncTopic}/khata`,
          `${cleanSyncTopic}/req`,
          `${cleanSyncTopic}/dev/+`,
          `${cleanSyncTopic}/dev_bg/+`,
        ]);
        requestSyncFromPeers();
        if (syncEnabled) setSyncStatus('live');
        if (showNotice) {
          pushSyncSnapshot(localList);
          for (let idx = 0; idx < localList.length; idx += 120) {
            const chunk = localList.slice(idx, idx + 120);
            setTimeout(() => pushDeltaSync(chunk), 150 + Math.floor(idx / 120) * 140);
          }
          const custSnap = customersRef.current || [];
          for (let bIdx = 0; bIdx < localBatches.length; bIdx += 100) {
            const bChunk = localBatches.slice(bIdx, bIdx + 100);
            setTimeout(() => pushDeltaSync([], {}, bIdx === 0 ? custSnap : [], bChunk), 220 + Math.floor(bIdx / 100) * 160);
          }
          showToast(`🔄 Syncing ${localList.length} entries & ${localBatches.length} slips across all phones...`);
        }
        return;
      }
      if (showNotice) showToast('Connecting, please wait 2 seconds');
    } catch {
      if (showNotice) showToast('Check internet connection');
    }
  };

  // Push local entry changes automatically when sync is ON
  useEffect(() => {
    if (!syncEnabled || !cleanSyncTopic) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      pushSyncSnapshot(entries);
    }, 300);
    return () => clearTimeout(timer);
  }, [entries, syncEnabled, cleanSyncTopic]);

  // Push gameResults & plHistory changes immediately across all 4 phones
  useEffect(() => {
    if (!syncEnabled || !cleanSyncTopic) return;
    if (skipNextResultsPushRef.current) {
      skipNextResultsPushRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      pushDeltaSync([], {}, [], [], [], [], {
        gameResults,
        gameResultsDate: getTodayDateKey(),
        plHistory,
      });
      pushSyncSnapshot(entriesRef.current);
    }, 120);
    return () => clearTimeout(timer);
  }, [gameResults, plHistory, syncEnabled, cleanSyncTopic]);

  // Firebase Realtime Database 1-by-1 Cloud Sync (Authoritative DB + SSE Live Updates)
  useEffect(() => {
    if (!syncEnabled || !cleanSyncTopic) return;
    let cancelled = false;

    const applyFirebaseRoom = (roomData, allowSeedMissing = false) => {
      if (!roomData || typeof roomData !== 'object' || cancelled) return;
      const meta = roomData.meta && typeof roomData.meta === 'object' ? roomData.meta : {};
      const delIdsObj = meta.deletedIds && typeof meta.deletedIds === 'object' ? meta.deletedIds : {};
      const fbDeletedIds = Object.keys(delIdsObj);
      const fbEntriesObj = roomData.entries && typeof roomData.entries === 'object' ? roomData.entries : {};
      const fbEntries = Object.values(fbEntriesObj).filter((x) => x && x.id);
      const fbCustomers = roomData.customers && typeof roomData.customers === 'object' ? Object.values(roomData.customers).filter((x) => x && x.id) : [];
      const fbBatches = roomData.batches && typeof roomData.batches === 'object' ? Object.values(roomData.batches).filter((x) => x && x.id) : [];
      const fbPl = roomData.plHistory && typeof roomData.plHistory === 'object' ? Object.values(roomData.plHistory).filter((x) => x && x.dateKey) : [];

      mergeRemoteSyncPayloadRef.current?.({
        type: 'SUNNY_DELTA_V1',
        senderId: 'firebase-rtdb',
        sentAt: Date.now(),
        entries: fbEntries,
        customers: fbCustomers,
        customerBatches: fbBatches,
        plHistory: fbPl,
        deletedIds: fbDeletedIds,
        categoryClearAt: meta.categoryClearAt,
        gameResults: meta.gameResults,
        gameResultsDate: meta.gameResultsDate,
        cashAlertDismissed: meta.cashAlertDismissed,
        cashCutoffTimes: meta.cashCutoffTimes,
        cashCutoffUpdatedAt: meta.cashCutoffUpdatedAt,
      });

      if (allowSeedMissing) {
        const missingEntries = {};
        for (const le of entriesRef.current || []) {
          if (le?.id && !fbEntriesObj[le.id] && !deletedIdsRef.current.has(le.id)) {
            const clr = Number((meta.categoryClearAt || categoryClearAtRef.current)?.[le.category] || 0);
            if (!(clr > 0 && Number(le.createdAt || 0) <= clr)) {
              missingEntries[le.id] = le;
            }
          }
        }
        if (Object.keys(missingEntries).length > 0) {
          fbPatch(cleanSyncTopic, 'entries', missingEntries);
        }
        const fbBatchIds = new Set(fbBatches.map((b) => b.id));
        const missingBatches = {};
        for (const lb of customerBatchesRef.current || []) {
          if (lb?.id && !fbBatchIds.has(lb.id) && !deletedIdsRef.current.has(lb.id)) {
            missingBatches[lb.id] = lb;
          }
        }
        if (Object.keys(missingBatches).length > 0) {
          fbPatch(cleanSyncTopic, 'batches', missingBatches);
        }
      }
    };

    const syncFromFirebase = async (allowSeedMissing = true) => {
      try {
        await fbFlushOfflineQueue();
        const roomData = await fbGetRoom(cleanSyncTopic);
        if (cancelled) return;
        if (!roomData) {
          const entryObj = {};
          for (const e of entriesRef.current || []) {
            if (e?.id && !deletedIdsRef.current.has(e.id)) entryObj[e.id] = e;
          }
          const custObj = {};
          for (const c of customersRef.current || []) {
            if (c?.id) custObj[c.id] = c;
          }
          const batchObj = {};
          for (const b of customerBatchesRef.current || []) {
            if (b?.id) batchObj[b.id] = b;
          }
          const plObj = {};
          for (const h of plHistoryRef.current || []) {
            if (h?.dateKey && h?.category) plObj[`${h.dateKey}_${h.category}`] = h;
          }
          const delObj = {};
          for (const d of [...deletedIdsRef.current].slice(-400)) delObj[d] = 1;
          await fbPatch(cleanSyncTopic, '', {
            entries: entryObj,
            customers: custObj,
            batches: batchObj,
            plHistory: plObj,
            meta: {
              categoryClearAt: categoryClearAtRef.current || {},
              deletedIds: delObj,
              gameResults: gameResultsRef.current || {},
              gameResultsDate: getTodayDateKey(),
              cashCutoffTimes: cashCutoffTimesRef.current || {},
              cashCutoffUpdatedAt: cashCutoffUpdatedAtRef.current || 0,
              cashAlertDismissed: cashAlertDismissedRef.current || {},
            },
          });
        } else {
          applyFirebaseRoom(roomData, allowSeedMissing);
        }
      } catch {
        // ignore transient network errors
      }
    };

    syncFromFirebase(true);

    const unsub = fbSubscribeRoom(cleanSyncTopic, (_kind, path, data) => {
      if (cancelled || data === undefined) return;
      if (path === '/') {
        applyFirebaseRoom(data, false);
        return;
      }
      if (path.startsWith('/entries')) {
        if (path === '/entries' && data && typeof data === 'object') {
          const added = [];
          const removed = [];
          for (const [k, v] of Object.entries(data)) {
            if (v === null) removed.push(k);
            else if (v && v.id) added.push(v);
          }
          mergeRemoteSyncPayloadRef.current?.({
            type: 'SUNNY_DELTA_V1',
            senderId: 'firebase-rtdb',
            entries: added,
            deletedIds: removed,
          });
        } else {
          const id = path.replace('/entries/', '').split('/')[0];
          if (id) {
            mergeRemoteSyncPayloadRef.current?.({
              type: 'SUNNY_DELTA_V1',
              senderId: 'firebase-rtdb',
              entries: data && data.id ? [data] : [],
              deletedIds: data === null ? [id] : [],
            });
          }
        }
      } else if (path.startsWith('/customers') && data && typeof data === 'object') {
        const list = path === '/customers' ? Object.values(data).filter((x) => x && x.id) : data.id ? [data] : [];
        if (list.length > 0) {
          mergeRemoteSyncPayloadRef.current?.({ type: 'SUNNY_DELTA_V1', senderId: 'firebase-rtdb', customers: list });
        }
      } else if (path.startsWith('/batches') && data && typeof data === 'object') {
        const list = path === '/batches' ? Object.values(data).filter((x) => x && x.id) : data.id ? [data] : [];
        if (list.length > 0) {
          mergeRemoteSyncPayloadRef.current?.({ type: 'SUNNY_DELTA_V1', senderId: 'firebase-rtdb', customerBatches: list });
        }
      } else if (path.startsWith('/plHistory') && data && typeof data === 'object') {
        const list = path === '/plHistory' ? Object.values(data).filter((x) => x && x.dateKey) : data.dateKey ? [data] : [];
        if (list.length > 0) {
          mergeRemoteSyncPayloadRef.current?.({ type: 'SUNNY_DELTA_V1', senderId: 'firebase-rtdb', plHistory: list });
        }
      } else if (path.startsWith('/meta') && data && typeof data === 'object') {
        const metaObj = path === '/meta' ? data : {};
        mergeRemoteSyncPayloadRef.current?.({
          type: 'SUNNY_DELTA_V1',
          senderId: 'firebase-rtdb',
          deletedIds: metaObj.deletedIds ? Object.keys(metaObj.deletedIds) : undefined,
          categoryClearAt: metaObj.categoryClearAt,
          gameResults: metaObj.gameResults,
          gameResultsDate: metaObj.gameResultsDate,
          cashAlertDismissed: metaObj.cashAlertDismissed,
          cashCutoffTimes: metaObj.cashCutoffTimes,
          cashCutoffUpdatedAt: metaObj.cashCutoffUpdatedAt,
        });
      }
    });

    const onResumeFb = () => {
      if (document.visibilityState === 'visible') {
        syncFromFirebase(true);
      }
    };
    document.addEventListener('visibilitychange', onResumeFb);
    window.addEventListener('focus', onResumeFb);

    return () => {
      cancelled = true;
      unsub();
      document.removeEventListener('visibilitychange', onResumeFb);
      window.removeEventListener('focus', onResumeFb);
    };
  }, [syncEnabled, cleanSyncTopic]);

  // Real-time SSE listener + 24/7 native background service sync
  const prevSyncEnabledRef = useRef(syncEnabled);
  useEffect(() => {
    if (!syncEnabled || !cleanSyncTopic) {
      setSyncStatus('off');
      if (prevSyncEnabledRef.current) {
        window.SunnyNativeBridge?.stopBackgroundSync?.();
      }
      prevSyncEnabledRef.current = false;
      return;
    }
    prevSyncEnabledRef.current = true;
    setSyncStatus('connecting');
    window.SunnyNativeBridge?.startBackgroundSync?.(cleanSyncTopic, deviceId);

    window.receiveSunnySyncPayload = (rawPayload, immediate = false) => {
      try {
        const lines = String(rawPayload || '').split('\n').filter((l) => l.trim().startsWith('{'));
        if (lines.length === 0) return 'OK';
        // Deduplicate queued background messages: keep only the latest SYNC/KHATA/CAT snapshot + DELTAs
        let latestSync = null;
        let latestKhata = null;
        let latestCat = null;
        const deltas = [];
        for (const line of lines) {
          try {
            const p = JSON.parse(line);
            if (!p || !p.type) continue;
            if (p.type === 'SUNNY_SYNC_V1') latestSync = p;
            else if (p.type === 'SUNNY_KHATA_V1') latestKhata = p;
            else if (p.type === 'SUNNY_CAT_V1') latestCat = p;
            else deltas.push(p);
          } catch {}
        }
        const toMerge = [];
        if (latestSync) toMerge.push(latestSync);
        if (latestKhata) toMerge.push(latestKhata);
        if (latestCat) toMerge.push(latestCat);
        toMerge.push(...deltas);
        const runMerge = () => {
          let anyMerged = false;
          for (const p of toMerge) {
            try {
              if (mergeRemoteSyncPayloadRef.current?.(p)) anyMerged = true;
            } catch {}
          }
          setSyncStatus('live');
        };
        if (immediate) {
          runMerge();
        } else {
          setTimeout(runMerge, 0);
        }
        return 'OK';
      } catch {
        return 'ERR';
      }
    };

    try {
      const pendingBg = window.SunnyNativeBridge?.consumePendingBackgroundSync?.();
      if (pendingBg) {
        window.receiveSunnySyncPayload(pendingBg, true);
      }
    } catch {
      // ignore
    }

    pullSyncHistory(false);

    const sendHeartbeat = () => {
      try {
        if (mqttClientRef.current && mqttClientRef.current.connected) {
          const localList = entriesRef.current || [];
          const localBatches = customerBatchesRef.current || [];
          const localPl = plHistoryRef.current || [];
          const localTot = Math.round(localList.reduce((s, e) => s + Number(e.amount || 0), 0));
          mqttClientRef.current.publish(
            `${cleanSyncTopic}/dev/${deviceId}`,
            JSON.stringify({
              type: 'SUNNY_PING_V1',
              senderId: deviceId,
              senderName: deviceNameRef.current || 'Phone',
              entriesCount: localList.length,
              grandTotal: localTot,
              batchesCount: localBatches.length,
              plCount: localPl.length,
              sentAt: Date.now(),
            }),
            { retain: true, qos: 0 }
          );
          setSyncStatus('live');
        }
      } catch {
        // ignore
      }
    };

    const client = mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
      clientId: `sunny_web_${deviceId}_${Math.random().toString(16).slice(2, 6)}`,
      clean: true,
      reconnectPeriod: 1000,
      connectTimeout: 8000,
    });
    mqttClientRef.current = client;

    client.on('connect', () => {
      setSyncStatus('live');
      client.subscribe([
        `${cleanSyncTopic}/sync`,
        `${cleanSyncTopic}/delta`,
        `${cleanSyncTopic}/khata`,
        `${cleanSyncTopic}/req`,
        `${cleanSyncTopic}/dev/+`,
        `${cleanSyncTopic}/dev_bg/+`,
        `${cleanSyncTopic}/category`,
      ]);
      sendHeartbeat();
      setTimeout(() => {
        initialSyncDoneRef.current = true;
        if (pendingCatPushRef.current && mqttClientRef.current?.connected) {
          const pc = pendingCatPushRef.current;
          pendingCatPushRef.current = null;
          mqttClientRef.current.publish(
            `${cleanSyncTopic}/category`,
            JSON.stringify({
              type: 'SUNNY_CAT_V1',
              senderId: deviceId,
              category: pc.category,
              isLocked: pc.isLocked,
              sentAt: pc.sentAt,
            }),
            { retain: true, qos: 1 }
          );
        }
        if (pendingPushRef.current) {
          pushSyncSnapshotRef.current?.(entriesRef.current);
        }
        requestSyncFromPeers();
      }, 600);
    });

    client.on('reconnect', () => setSyncStatus('connecting'));
    client.on('error', () => setSyncStatus('error'));

    client.on('message', (_topic, messageBuf) => {
      try {
        const payload = JSON.parse(messageBuf.toString());
        if (payload && payload.type === 'SUNNY_CAT_V1') {
          if (
            payload.senderId !== deviceId &&
            CATEGORIES.includes(payload.category) &&
            Number(payload.sentAt || 0) > lastCatSyncAtRef.current
          ) {
            lastCatSyncAtRef.current = Number(payload.sentAt);
            skipNextCatPushRef.current = true;
            setActiveCategory(payload.category);
            if (typeof payload.isLocked === 'boolean') setIsLocked(payload.isLocked);
            showToast(`🔄 Switched to ${payload.category}`);
          }
          return;
        }
        mergeRemoteSyncPayloadRef.current?.(payload);
      } catch {
        // ignore non-json messages
      }
    });

    const hbInterval = setInterval(() => {
      sendHeartbeat();
      const now = Date.now();
      let active = 1;
      for (const [pid, ts] of peersRef.current.entries()) {
        if (pid !== deviceId && now - ts < 120000) active++;
      }
      setConnectedCount(active);
    }, 15000);

    const handleResumeSync = () => {
      if (document.visibilityState === 'visible') {
        try {
          const pendingBg = window.SunnyNativeBridge?.consumePendingBackgroundSync?.();
          if (pendingBg) {
            window.receiveSunnySyncPayload?.(pendingBg);
          }
        } catch {
          // ignore
        }
        if (mqttClientRef.current && !mqttClientRef.current.connected) {
          try {
            mqttClientRef.current.reconnect();
          } catch {
            // ignore
          }
        } else if (mqttClientRef.current && mqttClientRef.current.connected) {
          if (pendingPushRef.current) {
            pushSyncSnapshotRef.current?.(entriesRef.current);
          } else {
            // Unsubscribe & re-subscribe so EMQX re-delivers retained /category & /sync on resume
            const resumeTopics = [
              `${cleanSyncTopic}/sync`,
              `${cleanSyncTopic}/khata`,
              `${cleanSyncTopic}/req`,
              `${cleanSyncTopic}/dev/+`,
              `${cleanSyncTopic}/dev_bg/+`,
              `${cleanSyncTopic}/category`,
            ];
            try {
              mqttClientRef.current.unsubscribe(resumeTopics, () => {
                try {
                  mqttClientRef.current?.subscribe(resumeTopics);
                } catch {}
              });
            } catch {}
          }
        }
        requestSyncFromPeers();
        sendHeartbeat();
      }
    };
    document.addEventListener('visibilitychange', handleResumeSync);
    window.addEventListener('focus', handleResumeSync);

    return () => {
      clearInterval(hbInterval);
      document.removeEventListener('visibilitychange', handleResumeSync);
      window.removeEventListener('focus', handleResumeSync);
      try {
        client.end(true);
      } catch {
        // ignore
      }
      mqttClientRef.current = null;
      delete window.receiveSunnySyncPayload;
    };
  }, [syncEnabled, cleanSyncTopic]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const categoryTotals = useMemo(() => {
    const map = {};
    for (const c of CATEGORIES) map[c] = 0;
    for (const e of entries) {
      if (map[e.category] !== undefined) {
        map[e.category] += Number(e.amount || 0);
      }
    }
    for (const c of CATEGORIES) {
      map[c] = Math.round(map[c] * 100) / 100;
    }
    return map;
  }, [entries]);

  const grandTotal = useMemo(
    () => Math.round(Object.values(categoryTotals).reduce((a, b) => a + b, 0) * 100) / 100,
    [categoryTotals]
  );

  // Map batchId -> customerId & customer tier/P&L status for Main Box filtering
  const { batchToCustMap, custFilterMetaMap } = useMemo(() => {
    const bMap = new Map();
    for (const b of customerBatches) {
      if (b?.batchId) bMap.set(b.batchId, b.customerId || '__GROUP__');
    }

    const rateVal = Number(jodiRatePer10) || 950;
    const todayKey = getTodayDateKey();
    const resMap = new Map();
    plHistory.forEach((h) => {
      const k = `${h.dateKey}_${h.category}`;
      const ex = resMap.get(k);
      if (!ex || (h.savedAt || 0) >= ex.savedAt) {
        resMap.set(k, {
          resultNum: h.resultNum,
          rateMult: Number(h.rateMult) || rateVal / 10,
          savedAt: h.savedAt || 0,
        });
      }
    });
    CATEGORIES.forEach((cat) => {
      const r = String(gameResults?.[cat] ?? '').replace(/\D/g, '').slice(0, 2);
      if (r.length === 2) {
        resMap.set(`${todayKey}_${cat}`, {
          resultNum: normalizeJodiNumber(r),
          rateMult: rateVal / 10,
          savedAt: Date.now(),
        });
      }
    });

    const statsByCust = new Map();
    for (const c of customers) {
      statsByCust.set(c.id, {
        tier: getCustomerTier(c, khataInactiveDays),
        effRateMult: c.ratePer10 ? Number(c.ratePer10) / 10 : null,
        declaredSale: 0,
        totalPayout: 0,
      });
    }
    for (const b of customerBatches) {
      const st = statsByCust.get(b.customerId);
      if (!st) continue;
      const resInfo = resMap.get(`${b.dateKey}_${b.category}`);
      if (resInfo) {
        const sale = Number(b.total) || 0;
        st.declaredSale += sale;
        const mult = st.effRateMult ?? resInfo.rateMult;
        const betOnWin = (b.items || []).reduce(
          (s, it) => (it.number === resInfo.resultNum ? s + (Number(it.amount) || 0) : s),
          0
        );
        st.totalPayout += Math.round(betOnWin * mult);
      }
    }

    const meta = new Map();
    for (const [cid, st] of statsByCust.entries()) {
      const hasDeclared = st.declaredSale > 0;
      const net = st.declaredSale - st.totalPayout;
      meta.set(cid, {
        tier: st.tier,
        hasDeclared,
        isProfit: hasDeclared && net >= 0,
        isLoss: hasDeclared && net < 0,
      });
    }
    return { batchToCustMap: bMap, custFilterMetaMap: meta };
  }, [customers, customerBatches, plHistory, gameResults, jodiRatePer10, khataInactiveDays]);

  const batchFavNumMap = useMemo(() => {
    const map = new Map();
    const addFavFromItems = (batchId, items) => {
      if (!batchId || !Array.isArray(items) || items.length < 2) return;
      const sorted = [...items].sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));
      const maxAmt = Number(sorted[0]?.amount || 0);
      const medAmt = Number(sorted[Math.floor(sorted.length / 2)]?.amount || 0);
      const cut = Math.max(medAmt * 2, 25);
      if (medAmt > 0 && maxAmt >= cut) {
        const s = new Set();
        items.forEach((x) => {
          if (Number(x.amount) >= cut) s.add(Number(x.number));
        });
        if (s.size > 0) map.set(batchId, s);
      }
    };
    (customerBatches || []).forEach((b) => {
      if (Array.isArray(b.favItems) && b.favItems.length > 0) {
        map.set(b.batchId, new Set(b.favItems.map((x) => Number(x.number))));
      } else {
        addFavFromItems(b.batchId, b.items);
      }
    });
    // Also check any live entries without a customerBatch
    const byBatch = new Map();
    (entries || []).forEach((e) => {
      if (!e.batchId || map.has(e.batchId)) return;
      if (!byBatch.has(e.batchId)) byBatch.set(e.batchId, []);
      byBatch.get(e.batchId).push(e);
    });
    byBatch.forEach((items, bid) => addFavFromItems(bid, items));
    return map;
  }, [customerBatches, entries]);

  const batchBulk40Set = useMemo(() => {
    const set = new Set();
    (customerBatches || []).forEach((b) => {
      if (!b?.batchId) return;
      if (b.isBulk40 || new Set((b.items || []).map((x) => Number(x.number))).size > 40) {
        set.add(b.batchId);
      }
    });
    const byBatch = new Map();
    (entries || []).forEach((e) => {
      if (!e.batchId || set.has(e.batchId)) return;
      if (!byBatch.has(e.batchId)) byBatch.set(e.batchId, new Set());
      byBatch.get(e.batchId).add(Number(e.number));
    });
    byBatch.forEach((nums, bid) => {
      if (nums.size > 40) set.add(bid);
    });
    return set;
  }, [customerBatches, entries]);

  const cashCustIdSet = useMemo(() => {
    const s = new Set();
    (customers || []).forEach((c) => {
      if (c?.isCashPunter) s.add(c.id);
    });
    return s;
  }, [customers]);

  const mainCategoryTotals = useMemo(() => {
    const map = {};
    for (const c of CATEGORIES) map[c] = 0;
    for (const e of entries) {
      const cid = batchToCustMap.get(e.batchId);
      if (cid && cid !== '__GROUP__' && cashCustIdSet.has(cid)) continue;
      if (map[e.category] !== undefined) {
        map[e.category] += Number(e.amount || 0);
      }
    }
    for (const c of CATEGORIES) {
      map[c] = Math.round(map[c] * 100) / 100;
    }
    return map;
  }, [entries, batchToCustMap, cashCustIdSet]);

  const mainGrandTotal = useMemo(
    () => Math.round(Object.values(mainCategoryTotals).reduce((a, b) => a + b, 0) * 100) / 100,
    [mainCategoryTotals]
  );

  const batchMorningSet = useMemo(() => {
    const s = new Set();
    for (const b of customerBatches) {
      if (b?.batchId && b.forceMorningBatch) s.add(b.batchId);
    }
    return s;
  }, [customerBatches]);

  const entryMatchesBoxFilter = (e, filterOverride = boxViewFilter) => {
    const cid = batchToCustMap.get(e.batchId) || e.customerId;
    const isCashEntry = Boolean(cid && cid !== '__GROUP__' && cashCustIdSet.has(cid) && !batchMorningSet.has(e.batchId));
    if (filterOverride === 'all') return !isCashEntry;
    if (filterOverride === 'fav') {
      return !isCashEntry && Boolean(e.batchId && batchFavNumMap.get(e.batchId)?.has(Number(e.number)));
    }
    if (filterOverride === 'bulk40') {
      return !isCashEntry && Boolean(e.batchId && batchBulk40Set.has(e.batchId));
    }
    if (filterOverride === 'group') {
      return !cid || cid === '__GROUP__';
    }
    if (filterOverride === 'cash') {
      return isCashEntry;
    }
    if (filterOverride === 'private') {
      return Boolean(cid && cid !== '__GROUP__' && !cashCustIdSet.has(cid));
    }
    if (!cid || cid === '__GROUP__' || isCashEntry) return false;
    const meta = custFilterMetaMap.get(cid);
    if (!meta) return false;
    if (filterOverride === 'new') return meta.tier === 'new';
    if (filterOverride === 'profit') return meta.isProfit;
    if (filterOverride === 'loss') return meta.isLoss;
    return true;
  };

  const boxTotals = useMemo(() => {
    const totals = Array(101).fill(0);
    for (const e of entries) {
      if (e.category === activeCategory && e.number >= 1 && e.number <= 100 && entryMatchesBoxFilter(e)) {
        totals[e.number] += Number(e.amount || 0);
      }
    }
    for (let i = 1; i <= 100; i++) {
      totals[i] = Math.round(totals[i] * 100) / 100;
    }
    return totals;
  }, [entries, activeCategory, boxViewFilter, batchToCustMap, custFilterMetaMap, batchFavNumMap, batchBulk40Set, cashCustIdSet]);

  const displayedCategoryTotal = useMemo(() => {
    let sum = 0;
    for (let i = 1; i <= 100; i++) sum += boxTotals[i];
    return Math.round(sum * 100) / 100;
  }, [boxTotals]);

  const groupVsPrivateTotals = useMemo(() => {
    let activeGroup = 0;
    let activePrivate = 0;
    let activeCash = 0;
    let allGroup = 0;
    let allPrivate = 0;
    let allCash = 0;
    const perCat = {};
    CATEGORIES.forEach((c) => {
      perCat[c] = { group: 0, private: 0, cash: 0 };
    });
    const privCustMap = new Map();
    const cashCustMap = new Map();
    const custNameById = new Map((customers || []).map((c) => [c.id, c.name || 'Customer']));

    for (const e of entries) {
      const amt = Number(e.amount || 0);
      if (!amt) continue;
      const cid = batchToCustMap.get(e.batchId);
      const isGroup = !cid || cid === '__GROUP__';
      const isCash = !isGroup && cashCustIdSet.has(cid);
      if (isGroup) {
        allGroup += amt;
        if (perCat[e.category]) perCat[e.category].group += amt;
        if (e.category === activeCategory) activeGroup += amt;
      } else if (isCash) {
        allCash += amt;
        if (perCat[e.category]) perCat[e.category].cash += amt;
        if (e.category === activeCategory) {
          activeCash += amt;
          const prev = cashCustMap.get(cid) || {
            id: cid,
            name: custNameById.get(cid) || 'Cash Punter',
            total: 0,
            count: 0,
          };
          prev.total += amt;
          prev.count += 1;
          cashCustMap.set(cid, prev);
        }
      } else {
        allPrivate += amt;
        if (perCat[e.category]) perCat[e.category].private += amt;
        if (e.category === activeCategory) {
          activePrivate += amt;
          const prev = privCustMap.get(cid) || {
            id: cid,
            name: custNameById.get(cid) || 'Customer',
            total: 0,
            count: 0,
          };
          prev.total += amt;
          prev.count += 1;
          privCustMap.set(cid, prev);
        }
      }
    }

    const round2 = (v) => Math.round(v * 100) / 100;
    const activePrivateCustomers = Array.from(privCustMap.values())
      .map((x) => ({ ...x, total: round2(x.total) }))
      .sort((a, b) => b.total - a.total);
    const activeCashCustomers = Array.from(cashCustMap.values())
      .map((x) => ({ ...x, total: round2(x.total) }))
      .sort((a, b) => b.total - a.total);
    return {
      activeGroup: round2(activeGroup),
      activePrivate: round2(activePrivate),
      activeCash: round2(activeCash),
      allGroup: round2(allGroup),
      allPrivate: round2(allPrivate),
      allCash: round2(allCash),
      perCat,
      activePrivateCustomers,
      activeCashCustomers,
    };
  }, [entries, activeCategory, batchToCustMap, customers, cashCustIdSet]);

  const dueCashAlertCat = useMemo(() => {
    const todayK = getTodayDateKey();
    return (
      CATEGORIES.find((c) => {
        if (Number(gameResults?.[c] || 0) > 0) return false;
        const cVal = groupVsPrivateTotals.perCat?.[c]?.cash || 0;
        if (cVal <= 0) return false;
        if (cashAlertDismissed[`${todayK}_${c}`]) return false;
        return isPastCashCutoff(c, cashCutoffTimes, nowClockTick, false);
      }) || null
    );
  }, [groupVsPrivateTotals, cashAlertDismissed, cashCutoffTimes, nowClockTick, gameResults]);

  const getCashCopyTextForCat = (cat) => {
    if (!cat) return '';
    const map = Array(101).fill(0);
    entries.forEach((e) => {
      if (e.category === cat && e.number >= 1 && e.number <= 100 && entryMatchesBoxFilter(e, 'cash')) {
        map[e.number] += Number(e.amount) || 0;
      }
    });
    const items = [];
    for (let i = 1; i <= 100; i++) {
      if (map[i] > 0) items.push({ number: i, amount: Math.round(map[i] * 100) / 100 });
    }
    return items.length > 0 ? formatGameJodisCopy(cat, items) : '';
  };

  useEffect(() => {
    if (!dueCashAlertCat) return;
    playCashAlertBeep();
    const cashTxt = getCashCopyTextForCat(dueCashAlertCat);
    if (cashTxt) {
      window.SunnyNativeBridge?.showCashAlertNotification?.(
        dueCashAlertCat,
        cashTxt,
        formatTime12h(cashCutoffTimes[dueCashAlertCat] || '')
      );
    }
    const iv = setInterval(() => {
      playCashAlertBeep();
    }, 8000);
    return () => clearInterval(iv);
  }, [dueCashAlertCat]);

  // Morning Hit & Run Detector: counts days a Morning customer won on an earlier game (DB..GL) and stopped playing later games that day
  const hitAndRunMap = useMemo(() => {
    const resMap = new Map();
    const todayK = getTodayDateKey();
    (plHistory || []).forEach((h) => {
      if (h?.dateKey && h?.category && h?.resultNum) {
        resMap.set(`${h.dateKey}_${h.category}`, Number(h.resultNum));
      }
    });
    Object.entries(gameResults || {}).forEach(([cat, rn]) => {
      if (rn) resMap.set(`${todayK}_${cat}`, Number(rn));
    });
    const byCustDay = new Map();
    (customerBatches || []).forEach((b) => {
      if (!b?.customerId || b.customerId === '__GROUP__' || cashCustIdSet.has(b.customerId)) return;
      const k = `${b.customerId}__${b.dateKey}`;
      if (!byCustDay.has(k)) byCustDay.set(k, []);
      byCustDay.get(k).push(b);
    });
    const hrCounts = new Map();
    byCustDay.forEach((dayBatches, k) => {
      const custId = k.split('__')[0];
      const playedIdx = dayBatches.map((b) => CATEGORIES.indexOf(b.category)).filter((idx) => idx >= 0);
      if (playedIdx.length === 0) return;
      const maxIdx = Math.max(...playedIdx);
      if (maxIdx >= CATEGORIES.length - 1) return; // played up to DS
      let wonEarly = false;
      for (const b of dayBatches) {
        const idx = CATEGORIES.indexOf(b.category);
        if (idx < 0 || idx >= CATEGORIES.length - 1) continue;
        const rn = resMap.get(`${b.dateKey}_${b.category}`);
        if (rn && (b.items || []).some((it) => Number(it.number) === rn && Number(it.amount) > 0)) {
          if (idx === maxIdx) wonEarly = true;
        }
      }
      if (wonEarly) {
        hrCounts.set(custId, (hrCounts.get(custId) || 0) + 1);
      }
    });
    return hrCounts;
  }, [customerBatches, plHistory, gameResults, cashCustIdSet]);

  // Highest to Lowest ranking (Top -> 2nd -> 3rd -> Lowest) in active category
  const { maxAmount, minAmount, highestNumbers, rankedList, tierByAmount } = useMemo(() => {
    const active = [];
    for (let i = 1; i <= 100; i++) {
      if (boxTotals[i] > 0) {
        active.push({ number: i, amount: boxTotals[i] });
      }
    }
    if (active.length === 0) {
      return {
        maxAmount: 0,
        minAmount: 0,
        highestNumbers: [],
        rankedList: [],
        tierByAmount: {},
      };
    }

    // Sort descending by amount, then ascending by number
    active.sort((a, b) => b.amount - a.amount || a.number - b.number);

    // Distinct amount levels from highest to lowest
    const uniqueAmounts = [...new Set(active.map((x) => x.amount))];
    const tierMap = {};
    uniqueAmounts.forEach((amt, idx) => {
      if (idx === 0) tierMap[amt] = 'top'; // Highest (#1)
      else if (idx === uniqueAmounts.length - 1 && uniqueAmounts.length >= 2)
        tierMap[amt] = 'lowest'; // Lowest
      else if (idx === 1) tierMap[amt] = 'second'; // 2nd Highest (#2)
      else if (idx === 2) tierMap[amt] = 'third'; // 3rd Highest (#3)
      else tierMap[amt] = 'mid';
    });

    const max = uniqueAmounts[0];
    const min = uniqueAmounts[uniqueAmounts.length - 1];
    const topNums = active.filter((x) => x.amount === max).map((x) => x.number);

    return {
      maxAmount: max,
      minAmount: min,
      highestNumbers: topNums,
      rankedList: active,
      tierByAmount: tierMap,
    };
  }, [boxTotals]);

  const publishCategoryState = (cat, locked) => {
    if (!syncEnabled || !cleanSyncTopic) return;
    const now = Date.now();
    lastCatSyncAtRef.current = now;
    const catPayload = JSON.stringify({
      type: 'SUNNY_CAT_V1',
      senderId: deviceId,
      category: cat,
      isLocked: locked,
      sentAt: now,
    });
    // Always publish via native 24/7 TCP socket so dead/idle WebView WebSockets never drop a tab switch
    try {
      window.SunnyNativeBridge?.publishMqttNative?.(`${cleanSyncTopic}/category`, catPayload, true);
    } catch {}
    if (mqttClientRef.current && mqttClientRef.current.connected) {
      pendingCatPushRef.current = null;
      mqttClientRef.current.publish(`${cleanSyncTopic}/category`, catPayload, { retain: true, qos: 1 });
      setTimeout(() => pushSyncSnapshot(entriesRef.current), 120);
    } else {
      pendingCatPushRef.current = { category: cat, isLocked: locked, sentAt: now };
    }
  };

  const lastLiveSummaryRef = useRef('');
  const initialSyncDoneRef = useRef(false);
  // Keep 24/7 live notification + Heliboard MQTT stats updated with Locked Game, Highest Jodi & Total
  useEffect(() => {
    try {
      const catTot = mainCategoryTotals[activeCategory] || 0;
      // Compute true top jodi across all non-cash entries in activeCategory (independent of boxViewFilter)
      const allMap = Array(101).fill(0);
      for (const e of entries) {
        if (e.category === activeCategory && e.number >= 1 && e.number <= 100 && entryMatchesBoxFilter(e, 'all')) {
          allMap[e.number] += Number(e.amount || 0);
        }
      }
      let topNum = 0;
      let topAmt = 0;
      for (let i = 1; i <= 100; i++) {
        if (allMap[i] > topAmt) {
          topAmt = allMap[i];
          topNum = i;
        }
      }
      const topText = topAmt > 0
        ? `👑 ${String(topNum).padStart(2, '0')} (₹${Math.round(topAmt).toLocaleString('en-IN')})`
        : '👑 —';
      const lockIcon = isLocked ? '🔒' : '🔓';
      const summary = `${lockIcon} ${activeCategory}: ₹${catTot.toLocaleString('en-IN')} • ${topText}`;
      window.SunnyNativeBridge?.updateLiveNotificationStats?.(summary);
      if (summary === lastLiveSummaryRef.current) return;
      // Do NOT overwrite retained Heliboard /stats with stale local entries before initial sync arrives!
      if (syncEnabled && cleanSyncTopic) {
        if (!initialSyncDoneRef.current) return;
        lastLiveSummaryRef.current = summary;
        const statsPayload = JSON.stringify({ summary, category: activeCategory, total: catTot, updatedAt: Date.now() });
        window.SunnyNativeBridge?.publishMqttNative?.(`${cleanSyncTopic}/stats`, statsPayload, true);
        if (mqttClientRef.current && mqttClientRef.current.connected) {
          mqttClientRef.current.publish(
            `${cleanSyncTopic}/stats`,
            statsPayload,
            { retain: true, qos: 0 }
          );
        }
      } else {
        lastLiveSummaryRef.current = summary;
      }
    } catch {
      // ignore
    }
  }, [activeCategory, isLocked, mainCategoryTotals, entries, syncEnabled, cleanSyncTopic]);

  const categoryEntries = useMemo(() => {
    return entries
      .filter((e) => e.category === activeCategory && entryMatchesBoxFilter(e))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [entries, activeCategory, boxViewFilter, batchToCustMap, custFilterMetaMap]);

  // Entry-level 2-part split: separates individual entries (e.g. two ₹100 entries on 01 => 01=₹200 in Upper, while ₹20+₹10 on 01 => 01=₹30 in Lower)
  const cutSplitData = useMemo(() => {
    if (minAmountFilter <= 0) return null;
    const upperBoxTotals = Array(101).fill(0);
    const lowerBoxTotals = Array(101).fill(0);
    for (const ent of categoryEntries) {
      const num = ent.number;
      const amt = Number(ent.amount || 0);
      if (num < 1 || num > 100 || amt <= 0) continue;
      const matches =
        filterMode === 'exact'
          ? Math.abs(amt - minAmountFilter) < 0.01
          : amt >= minAmountFilter;
      if (matches) upperBoxTotals[num] += amt;
      else lowerBoxTotals[num] += amt;
    }
    const upperNums = [];
    const lowerNums = [];
    let upperSum = 0;
    let lowerSum = 0;
    for (let n = 1; n <= 100; n++) {
      if (upperBoxTotals[n] > 0) {
        upperNums.push(n);
        upperSum += upperBoxTotals[n];
      }
      if (lowerBoxTotals[n] > 0) {
        lowerNums.push(n);
        lowerSum += lowerBoxTotals[n];
      }
    }
    return { upperBoxTotals, lowerBoxTotals, upperNums, lowerNums, upperSum, lowerSum };
  }, [categoryEntries, minAmountFilter, filterMode]);

  const [expandedBatchId, setExpandedBatchId] = useState(null);

  const buildTransactionsFromList = (list) => {
    const groups = new Map();
    for (const ent of list) {
      const key = ent.batchId || String(ent.id).split('-')[0] || String(ent.createdAt);
      if (!groups.has(key)) {
        groups.set(key, {
          batchId: key,
          category: ent.category || activeCategory,
          time:
            ent.time ||
            new Date(ent.createdAt).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          createdAt: ent.createdAt || 0,
          items: [],
          totalAmount: 0,
        });
      }
      const g = groups.get(key);
      g.items.push(ent);
      g.totalAmount += Number(ent.amount || 0);
      if ((ent.createdAt || 0) > g.createdAt) g.createdAt = ent.createdAt || 0;
    }
    return [...groups.values()].sort((a, b) => b.createdAt - a.createdAt);
  };

  const historyTransactions = useMemo(
    () => buildTransactionsFromList(categoryEntries),
    [categoryEntries, activeCategory]
  );

  const effectiveHistoryCat = historyCategoryFilter || activeCategory;
  const filteredHistoryTransactions = useMemo(() => {
    const baseEntries =
      effectiveHistoryCat === 'ALL'
        ? entries
        : effectiveHistoryCat === activeCategory
          ? categoryEntries
          : entries.filter((e) => e.category === effectiveHistoryCat);
    const batchOwnerMap = new Map();
    for (const b of customerBatches) {
      if (b?.batchId) {
        batchOwnerMap.set(b.batchId, {
          customerId: b.customerId || '__GROUP__',
          customerName: b.customerId === '__GROUP__' ? 'Group' : b.customerName || 'Group',
        });
      }
    }
    const inBoxList = buildTransactionsFromList(baseEntries).map((tx) => {
      const owner = batchOwnerMap.get(tx.batchId);
      return {
        ...tx,
        customerId: owner?.customerId || '__GROUP__',
        customerName: owner?.customerName || 'Group',
        inBox: true,
      };
    });
    const normTxt = (txt) => (txt || '').replace(/\s+/g, ' ').trim();
    const buildItemSig = (cat, items, total) => {
      if (!Array.isArray(items) || items.length === 0) return '';
      const byNum = new Map();
      for (const it of items) {
        const n = Number(it?.number);
        const a = Number(it?.amount || 0);
        if (!Number.isFinite(n) || a <= 0) continue;
        byNum.set(n, (byNum.get(n) || 0) + a);
      }
      if (byNum.size === 0) return '';
      const parts = [...byNum.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([n, a]) => `${n}:${Math.round(a * 100) / 100}`);
      return `${cat}::${Math.round(Number(total || 0) * 100) / 100}::${parts.join(',')}`;
    };

    const inBoxBatchIds = new Set(inBoxList.map((tx) => tx.batchId));
    const inBoxRawTextSet = new Set();
    const inBoxSigSet = new Set();
    for (const tx of inBoxList) {
      const txt = normTxt(batchSources[tx.batchId]);
      if (txt) inBoxRawTextSet.add(`${tx.category}::${txt}`);
      const sig = buildItemSig(tx.category, tx.items, tx.totalAmount);
      if (sig) inBoxSigSet.add(sig);
    }
    const todayKey = getTodayDateKey();

    const pendingList = [];
    const seenPendingIds = new Set();
    const seenPendingTexts = new Set();
    const seenPendingSigs = new Set();

    // 1. Check copiedSlips not yet in Jantri Box
    for (const s of copiedSlips) {
      if (!s) continue;
      if (effectiveHistoryCat !== 'ALL' && s.category !== effectiveHistoryCat) continue;
      if (s.dateKey !== todayKey) continue;
      const clearTs = Number(categoryClearAtRef.current?.[s.category] || 0);
      if (clearTs > 0 && Number(s.createdAt || 0) <= clearTs) continue;
      if (s.batchId && inBoxBatchIds.has(s.batchId)) continue;
      const cleanSlipTxt = normTxt(s.rawText);
      const slipTextKey = cleanSlipTxt ? `${s.category}::${cleanSlipTxt}` : '';
      if (slipTextKey && inBoxRawTextSet.has(slipTextKey)) continue;
      const slipSig = buildItemSig(s.category, s.items, s.totalAmount);
      if (slipSig && inBoxSigSet.has(slipSig)) continue;
      const pid = s.batchId || s.id;
      if (seenPendingIds.has(pid)) continue;
      if (slipTextKey && seenPendingTexts.has(slipTextKey)) continue;
      if (slipSig && seenPendingSigs.has(slipSig)) continue;
      seenPendingIds.add(pid);
      if (slipTextKey) seenPendingTexts.add(slipTextKey);
      if (slipSig) seenPendingSigs.add(slipSig);
      pendingList.push({
        batchId: pid,
        copySlipId: s.id,
        category: s.category,
        time: s.time,
        createdAt: s.createdAt || 0,
        items: s.items || [],
        totalAmount: Number(s.totalAmount || 0),
        rawText: s.rawText || '',
        customerId: s.customerId || null,
        customerName: s.customerName || '',
        customerPhone: s.customerPhone || '',
        inBox: false,
      });
    }

    // 2. Check customerBatches for today whose batchId is missing from Jantri Box
    for (const b of customerBatches) {
      if (!b || !b.batchId) continue;
      if (effectiveHistoryCat !== 'ALL' && b.category !== effectiveHistoryCat) continue;
      if (b.dateKey !== todayKey) continue;
      const clearTs = Number(categoryClearAtRef.current?.[b.category] || 0);
      if (clearTs > 0 && Number(b.createdAt || 0) <= clearTs) continue;
      if (inBoxBatchIds.has(b.batchId) || seenPendingIds.has(b.batchId)) continue;
      const cleanBatchTxt = normTxt(b.rawText);
      const batchTextKey = cleanBatchTxt ? `${b.category}::${cleanBatchTxt}` : '';
      if (batchTextKey && inBoxRawTextSet.has(batchTextKey)) continue;
      const batchSig = buildItemSig(b.category, b.items, b.total);
      if (batchSig && inBoxSigSet.has(batchSig)) continue;
      if (batchTextKey && seenPendingTexts.has(batchTextKey)) continue;
      if (batchSig && seenPendingSigs.has(batchSig)) continue;
      seenPendingIds.add(b.batchId);
      if (batchTextKey) seenPendingTexts.add(batchTextKey);
      if (batchSig) seenPendingSigs.add(batchSig);
      pendingList.push({
        batchId: b.batchId,
        category: b.category,
        time: b.time,
        createdAt: b.createdAt || 0,
        items: b.items || [],
        totalAmount: Number(b.total || 0),
        rawText: b.rawText || '',
        customerId: b.customerId === '__GROUP__' ? null : b.customerId,
        customerName: b.customerId === '__GROUP__' ? '' : b.customerName || '',
        customerPhone: '',
        inBox: false,
      });
    }

    return [...pendingList, ...inBoxList].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [entries, effectiveHistoryCat, activeCategory, categoryEntries, copiedSlips, customerBatches, batchSources]);

  const selectedBoxEntries = useMemo(() => {
    if (!selectedBox) return [];
    return entries
      .filter((e) => e.category === activeCategory && e.number === selectedBox)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [entries, activeCategory, selectedBox]);

  // Category tab click with Lock / Unlock behavior
  const handleCategoryClick = (cat) => {
    if (cat === activeCategory) {
      // Tapping the active category toggles Lock / Unlock
      const nextLock = !isLocked;
      setIsLocked(nextLock);
      publishCategoryState(activeCategory, nextLock);
      showToast(
        nextLock
          ? `🔒 ${cat} Locked`
          : `🔓 ${cat} Unlocked — now you can switch category`
      );
      return;
    }

    if (isLocked) {
      showToast(`🔒 ${activeCategory} is Locked! Tap ${activeCategory} first to unlock`);
      return;
    }

    // Unlocked: switch to new category and auto-lock it!
    setActiveCategory(cat);
    setIsLocked(true);
    setSelectedBox(null);
    publishCategoryState(cat, true);
    showToast(`🔒 ${cat} Selected & Locked`);
  };

  // Shared helper to commit parsed entries into one or more target categories
  const commitParsedEntries = (
    parsed,
    sourceLabel = '',
    rawText = '',
    targetCats = null,
    customerSel = null
  ) => {
    if (parsed.length === 0) return false;
    const catsToCommit =
      Array.isArray(targetCats) && targetCats.length > 0 ? targetCats : [activeCategory];
    const now = Date.now();
    const dateKey = getTodayDateKey(now);
    const [bY, bM, bD] = dateKey.split('-').map(Number);
    const dt = new Date(bY, bM - 1, bD);
    const nowDt = new Date(now);
    const dateLabel = dt.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timeStr = nowDt.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const cleanSrc = rawText && rawText.trim() ? rawText.trim() : '';
    const allNewItems = [];
    const newSources = {};
    const committedBatchIds = [];

    catsToCommit.forEach((cat, cIdx) => {
      const batchId = `b-${now}-${cIdx}-${Math.random().toString(36).slice(2, 6)}`;
      committedBatchIds.push({ cat, batchId });
      if (cleanSrc) newSources[batchId] = cleanSrc;
      parsed.forEach((item, idx) => {
        allNewItems.push({
          id: `${now}-${cIdx}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
          batchId,
          category: cat,
          number: item.number,
          amount: item.amount,
          time: timeStr,
          createdAt: now + cIdx * 1000 + idx,
        });
      });
    });

    if (Object.keys(newSources).length > 0) {
      setBatchSources((prev) => {
        const keys = Object.keys(prev);
        const base =
          keys.length > 400
            ? Object.fromEntries(keys.slice(-300).map((k) => [k, prev[k]]))
            : { ...prev };
        return { ...base, ...newSources };
      });
    }

    const singleCatTotal = parsed.reduce((sum, item) => sum + item.amount, 0);
    setEntries((prev) => [...prev, ...allNewItems]);
    setInputText('');

    // Link all matching Pending History slips to the committed batchId
    const linkedSlipsForSync = [];
    if (committedBatchIds.length > 0) {
      const catToBid = new Map(committedBatchIds.map((b) => [b.cat, b.batchId]));
      const firstBid = committedBatchIds[0].batchId;
      setCopiedSlips((prev) => {
        let changed = false;
        const next = prev.map((s) => {
          const matchById = customerSel?.copySlipId && s.id === customerSel.copySlipId;
          const matchByContent =
            !s.batchId &&
            catsToCommit.includes(s.category) &&
            ((cleanSrc && (s.rawText || '').trim() === cleanSrc) || s.totalAmount === singleCatTotal);
          if (matchById || matchByContent) {
            changed = true;
            const targetCat = catsToCommit.includes(s.category) ? s.category : catsToCommit[0];
            const updatedSlip = { ...s, category: targetCat, batchId: catToBid.get(targetCat) || firstBid };
            linkedSlipsForSync.push(updatedSlip);
            return updatedSlip;
          }
          return s;
        });
        return changed ? next : prev;
      });
    }

    // Record into Permanent Customer Khata if a customer name/id is attached
    const overrideMode = customerSel?.overrideMode || null;
    const isForcedGroup = overrideMode === 'group';
    const selName = isForcedGroup ? '' : (customerSel?.customerName || '').trim() || (overrideMode === 'cash' ? 'Cash Punter' : overrideMode === 'morning' ? 'Morning Customer' : '');
    const selPhone = isForcedGroup ? '' : (customerSel?.customerPhone || '').trim();
    const selId = isForcedGroup ? null : customerSel?.customerId || null;
    if (selName || selId) {
      const existingCust =
        (selId && customers.find((c) => c.id === selId)) ||
        (selName || selPhone ? findMatchingCustomer(customers, selName, selPhone) : null) ||
        null;
      const finalCustId =
        existingCust?.id || `cust-${now}-${Math.random().toString(36).slice(2, 6)}`;
      const finalCustName = existingCust?.name || selName || selPhone;

      const hasH2HCode = overrideMode === 'cash' || (overrideMode !== 'morning' && (KHATA_H2H_REGEX.test(cleanSrc) || KHATA_H2H_REGEX.test(selName)));
      const hasM2HCode = overrideMode === 'morning' || (overrideMode !== 'cash' && (KHATA_M2H_REGEX.test(cleanSrc) || KHATA_M2H_REGEX.test(selName)));
      const cleanCustName = stripKhataModeCodes(selName) || selName;
      const finalCustNameResolved = existingCust?.name || cleanCustName || selPhone;
      const isOneTimeMorningOnCash = overrideMode === 'morning' && Boolean(existingCust?.isCashPunter);
      const effIsCashPunter = hasH2HCode ? true : isOneTimeMorningOnCash ? true : hasM2HCode ? false : Boolean(existingCust?.isCashPunter);

      const hasPPCode = /(?:^|[^a-zA-Z])pp(?=$|[^a-zA-Z])/i.test(cleanSrc);
      const hasLLCode = /(?:^|[^a-zA-Z])ll(?=$|[^a-zA-Z])/i.test(cleanSrc);
      const codeTier = hasLLCode ? 'loss' : hasPPCode ? 'profit' : null;
      const effForceSafe = hasM2HCode ? false : hasH2HCode ? false : codeTier === 'profit' ? true : codeTier === 'loss' ? false : Boolean(existingCust?.forceSafe || existingCust?.manualTier === 'profit');
      const effForcePass = hasH2HCode ? true : hasM2HCode ? false : codeTier === 'loss' ? true : codeTier === 'profit' ? false : Boolean(existingCust?.forcePass || existingCust?.manualTier === 'loss');

      setCustomers((prev) => {
        const next = [...prev];
        let idx = next.findIndex((c) => c.id === finalCustId);
        if (idx < 0 && cleanCustName) {
          const norm = cleanCustName.toLowerCase();
          idx = next.findIndex(
            (c) =>
              (c.name || '').toLowerCase() === norm ||
              (selPhone && c.phone === selPhone) ||
              (Array.isArray(c.aliases) && c.aliases.some((a) => a.toLowerCase() === norm))
          );
        }
        const addedTotal = singleCatTotal * catsToCommit.length;
        if (idx >= 0) {
          const existing = next[idx];
          const days = Array.isArray(existing.activeDays) ? [...existing.activeDays] : [];
          if (!days.includes(dateKey)) days.push(dateKey);
          const aliases = Array.isArray(existing.aliases) ? [...existing.aliases] : [];
          if (cleanCustName && !aliases.some((a) => a.toLowerCase() === cleanCustName.toLowerCase())) {
            aliases.push(cleanCustName);
          }
          next[idx] = {
            ...existing,
            phone: existing.phone || selPhone || '',
            aliases,
            isCashPunter: hasH2HCode ? true : Boolean(existing.isCashPunter) || (hasM2HCode ? false : false),
            manualTier: codeTier || existing.manualTier || null,
            forceSafe: hasH2HCode ? false : isOneTimeMorningOnCash ? existing.forceSafe : codeTier ? codeTier === 'profit' : existing.forceSafe,
            forcePass: hasH2HCode ? true : isOneTimeMorningOnCash ? existing.forcePass : hasM2HCode ? false : codeTier ? codeTier === 'loss' : existing.forcePass,
            lastActiveAt: now,
            activeDays: days,
            totalGamesCount: (existing.totalGamesCount || 0) + catsToCommit.length,
            totalSaleAllTime: (existing.totalSaleAllTime || 0) + addedTotal,
          };
        } else {
          next.unshift({
            id: finalCustId,
            name: finalCustNameResolved,
            aliases: cleanCustName ? [cleanCustName] : [],
            phone: selPhone || '',
            ratePer10: null,
            isCashPunter: effIsCashPunter,
            manualTier: codeTier,
            forceSafe: codeTier === 'profit',
            forcePass: effIsCashPunter || codeTier === 'loss',
            firstSeenAt: now,
            lastActiveAt: now,
            activeDays: [dateKey],
            totalGamesCount: catsToCommit.length,
            totalSaleAllTime: addedTotal,
          });
        }
        return next;
      });
      if (hasH2HCode) {
        setTimeout(() => showToast(`💵 ${finalCustNameResolved} -> Cash Punter लिस्ट में सेव! आगे से ऑटो-सेलेक्ट होगा`), 80);
      } else if (hasM2HCode) {
        setTimeout(() => showToast(`🌅 ${finalCustNameResolved} -> Morning Khata (M2H) Saved!`), 80);
      } else if (codeTier === 'profit') {
        setTimeout(() => showToast(`✅ ${finalCustName} -> Profit (PP) Saved!`), 80);
      } else if (codeTier === 'loss') {
        setTimeout(() => showToast(`🛡️ ${finalCustName} -> Loss (LL) Saved!`), 80);
      }

      // Auto Risk-Shield check: detect New, 15+ day Gap, or Loss/Tagged customers automatically
      const riskReasons = [];
      if (codeTier === 'loss') {
        riskReasons.push('Loss (LL)');
      } else if (!existingCust && !effForceSafe) {
        riskReasons.push('New Customer');
      } else if (!effForceSafe) {
        if (effForcePass) {
          riskReasons.push('Loss / Tagged');
        }
        const prevActiveTs = Number(existingCust.lastActiveAt || 0);
        if (prevActiveTs > 0) {
          const gapDays = Math.floor((now - prevActiveTs) / 86400000);
          if (gapDays >= 15) riskReasons.push(`${gapDays}d Gap`);
        }
        if (riskReasons.length === 0) {
          // Quick net check across declared batches
          const resLookup = new Map();
          (plHistoryRef.current || []).forEach((h) => {
            if (h?.dateKey && h?.category) resLookup.set(`${h.dateKey}_${h.category}`, h);
          });
          let cSale = 0;
          let cPay = 0;
          const effMult = existingCust.ratePer10 ? Number(existingCust.ratePer10) / 10 : (Number(jodiRatePer10) || 950) / 10;
          (customerBatchesRef.current || []).forEach((b) => {
            if (b.customerId !== finalCustId) return;
            const r = resLookup.get(`${b.dateKey}_${b.category}`);
            if (!r?.resultNum) return;
            cSale += Number(b.total) || 0;
            const hit = (b.items || []).reduce((s, it) => (it.number === r.resultNum ? s + (Number(it.amount) || 0) : s), 0);
            cPay += Math.round(hit * (existingCust.ratePer10 ? effMult : Number(r.rateMult) || effMult));
          });
          if (cSale > 0 && cSale - cPay < 0) {
            riskReasons.push(`Loss (-₹${Math.abs(cSale - cPay).toLocaleString('en-IN')})`);
          }
          // Single-Game Sniper check (e.g., plays >=80% in only GB, GL, or DS)
          if (riskReasons.length === 0) {
            const catCounts = {};
            let totalCustSlips = 0;
            (customerBatchesRef.current || []).forEach((b) => {
              if (b.customerId === finalCustId && b.category) {
                catCounts[b.category] = (catCounts[b.category] || 0) + 1;
                totalCustSlips += 1;
              }
            });
            if (totalCustSlips >= 3) {
              const topEntry = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0];
              if (topEntry && topEntry[1] / totalCustSlips >= 0.8) {
                riskReasons.push(`${topEntry[0]}-Only Sniper`);
              }
            }
          }
        }
      }
      // Anchor concentration check (e.g., >=55% on top 2 numbers & maxBet >= 100)
      const sortedAmts = [...parsed].sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));
      const maxBetAmt = Number(sortedAmts[0]?.amount || 0);
      const medianBetAmt = Number(sortedAmts[Math.floor(sortedAmts.length / 2)]?.amount || 0);
      const favCut = Math.max(medianBetAmt * 2, 25);
      const isFavSpike = parsed.length >= 2 && medianBetAmt > 0 && maxBetAmt >= favCut;
      const favNumsPreview = isFavSpike
        ? parsed.filter((x) => Number(x.amount) >= favCut).map((x) => String(x.number).padStart(2, '0')).slice(0, 3).join(',')
        : '';
      const top2BetSum = Number(sortedAmts[0]?.amount || 0) + Number(sortedAmts[1]?.amount || 0);
      const anchorPct = singleCatTotal > 0 ? Math.round((top2BetSum / singleCatTotal) * 100) : 0;
      const isAnchorSlip = singleCatTotal >= 300 && maxBetAmt >= 100 && anchorPct >= 55;
      if (isAnchorSlip && !effForceSafe) {
        riskReasons.push(`Anchor (${anchorPct}% on 2 nums)`);
      }

      const hasOverLimit = aagePassLimit > 0 && parsed.some((x) => Number(x.amount) > aagePassLimit);
      if (hasOverLimit && !effForceSafe && !isAnchorSlip) {
        riskReasons.push(`Above ₹${aagePassLimit}`);
      }
      const uniqueJodiCount = new Set(parsed.map((x) => Number(x.number))).size;
      const isBulk40 = uniqueJodiCount > 40;
      if (isBulk40 && !effForceSafe) {
        riskReasons.push(`📦 40+ Jodi (${uniqueJodiCount})`);
      }
      if (isFavSpike && !effForceSafe && !isAnchorSlip && !hasOverLimit && !isBulk40) {
        riskReasons.push(`⭐ Fav (${favNumsPreview})`);
      }

      const isRiskPass = (riskReasons.length > 0 || hasOverLimit || isBulk40) && !effForceSafe;
      const riskReasonStr = riskReasons.join(' • ');
      const forceFullPass = effForcePass;
      const anchorCut = Math.max(100, Math.round(maxBetAmt * 0.28));

      let passItems = [];
      let mainItems = [];
      if (!isRiskPass) {
        mainItems = parsed.map((x) => ({ number: x.number, amount: x.amount }));
      } else if (forceFullPass) {
        passItems = parsed.map((x) => ({ number: x.number, amount: x.amount }));
      } else if (hasOverLimit) {
        parsed.forEach((x) => {
          const amt = Number(x.amount) || 0;
          if (amt > aagePassLimit) {
            passItems.push({ number: x.number, amount: amt - aagePassLimit });
            if (aagePassLimit > 0) mainItems.push({ number: x.number, amount: aagePassLimit });
          } else {
            mainItems.push({ number: x.number, amount: amt });
          }
        });
      } else if (isAnchorSlip) {
        passItems = parsed.filter((x) => Number(x.amount) >= anchorCut).map((x) => ({ number: x.number, amount: x.amount }));
        mainItems = parsed.filter((x) => Number(x.amount) < anchorCut).map((x) => ({ number: x.number, amount: x.amount }));
      } else if (isFavSpike && riskReasons.length === 1 && riskReasons[0].startsWith('⭐ Fav')) {
        passItems = parsed.filter((x) => Number(x.amount) >= favCut).map((x) => ({ number: x.number, amount: x.amount }));
        mainItems = parsed.filter((x) => Number(x.amount) < favCut).map((x) => ({ number: x.number, amount: x.amount }));
      } else {
        passItems = parsed.map((x) => ({ number: x.number, amount: x.amount }));
      }

      if (isRiskPass) {
        const passTot = passItems.reduce((s, x) => s + (Number(x.amount) || 0), 0);
        setTimeout(() => showToast(`🛡️ AAGE PASS ₹${passTot}: ${finalCustName} (${riskReasonStr})`), 150);
      } else if (effForceSafe) {
        setTimeout(() => showToast(`✅ Profit कस्टमर (${finalCustName}) — काम Profit / Main में जुड़ रहा है!`), 150);
      }

      const favItems = isFavSpike
        ? parsed.filter((x) => Number(x.amount) >= favCut).map((x) => ({ number: x.number, amount: x.amount }))
        : [];

      const newCustBatches = committedBatchIds.map(({ cat, batchId }) => ({
        id: `cb-${batchId}`,
        batchId,
        customerId: finalCustId,
        customerName: finalCustName,
        dateKey,
        dateLabel,
        time: timeStr,
        category: cat,
        items: parsed.map((x) => ({ number: x.number, amount: x.amount })),
        passItems,
        mainItems,
        favItems,
        isBulk40,
        uniqueJodiCount,
        total: singleCatTotal,
        rawText: cleanSrc,
        isRiskPass,
        forceMorningBatch: isOneTimeMorningOnCash,
        riskReason: riskReasonStr,
        createdAt: now,
      }));
      setCustomerBatches((prev) => [...newCustBatches, ...prev]);
      const deltaCust = existingCust
        ? {
            ...existingCust,
            isCashPunter: effIsCashPunter,
            forceSafe: hasH2HCode ? false : isOneTimeMorningOnCash ? existingCust.forceSafe : codeTier ? codeTier === 'profit' : existingCust.forceSafe,
            forcePass: effForcePass,
            manualTier: codeTier || existingCust.manualTier || null,
            lastActiveAt: now,
            totalGamesCount: (existingCust.totalGamesCount || 0) + catsToCommit.length,
            totalSaleAllTime: (existingCust.totalSaleAllTime || 0) + singleCatTotal * catsToCommit.length,
          }
        : {
            id: finalCustId,
            name: finalCustNameResolved,
            aliases: cleanCustName ? [cleanCustName] : [],
            phone: selPhone || '',
            ratePer10: null,
            isCashPunter: effIsCashPunter,
            manualTier: codeTier,
            forceSafe: codeTier === 'profit',
            forcePass: effIsCashPunter || codeTier === 'loss',
            firstSeenAt: now,
            lastActiveAt: now,
            activeDays: [dateKey],
            totalGamesCount: catsToCommit.length,
            totalSaleAllTime: singleCatTotal * catsToCommit.length,
          };
      pushDeltaSync(allNewItems, newSources, [deltaCust], newCustBatches, linkedSlipsForSync);
    } else {
      // Work added without a customer khata goes into Group (while still added to Main Box above)
      const gSorted = [...parsed].sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));
      const gMax = Number(gSorted[0]?.amount || 0);
      const gTop2 = Number(gSorted[0]?.amount || 0) + Number(gSorted[1]?.amount || 0);
      const gPct = singleCatTotal > 0 ? Math.round((gTop2 / singleCatTotal) * 100) : 0;
      const gAnchor = singleCatTotal >= 300 && gMax >= 100 && gPct >= 55;
      const gUniqueCount = new Set(parsed.map((x) => Number(x.number))).size;
      const gIsBulk40 = gUniqueCount > 40;
      const gOverLimit = aagePassLimit > 0 && parsed.some((x) => Number(x.amount) > aagePassLimit);
      const gCut = Math.max(100, Math.round(gMax * 0.28));
      let gPassItems = [];
      let gMainItems = [];
      if (gIsBulk40) {
        gPassItems = parsed.map((x) => ({ number: x.number, amount: x.amount }));
      } else if (gOverLimit) {
        parsed.forEach((x) => {
          const amt = Number(x.amount) || 0;
          if (amt > aagePassLimit) {
            gPassItems.push({ number: x.number, amount: amt - aagePassLimit });
            if (aagePassLimit > 0) gMainItems.push({ number: x.number, amount: aagePassLimit });
          } else {
            gMainItems.push({ number: x.number, amount: amt });
          }
        });
      } else if (gAnchor) {
        gPassItems = parsed.filter((x) => Number(x.amount) >= gCut).map((x) => ({ number: x.number, amount: x.amount }));
        gMainItems = parsed.filter((x) => Number(x.amount) < gCut).map((x) => ({ number: x.number, amount: x.amount }));
      } else {
        gMainItems = parsed.map((x) => ({ number: x.number, amount: x.amount }));
      }
      const gMed = Number(gSorted[Math.floor(gSorted.length / 2)]?.amount || 0);
      const gFavCut = Math.max(gMed * 2, 25);
      const gIsFav = parsed.length >= 2 && gMed > 0 && gMax >= gFavCut;
      const gFavItems = gIsFav
        ? parsed.filter((x) => Number(x.amount) >= gFavCut).map((x) => ({ number: x.number, amount: x.amount }))
        : [];
      const gIsRisk = gOverLimit || gAnchor || gIsBulk40;
      if (gIsRisk) {
        const gpTot = gPassItems.reduce((s, x) => s + (Number(x.amount) || 0), 0);
        const gMsg = gIsBulk40 ? `📦 40+ Jodi (${gUniqueCount})` : gOverLimit ? `Above ₹${aagePassLimit}` : `Anchor ${gPct}%`;
        setTimeout(() => showToast(`🛡️ GROUP AAGE PASS: ₹${gpTot} (${gMsg})`), 150);
      } else {
        const hasPPGroup = /(?:^|[^a-zA-Z])pp(?=$|[^a-zA-Z])/i.test(cleanSrc);
        setTimeout(
          () =>
            showToast(
              hasPPGroup
                ? '✅ Profit (PP) काम — Main जंत्री में जुड़ गया!'
                : '👥 Group का काम — Group / Main जंत्री में जुड़ गया!'
            ),
          150
        );
      }
      const newGroupBatches = committedBatchIds.map(({ cat, batchId }) => ({
        id: `cb-${batchId}`,
        batchId,
        customerId: '__GROUP__',
        customerName: 'Group',
        isGroup: true,
        dateKey,
        dateLabel,
        time: timeStr,
        category: cat,
        items: parsed.map((x) => ({ number: x.number, amount: x.amount })),
        passItems: gPassItems,
        mainItems: gMainItems,
        favItems: gFavItems,
        isBulk40: gIsBulk40,
        uniqueJodiCount: gUniqueCount,
        isRiskPass: gIsRisk,
        riskReason: gIsBulk40 ? `📦 40+ Jodi (${gUniqueCount})` : gOverLimit ? `Above ₹${aagePassLimit}` : gAnchor ? `Anchor (${gPct}% on 2 nums)` : '',
        total: singleCatTotal,
        rawText: cleanSrc,
        createdAt: now,
      }));
      setCustomerBatches((prev) => [...newGroupBatches, ...prev]);
      pushDeltaSync(allNewItems, newSources, [], newGroupBatches, linkedSlipsForSync);
    }

    if (catsToCommit.length > 1) {
      showToast(
        `${sourceLabel}${catsToCommit.join('+')}: ${parsed.length} Jodis each (₹${(singleCatTotal * catsToCommit.length).toLocaleString('en-IN')})`
      );
    } else if (parsed.length === 1) {
      showToast(
        `${sourceLabel}${catsToCommit[0]}: Number ${String(parsed[0].number).padStart(2, '0')} added ₹${parsed[0].amount}`
      );
    } else {
      showToast(
        `${sourceLabel}${catsToCommit[0]}: ${parsed.length} Jodis added (₹${singleCatTotal})`
      );
    }
    return true;
  };

  const recordFailedPatterns = (failedList, fallbackRaw) => {
    const now = Date.now();
    const timeStr = new Date(now).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const itemsToSave =
      failedList.length > 0
        ? failedList
        : fallbackRaw && fallbackRaw.trim()
        ? [{ rawLine: fallbackRaw.trim(), reason: 'Pattern not recognized (0 numbers added)' }]
        : [];
    if (itemsToSave.length === 0) return 0;

    const newRecords = itemsToSave.map((item) => ({
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      category: activeCategory,
      time: timeStr,
      parserVersion: PARSER_VERSION,
      status: 'pending',
      senderId: deviceId,
      rawLine: item.rawLine,
      reason: item.reason,
    }));

    setFailedPatterns((prev) => {
      const next = [...newRecords, ...prev];
      return next.slice(0, 150);
    });

    // Push failed patterns to shared 4-phone backup room (₹0, no account)
    const roomClean = (syncRoomId || DEFAULT_SYNC_ROOM).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (roomClean) {
      for (const rec of newRecords) {
        fetch(`https://ntfy.sh/sunny_jnt_failed_${roomClean}`, {
          method: 'POST',
          body: JSON.stringify({ type: 'SUNNY_FAILED_V1', ...rec }),
        }).catch(() => {});
      }
    }
    return itemsToSave.length;
  };

  const pullFailedBackup = async (showNotice = true) => {
    const roomClean = (syncRoomId || DEFAULT_SYNC_ROOM).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!roomClean) return;
    try {
      const res = await fetch(`https://ntfy.sh/sunny_jnt_failed_${roomClean}/json?poll=1&since=72h`);
      const text = await res.text();
      const remoteList = [];
      for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        try {
          const evt = JSON.parse(line);
          if (evt && evt.message) {
            const p = JSON.parse(evt.message);
            if (p && p.type === 'SUNNY_FAILED_V1' && p.rawLine) {
              remoteList.push(p);
            }
          }
        } catch {
          // ignore
        }
      }
      if (remoteList.length > 0) {
        setFailedPatterns((prev) => {
          const byId = new Map(prev.map((x) => [x.id, x]));
          for (const r of remoteList) {
            if (!byId.has(r.id)) byId.set(r.id, r);
          }
          return [...byId.values()].slice(0, 200);
        });
      }
      if (showNotice) {
        showToast(remoteList.length > 0 ? `🔄 ${remoteList.length} Failed Patterns synced from 4 phones` : 'No new Failed Patterns found');
      }
    } catch {
      if (showNotice) showToast('Check internet connection');
    }
  };

  const handleCopyFailedPatterns = async () => {
    if (failedPatterns.length === 0) {
      showToast('No Failed Patterns found');
      return;
    }
    const report = [
      '=== SUNNY TRACKER FAILED PATTERNS ===',
      ...failedPatterns.map(
        (f, i) =>
          `#${i + 1} [${f.category} | ${f.time}]\nPattern: ${f.rawLine}\nReason: ${f.reason}`
      ),
      '=====================================',
    ].join('\n---\n');
    try {
      await copyTextReliable(report);
      setCopiedKey('FAILED_ALL');
      setTimeout(() => setCopiedKey(null), 1800);
      showToast('Failed Patterns History copied — paste in chat');
    } catch {
      showToast('Could not copy');
    }
  };

  const openConfirmForText = (rawText, sourceLabel = '', fromBridge = false) => {
    if (!rawText || !rawText.trim()) {
      if (!fromBridge) showToast('Paste or type WhatsApp text first');
      return;
    }
    // Ignore pure word text (e.g. "Sunny") with no digits at all, standalone 10-digit phone numbers, or standalone #SFK 976 codes
    if (!/\d/.test(rawText) || /^\s*\+?\d{10,12}\s*$/.test(rawText) || /^\s*#[A-Z]{2,6}\s*\d+\s*$/i.test(rawText)) {
      if (!fromBridge) {
        showToast('Enter numbers with amount (e.g. 23 100 or 23=50)');
      }
      setInputText('');
      return;
    }
    const { results, normalResults, specialPreviews, failed, lineBreakdown } =
      analyzeWhatsAppText(rawText);
    setInputText('');
    if (results.length === 0) {
      const savedCount = recordFailedPatterns(failed, rawText);
      if (fromBridge || savedCount > 0) {
        // Allow re-copying the same message when user actively copies it again (MainActivity filters stale clipTime)

    setPendingConfirm({
          isError: true,
          results: [],
          normalResults: [],
          specialPreviews: [],
          failed,
          lineBreakdown,
          sourceLabel,
          rawText,
          fromBridge: Boolean(fromBridge),
        });
        return;
      }
      showToast('Enter valid format: e.g. 23 100 or 23=50');
      return;
    }
    const effectiveCat = activeCategory;
    const effectiveTargets = [activeCategory];

    const sortedResults = [...results].sort((a, b) => a.number - b.number);
    const sortedNormal = [...normalResults].sort((a, b) => a.number - b.number);
    const trimmedIncoming = rawText.trim();
    let duplicateMatch = null;
    if (trimmedIncoming) {
      const matchingBatchIds = new Set(
        Object.entries(batchSources)
          .filter(([, txt]) => (txt || '').trim() === trimmedIncoming)
          .map(([bid]) => bid)
      );
      if (matchingBatchIds.size > 0) {
        const prevItems = entries.filter((e) => matchingBatchIds.has(e.batchId));
        if (prevItems.length > 0) {
          const sameCatItems = prevItems.filter((e) => e.category === effectiveCat);
          if (sameCatItems.length > 0) {
            const refBid = sameCatItems[sameCatItems.length - 1].batchId;
            const refBatchItems = sameCatItems.filter((e) => e.batchId === refBid);
            duplicateMatch = {
              batchId: refBid,
              category: refBatchItems[0].category,
              time: refBatchItems[0].time || '',
              count: refBatchItems.length,
              total: refBatchItems.reduce((s, x) => s + Number(x.amount || 0), 0),
            };
          }
        }
      }
    }
    const detectedCust = extractCustomerFromText(rawText, customers);
    // Create History record immediately on copy/paste (marked Pending unless already in Jantri Box)
    const copyNow = Date.now();
    const recentExistingSlip = copiedSlips.find(
      (s) =>
        s &&
        !s.batchId &&
        s.category === effectiveCat &&
        (s.rawText || '').trim() === trimmedIncoming &&
        copyNow - (s.createdAt || 0) < 15000
    );
    const copySlipId = recentExistingSlip?.id || `cs-${copyNow}-${Math.random().toString(36).slice(2, 6)}`;
    if (!duplicateMatch && !recentExistingSlip) {
      const copyTimeStr = new Date(copyNow).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const copyTotal = sortedResults.reduce((s, x) => s + Number(x.amount || 0), 0);
      const copySlipObj = {
        id: copySlipId,
        batchId: null,
        category: effectiveCat,
        dateKey: getTodayDateKey(),
        time: copyTimeStr,
        rawText: trimmedIncoming,
        items: sortedResults.map((x) => ({ number: x.number, amount: x.amount })),
        totalAmount: copyTotal,
        customerId: detectedCust.matchedCustomer?.id || null,
        customerName: detectedCust.matchedCustomer?.name || detectedCust.detectedName || '',
        customerPhone: detectedCust.matchedCustomer?.phone || detectedCust.detectedPhone || '',
        createdAt: copyNow,
      };
      setCopiedSlips((prev) => {
        const isRecentDup = prev.some(
          (s) =>
            s.id === copySlipId ||
            (s.category === effectiveCat &&
              (s.rawText || '').trim() === trimmedIncoming &&
              copyNow - (s.createdAt || 0) < 15000)
        );
        if (isRecentDup) return prev;
        pushDeltaSync([], {}, [], [], [copySlipObj]);
        return [copySlipObj, ...prev].slice(0, 120);
      });
    }

    // Allow re-copying the same message when user actively copies it again (MainActivity filters stale clipTime)

    setPendingConfirm({
      isError: false,
      step: 1,
      viewTab: 'numbers',
      targetCategories: effectiveTargets,
      copySlipId,
      duplicateMatch,
      customerId: detectedCust.matchedCustomer?.id || null,
      customerName: detectedCust.matchedCustomer?.name || detectedCust.detectedName || '',
      customerPhone: detectedCust.matchedCustomer?.phone || detectedCust.detectedPhone || '',
      customerAutoDetected: Boolean(detectedCust.matchedCustomer || detectedCust.detectedName),
      results: sortedResults,
      normalResults: sortedNormal,
      specialPreviews,
      failed,
      lineBreakdown,
      sourceLabel,
      rawText,
      fromBridge,
    });
  };

  const openConfirmRef = useRef(null);
  openConfirmRef.current = openConfirmForText;
  const autoPasteRef = useRef(autoPasteEnabled);
  autoPasteRef.current = autoPasteEnabled;

  // Listen for clipboard text from native Android auto-clipboard check (when Auto ON)
  useEffect(() => {
    const handleIncomingText = (text) => {
      if (!autoPasteRef.current) return 'LOCKED';
      if (typeof text === 'string' && text.trim()) {
        openConfirmRef.current?.(text, 'Auto ✓ ', true);
        return 'OK';
      }
      return 'EMPTY';
    };
    const handleBridgeClip = (ev) => handleIncomingText(ev?.detail);
    window.addEventListener('sunny_clip_received', handleBridgeClip);
    window.receiveSunnyClip = handleIncomingText;

    const pullPendingFromNative = () => {
      try {
        if (!autoPasteRef.current) return;
        if (window.SunnyNativeBridge?.consumePendingClip) {
          const pending = window.SunnyNativeBridge.consumePendingClip();
          if (pending && pending.trim()) {
            handleIncomingText(pending);
            return;
          }
        }
        if (window.SunnyNativeBridge?.readClipboardIfNew) {
          window.SunnyNativeBridge.readClipboardIfNew();
        }
      } catch {
        // ignore
      }
    };
    pullPendingFromNative();
    window.addEventListener('focus', pullPendingFromNative);
    const onVis = () => {
      if (document.visibilityState === 'visible') pullPendingFromNative();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.removeEventListener('sunny_clip_received', handleBridgeClip);
      window.removeEventListener('focus', pullPendingFromNative);
      document.removeEventListener('visibilitychange', onVis);
      delete window.receiveSunnyClip;
    };
  }, []);

  // Auto-close FAILED bridge modal after 18 seconds and return to chat
  const [failCountdown, setFailCountdown] = useState(18);
  useEffect(() => {
    if (!pendingConfirm?.isError) return;
    setFailCountdown(18);
    const interval = setInterval(() => {
      setFailCountdown((c) => (c > 1 ? c - 1 : 0));
    }, 1000);
    const timer = setTimeout(() => {
      handleCancelPendingAdd();
    }, 18000);
    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [pendingConfirm]);

  const handleConfirmPendingAdd = () => {
    if (!pendingConfirm) return;
    const hasSpecials =
      Array.isArray(pendingConfirm.specialPreviews) &&
      pendingConfirm.specialPreviews.length > 0;
    if ((pendingConfirm.step || 1) === 1 && hasSpecials) {
      setPendingConfirm((prev) => (prev ? { ...prev, step: 2 } : null));
      return;
    }
    const {
      results,
      failed,
      sourceLabel,
      fromBridge,
      rawText,
      targetCategories,
      customerId,
      customerName,
      customerPhone,
      copySlipId,
      overrideMode,
    } = pendingConfirm;
    const isGroupOverride = overrideMode === 'group';
    commitParsedEntries(results, sourceLabel, rawText, targetCategories, {
      customerId: isGroupOverride ? null : customerId,
      customerName: isGroupOverride ? '' : customerName,
      customerPhone: isGroupOverride ? '' : customerPhone,
      copySlipId,
      overrideMode,
    });
    if (failed.length > 0) {
      const savedCount = recordFailedPatterns(failed, '');
      if (savedCount > 0) {
        showToast(`${sourceLabel}${results.length} Numbers added (${savedCount} failed lines saved)`);
      }
    }
    if (window.SunnyNativeBridge?.markClipHandled) {
      window.SunnyNativeBridge.markClipHandled(rawText || '');
    }
    if (fromBridge && window.SunnyNativeBridge?.returnToPreviousApp) {
      window.SunnyNativeBridge.returnToPreviousApp();
      setTimeout(() => setPendingConfirm(null), 120);
    } else {
      setPendingConfirm(null);
    }
  };

  const toggleCrossingJodaCut = (spIndex, cutMode) => {
    setPendingConfirm((prev) => {
      if (!prev || !Array.isArray(prev.specialPreviews)) return prev;
      const nextSpecials = prev.specialPreviews.map((sp, idx) => {
        if (idx !== spIndex || sp.kind !== 'crossing') return sp;
        const digits = sp.digits || [];
        const amt = sp.perAmt;
        const items = [];
        for (const d1 of digits) {
          for (const d2 of digits) {
            if (cutMode && d1 === d2) continue;
            items.push({ number: d1 === 0 && d2 === 0 ? 100 : d1 * 10 + d2, amount: amt });
          }
        }
        items.sort((a, b) => a.number - b.number);
        return {
          ...sp,
          isJodaCut: cutMode,
          count: items.length,
          total: items.reduce((s, x) => s + x.amount, 0),
          items,
        };
      });
      const allSpecialItems = nextSpecials.flatMap((sp) => sp.items || []);
      const nextResults = [...(prev.normalResults || []), ...allSpecialItems].sort(
        (a, b) => a.number - b.number
      );
      return {
        ...prev,
        specialPreviews: nextSpecials,
        results: nextResults,
      };
    });
  };

  const handleCancelPendingAdd = () => {
    const raw = (pendingConfirm?.rawText || '').trim();
    const cancelSlipId = pendingConfirm?.copySlipId;
    const removedIds = [];
    if (cancelSlipId) removedIds.push(cancelSlipId);
    setCopiedSlips((prev) =>
      prev.filter((s) => {
        if (!s) return false;
        const matchId = cancelSlipId && s.id === cancelSlipId;
        const matchUnlinkedRaw = !s.batchId && raw && (s.rawText || '').trim() === raw;
        if (matchId || matchUnlinkedRaw) {
          removedIds.push(s.id);
          return false;
        }
        return true;
      })
    );
    const uniqueRemoved = [...new Set(removedIds)];
    if (uniqueRemoved.length > 0) {
      for (const rid of uniqueRemoved) deletedIdsRef.current.add(rid);
      persistSyncMeta();
      pushDeltaSync([], {}, [], [], [], uniqueRemoved);
      setTimeout(() => pushSyncSnapshot(entriesRef.current), 150);
    }
    if (window.SunnyNativeBridge?.markClipHandled) {
      window.SunnyNativeBridge.markClipHandled(raw);
    }
    setPendingConfirm(null);
    setInputText('');
  };

  const handleMarkWrongAndSaveFailed = () => {
    if (!pendingConfirm) return;
    const { rawText, fromBridge } = pendingConfirm;
    recordFailedPatterns(
      [{ rawLine: rawText.trim(), reason: 'Marked as wrong parsing by user (saved to Failed)' }],
      rawText
    );
    setPendingConfirm(null);
    setInputText('');
    showToast('⚠️ Saved to Failed Patterns History');
    if (fromBridge && window.SunnyNativeBridge?.returnToPreviousApp) {
      setTimeout(() => window.SunnyNativeBridge.returnToPreviousApp(), 250);
    }
  };

  const processInputSubmission = (sourceLabel = '') => {
    openConfirmForText(inputText, sourceLabel);
  };

  const handleAddFromInput = (e) => {
    e?.preventDefault();
    processInputSubmission('');
  };

  // Paste button: if input box already has pasted text, commit it; otherwise paste clipboard into box first (no auto-add on Ctrl+V)
  const handlePasteAndAutoAdd = async () => {
    if (inputText.trim()) {
      processInputSubmission('Pasted ✓ ');
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        showToast('Clipboard is empty');
        return;
      }
      setInputText(text);
      showToast('Pasted into box — tap Paste or + to add');
    } catch {
      showToast('Paste (Ctrl+V) directly into the box, then tap Paste/+');
    }
  };

  const handleAddToSelectedBox = (e) => {
    e.preventDefault();
    const amt = parseFloat(quickBoxAmount);
    if (!amt || amt <= 0 || !selectedBox) return;

    const now = Date.now();
    setEntries((prev) => [
      ...prev,
      {
        id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
        category: activeCategory,
        number: selectedBox,
        amount: amt,
        createdAt: now,
      },
    ]);
    setQuickBoxAmount('');
    showToast(`${activeCategory}: Added ₹${amt} to Number ${selectedBox}`);
  };

  const pruneCustomerBatchesByIds = (idSet, batchIdSet = null) => {
    setCustomerBatches((prev) =>
      prev
        .map((b) => {
          if (!b) return null;
          if (batchIdSet && batchIdSet.has(b.batchId)) return null;
          const remaining = (b.items || []).filter((it) => !idSet.has(it.id));
          if (remaining.length === 0) return null;
          if (remaining.length === (b.items || []).length) return b;
          const newTotal = remaining.reduce((s, it) => s + (Number(it.amount) || 0), 0);
          return { ...b, items: remaining, totalAmount: newTotal };
        })
        .filter(Boolean)
    );
  };

  const handleDeleteEntry = (id) => {
    deletedIdsRef.current.add(id);
    persistSyncMeta();
    setEntries((prev) => prev.filter((item) => item.id !== id));
    pruneCustomerBatchesByIds(new Set([id]));
    showToast('Entry deleted');
  };

  const handleDeleteBatch = (batchItems) => {
    const idSet = new Set(batchItems.map((x) => x.id));
    for (const id of idSet) deletedIdsRef.current.add(id);
    persistSyncMeta();
    const total = batchItems.reduce((s, x) => s + Number(x.amount || 0), 0);
    setEntries((prev) => prev.filter((item) => !idSet.has(item.id)));
    pruneCustomerBatchesByIds(idSet);
    showToast(`Deleted ${batchItems.length} Jodis (₹${total.toLocaleString('en-IN')})`);
  };

  const handleDeleteHistoryTx = (tx) => {
    if (!tx) return;
    const isPending = tx.inBox === false;
    const cleanTxt = (tx.rawText || batchSources[tx.batchId] || '').trim();
    if (tx.copySlipId) deletedIdsRef.current.add(tx.copySlipId);
    if (tx.batchId) deletedIdsRef.current.add(tx.batchId);

    const idSet = new Set(
      (!isPending && Array.isArray(tx.items) ? tx.items.map((x) => x.id) : []).filter(Boolean)
    );
    for (const id of idSet) deletedIdsRef.current.add(id);
    if (idSet.size > 0) {
      setEntries((prev) => prev.filter((item) => !idSet.has(item.id)));
    }
    persistSyncMeta();

    setCopiedSlips((prev) =>
      prev.filter((s) => {
        if (!s) return false;
        if (tx.copySlipId && s.id === tx.copySlipId) return false;
        if (tx.batchId && (s.id === tx.batchId || s.batchId === tx.batchId)) return false;
        if (cleanTxt && s.category === tx.category && (s.rawText || '').trim() === cleanTxt) return false;
        return true;
      })
    );

    pruneCustomerBatchesByIds(idSet, tx.batchId ? new Set([tx.batchId]) : null);

    const total = Number(tx.totalAmount || 0);
    showToast(`Deleted ${tx.items?.length || 0} Jodis (₹${total.toLocaleString('en-IN')})`);
  };

  const handleUndoLast = () => {
    const idx = [...entries]
      .reverse()
      .findIndex((e) => e.category === activeCategory);
    if (idx === -1) {
      showToast(`No entries in ${activeCategory}`);
      return;
    }
    const targetIndex = entries.length - 1 - idx;
    const removed = entries[targetIndex];
    deletedIdsRef.current.add(removed.id);
    persistSyncMeta();
    setEntries((prev) => prev.filter((_, i) => i !== targetIndex));
    pruneCustomerBatchesByIds(new Set([removed.id]));
    showToast(`Undo: Numbers ${removed.number} (₹${removed.amount})`);
  };

  const handleClearCategory = () => {
    const hasAny = entries.some((e) => e.category === activeCategory);
    if (!hasAny) {
      showToast(`${activeCategory} is already empty`);
      return;
    }
    setShowClearConfirm(true);
  };

  const confirmClearCategory = () => {
    categoryClearAtRef.current[activeCategory] = Date.now();
    persistSyncMeta();
    const nextEntries = entriesRef.current.filter((e) => e.category !== activeCategory);
    entriesRef.current = nextEntries;
    setEntries(nextEntries);
    pushDeltaSync([], {}, [], [], [], [], { categoryClearAt: categoryClearAtRef.current });
    setTimeout(() => pushSyncSnapshot(nextEntries), 80);
    // Clear active result for this game so next day/round is ready for a fresh result
    // (Saved Final Hisaab in plHistory remains intact!)
    setGameResults((prev) => {
      if (!prev || !(activeCategory in prev)) return prev;
      const next = { ...prev };
      delete next[activeCategory];
      return next;
    });
    setEditingPlCats((prev) => {
      if (!prev || !(activeCategory in prev)) return prev;
      const next = { ...prev };
      delete next[activeCategory];
      return next;
    });
    setShowClearConfirm(false);
    setSelectedBox(null);
    showToast(`✓ ${activeCategory} cleared — ready for new result`);
  };

  // Load a ₹30,000 sample game into activeCategory (adds to or replaces after confirm)
  const handleLoad30kGame = () => {
    const sampleDistribution = [
      { number: 23, amount: 8500 },
      { number: 45, amount: 6200 },
      { number: 12, amount: 4800 },
      { number: 77, amount: 3500 },
      { number: 9, amount: 2600 },
      { number: 56, amount: 1900 },
      { number: 34, amount: 1200 },
      { number: 88, amount: 800 },
      { number: 5, amount: 350 },
      { number: 61, amount: 150 },
    ]; // Total = ₹30,000

    const hasExisting = entries.some((e) => e.category === activeCategory);
    if (
      hasExisting &&
      !window.confirm(
        `${activeCategory} already has data. Replace it with a ₹30,000 sample game?`
      )
    ) {
      return;
    }

    const now = Date.now();
    const demoItems = sampleDistribution.map((item, idx) => ({
      id: `demo-${now}-${idx}`,
      category: activeCategory,
      number: item.number,
      amount: item.amount,
      createdAt: now + idx,
    }));

    setEntries((prev) => [
      ...prev.filter((e) => e.category !== activeCategory),
      ...demoItems,
    ]);
    showToast(`₹30,000 sample game loaded into ${activeCategory}`);
  };

  const handleCopySummary = async () => {
    const filterTags = {
      all: '',
      group: ' (Group)',
      private: ' (Private)',
      cash: ' (Cash)',
      new: ' (New)',
      profit: ' (Profit)',
      loss: ' (Loss)',
      fav: ' (Fav)',
      bulk40: ' (40+ जोड़ी)',
    };
    const tag = filterTags[boxViewFilter] || '';
    const items = [];
    for (let i = 1; i <= 100; i++) {
      if (boxTotals[i] > 0) {
        items.push({ number: i, amount: boxTotals[i] });
      }
    }
    if (items.length === 0) {
      showToast('No numbers to copy');
      return;
    }
    const text = formatGameJodisCopy(activeCategory, items, tag);
    try {
      await copyTextReliable(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      showToast('Summary copied');
    } catch {
      showToast('Could not copy');
    }
  };

  const handleCopySingleJodi = async (num, amt) => {
    const text = `${String(num).padStart(2, '0')} = ${amt}`;
    try {
      await copyTextReliable(text);
      setCopiedKey(num);
      setTimeout(() => setCopiedKey(null), 1600);
      showToast(`Copied: ${text}`);
    } catch {
      showToast('Could not copy');
    }
  };

  const filteredRankedList = useMemo(() => {
    if (!motiMinAmount || motiMinAmount <= 0) return rankedList;
    return rankedList.filter((item) => item.amount >= motiMinAmount);
  }, [rankedList, motiMinAmount]);

  const handleCopyAllMotiJodi = async () => {
    if (filteredRankedList.length === 0) {
      showToast('No jodi to copy');
      return;
    }
    const text = formatGameJodisCopy(activeCategory, filteredRankedList);
    try {
      await copyTextReliable(text);
      setCopiedKey('ALL');
      setTimeout(() => setCopiedKey(null), 1800);
      showToast(`${filteredRankedList.length} Jodis copied`);
    } catch {
      showToast('Could not copy');
    }
  };

  // Render crisp 01-100 chart PNG on canvas with total & owner name in footer
  const buildChartImage = () => {
    const canvas = document.createElement('canvas');
    const W = 900;
    const H = 1120;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Background
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, W, H);

    // Top Header Banner
    ctx.fillStyle = '#131d33';
    ctx.fillRect(24, 20, W - 48, 86);
    ctx.strokeStyle = '#2c3c56';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 20, W - 48, 86);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`${activeCategory} — 01 to 100 Chart`, 44, 62);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px sans-serif';
    const nowStr = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    ctx.fillText(`Date: ${nowStr}`, 44, 90);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`${rankedList.length} / 100 Jodis Active`, W - 44, 68);
    ctx.textAlign = 'left';

    // 10x10 Grid (01 to 100)
    const startX = 24;
    const startY = 124;
    const gap = 6;
    const cols = 10;
    const boxW = (W - 48 - gap * (cols - 1)) / cols;
    const boxH = 82;

    for (let idx = 0; idx < 100; idx++) {
      const num = idx + 1;
      const amt = boxTotals[num] || 0;
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = startX + c * (boxW + gap);
      const y = startY + r * (boxH + gap);

      const tier = amt > 0 ? tierByAmount[amt] : null;
      let bg = '#151f32';
      let border = '#24324a';
      let numColor = '#64748b';
      let amtColor = '#475569';

      if (tier === 'top') {
        bg = '#000000';
        border = '#f59e0b';
        numColor = '#fbbf24';
        amtColor = '#fbbf24';
      } else if (tier === 'second') {
        bg = '#2c170b';
        border = '#f97316';
        numColor = '#fdba74';
        amtColor = '#fb923c';
      } else if (tier === 'third') {
        bg = '#0b2239';
        border = '#38bdf8';
        numColor = '#7dd3fc';
        amtColor = '#38bdf8';
      } else if (tier === 'lowest') {
        bg = '#2a0f1c';
        border = '#f43f5e';
        numColor = '#fda4af';
        amtColor = '#fb7185';
      } else if (amt > 0) {
        bg = '#1a2740';
        border = '#3b4f70';
        numColor = '#cbd5e1';
        amtColor = '#e2e8f0';
      }

      ctx.fillStyle = bg;
      ctx.fillRect(x, y, boxW, boxH);
      ctx.strokeStyle = border;
      ctx.lineWidth = tier === 'top' ? 2.5 : 1.5;
      ctx.strokeRect(x, y, boxW, boxH);

      // Number label
      ctx.fillStyle = numColor;
      ctx.font = 'bold 14px sans-serif';
      const label = tier === 'top' ? `★${String(num).padStart(2, '0')}` : String(num).padStart(2, '0');
      ctx.fillText(label, x + 7, y + 22);

      // Amount label
      ctx.fillStyle = amtColor;
      ctx.font = amt >= 1000 ? 'bold 16px sans-serif' : 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(amt > 0 ? `₹${amt}` : '—', x + boxW / 2, y + 60);
      ctx.textAlign = 'left';
    }

    // Stylish Bottom Footer (Total + Name)
    const footY = 1010;
    ctx.fillStyle = '#000000';
    ctx.fillRect(24, footY, W - 48, 86);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, footY, W - 48, 86);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`Name: ${(chartOwnerName || 'Sunny').trim()}`, 46, footY + 38);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px sans-serif';
    ctx.fillText(`Category: ${activeCategory} • 01 to 100 Chart`, 46, footY + 66);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(
      `Total: ₹${mainCategoryTotals[activeCategory].toLocaleString('en-IN')}`,
      W - 46,
      footY + 54
    );
    ctx.textAlign = 'left';

    return canvas.toDataURL('image/png');
  };

  useEffect(() => {
    if (toolsView === 'share_image') {
      setChartImageUrl(buildChartImage());
    }
  }, [toolsView, chartOwnerName, entries, activeCategory]);

  const handleDownloadChartImage = () => {
    const url = chartImageUrl || buildChartImage();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeCategory}-01-100-chart.png`;
    a.click();
    showToast(`${activeCategory} chart image downloaded`);
  };

  const handleShareChartImage = async () => {
    const url = chartImageUrl || buildChartImage();
    if (!url) return;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const file = new File([blob], `${activeCategory}-01-100-chart.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${activeCategory} 01-100 Chart`,
          text: `${activeCategory} Total: ₹${categoryTotals[activeCategory].toLocaleString('en-IN')} — ${chartOwnerName}`,
        });
        showToast('Chart image shared');
        return;
      }
    } catch {
      // Fallback to download below
    }
    handleDownloadChartImage();
  };

  return (
    <div className="desktop-shell">
      <div
        className="desktop-preview-banner"
        style={{
          fontSize: '12px',
          color: '#94a3b8',
          marginBottom: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <span>📱 Live Mobile Preview</span>
        <span>•</span>
        <span>Auto-Save Enabled</span>
      </div>

      <div
        className="phone-frame"
        style={{
          background: t.frameBg,
          border: `1px solid ${t.frameBorder}`,
          color: t.textPrimary,
        }}
      >
        {/* Header */}
        <header
          style={{
            padding: '10px 12px',
            background: t.headerBg,
            borderBottom: `1px solid ${t.cardBorder}`,
          }}
        >
          {/* Row 1: Title + Lock Badge + Connected + Menu */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '6px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flexWrap: 'wrap' }}>
              <h1
                style={{
                  fontSize: '15px',
                  fontWeight: 800,
                  color: t.textPrimary,
                  whiteSpace: 'nowrap',
                }}
              >
                Number Tracker
              </h1>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: isLocked ? t.lockBadgeBg : t.accentSoft,
                  border: `1px solid ${isLocked ? t.lockBadgeBorder : t.accent}`,
                  color: isLocked ? t.lockBadgeText : t.accentText,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  whiteSpace: 'nowrap',
                }}
              >
                {isLocked ? <Lock size={10} /> : <Unlock size={10} />}
                {isLocked ? `${activeCategory} Locked` : 'Unlocked'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexShrink: 0, alignItems: 'center' }}>
              <button
                onClick={() => setToolsView('cloud_sync')}
                title="4-Phone Live Sync Settings"
                style={{
                  background: syncEnabled
                    ? syncStatus === 'live'
                      ? '#00a884'
                      : 'rgba(245, 158, 11, 0.2)'
                    : t.inputBg,
                  color: syncEnabled
                    ? syncStatus === 'live'
                      ? '#ffffff'
                      : '#fbbf24'
                    : t.textSecondary,
                  border: `1px solid ${
                    syncEnabled ? (syncStatus === 'live' ? '#00a884' : '#f59e0b') : t.cardBorder
                  }`,
                  borderRadius: '999px',
                  padding: '4px 9px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '10px',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                }}
              >
                <Wifi size={12} color={syncEnabled && syncStatus === 'live' ? '#ffffff' : undefined} />
                {syncEnabled ? (syncStatus === 'live' ? `Connected: ${connectedCount}` : 'Sync...') : 'Sync'}
              </button>
              <button
                onClick={() => setToolsView('menu')}
                title="Open Settings & Tools"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: t.inputBg,
                  color: t.textPrimary,
                  border: `1px solid ${t.cardBorder}`,
                  borderRadius: '999px',
                  padding: '4px 10px',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Wrench size={12} color={t.accent} />
                Settings
              </button>
            </div>
          </div>

          {/* Row 2: Active Game Total + Live Plus/Minus Status */}
          {(() => {
            const rateMult = (Number(jodiRatePer10) || 0) / 10;
            const rawActiveRes = String(gameResults?.[activeCategory] ?? '').replace(/\D/g, '').slice(0, 2);
            const hasActiveRes = rawActiveRes.length === 2;
            const activeResNum = hasActiveRes ? normalizeJodiNumber(rawActiveRes) : '';
            const activeSale = Number(mainCategoryTotals?.[activeCategory]) || 0;
            const activeBet = hasActiveRes
              ? entries.reduce(
                  (sum, e) =>
                    e.category === activeCategory && e.number === activeResNum
                      ? sum + (Number(e.amount) || 0)
                      : sum,
                  0
                )
              : 0;
            const todayKey = getTodayDateKey();
            const activeCatClearedAt = categoryClearAtRef.current?.[activeCategory] || 0;
            const savedTodayCat = plHistory.find(
              (h) =>
                h.dateKey === todayKey &&
                h.category === activeCategory &&
                (h.savedAt || 0) >= activeCatClearedAt - 5000
            );
            const activeNet = hasActiveRes
              ? activeSale - Math.round(activeBet * rateMult)
              : savedTodayCat
                ? Number(savedTodayCat.net) || 0
                : null;

            const savedHistNet = plHistory.reduce((s, h) => s + (Number(h.net) || 0), 0);
            const todayUnsavedDelta = CATEGORIES.reduce((s, cat) => {
              const r = String(gameResults?.[cat] ?? '').replace(/\D/g, '').slice(0, 2);
              if (r.length !== 2) return s;
              const rn = normalizeJodiNumber(r);
              const sc = Number(mainCategoryTotals?.[cat]) || 0;
              const bc = entries.reduce(
                (sum, e) => (e.category === cat && e.number === rn ? sum + (Number(e.amount) || 0) : sum),
                0
              );
              const n = sc - Math.round(bc * rateMult);
              const catClearedAt = categoryClearAtRef.current?.[cat] || 0;
              const prev = plHistory.find(
                (h) => h.dateKey === todayKey && h.category === cat && (h.savedAt || 0) >= catClearedAt - 5000
              );
              return s + (prev ? n - (Number(prev.net) || 0) : n);
            }, 0);
            const liveNet = activeNet !== null ? activeNet : savedHistNet + todayUnsavedDelta;
            const isPlus = liveNet >= 0;

            return (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '9px',
                }}
              >
                <p style={{ fontSize: '12px', color: t.textSecondary, whiteSpace: 'nowrap' }}>
                  {activeCategory} Total:{' '}
                  <strong style={{ color: t.accent, fontSize: '13px' }}>
                    ₹{activeSale.toLocaleString('en-IN')}
                  </strong>
                </p>

                <button
                  onClick={() => setToolsView('profit_loss')}
                  title="View Profit / Loss Summary"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    background: isPlus
                      ? 'rgba(16, 185, 129, 0.16)'
                      : 'rgba(244, 63, 94, 0.18)',
                    color: isPlus ? '#34d399' : '#fb7185',
                    border: `1.5px solid ${isPlus ? 'rgba(16, 185, 129, 0.5)' : 'rgba(244, 63, 94, 0.55)'}`,
                    borderRadius: '999px',
                    padding: '4px 11px',
                    fontSize: '11px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span>{isPlus ? '📈' : '📉'}</span>
                  <span>
                    {activeNet !== null ? `${activeCategory}: ` : 'Overall: '}
                    {isPlus ? '+₹' : '-₹'}
                    {Math.abs(liveNet).toLocaleString('en-IN')} {isPlus ? 'Plus' : 'Minus'}
                  </span>
                </button>
              </div>
            );
          })()}

          {/* 6 Category Tabs with Lock/Unlock */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(6, 1fr)',
              gap: '5px',
            }}
          >
            {CATEGORIES.map((cat) => {
              const isActive = cat === activeCategory;
              return (
                <button
                  key={cat}
                  onClick={() => handleCategoryClick(cat)}
                  style={{
                    padding: '6px 2px',
                    borderRadius: '10px',
                    border: isActive
                      ? `1.5px solid ${t.tabActiveBorder}`
                      : `1px solid ${t.cardBorder}`,
                    background: isActive ? t.tabActiveBg : t.inputBg,
                    color: isActive ? '#ffffff' : t.textSecondary,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                    opacity: isLocked && !isActive ? 0.55 : 1,
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '2px',
                    }}
                  >
                    {cat}
                    {isActive && (isLocked ? <Lock size={10} /> : <Unlock size={10} />)}
                  </span>
                  <span
                    style={{
                      fontSize: '9px',
                      fontWeight: 600,
                      color: isActive ? '#e0f2fe' : t.textMuted,
                    }}
                  >
                    ₹{Number(mainCategoryTotals[cat] || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </span>
                </button>
              );
            })}
          </div>
          {dueCashAlertCat && (
            <div
              style={{
                marginTop: '6px',
                background: 'linear-gradient(135deg, #d97706, #b45309)',
                borderRadius: '10px',
                padding: '6px 10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '11px', fontWeight: 900, color: '#ffffff' }}>
                🚨 {dueCashAlertCat} Cash Punter Time! (₹{Math.round(groupVsPrivateTotals.perCat?.[dueCashAlertCat]?.cash || 0).toLocaleString('en-IN')})
              </span>
              <button
                type="button"
                onClick={async () => {
                  const txt = getCashCopyTextForCat(dueCashAlertCat);
                  if (!txt) {
                    showToast(`❌ ${dueCashAlertCat} में कोई Cash एंट्री नहीं है`);
                    return;
                  }
                  const ok = await copyTextReliable(txt);
                  if (ok) {
                    markCashAlertConfirmed(getTodayDateKey(), dueCashAlertCat);
                    showToast(`✅ ${dueCashAlertCat} Cash Punter कॉपी हो गया!`);
                  } else {
                    showToast('❌ Copy failed');
                  }
                }}
                style={{
                  background: '#ffffff',
                  border: 'none',
                  color: '#0f172a',
                  borderRadius: '7px',
                  padding: '4px 10px',
                  fontSize: '11px',
                  fontWeight: 900,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                📋 1-Tap Copy
              </button>
            </div>
          )}
        </header>

        {/* Quick Entry & WhatsApp Auto-Paste Bar */}
        <form
          onSubmit={handleAddFromInput}
          style={{
            padding: '10px 12px',
            background: t.frameBg,
            borderBottom: `1px solid ${t.cardBorder}`,
            display: 'flex',
            gap: '6px',
            alignItems: 'center',
          }}
        >
          <textarea
            rows={1}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleAddFromInput();
              }
            }}
            placeholder="Paste here..."
            style={{
              flex: 1,
              background: t.inputBg,
              border: `1px solid ${t.cardBorder}`,
              borderRadius: '10px',
              padding: '10px',
              color: t.textPrimary,
              fontSize: '12px',
              lineHeight: '1.3',
              resize: 'none',
              outline: 'none',
              overflow: 'hidden',
            }}
          />
          <button
            type="button"
            onClick={handlePasteAndAutoAdd}
            title="Paste from WhatsApp to Add"
            style={{
              background: '#0284c7',
              border: 'none',
              color: '#ffffff',
              borderRadius: '10px',
              padding: '9px 10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            <ClipboardPaste size={15} />
            Paste
          </button>
          <button
            type="submit"
            style={{
              background: t.accent,
              border: 'none',
              color: '#ffffff',
              fontWeight: 700,
              borderRadius: '10px',
              padding: '9px 11px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '3px',
              fontSize: '12px',
            }}
          >
            <Plus size={15} />
            Add
          </button>
        </form>

        {/* Box View Filter Strip (macOS Segmented Control) */}
        <div
          style={{
            padding: '6px 10px',
            background: t.headerBg,
            borderBottom: `1px solid ${t.cardBorder}`,
          }}
        >
          {failedPatterns.length >= 100 && (
            <div
              style={{
                marginBottom: '6px',
                background: 'rgba(244, 63, 94, 0.16)',
                border: '1.5px solid #f43f5e',
                borderRadius: '10px',
                padding: '7px 10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 900, color: '#fb7185' }}>
                ⚠️ {failedPatterns.length} Unparsed Patterns हो चुके हैं — अब अपडेट करा लें!
              </div>
              <div style={{ display: 'flex', gap: '5px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={handleCopyFailedPatterns}
                  style={{
                    background: '#f43f5e',
                    border: 'none',
                    color: '#ffffff',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '10px',
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  📋 Copy All
                </button>
                <button
                  type="button"
                  onClick={() => setToolsView('failed_patterns')}
                  style={{
                    background: t.inputBg,
                    border: `1px solid ${t.cardBorder}`,
                    color: t.textPrimary,
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '10px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  View
                </button>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '4px',
                background: themeMode === 'light' ? 'rgba(15, 23, 42, 0.06)' : 'rgba(2, 6, 23, 0.55)',
                border: `1px solid ${t.cardBorder}`,
                borderRadius: '11px',
                padding: '3px',
              }}
            >
              {[
                { id: 'all', label: '🌐 All', color: '#0ea5e9' },
                { id: 'group', label: '👥 Group', color: '#38bdf8' },
                { id: 'private', label: '👤 Private', color: '#a855f7' },
                { id: 'cash', label: '💵 Cash', color: '#d97706' },
              ].map((opt) => {
                const active = boxViewFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setBoxViewFilter(opt.id)}
                    style={{
                      background: active ? opt.color : 'transparent',
                      border: 'none',
                      color: active ? '#ffffff' : t.textSecondary,
                      borderRadius: '8px',
                      padding: '6px 4px',
                      fontSize: '11px',
                      fontWeight: active ? 800 : 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      boxShadow: active ? '0 2px 6px rgba(0,0,0,0.22)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, 1fr)',
                gap: '3px',
                background: themeMode === 'light' ? 'rgba(15, 23, 42, 0.04)' : 'rgba(2, 6, 23, 0.4)',
                border: `1px solid ${t.cardBorder}`,
                borderRadius: '10px',
                padding: '3px',
              }}
            >
              {[
                { id: 'fav', label: '⭐ Fav', color: '#c084fc' },
                { id: 'bulk40', label: '📦 40+', color: '#f97316' },
                { id: 'loss', label: 'Loss', color: '#f43f5e' },
                { id: 'new', label: 'New', color: '#8b5cf6' },
                { id: 'profit', label: 'Profit', color: '#10b981' },
              ].map((opt) => {
                const active = boxViewFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setBoxViewFilter(opt.id)}
                    style={{
                      background: active ? opt.color : 'transparent',
                      border: 'none',
                      color: active ? '#ffffff' : t.textSecondary,
                      borderRadius: '7px',
                      padding: '5px 4px',
                      fontSize: '10.5px',
                      fontWeight: active ? 800 : 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      boxShadow: active ? '0 2px 6px rgba(0,0,0,0.22)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
          {(groupVsPrivateTotals.activeGroup > 0 || groupVsPrivateTotals.activePrivate > 0 || groupVsPrivateTotals.activeCash > 0) && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                gap: '4px',
                marginTop: '4px',
              }}
            >
              {[
                { id: 'all', label: 'All', val: mainCategoryTotals[activeCategory] || 0, color: '#38bdf8' },
                { id: 'group', label: 'Group', val: groupVsPrivateTotals.activeGroup, color: '#0ea5e9' },
                { id: 'private', label: `Priv(${groupVsPrivateTotals.activePrivateCustomers.length})`, val: groupVsPrivateTotals.activePrivate, color: '#c084fc' },
                { id: 'cash', label: `💵Cash(${groupVsPrivateTotals.activeCashCustomers.length})`, val: groupVsPrivateTotals.activeCash, color: '#fbbf24' },
              ].map((pill) => {
                const isAct = boxViewFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setBoxViewFilter(pill.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      background: isAct ? 'rgba(245, 158, 11, 0.14)' : t.inputBg,
                      border: `1px solid ${isAct ? pill.color : t.cardBorder}`,
                      borderRadius: '8px',
                      padding: '4px 4px',
                      fontSize: '10px',
                      fontWeight: 700,
                      color: t.textPrimary,
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ color: t.textSecondary }}>{pill.label}</span>
                    <strong style={{ color: pill.color }}>₹{pill.val.toLocaleString('en-IN')}</strong>
                  </button>
                );
              })}
            </div>
          )}
          {(() => {
            const nowD = new Date(nowClockTick);
            const nowMin = nowD.getHours() * 60 + nowD.getMinutes();
            const todayK = getTodayDateKey();
            const dueCat = CATEGORIES.find((c) => {
              if (Number(gameResults?.[c] || 0) > 0) return false;
              const cVal = groupVsPrivateTotals.perCat?.[c]?.cash || 0;
              if (cVal <= 0) return false;
              if (cashAlertDismissed[`${todayK}_${c}`]) return false;
              const cut = cashCutoffTimes?.[c] || '';
              if (!/^\d{2}:\d{2}$/.test(cut)) return false;
              const [cH, cM] = cut.split(':').map(Number);
              const cutMin = cH * 60 + cM;
              if (c === 'DS' && cutMin < 360 && nowMin >= 720) return false;
              return nowMin >= cutMin;
            });
            if (!dueCat) return null;
            const dueAmt = Math.round(groupVsPrivateTotals.perCat[dueCat].cash);
            return (
              <div
                style={{
                  marginTop: '5px',
                  background: 'rgba(245, 158, 11, 0.18)',
                  border: '1.5px solid #f59e0b',
                  borderRadius: '10px',
                  padding: '7px 10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 900, color: '#fbbf24' }}>
                  ⏰ {dueCat} Cut-off ({cashCutoffTimes[dueCat]}) हो गया — ₹{dueAmt.toLocaleString('en-IN')} का Cash काम आगे भेजें!
                </div>
                <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory(dueCat);
                      setBoxViewFilter('cash');
                    }}
                    style={{
                      background: '#f59e0b',
                      border: 'none',
                      color: '#451a03',
                      borderRadius: '7px',
                      padding: '4px 8px',
                      fontSize: '10px',
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    देखें & भेजें
                  </button>
                  <button
                    type="button"
                    onClick={() => markCashAlertConfirmed(todayK, dueCat)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#fbbf24',
                      fontSize: '13px',
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Live Tier Summary Strip (Top -> 2nd -> 3rd -> Lowest) */}
        {rankedList.length > 0 && (
          <div
            style={{
              padding: '7px 10px',
              background: t.headerBg,
              borderBottom: `1px solid ${t.cardBorder}`,
              display: 'flex',
              gap: '6px',
              overflowX: 'auto',
              alignItems: 'center',
            }}
          >
            {(() => {
              const first = rankedList[0];
              const second = rankedList.find((x) => x.amount < first.amount);
              const third = second
                ? rankedList.find((x) => x.amount < second.amount)
                : null;
              const lowest =
                rankedList.length > 1 ? rankedList[rankedList.length - 1] : null;

              const chips = [
                {
                  label: '👑 Highest',
                  item: first,
                  bg: t.accentSoft,
                  border: t.accent,
                  color: t.accentText,
                },
                second && {
                  label: '2nd',
                  item: second,
                  bg: t.cardBg,
                  border: t.cardBorder,
                  color: t.textSecondary,
                },
                third && {
                  label: '3rd',
                  item: third,
                  bg: t.cardBg,
                  border: t.cardBorder,
                  color: t.textSecondary,
                },
                lowest &&
                  lowest.amount !== first.amount && {
                    label: 'Lowest',
                    item: lowest,
                    bg: t.cardBg,
                    border: t.cardBorder,
                    color: t.textMuted,
                  },
              ].filter(Boolean);

              return chips.map((chip) => (
                <button
                  key={chip.label}
                  onClick={() => setSelectedBox(chip.item.number)}
                  style={{
                    background: chip.bg,
                    border: `1px solid ${chip.border}`,
                    color: chip.color,
                    borderRadius: '999px',
                    padding: '4px 10px',
                    fontSize: '10px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span>{chip.label}:</span>
                  <span style={{ color: t.textPrimary, fontWeight: 700 }}>
                    {String(chip.item.number).padStart(2, '0')} (₹{chip.item.amount.toLocaleString('en-IN')})
                  </span>
                </button>
              ));
            })()}
          </div>
        )}

        {/* 2-Part Cut / Split Amount System (Entry-Level Upar vs Niche with independent Copy & Back) */}
        {(() => {
          const hasFilter = minAmountFilter > 0 && cutSplitData;
          const selectedNums = hasFilter ? cutSplitData.upperNums : [];
          const remainingNums = hasFilter ? cutSplitData.lowerNums : [];
          const selectedSum = hasFilter ? cutSplitData.upperSum : 0;
          const remainingSum = hasFilter ? cutSplitData.lowerSum : 0;
          const upperLabel = filterMode === 'exact' ? `=₹${minAmountFilter} Wale` : `₹${minAmountFilter}+ Upar`;
          const lowerLabel = filterMode === 'exact' ? `≠₹${minAmountFilter} (Baki)` : `<₹${minAmountFilter} Niche`;

          const copyListWithTotal = async (list, totalsArr, sum, title) => {
            if (list.length === 0) {
              showToast('No numbers to copy');
              return;
            }
            const text = formatGameJodisCopy(
              activeCategory,
              list.map((n) => ({ number: n, amount: totalsArr[n] }))
            );
            try {
              await copyTextReliable(text);
              showToast(`${title}: ${list.length}J (₹${sum.toLocaleString('en-IN')}) Copied ✓`);
            } catch {
              showToast('Copy failed');
            }
          };

          return (
            <div style={{ padding: '5px 10px 2px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="₹ Amount (50 / 100)"
                  value={customMinFilter}
                  onChange={(e) => {
                    const v = e.target.value;
                    setCustomMinFilter(v);
                    const n = parseFloat(v);
                    setMinAmountFilter(Number.isFinite(n) && n > 0 ? n : 0);
                    setSplitPart('selected');
                  }}
                  style={{
                    flex: 1,
                    minWidth: '110px',
                    maxWidth: '150px',
                    padding: '5px 10px',
                    borderRadius: '999px',
                    fontSize: '11px',
                    fontWeight: 700,
                    background: t.inputBg,
                    color: t.textPrimary,
                    border: `1px solid ${hasFilter ? t.accent : t.cardBorder}`,
                    outline: 'none',
                  }}
                />
                <button
                  type="button"
                  title="Switch Upar+ (>=) / Exact (=)"
                  onClick={() => setFilterMode((m) => (m === 'min' ? 'exact' : 'min'))}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '999px',
                    fontSize: '10px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    background: t.inputBg,
                    color: t.accentText,
                    border: `1px solid ${t.cardBorder}`,
                  }}
                >
                  {filterMode === 'min' ? 'Upar +' : 'Exact ='}
                </button>
                {hasFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setMinAmountFilter(0);
                      setCustomMinFilter('');
                      setSplitPart('selected');
                    }}
                    style={{
                      marginLeft: 'auto',
                      padding: '5px 11px',
                      borderRadius: '999px',
                      fontSize: '10px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      background: '#e11d48',
                      color: '#ffffff',
                      border: 'none',
                    }}
                  >
                    ← Back
                  </button>
                )}
              </div>

              {hasFilter && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '7px',
                  }}
                >
                  {/* Part 1: Upar / Selected */}
                  <div
                    onClick={() => setSplitPart('selected')}
                    style={{
                      padding: '7px 9px',
                      borderRadius: '11px',
                      border: `1.5px solid ${splitPart === 'selected' ? t.accent : t.cardBorder}`,
                      background: splitPart === 'selected' ? t.accentSoft : t.cardBg,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 800, color: splitPart === 'selected' ? t.accentText : t.textMuted }}>
                        {upperLabel}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          copyListWithTotal(selectedNums, cutSplitData.upperBoxTotals, selectedSum, upperLabel);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          padding: '2px 7px',
                          borderRadius: '999px',
                          border: `1px solid ${t.accent}`,
                          background: t.inputBg,
                          color: t.accentText,
                          fontSize: '9px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        <Copy size={10} /> Copy
                      </button>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: t.textPrimary }}>
                      {selectedNums.length}J • ₹{selectedSum.toLocaleString('en-IN')}
                    </div>
                  </div>

                  {/* Part 2: Niche / Remaining */}
                  <div
                    onClick={() => setSplitPart('remaining')}
                    style={{
                      padding: '7px 9px',
                      borderRadius: '11px',
                      border: `1.5px solid ${splitPart === 'remaining' ? '#38bdf8' : t.cardBorder}`,
                      background: splitPart === 'remaining' ? 'rgba(56, 189, 248, 0.14)' : t.cardBg,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 800, color: splitPart === 'remaining' ? '#38bdf8' : t.textMuted }}>
                        {lowerLabel}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          copyListWithTotal(remainingNums, cutSplitData.lowerBoxTotals, remainingSum, lowerLabel);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          padding: '2px 7px',
                          borderRadius: '999px',
                          border: '1px solid #38bdf8',
                          background: t.inputBg,
                          color: '#38bdf8',
                          fontSize: '9px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        <Copy size={10} /> Copy
                      </button>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: t.textPrimary }}>
                      {remainingNums.length}J • ₹{remainingSum.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* 1 to 100 Number Grid (or 2-Section Cut Table Boxes when Amount Filter is active) */}
        <main
          className="grid-scroll"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '10px',
            display: minAmountFilter > 0 ? 'flex' : 'grid',
            flexDirection: minAmountFilter > 0 ? 'column' : undefined,
            gap: minAmountFilter > 0 ? '12px' : columns === 5 ? '6px' : '4px',
            gridTemplateColumns: minAmountFilter > 0 ? undefined : `repeat(${columns}, 1fr)`,
            alignContent: 'start',
          }}
        >
          {(() => {
            const renderNumberBox = (num, customTotals = boxTotals) => {
              const amt = customTotals[num];
              const hasAmt = amt > 0;
              const quickCutVal = parseFloat(quickCutLimit);
              const isQuickCutHit =
                quickCutOpen &&
                Number.isFinite(quickCutVal) &&
                quickCutVal > 0 &&
                customTotals === boxTotals &&
                amt >= quickCutVal;
              const tier = hasAmt && customTotals === boxTotals ? tierByAmount[amt] : null;
              const isHighest = tier === 'top';

              let boxBg = t.cardBg;
              let boxBorder = `1px solid ${t.cardBorder}`;
              let numColor = t.textSecondary;
              let amtColor = t.textMuted;

              if (isQuickCutHit) {
                boxBg = '#090d16';
                boxBorder = '2px solid #0284c7';
                numColor = '#ffffff';
                amtColor = '#38bdf8';
              } else if (isHighest) {
                boxBg = t.accentSoft;
                boxBorder = `1.5px solid ${t.accent}`;
                numColor = t.accentText;
                amtColor = t.textPrimary;
              } else if (hasAmt) {
                boxBg = t.accentSoft;
                boxBorder = `1px solid ${t.accent}`;
                numColor = t.accentText;
                amtColor = t.textPrimary;
              }

              return (
                <button
                  key={num}
                  onClick={() => setSelectedBox(num)}
                  style={{
                    background: boxBg,
                    border: boxBorder,
                    boxShadow: isHighest
                      ? '0 0 12px rgba(245, 158, 11, 0.45)'
                      : 'none',
                    borderRadius: '10px',
                    padding: columns === 5 ? '8px 4px' : '6px 2px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    minHeight: columns === 5 ? '54px' : '42px',
                    position: 'relative',
                  }}
                >
                  <span
                    style={{
                      fontSize: columns === 5 ? '13px' : '10px',
                      fontWeight: isHighest ? 900 : 700,
                      color: numColor,
                    }}
                  >
                    {isHighest ? `👑${String(num).padStart(2, '0')}` : String(num).padStart(2, '0')}
                  </span>
                  <span
                    style={{
                      fontSize: columns === 5 ? '11px' : '9px',
                      fontWeight: hasAmt ? 700 : 400,
                      color: amtColor,
                      marginTop: '2px',
                      wordBreak: 'break-all',
                    }}
                  >
                    {hasAmt ? `₹${amt.toLocaleString('en-IN')}` : '—'}
                  </span>
                </button>
              );
            };

            if (minAmountFilter <= 0 || !cutSplitData) {
              return Array.from({ length: 100 }, (_, i) => i + 1).map((n) => renderNumberBox(n, boxTotals));
            }

            const { upperBoxTotals, lowerBoxTotals, upperNums, lowerNums, upperSum, lowerSum } = cutSplitData;

            const copySection = async (list, totalsArr, sum, title) => {
              if (list.length === 0) {
                showToast('No numbers to copy');
                return;
              }
              const text = formatGameJodisCopy(
                activeCategory,
                list.map((n) => ({ number: n, amount: totalsArr[n] }))
              );
              try {
                await copyTextReliable(text);
                showToast(`${title}: ${list.length}J (₹${sum.toLocaleString('en-IN')}) Copied ✓`);
              } catch {
                showToast('Copy failed');
              }
            };

            const sections = [
              {
                key: 'upper',
                title: filterMode === 'exact' ? `🎯 =₹${minAmountFilter} Wale` : `🎯 ₹${minAmountFilter}+ Upar`,
                nums: upperNums,
                totalsArr: upperBoxTotals,
                sum: upperSum,
                accent: t.accent,
                accentText: t.accentText,
                emptyMsg: `No entries in ${activeCategory} for ${filterMode === 'exact' ? `₹${minAmountFilter}` : `₹${minAmountFilter}+`}.`,
              },
              {
                key: 'lower',
                title: filterMode === 'exact' ? `📦 ≠₹${minAmountFilter} (Baki)` : `📦 <₹${minAmountFilter} Niche (Baki)`,
                nums: lowerNums,
                totalsArr: lowerBoxTotals,
                sum: lowerSum,
                accent: '#38bdf8',
                accentText: '#38bdf8',
                emptyMsg: `No other entries in ${activeCategory}.`,
              },
            ];

            const orderedSections =
              splitPart === 'remaining' ? [sections[1], sections[0]] : sections;

            return orderedSections.map((sec) => (
              <div
                key={sec.key}
                style={{
                  background: t.inputBg,
                  border: `1.5px solid ${sec.accent}`,
                  borderRadius: '14px',
                  padding: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: sec.accentText }}>
                      {sec.title}
                    </span>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24' }}>
                      {sec.nums.length}J • ₹{sec.sum.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copySection(sec.nums, sec.totalsArr, sec.sum, sec.title)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '4px 9px',
                      borderRadius: '999px',
                      border: `1px solid ${sec.accent}`,
                      background: t.cardBg,
                      color: sec.accentText,
                      fontSize: '10px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    <Copy size={11} /> Copy
                  </button>
                </div>
                {sec.nums.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '12px 6px', fontSize: '11px', color: t.textMuted }}>
                    {sec.emptyMsg}
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${columns}, 1fr)`,
                      gap: columns === 5 ? '6px' : '4px',
                    }}
                  >
                    {sec.nums.map((n) => renderNumberBox(n, sec.totalsArr))}
                  </div>
                )}
              </div>
            ));
          })()}
        </main>

        {/* Professional Bottom Total & Action Bar */}
        <footer
          style={{
            padding: '10px 12px 12px',
            background: t.headerBg,
            borderTop: `1.5px solid ${t.cardBorder}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            boxShadow: '0 -6px 20px rgba(0, 0, 0, 0.18)',
          }}
        >
          {/* Stylish Total Card */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background:
                themeMode === 'dark'
                  ? 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)'
                  : 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
              border: `1px solid ${t.cardBorder}`,
              borderRadius: '12px',
              padding: '8px 12px',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  color: t.textSecondary,
                  letterSpacing: '0.4px',
                  textTransform: 'uppercase',
                }}
              >
                {activeCategory} Total
                {boxViewFilter !== 'all' && (
                  <span style={{ color: '#a78bfa', marginLeft: '4px' }}>
                    (
                    {boxViewFilter === 'group'
                      ? 'Group'
                      : boxViewFilter === 'private'
                        ? '👤 Private Khata'
                        : boxViewFilter === 'cash'
                          ? '💵 Cash Punter'
                          : boxViewFilter === 'new'
                          ? 'New'
                          : boxViewFilter === 'profit'
                            ? 'Profit'
                            : boxViewFilter === 'fav'
                              ? '⭐ Fav'
                              : boxViewFilter === 'bulk40'
                                ? '📦 40+ जोड़ी'
                                : 'Loss'}
                    )
                  </span>
                )}
              </div>
              <div
                style={{
                  fontSize: '20px',
                  fontWeight: 900,
                  color: '#38bdf8',
                  lineHeight: 1.15,
                }}
              >
                ₹{displayedCategoryTotal.toLocaleString('en-IN')}
              </div>
              {boxViewFilter === 'bulk40' && (() => {
                const todayK = getTodayDateKey();
                const b40Rows = [];
                const seen = new Set();
                (customerBatches || []).forEach((b) => {
                  if (b.dateKey !== todayK || b.category !== activeCategory) return;
                  const jCnt = b.uniqueJodiCount || new Set((b.items || []).map((x) => Number(x.number))).size;
                  if (jCnt > 40 || b.isBulk40) {
                    const key = `${b.customerId || b.customerName}_${jCnt}`;
                    if (!seen.has(key)) {
                      seen.add(key);
                      b40Rows.push(`${b.customerName || 'Group'}: ${jCnt} नंबर`);
                    }
                  }
                });
                if (b40Rows.length === 0) return null;
                return (
                  <div style={{ fontSize: '10px', fontWeight: 800, color: '#fb923c', marginTop: '2px' }}>
                    📦 {b40Rows.join(' • ')}
                  </div>
                );
              })()}
            </div>

            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  color: t.textSecondary,
                }}
              >
                {activeCategory} Jodis
              </div>
              <div
                style={{
                  fontSize: '15px',
                  fontWeight: 800,
                  color: t.accent,
                  lineHeight: 1.2,
                }}
              >
                {rankedList.length} / 100
              </div>
            </div>
          </div>

          {boxViewFilter === 'cash' && (() => {
            const cashSale = groupVsPrivateTotals.activeCash;
            const uRate = Number(cashUpperRate) || 90;
            const myRate = (Number(jodiRatePer10) || 950) / 10;
            const commPct = Number(cashCommPct) || 0;
            const hissaPct = Number(cashHissaPct) || 0;
            const commEarn = Math.round((cashSale * commPct) / 100);
            const resNum = gameResults?.[activeCategory] || 0;
            const hitAmt = resNum > 0 ? boxTotals[resNum] || 0 : 0;
            const upperPayout = Math.round(hitAmt * uRate);
            const custPayout = Math.round(hitAmt * myRate);
            const rateDiff = upperPayout - custPayout;
            const rawGameProfit = cashSale - upperPayout;
            const hissaAmt = Math.round((rawGameProfit * hissaPct) / 100);
            const netCashProfit = commEarn + hissaAmt + rateDiff;
            return (
              <div
                style={{
                  background: t.inputBg,
                  border: '1px solid rgba(245, 158, 11, 0.45)',
                  borderRadius: '12px',
                  padding: '9px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '7px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 900, color: '#fbbf24' }}>
                    💵 Cash Box • Cut-off: {formatTime12h(cashCutoffTimes[activeCategory] || '')}
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 900, color: netCashProfit >= 0 ? '#34d399' : '#fb7185' }}>
                    नेट: {netCashProfit >= 0 ? `+₹${netCashProfit.toLocaleString('en-IN')}` : `-₹${Math.abs(netCashProfit).toLocaleString('en-IN')}`}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setCashHubPage('home');
                      setToolsView('cash_hub');
                    }}
                    style={{
                      flex: 1,
                      background: 'rgba(245, 158, 11, 0.16)',
                      border: '1px solid #f59e0b',
                      color: '#fbbf24',
                      borderRadius: '8px',
                      padding: '7px 8px',
                      fontSize: '11px',
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    ⚙️ Cash Punter (Timing / रेट / हिसाब)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCashHubPage('send_ahead');
                      setToolsView('cash_hub');
                    }}
                    style={{
                      background: '#f59e0b',
                      border: 'none',
                      color: '#451a03',
                      borderRadius: '8px',
                      padding: '7px 12px',
                      fontSize: '11px',
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    📤 आगे भेजें
                  </button>
                </div>

                {groupVsPrivateTotals.activeCashCustomers.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '5px', maxHeight: '100px', overflowY: 'auto' }}>
                    {groupVsPrivateTotals.activeCashCustomers.map((cc) => (
                      <button
                        key={`cs-${cc.id}`}
                        type="button"
                        onClick={() => {
                          setSelectedCustomerId(cc.id);
                          setToolsView('customer_khata');
                        }}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: t.cardBg,
                          border: `1px solid ${t.cardBorder}`,
                          borderRadius: '8px',
                          padding: '5px 8px',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <span style={{ fontSize: '11px', fontWeight: 800, color: t.textPrimary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {cc.name}
                        </span>
                        <span style={{ fontSize: '11.5px', fontWeight: 900, color: '#fbbf24' }}>
                          ₹{cc.total.toLocaleString('en-IN')}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {boxViewFilter === 'private' && groupVsPrivateTotals.activePrivateCustomers.length > 0 && (
            <div
              style={{
                background: t.inputBg,
                border: '1px solid rgba(168, 85, 247, 0.4)',
                borderRadius: '12px',
                padding: '9px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '11.5px', fontWeight: 800, color: '#d8b4fe' }}>
                  👤 Private Khata Breakdown ({groupVsPrivateTotals.activePrivateCustomers.length} Customers)
                </span>
                <span style={{ fontSize: '11px', fontWeight: 900, color: '#c084fc' }}>
                  ₹{groupVsPrivateTotals.activePrivate.toLocaleString('en-IN')}
                </span>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '5px',
                  maxHeight: '150px',
                  overflowY: 'auto',
                }}
              >
                {groupVsPrivateTotals.activePrivateCustomers.map((pc) => (
                  <button
                    key={`pv-${pc.id}`}
                    type="button"
                    onClick={() => {
                      setSelectedCustomerId(pc.id);
                      setToolsView('customer_khata');
                    }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '6px',
                      background: t.cardBg,
                      border: `1px solid ${t.cardBorder}`,
                      borderRadius: '8px',
                      padding: '6px 8px',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 800,
                          color: t.textPrimary,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {pc.name}
                      </div>
                      <div style={{ fontSize: '9.5px', color: t.textSecondary }}>
                        {pc.count} entries
                      </div>
                    </div>
                    <span style={{ fontSize: '12px', fontWeight: 900, color: '#c084fc', flexShrink: 0 }}>
                      ₹{pc.total.toLocaleString('en-IN')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {displayedCategoryTotal === 0 && (() => {
            const todayK = getTodayDateKey();
            const todayPl = (plHistory || []).find((h) => h.dateKey === todayK && h.category === activeCategory);
            if (!todayPl) return null;
            const rk = String(todayPl.resultNum).padStart(2, '0');
            return (
              <button
                type="button"
                onClick={() => {
                  setExpandedPlId(todayPl.id);
                  setPlBoxFilter('all');
                  setPlTab('final');
                  setPlGameFilter('ALL');
                  setToolsView('profit_loss');
                }}
                style={{
                  width: '100%',
                  background: 'rgba(245, 158, 11, 0.14)',
                  border: '1px solid rgba(245, 158, 11, 0.45)',
                  color: '#fbbf24',
                  borderRadius: '10px',
                  padding: '8px 10px',
                  fontSize: '11.5px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  textAlign: 'center',
                }}
              >
                📊 {activeCategory} [{rk}] रिजल्ट खुल चुका (₹{Math.round(todayPl.betOnResult || 0).toLocaleString('en-IN')} लगा) — पूरा बॉक्स व ⭐ Fav हिस्ट्री देखें →
              </button>
            );
          })()}

          {/* Quick Cut Box (Main Screen — Black Highlight + Direct Copy) */}
          {quickCutOpen && (() => {
            const qVal = parseFloat(quickCutLimit);
            const hasQ = Number.isFinite(qVal) && qVal > 0;
            const hitItems = hasQ
              ? rankedList.filter((it) => it.amount >= qVal)
              : [];
            const excessItems = hasQ
              ? rankedList
                  .filter((it) => it.amount > qVal)
                  .map((it) => ({ number: it.number, amount: Math.round((it.amount - qVal) * 100) / 100 }))
              : [];
            const fullSum = Math.round(hitItems.reduce((s, it) => s + it.amount, 0) * 100) / 100;
            const excessSum = Math.round(excessItems.reduce((s, it) => s + it.amount, 0) * 100) / 100;

            return (
              <div
                style={{
                  background: themeMode === 'light' ? '#eff6ff' : 'rgba(15, 23, 42, 0.92)',
                  border: '1.5px solid #2563eb',
                  borderRadius: '12px',
                  padding: '8px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '7px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 900, color: themeMode === 'light' ? '#1e3a8a' : '#60a5fa', whiteSpace: 'nowrap' }}>
                    ✂️ Cut Limit ₹:
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    autoFocus
                    placeholder="जैसे 200"
                    value={quickCutLimit}
                    onChange={(e) => setQuickCutLimit(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: '70px',
                      background: t.inputBg,
                      border: '1.5px solid #2563eb',
                      color: t.textPrimary,
                      borderRadius: '8px',
                      padding: '5px 8px',
                      fontSize: '12.5px',
                      fontWeight: 900,
                      outline: 'none',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setQuickCutOpen(false);
                      setQuickCutLimit('');
                    }}
                    style={{
                      background: 'rgba(225, 29, 72, 0.16)',
                      border: '1px solid rgba(244, 63, 94, 0.45)',
                      color: '#fb7185',
                      borderRadius: '8px',
                      padding: '5px 8px',
                      fontSize: '11px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ✕
                  </button>
                </div>

                {/* Quick Limit Chips */}
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  {[100, 150, 200, 250, 300, 500].map((v) => (
                    <button
                      key={`qc-${v}`}
                      type="button"
                      onClick={() => setQuickCutLimit(String(v))}
                      style={{
                        flex: '1 1 auto',
                        background: Number(quickCutLimit) === v ? '#090d16' : t.cardBg,
                        border: `1px solid ${Number(quickCutLimit) === v ? '#38bdf8' : t.cardBorder}`,
                        color: Number(quickCutLimit) === v ? '#ffffff' : t.textPrimary,
                        borderRadius: '7px',
                        padding: '4px 6px',
                        fontSize: '10.5px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      ₹{v}+
                    </button>
                  ))}
                </div>

                {hasQ && (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      disabled={excessItems.length === 0}
                      onClick={async () => {
                        const txt = formatGameJodisCopy(activeCategory, excessItems);
                        try {
                          await copyTextReliable(txt);
                          showToast(`✂️ Excess Cut (${excessItems.length}J • ₹${excessSum.toLocaleString('en-IN')}) Copied ✓`);
                        } catch {
                          showToast('Copy failed');
                        }
                      }}
                      style={{
                        flex: 1.2,
                        background: excessItems.length > 0 ? '#059669' : t.inputBg,
                        border: 'none',
                        color: excessItems.length > 0 ? '#ffffff' : t.textMuted,
                        borderRadius: '8px',
                        padding: '7px 8px',
                        fontSize: '11px',
                        fontWeight: 900,
                        cursor: excessItems.length > 0 ? 'pointer' : 'not-allowed',
                      }}
                    >
                      ✂️ Excess Cut ({excessItems.length}J • ₹{excessSum.toLocaleString('en-IN')})
                    </button>
                    <button
                      type="button"
                      disabled={hitItems.length === 0}
                      onClick={async () => {
                        const txt = formatGameJodisCopy(activeCategory, hitItems);
                        try {
                          await copyTextReliable(txt);
                          showToast(`📋 Full ₹${qVal}+ (${hitItems.length}J • ₹${fullSum.toLocaleString('en-IN')}) Copied ✓`);
                        } catch {
                          showToast('Copy failed');
                        }
                      }}
                      style={{
                        flex: 1,
                        background: hitItems.length > 0 ? '#1d4ed8' : t.inputBg,
                        border: 'none',
                        color: hitItems.length > 0 ? '#ffffff' : t.textMuted,
                        borderRadius: '8px',
                        padding: '7px 8px',
                        fontSize: '11px',
                        fontWeight: 900,
                        cursor: hitItems.length > 0 ? 'pointer' : 'not-allowed',
                      }}
                    >
                      📋 Full ({hitItems.length}J • ₹{fullSum.toLocaleString('en-IN')})
                    </button>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Action Buttons: Undo, Copy, Cut, Clear {activeCategory} */}
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              onClick={handleUndoLast}
              title="Undo Last Entry"
              style={{
                flex: 1,
                background: t.inputBg,
                border: `1px solid ${t.cardBorder}`,
                color: t.textPrimary,
                borderRadius: '10px',
                padding: '8px 8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                fontSize: '11.5px',
                fontWeight: 600,
              }}
            >
              <Undo2 size={14} />
              Undo
            </button>
            <button
              onClick={handleCopySummary}
              title="Copy Summary"
              style={{
                flex: 1,
                background: t.inputBg,
                border: `1px solid ${t.cardBorder}`,
                color: t.textPrimary,
                borderRadius: '10px',
                padding: '8px 8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                fontSize: '11.5px',
                fontWeight: 600,
              }}
            >
              {copied ? <Check size={14} color={t.accent} /> : <Copy size={14} />}
              Copy
            </button>
            <button
              type="button"
              onClick={() => setQuickCutOpen((v) => !v)}
              title="Quick Cut & Black Highlight"
              style={{
                flex: 1,
                background: quickCutOpen ? '#090d16' : 'rgba(37, 99, 235, 0.14)',
                border: `1.5px solid ${quickCutOpen ? '#38bdf8' : 'rgba(59, 130, 246, 0.45)'}`,
                color: quickCutOpen ? '#ffffff' : (themeMode === 'light' ? '#1d4ed8' : '#60a5fa'),
                borderRadius: '10px',
                padding: '8px 8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                fontSize: '11.5px',
                fontWeight: 800,
              }}
            >
              ✂️ Cut
            </button>
            <button
              onClick={handleClearCategory}
              title={`Clear all data in ${activeCategory}`}
              style={{
                flex: 1.2,
                background: 'rgba(239, 68, 68, 0.16)',
                border: '1px solid rgba(239, 68, 68, 0.5)',
                color: '#ef4444',
                borderRadius: '10px',
                padding: '8px 10px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                fontSize: '12px',
                fontWeight: 700,
              }}
            >
              <Trash2 size={14} />
              Clear {activeCategory}
            </button>
          </div>
        </footer>

        {/* Clear Category Confirmation Modal */}
        {showClearConfirm && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(2, 6, 23, 0.76)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              zIndex: 50,
            }}
            onClick={() => setShowClearConfirm(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                background: t.headerBg,
                border: '1px solid rgba(239, 68, 68, 0.45)',
                borderRadius: '18px',
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                boxShadow: '0 20px 40px rgba(0,0,0,0.45)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Trash2 size={20} color="#ef4444" />
                <h3 style={{ fontSize: '16px', fontWeight: 800, color: t.textPrimary }}>
                  Clear {activeCategory} Data?
                </h3>
              </div>
              <p style={{ fontSize: '13px', color: t.textSecondary, lineHeight: 1.45 }}>
                All data in {activeCategory} (
                <strong style={{ color: t.textPrimary }}>
                  ₹{mainCategoryTotals[activeCategory].toLocaleString('en-IN')} • {rankedList.length} Jodis
                </strong>
                ) will be permanently deleted. Other categories will remain safe.
              </p>
              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                <button
                  onClick={() => setShowClearConfirm(false)}
                  style={{
                    flex: 1,
                    background: t.inputBg,
                    border: `1px solid ${t.cardBorder}`,
                    color: t.textPrimary,
                    borderRadius: '10px',
                    padding: '10px',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  No (Cancel)
                </button>
                <button
                  onClick={confirmClearCategory}
                  style={{
                    flex: 1.2,
                    background: '#dc2626',
                    border: 'none',
                    color: '#ffffff',
                    borderRadius: '10px',
                    padding: '10px',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Yes, Clear {activeCategory}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div
            style={{
              position: 'absolute',
              bottom: '72px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#0f172a',
              color: '#ffffff',
              border: '1px solid #38bdf8',
              padding: '7px 14px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 600,
              boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
              whiteSpace: 'nowrap',
              zIndex: 100,
              maxWidth: '92%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {toast}
          </div>
        )}

        {/* Category Tools & Moti Jodi Modal */}
        {toolsView && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(2, 6, 23, 0.72)',
              display: 'flex',
              alignItems: 'flex-end',
              zIndex: 45,
            }}
            onClick={() => setToolsView(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                height: '100%',
                maxHeight: '100%',
                background: toolsView === 'menu' ? '#f0f2f5' : t.headerBg,
                borderRadius: 0,
                padding:
                  toolsView === 'menu'
                    ? '0 0 max(env(safe-area-inset-bottom, 0px), 16px) 0'
                    : 'calc(env(safe-area-inset-top, 0px) + 14px) 14px calc(max(env(safe-area-inset-bottom, 0px), 14px) + 6px) 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: toolsView === 'menu' ? '0' : '10px',
                overflowY: 'auto',
              }}
            >
              {toolsView === 'menu' ? (
                <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: '20px', background: '#f8fafc' }}>
                  {/* Executive Royal Blue Header */}
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 60%, #0369a1 100%)',
                      padding: 'calc(env(safe-area-inset-top, 0px) + 14px) 16px 14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      position: 'sticky',
                      top: 0,
                      zIndex: 2,
                      boxShadow: '0 4px 14px rgba(30, 58, 138, 0.22)',
                    }}
                  >
                    <div>
                      <h2 style={{ fontSize: '18px', fontWeight: 900, color: '#ffffff', letterSpacing: '-0.2px', margin: 0 }}>
                        Sunny Control Center
                      </h2>
                      <p style={{ fontSize: '11.5px', color: '#bae6fd', marginTop: '2px', fontWeight: 600 }}>
                        {activeCategory} Active • Tools &amp; Settings
                      </p>
                    </div>
                    <button
                      onClick={() => setToolsView(null)}
                      style={{
                        background: 'rgba(255, 255, 255, 0.18)',
                        border: '1px solid rgba(255, 255, 255, 0.28)',
                        color: '#ffffff',
                        borderRadius: '999px',
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {(() => {
                    const renderMenuRow = ({ icon: IconComp, grad, title, sub, badge, badgeBg, badgeColor, onClick, isLast }) => (
                      <button
                        key={title}
                        onClick={onClick}
                        style={{
                          width: '100%',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: '#ffffff',
                          border: 'none',
                          borderBottom: isLast ? 'none' : '1px solid #f1f5f9',
                          padding: '12px 14px',
                          cursor: 'pointer',
                          textAlign: 'left',
                          gap: '10px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '11px',
                              background: grad,
                              color: '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              boxShadow: '0 3px 8px rgba(15, 23, 42, 0.14)',
                            }}
                          >
                            <IconComp size={18} strokeWidth={2.2} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#0f172a' }}>
                              {title}
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b', marginTop: '1px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {sub}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                          {badge !== undefined && badge !== null && (
                            <span
                              style={{
                                background: badgeBg || '#eff6ff',
                                color: badgeColor || '#1d4ed8',
                                fontWeight: 800,
                                fontSize: '11.5px',
                                padding: '3px 9px',
                                borderRadius: '999px',
                              }}
                            >
                              {badge}
                            </span>
                          )}
                          <ChevronRight size={18} color="#94a3b8" />
                        </div>
                      </button>
                    );

                    const cardBoxStyle = {
                      background: '#ffffff',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)',
                    };

                    const secLabelStyle = {
                      fontSize: '10.5px',
                      fontWeight: 900,
                      color: '#64748b',
                      letterSpacing: '0.7px',
                      padding: '0 4px',
                      marginBottom: '-6px',
                    };

                    return (
                      <div style={{ padding: '12px 12px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {/* Group 1: Top Daily Operations (Result Declare -> Filter Big -> History -> Khata -> Cash Punter -> Aage Pass -> Rate) */}
                        <div style={secLabelStyle}>DAILY OPERATIONS</div>
                        <div style={cardBoxStyle}>
                          {renderMenuRow({
                            icon: Trophy,
                            grad: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
                            title: 'Result Declare',
                            sub: 'Today / Yesterday (Kal) • DB, SG, FD, GB, GL, DS',
                            onClick: () => setToolsView('result_declare'),
                          })}
                          {renderMenuRow({
                            icon: TrendingUp,
                            grad: 'linear-gradient(135deg, #059669, #10b981)',
                            title: 'Profit / Loss (Hisab)',
                            sub: 'Game-wise Passing • Total Sale • Net Plus / Minus',
                            onClick: () => setToolsView('profit_loss'),
                          })}
                          {renderMenuRow({
                            icon: Flame,
                            grad: 'linear-gradient(135deg, #ea580c, #f97316)',
                            title: 'Filter Big Numbers (Cut)',
                            sub: 'Filter & copy numbers above or below a limit',
                            badge: rankedList.length,
                            badgeBg: '#fff7ed',
                            badgeColor: '#c2410c',
                            onClick: () => setToolsView('moti_jodi'),
                          })}
                          {renderMenuRow({
                            icon: History,
                            grad: 'linear-gradient(135deg, #0284c7, #0ea5e9)',
                            title: 'Entry History',
                            sub: 'View, copy, or delete entries per customer',
                            badge: historyTransactions.length,
                            badgeBg: '#eff6ff',
                            badgeColor: '#1d4ed8',
                            onClick: () => setToolsView('entry_history'),
                          })}
                          {renderMenuRow({
                            icon: LayoutGrid,
                            grad: 'linear-gradient(135deg, #0369a1, #2563eb)',
                            title: 'Game History (Declared)',
                            sub: 'Date & Game-wise 01–100 Jantri • All / Group / Fav / Cash',
                            badge: gameHistory.length,
                            badgeBg: '#e0f2fe',
                            badgeColor: '#0369a1',
                            onClick: () => {
                              setGhDateKey(getTodayDateKey());
                              setGhCat(activeCategory);
                              setGhFilter('all');
                              setGhSelectedBox(null);
                              setToolsView('game_history');
                            },
                          })}
                          {renderMenuRow({
                            icon: Users,
                            grad: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                            title: 'Customer Khata',
                            sub: 'Daily / New / Profit / Loss / Group • Backup',
                            badge: customers.length,
                            badgeBg: '#eef2ff',
                            badgeColor: '#4338ca',
                            onClick: () => {
                              setSelectedCustomerId(null);
                              setToolsView('customer_khata');
                            },
                          })}
                          {renderMenuRow({
                            icon: Wallet,
                            grad: 'linear-gradient(135deg, #059669, #10b981)',
                            title: 'Cash Punter Hub',
                            sub: 'Timing सेट • रेट/हिस्सा • पूरा हिसाब • आगे भेजें',
                            onClick: () => {
                              setCashHubPage('home');
                              setToolsView('cash_hub');
                            },
                          })}
                          {renderMenuRow({
                            icon: Shield,
                            grad: 'linear-gradient(135deg, #0d9488, #14b8a6)',
                            title: 'Aage Pass List (Risk Shield)',
                            sub: 'Loss / Gap / New Customers • 1-Click Copy & Forward',
                            onClick: () => setToolsView('aage_pass'),
                          })}
                          {renderMenuRow({
                            icon: BadgeIndianRupee,
                            grad: 'linear-gradient(135deg, #0891b2, #06b6d4)',
                            title: 'Rate Setting',
                            sub: `Global Rate ₹${jodiRatePer10}/10 • Customer Rates`,
                            onClick: () => setToolsView('rate_setting'),
                            isLast: true,
                          })}
                        </div>

                        {/* Group 2: Occasional & Game Totals (Absent Users + All 6 Games Total) */}
                        <div style={secLabelStyle}>OCCASIONAL &amp; TOTALS</div>
                        <div style={cardBoxStyle}>
                          {renderMenuRow({
                            icon: UserX,
                            grad: 'linear-gradient(135deg, #e11d48, #f43f5e)',
                            title: 'Absent Users',
                            sub: 'Game-wise Absent Customers • Inactive Days',
                            onClick: () => {
                              setDailyReportDateKey('');
                              setDailyReportSubTab('absent');
                              setToolsView('daily_report');
                            },
                          })}
                          {renderMenuRow({
                            icon: Layers,
                            grad: 'linear-gradient(135deg, #334155, #475569)',
                            title: 'All 6 Games Total',
                            sub: 'View totals for DB, SG, FD, GB, GL, DS',
                            badge: `₹${mainGrandTotal.toLocaleString('en-IN')}`,
                            badgeBg: '#f1f5f9',
                            badgeColor: '#0f172a',
                            onClick: () => setToolsView('all_sales'),
                            isLast: true,
                          })}
                        </div>

                        {/* Group 3: Sync, Share & Cloud Backup (Cloud Backup at the bottom!) */}
                        <div style={secLabelStyle}>SYNC, SHARE &amp; CLOUD BACKUP</div>
                        <div style={cardBoxStyle}>
                          {renderMenuRow({
                            icon: Wifi,
                            grad: 'linear-gradient(135deg, #10b981, #059669)',
                            title: '4-Phone Live Sync',
                            sub: 'Add on one phone, syncs instantly to all',
                            badge: syncEnabled ? 'ON' : 'OFF',
                            badgeBg: syncEnabled ? '#dcfce7' : '#f1f5f9',
                            badgeColor: syncEnabled ? '#15803d' : '#475569',
                            onClick: () => setToolsView('cloud_sync'),
                          })}
                          {renderMenuRow({
                            icon: ImageIcon,
                            grad: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                            title: 'Create 01–100 Chart Image',
                            sub: 'Download clean chart image for WhatsApp',
                            onClick: () => setToolsView('share_image'),
                          })}
                          {renderMenuRow({
                            icon: Cloud,
                            grad: 'linear-gradient(135deg, #4338ca, #6366f1)',
                            title: 'Cloud Auto-Backup (5:30 AM)',
                            sub: driveStatus.connected
                              ? `Google Drive: ${driveStatus.account}`
                              : oneDriveStatus.connected
                                ? `OneDrive: ${oneDriveStatus.account}`
                                : 'Connect Google Drive or OneDrive',
                            onClick: () => setToolsView('cloud_backup'),
                            isLast: true,
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  <div style={{ padding: '12px 12px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>

                    {/* Group 3: Display & Quick Switches */}
                    <div
                      style={{
                        background: '#ffffff',
                        borderRadius: '14px',
                        padding: '10px',
                        border: '1px solid #e5e7eb',
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr 1fr',
                        gap: '8px',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setThemeMode((m) => (m === 'dark' ? 'light' : 'dark'))}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px',
                          background: '#f9fafb',
                          border: '1px solid #e5e7eb',
                          color: '#000000',
                          borderRadius: '10px',
                          padding: '10px 6px',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {themeMode === 'dark' ? <Sun size={16} color="#ea580c" /> : <Moon size={16} color="#2563eb" />}
                        {themeMode === 'dark' ? 'Light Mode' : 'Dark Mode'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setColumns((c) => (c === 5 ? 10 : 5))}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px',
                          background: '#f9fafb',
                          border: '1px solid #e5e7eb',
                          color: '#000000',
                          borderRadius: '10px',
                          padding: '10px 6px',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <LayoutGrid size={16} color="#0284c7" />
                        {columns} Cols
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !autoPasteEnabled;
                          setAutoPasteEnabled(next);
                          showToast(next ? 'Auto-Copy ON' : 'Auto-Copy OFF');
                        }}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px',
                          background: autoPasteEnabled ? '#ecfdf5' : '#f9fafb',
                          border: `1px solid ${autoPasteEnabled ? '#10b981' : '#e5e7eb'}`,
                          color: '#000000',
                          borderRadius: '10px',
                          padding: '10px 6px',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {autoPasteEnabled ? <Unlock size={16} color="#16a34a" /> : <Lock size={16} color="#6b7280" />}
                        {autoPasteEnabled ? 'Auto-Paste ON' : 'Auto-Paste OFF'}
                      </button>
                    </div>

                    {/* Group 4: Failed Patterns + Demos */}
                    <div
                      style={{
                        background: '#ffffff',
                        borderRadius: '14px',
                        overflow: 'hidden',
                        border: '1px solid #e5e7eb',
                      }}
                    >
                      <button
                        onClick={() => setToolsView('failed_patterns')}
                        style={{
                          width: '100%',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: '#ffffff',
                          border: 'none',
                          borderBottom: '1px solid #f1f5f9',
                          padding: '13px 14px',
                          cursor: 'pointer',
                          textAlign: 'left',
                          gap: '10px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '9px',
                              background: '#dc2626',
                              color: '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <AlertTriangle size={18} />
                          </div>
                          <div>
                            <div style={{ fontSize: '15px', fontWeight: 700, color: '#000000' }}>
                              Unparsed / Failed Patterns
                            </div>
                            <div style={{ fontSize: '12px', color: '#4b5563', marginTop: '1px' }}>
                              Failed patterns appear here — copy & share to fix
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span
                            style={{
                              background: failedPatterns.length > 0 ? '#fee2e2' : '#f3f4f6',
                              color: failedPatterns.length > 0 ? '#dc2626' : '#4b5563',
                              fontWeight: 800,
                              fontSize: '12px',
                              padding: '2px 8px',
                              borderRadius: '999px',
                            }}
                          >
                            {failedPatterns.length}
                          </span>
                          <span style={{ fontSize: '18px', color: '#9ca3af', fontWeight: 600 }}>›</span>
                        </div>
                      </button>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', background: '#ffffff' }}>
                        <button
                          onClick={() => {
                            setToolsView(null);
                            const demoMsg =
                              '[25/11, 8:45 pm] Customer: 12.27.34.. into 20\n43=50\nTotal 110';
                            if (typeof window.receiveSunnyClip === 'function') {
                              window.receiveSunnyClip(demoMsg);
                            } else {
                              openConfirmForText(demoMsg, 'Keyboard ✓ ');
                            }
                          }}
                          style={{
                            background: '#ffffff',
                            border: 'none',
                            borderRight: '1px solid #f1f5f9',
                            padding: '12px 8px',
                            fontSize: '12px',
                            fontWeight: 700,
                            color: '#000000',
                            cursor: 'pointer',
                          }}
                        >
                          📱 Auto-Paste Demo
                        </button>
                        <button
                          onClick={() => {
                            handleLoad30kGame();
                            setToolsView('moti_jodi');
                          }}
                          style={{
                            background: '#ffffff',
                            border: 'none',
                            padding: '12px 8px',
                            fontSize: '12px',
                            fontWeight: 700,
                            color: '#000000',
                            cursor: 'pointer',
                          }}
                        >
                          🎯 ₹30k Sample Game
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : toolsView === 'cash_hub' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => (cashHubPage === 'home' ? setToolsView('menu') : setCashHubPage('home'))}
                        style={{
                          background: t.inputBg,
                          border: `1px solid ${t.cardBorder}`,
                          color: t.textPrimary,
                          borderRadius: '8px',
                          padding: '6px 10px',
                          fontSize: '11.5px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ← वापस
                      </button>
                      <div>
                        <h3 style={{ fontSize: '15px', fontWeight: 900, color: '#fbbf24' }}>
                          {cashHubPage === 'timing'
                            ? '⏰ Cash Punter Timing सेट'
                            : cashHubPage === 'rates'
                              ? '💹 Cash रेट / कमीशन / हिस्सा'
                              : cashHubPage === 'send_ahead'
                                ? '📤 Cash काम आगे भेजें'
                                : '💵 Cash Punter Hub'}
                        </h3>
                        <p style={{ fontSize: '10.5px', color: t.textSecondary }}>
                          {cashHubPage === 'home'
                            ? 'हर सेक्शन का अलग पेज • साफ़ और आसान कंट्रोल'
                            : `${CATEGORY_NAMES[activeCategory] || activeCategory} (${activeCategory}) Active`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setToolsView(null)}
                      style={{
                        background: t.inputBg,
                        border: 'none',
                        color: t.textPrimary,
                        borderRadius: '8px',
                        padding: '6px 8px',
                        cursor: 'pointer',
                      }}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {cashHubPage === 'home' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setCashHubPage('timing')}
                        style={{
                          width: '100%',
                          background: t.cardBg,
                          border: '1.5px solid rgba(245, 158, 11, 0.5)',
                          borderRadius: '14px',
                          padding: '15px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '14px', fontWeight: 900, color: '#fbbf24' }}>⏰ टाइमिंग सेट (DB, SG, FD, GB, GL, DS)</div>
                          <div style={{ fontSize: '11px', color: t.textSecondary, marginTop: '3px' }}>
                            हर गेम का कट-ऑफ टाइम सेट करें • अलर्ट व टाइम-ओवर पॉपअप यहीं से कंट्रोल होगा
                          </div>
                        </div>
                        <span style={{ fontSize: '18px', color: '#fbbf24', fontWeight: 900 }}>›</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCashHubPage('rates')}
                        style={{
                          width: '100%',
                          background: t.cardBg,
                          border: `1.5px solid ${t.cardBorder}`,
                          borderRadius: '14px',
                          padding: '15px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '14px', fontWeight: 900, color: t.textPrimary }}>💹 रेट / कमीशन / हिस्सा सेट</div>
                          <div style={{ fontSize: '11px', color: t.textSecondary, marginTop: '3px' }}>
                            आगे रेट: {cashUpperRate}x • कमीशन: {cashCommPct}% • हिस्सा: {cashHissaPct}%
                          </div>
                        </div>
                        <span style={{ fontSize: '18px', color: t.textSecondary, fontWeight: 900 }}>›</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPlTab('cash');
                          setToolsView('profit_loss');
                        }}
                        style={{
                          width: '100%',
                          background: t.cardBg,
                          border: '1.5px solid rgba(16, 185, 129, 0.45)',
                          borderRadius: '14px',
                          padding: '15px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '14px', fontWeight: 900, color: '#34d399' }}>📊 पूरा हिसाब (Cash Punter P&L)</div>
                          <div style={{ fontSize: '11px', color: t.textSecondary, marginTop: '3px' }}>
                            आज का कुल Cash काम: ₹{Math.round(groupVsPrivateTotals.allCash || 0).toLocaleString('en-IN')} • नेट प्रॉफिट/लॉस देखें
                          </div>
                        </div>
                        <span style={{ fontSize: '18px', color: '#34d399', fontWeight: 900 }}>›</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCashHubPage('send_ahead')}
                        style={{
                          width: '100%',
                          background: 'linear-gradient(135deg, rgba(245,158,11,0.22), rgba(217,119,6,0.12))',
                          border: '1.5px solid #f59e0b',
                          borderRadius: '14px',
                          padding: '15px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '14px', fontWeight: 900, color: '#fde68a' }}>📤 आगे भेजें (Copy & Send Ahead)</div>
                          <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '3px' }}>
                            {activeCategory} Cash काम (₹{Math.round(groupVsPrivateTotals.activeCash || 0).toLocaleString('en-IN')}) कॉपी करके आगे भेजें
                          </div>
                        </div>
                        <span style={{ fontSize: '18px', color: '#fbbf24', fontWeight: 900 }}>›</span>
                      </button>
                    </div>
                  )}

                  {cashHubPage === 'timing' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div
                        style={{
                          background: t.cardBg,
                          border: '1px solid rgba(245, 158, 11, 0.4)',
                          borderRadius: '14px',
                          padding: '12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                        }}
                      >
                        <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#fbbf24' }}>
                          हर गेम का समय सेट करें — इसी समय पर आपको "काम आगे भेजो" का अलर्ट आएगा और उसके बाद कस्टमर की एंट्री लॉक हो जाएगी।
                        </div>
                        {CATEGORIES.map((c) => (
                          <div
                            key={`hub-cut-${c}`}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              background: t.inputBg,
                              border: `1px solid ${t.cardBorder}`,
                              borderRadius: '10px',
                              padding: '10px 12px',
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '13px', fontWeight: 900, color: t.textPrimary }}>
                                {CATEGORY_NAMES[c]} ({c})
                              </div>
                              <div style={{ fontSize: '10.5px', color: '#fbbf24', fontWeight: 700 }}>
                                Cut-off: {formatTime12h(cashCutoffTimes[c] || '')}
                              </div>
                            </div>
                            <input
                              type="time"
                              value={cashCutoffTimes[c] || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                const nowTs = Date.now();
                                cashCutoffUpdatedAtRef.current = nowTs;
                                setCashCutoffTimes((prev) => {
                                  const next = { ...prev, [c]: val };
                                  try {
                                    localStorage.setItem('sunny_cash_cutoff_times_v2', JSON.stringify(next));
                                    localStorage.setItem('sunny_cash_cutoff_ts_v1', String(nowTs));
                                  } catch {}
                                  pushDeltaSync([], {}, [], [], [], [], {
                                    cashCutoffTimes: next,
                                    cashCutoffUpdatedAt: nowTs,
                                  });
                                  setTimeout(() => pushSyncSnapshot(entriesRef.current), 100);
                                  return next;
                                });
                              }}
                              style={{
                                background: t.cardBg,
                                border: '1.5px solid #f59e0b',
                                borderRadius: '8px',
                                padding: '6px 10px',
                                fontSize: '13px',
                                fontWeight: 900,
                                color: t.textPrimary,
                              }}
                            />
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setPreviewCashCutoffPopup(true)}
                        style={{
                          width: '100%',
                          background: '#be123c',
                          border: 'none',
                          color: '#ffffff',
                          borderRadius: '12px',
                          padding: '12px',
                          fontSize: '12.5px',
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        👁️ कस्टमर टाइम-ओवर पॉपअप डेमो देखें
                      </button>
                    </div>
                  )}

                  {cashHubPage === 'rates' && (
                    <div
                      style={{
                        background: t.cardBg,
                        border: `1px solid ${t.cardBorder}`,
                        borderRadius: '14px',
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '11.5px', fontWeight: 800, color: t.textSecondary, marginBottom: '4px' }}>
                          आगे का रेट (Upper Rate — जैसे 90 या 95)
                        </div>
                        <input
                          type="number"
                          value={cashUpperRate}
                          onChange={(e) => {
                            setCashUpperRate(e.target.value);
                            localStorage.setItem('sunny_cash_upper_rate_v1', e.target.value);
                          }}
                          style={{
                            width: '100%',
                            background: t.inputBg,
                            border: `1px solid ${t.cardBorder}`,
                            borderRadius: '10px',
                            padding: '10px 12px',
                            fontSize: '14px',
                            fontWeight: 900,
                            color: t.textPrimary,
                          }}
                        />
                      </div>
                      <div>
                        <div style={{ fontSize: '11.5px', fontWeight: 800, color: t.textSecondary, marginBottom: '4px' }}>
                          कमीशन (%)
                        </div>
                        <input
                          type="number"
                          value={cashCommPct}
                          onChange={(e) => {
                            setCashCommPct(e.target.value);
                            localStorage.setItem('sunny_cash_comm_pct_v1', e.target.value);
                          }}
                          style={{
                            width: '100%',
                            background: t.inputBg,
                            border: `1px solid ${t.cardBorder}`,
                            borderRadius: '10px',
                            padding: '10px 12px',
                            fontSize: '14px',
                            fontWeight: 900,
                            color: t.textPrimary,
                          }}
                        />
                      </div>
                      <div>
                        <div style={{ fontSize: '11.5px', fontWeight: 800, color: t.textSecondary, marginBottom: '4px' }}>
                          हिस्सा (%)
                        </div>
                        <input
                          type="number"
                          value={cashHissaPct}
                          onChange={(e) => {
                            setCashHissaPct(e.target.value);
                            localStorage.setItem('sunny_cash_hissa_pct_v1', e.target.value);
                          }}
                          style={{
                            width: '100%',
                            background: t.inputBg,
                            border: `1px solid ${t.cardBorder}`,
                            borderRadius: '10px',
                            padding: '10px 12px',
                            fontSize: '14px',
                            fontWeight: 900,
                            color: t.textPrimary,
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          showToast('✅ Cash रेट व हिस्सा सेव हो गया!');
                          setCashHubPage('home');
                        }}
                        style={{
                          width: '100%',
                          background: '#16a34a',
                          border: 'none',
                          color: '#ffffff',
                          borderRadius: '10px',
                          padding: '12px',
                          fontSize: '13px',
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        ✅ सेव करें
                      </button>
                    </div>
                  )}

                  {cashHubPage === 'send_ahead' && (() => {
                    const cat = activeCategory;
                    const cashAmt = Math.round(groupVsPrivateTotals.perCat?.[cat]?.cash || 0);
                    return (
                      <div
                        style={{
                          background: t.cardBg,
                          border: '1.5px solid #f59e0b',
                          borderRadius: '14px',
                          padding: '14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                        }}
                      >
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {CATEGORIES.map((c) => (
                            <button
                              key={`send-cat-${c}`}
                              type="button"
                              onClick={() => setActiveCategory(c)}
                              style={{
                                flex: 1,
                                minWidth: '46px',
                                background: activeCategory === c ? '#f59e0b' : t.inputBg,
                                color: activeCategory === c ? '#451a03' : t.textPrimary,
                                border: `1px solid ${activeCategory === c ? '#f59e0b' : t.cardBorder}`,
                                borderRadius: '8px',
                                padding: '7px 4px',
                                fontSize: '11px',
                                fontWeight: 900,
                                cursor: 'pointer',
                              }}
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                        <div style={{ textAlign: 'center', padding: '10px', background: t.inputBg, borderRadius: '10px' }}>
                          <div style={{ fontSize: '11.5px', color: t.textSecondary, fontWeight: 800 }}>
                            {CATEGORY_NAMES[cat]} ({cat}) • Cut-off: {formatTime12h(cashCutoffTimes[cat] || '')}
                          </div>
                          <div style={{ fontSize: '26px', fontWeight: 900, color: '#fbbf24', marginTop: '4px' }}>
                            ₹{cashAmt.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            setBoxViewFilter('cash');
                            const txt = getCashCopyTextForCat(cat);
                            if (!txt) {
                              showToast(`${cat} में कोई Cash नंबर नहीं है`);
                              return;
                            }
                            const ok = await copyTextReliable(txt);
                            if (ok) {
                              setCopied(true);
                              setTimeout(() => setCopied(false), 1800);
                              showToast(`✅ ${cat} Cash काम कॉपी हो गया!`);
                            } else {
                              showToast('Could not copy');
                            }
                          }}
                          style={{
                            width: '100%',
                            background: '#f59e0b',
                            border: 'none',
                            color: '#451a03',
                            borderRadius: '11px',
                            padding: '13px',
                            fontSize: '13.5px',
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          📋 {cat} Cash काम Copy करें & आगे भेजें
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            markCashAlertConfirmed(getTodayDateKey(), cat);
                            showToast(`✅ ${cat} का काम आगे भेजने के लिए Confirm हो गया!`);
                          }}
                          style={{
                            width: '100%',
                            background: '#16a34a',
                            border: 'none',
                            color: '#ffffff',
                            borderRadius: '11px',
                            padding: '12px',
                            fontSize: '12.5px',
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          ✅ काम आगे भेज दिया (Alert बंद करें)
                        </button>
                      </div>
                    );
                  })()}
                </div>
              ) : toolsView === 'all_sales' ? (
                <>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        onClick={() => setToolsView('menu')}
                        title="Back to Settings"
                        style={{
                          background: t.inputBg,
                          border: `1px solid ${t.cardBorder}`,
                          color: t.textPrimary,
                          borderRadius: '8px',
                          padding: '5px 7px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <ArrowLeft size={15} />
                      </button>
                      <div>
                        <h2 style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary }}>
                          📊 All Games Total Sale
                        </h2>
                        <p style={{ fontSize: '11px', color: t.textSecondary }}>
                          Combined sale across all 6 categories
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setToolsView(null)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: t.textSecondary,
                        cursor: 'pointer',
                      }}
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {CATEGORIES.map((cat) => {
                      const catAmt = mainCategoryTotals[cat] || 0;
                      const catCount = entries.filter((e) => e.category === cat).length;
                      const catGP = groupVsPrivateTotals.perCat[cat] || { group: 0, private: 0 };
                      return (
                        <div
                          key={cat}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: t.inputBg,
                            border: `1px solid ${cat === activeCategory ? t.accent : t.cardBorder}`,
                            borderRadius: '10px',
                            padding: '10px 12px',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 800, color: t.textPrimary }}>
                              {cat}
                            </div>
                            <div style={{ fontSize: '10px', color: t.textMuted }}>
                              {catCount} entries • 👥 Group: ₹{Math.round(catGP.group).toLocaleString('en-IN')} • 👤 Private: ₹{Math.round(catGP.private).toLocaleString('en-IN')}
                            </div>
                          </div>
                          <span style={{ fontSize: '14px', fontWeight: 800, color: t.accentText }}>
                            ₹{catAmt.toLocaleString('en-IN')}
                          </span>
                        </div>
                      );
                    })}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '8px',
                        background: 'rgba(139, 92, 246, 0.12)',
                        border: '1px solid rgba(139, 92, 246, 0.35)',
                        borderRadius: '10px',
                        padding: '8px 12px',
                        fontSize: '11.5px',
                        fontWeight: 800,
                      }}
                    >
                      <span style={{ color: '#38bdf8' }}>
                        👥 Total Group: ₹{groupVsPrivateTotals.allGroup.toLocaleString('en-IN')}
                      </span>
                      <span style={{ color: '#c084fc' }}>
                        👤 Total Private: ₹{groupVsPrivateTotals.allPrivate.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: t.accentSoft,
                      border: `1.5px solid ${t.accent}`,
                      borderRadius: '12px',
                      padding: '12px 14px',
                    }}
                  >
                    <span style={{ fontSize: '13px', fontWeight: 800, color: t.textPrimary }}>
                      Final Total Sale (All 6)
                    </span>
                    <span style={{ fontSize: '18px', fontWeight: 900, color: t.accentText }}>
                      ₹{mainGrandTotal.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      const lines = [
                        '*All Games Total Sale*',
                        ...CATEGORIES.map(
                          (cat) => `${cat}: ₹${(mainCategoryTotals[cat] || 0).toLocaleString('en-IN')}`
                        ),
                        `*Final Total: ₹${mainGrandTotal.toLocaleString('en-IN')}*`,
                      ].join('\n');
                      try {
                        await copyTextReliable(lines);
                        showToast('All Games Sale Report copied ✓');
                      } catch {
                        showToast('Copy failed');
                      }
                    }}
                    style={{
                      width: '100%',
                      background: t.accent,
                      border: 'none',
                      color: '#ffffff',
                      borderRadius: '12px',
                      padding: '12px',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                    }}
                  >
                    <Copy size={15} />
                    Copy Sale Report
                  </button>
                </>
              ) : toolsView === 'game_history' ? (
                (() => {
                  const todayK = getTodayDateKey();
                  const yestK = getTodayDateKey(Date.now() - 86400000);
                  const dateSet = new Set([todayK, yestK]);
                  gameHistory.forEach((g) => { if (g?.dateKey) dateSet.add(g.dateKey); });
                  plHistory.forEach((h) => { if (h?.dateKey) dateSet.add(h.dateKey); });
                  const allDates = [...dateSet].sort((a, b) => b.localeCompare(a)).slice(0, 15);
                  const activeDK = ghDateKey || todayK;

                  const ghRec = gameHistory.find((g) => g.dateKey === activeDK && g.category === ghCat);
                  const plRec = plHistory.find((h) => h.dateKey === activeDK && h.category === ghCat);
                  const resNum = ghRec?.resultNum || plRec?.resultNum || (activeDK === todayK ? Number(gameResults?.[ghCat]) || 0 : 0);

                  // Reconstruct entries from gameHistory, or fallback to customerBatches/plRec
                  let rawEntries = [];
                  if (ghRec && Array.isArray(ghRec.entries)) {
                    rawEntries = ghRec.entries;
                  } else {
                    const gBatches = customerBatches.filter((b) => b.dateKey === activeDK && b.category === ghCat);
                    gBatches.forEach((b) => {
                      const cObj = customers.find((c) => c.id === b.customerId);
                      (b.items || []).forEach((it, idx) => {
                        const amt = Number(it?.amount) || 0;
                        if (it?.number && amt > 0) {
                          rawEntries.push({
                            id: it.id || `${b.id}_${idx}`,
                            number: Number(it.number),
                            amount: amt,
                            category: ghCat,
                            batchId: b.batchId || b.id,
                            customerId: b.customerId || '',
                            customerName: cObj?.name || cObj?.phone || b.customerName || 'Group / Direct',
                            timestamp: b.time || '',
                          });
                        }
                      });
                    });
                  }

                  const ghTotals = Array(101).fill(0);
                  const filteredGhEntries = rawEntries.filter((e) => entryMatchesBoxFilter(e, ghFilter));
                  if (filteredGhEntries.length > 0) {
                    filteredGhEntries.forEach((e) => {
                      const n = Number(e.number);
                      if (n >= 1 && n <= 100) ghTotals[n] += Number(e.amount) || 0;
                    });
                  } else if (rawEntries.length === 0 && plRec?.jantriMap && ghFilter === 'all') {
                    Object.entries(plRec.jantriMap).forEach(([k, v]) => {
                      const n = Number(k);
                      if (n >= 1 && n <= 100) ghTotals[n] = Number(v) || 0;
                    });
                  }
                  for (let i = 1; i <= 100; i++) ghTotals[i] = Math.round(ghTotals[i] * 100) / 100;
                  const ghGrandTotal = Math.round(ghTotals.reduce((a, b) => a + b, 0) * 100) / 100;
                  const ghHitAmt = resNum > 0 ? ghTotals[resNum] || 0 : 0;
                  const ghRateMult = Number(plRec?.rateMult) || (Number(jodiRatePer10) || 950) / 10;
                  const ghPayout = resNum > 0 ? Math.round(ghHitAmt * ghRateMult) : 0;
                  const ghNet = ghGrandTotal - ghPayout;

                  const selectedNumItems = ghSelectedBox
                    ? filteredGhEntries.filter((e) => Number(e.number) === ghSelectedBox)
                    : [];

                  return (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => setToolsView('menu')}
                            style={{
                              background: t.inputBg,
                              border: `1px solid ${t.cardBorder}`,
                              color: t.textPrimary,
                              borderRadius: '8px',
                              padding: '5px 7px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <ArrowLeft size={15} />
                          </button>
                          <div>
                            <h2 style={{ fontSize: '15.5px', fontWeight: 900, color: '#38bdf8', margin: 0 }}>
                              🎮 Game History
                            </h2>
                            <p style={{ fontSize: '10px', color: t.textSecondary, margin: 0 }}>
                              Result खुलने के बाद का पूरा 01–100 बॉक्स रिकॉर्ड
                            </p>
                          </div>
                        </div>
                        <select
                          value={activeDK}
                          onChange={(e) => {
                            setGhDateKey(e.target.value);
                            setGhSelectedBox(null);
                          }}
                          style={{
                            background: t.inputBg,
                            border: '1.5px solid #2563eb',
                            color: t.textPrimary,
                            borderRadius: '8px',
                            padding: '5px 8px',
                            fontSize: '11px',
                            fontWeight: 800,
                          }}
                        >
                          {allDates.map((dk) => (
                            <option key={`gh-d-${dk}`} value={dk}>
                              {dk === todayK ? `Today (${dk})` : dk === yestK ? `Kal (${dk})` : dk}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 6 Game Tabs */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '4px' }}>
                        {CATEGORIES.map((cat) => {
                          const act = ghCat === cat;
                          const cPl = plHistory.find((h) => h.dateKey === activeDK && h.category === cat);
                          const cGh = gameHistory.find((g) => g.dateKey === activeDK && g.category === cat);
                          const cRes = cGh?.resultNum || cPl?.resultNum || (activeDK === todayK ? Number(gameResults?.[cat]) || 0 : 0);
                          return (
                            <button
                              key={`gh-cat-${cat}`}
                              onClick={() => {
                                setGhCat(cat);
                                setGhSelectedBox(null);
                              }}
                              style={{
                                background: act ? '#1d4ed8' : t.inputBg,
                                border: `1.5px solid ${act ? '#3b82f6' : cRes ? '#10b981' : t.cardBorder}`,
                                color: act ? '#ffffff' : t.textPrimary,
                                borderRadius: '8px',
                                padding: '5px 2px',
                                fontSize: '11px',
                                fontWeight: 900,
                                cursor: 'pointer',
                                textAlign: 'center',
                              }}
                            >
                              <div>{cat}</div>
                              {cRes > 0 && (
                                <div style={{ fontSize: '9px', color: act ? '#bae6fd' : '#10b981' }}>
                                  [{String(cRes).padStart(2, '0')}]
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* All | Group | Fav | Cash Filter Pills */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          {[
                            { id: 'all', label: 'All' },
                            { id: 'group', label: 'Group' },
                            { id: 'fav', label: '⭐ Fav' },
                            { id: 'cash', label: '💵 Cash' },
                          ].map((f) => {
                            const act = ghFilter === f.id;
                            return (
                              <button
                                key={`gh-f-${f.id}`}
                                onClick={() => {
                                  setGhFilter(f.id);
                                  setGhSelectedBox(null);
                                }}
                                style={{
                                  background: act ? '#2563eb' : t.inputBg,
                                  border: `1px solid ${act ? '#2563eb' : t.cardBorder}`,
                                  color: act ? '#ffffff' : t.textPrimary,
                                  borderRadius: '999px',
                                  padding: '4px 10px',
                                  fontSize: '10.5px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                {f.label}
                              </button>
                            );
                          })}
                        </div>
                        <div style={{ fontSize: '11.5px', fontWeight: 900, color: '#38bdf8' }}>
                          Sale: ₹{ghGrandTotal.toLocaleString('en-IN')}
                          {resNum > 0 ? ` • [${String(resNum).padStart(2, '0')}] = ₹${ghHitAmt.toLocaleString('en-IN')}` : ''}
                        </div>
                      </div>

                      {resNum > 0 && ghGrandTotal > 0 && (
                        <div
                          style={{
                            background: ghNet >= 0 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(244, 63, 94, 0.16)',
                            border: `1.5px solid ${ghNet >= 0 ? '#10b981' : '#f43f5e'}`,
                            borderRadius: '10px',
                            padding: '8px 11px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '11px',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 900, color: t.textPrimary }}>
                              🎯 {ghCat} [{String(resNum).padStart(2, '0')}] • लगा: ₹{ghHitAmt.toLocaleString('en-IN')} × {ghRateMult}
                            </div>
                            <div style={{ fontSize: '10px', color: t.textSecondary, marginTop: '1px' }}>
                              Sale: ₹{ghGrandTotal.toLocaleString('en-IN')} • भुगत (Payout): ₹{ghPayout.toLocaleString('en-IN')}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right', fontSize: '13.5px', fontWeight: 900, color: ghNet >= 0 ? '#34d399' : '#fb7185' }}>
                            {ghNet >= 0 ? `+₹${ghNet.toLocaleString('en-IN')}` : `-₹${Math.abs(ghNet).toLocaleString('en-IN')}`}
                            <div style={{ fontSize: '9px' }}>{ghNet >= 0 ? 'PROFIT' : 'LOSS'}</div>
                          </div>
                        </div>
                      )}

                      {/* 01-100 Jantri Grid */}
                      {rawEntries.length === 0 && !plRec ? (
                        <div style={{ textAlign: 'center', padding: '26px 10px', fontSize: '12px', color: t.textMuted }}>
                          इस तारीख़ में {ghCat} का कोई हिस्ट्री रिकॉर्ड नहीं है।
                        </div>
                      ) : (
                        <div
                          className="grid-scroll"
                          style={{
                            overflowY: 'auto',
                            display: 'grid',
                            gridTemplateColumns: `repeat(${columns}, 1fr)`,
                            gap: columns === 5 ? '6px' : '4px',
                            flex: 1,
                            paddingBottom: '6px',
                          }}
                        >
                          {Array.from({ length: 100 }, (_, idx) => idx + 1).map((num) => {
                            const amt = ghTotals[num] || (rawEntries.length === 0 && ghFilter === 'all' ? Number(plRec?.jantriMap?.[String(num).padStart(2, '0')]) || 0 : 0);
                            const isRes = resNum === num;
                            return (
                              <button
                                key={`gh-box-${num}`}
                                onClick={() => setGhSelectedBox(num)}
                                style={{
                                  background: isRes ? '#059669' : amt > 0 ? t.accentSoft : t.cardBg,
                                  border: isRes ? '2px solid #34d399' : `1px solid ${amt > 0 ? t.accent : t.cardBorder}`,
                                  borderRadius: '9px',
                                  padding: columns === 5 ? '7px 3px' : '5px 2px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  minHeight: columns === 5 ? '50px' : '40px',
                                }}
                              >
                                <span style={{ fontSize: columns === 5 ? '12.5px' : '10px', fontWeight: 800, color: isRes ? '#ffffff' : amt > 0 ? t.accentText : t.textSecondary }}>
                                  {isRes ? `🎯${String(num).padStart(2, '0')}` : String(num).padStart(2, '0')}
                                </span>
                                <span style={{ fontSize: columns === 5 ? '10.5px' : '8.5px', fontWeight: 700, color: isRes ? '#ecfdf5' : amt > 0 ? t.textPrimary : t.textMuted }}>
                                  {amt > 0 ? amt : '-'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Number Detail Popup inside Game History */}
                      {ghSelectedBox !== null && (
                        <div
                          onClick={() => setGhSelectedBox(null)}
                          style={{
                            position: 'fixed',
                            inset: 0,
                            background: 'rgba(2, 6, 23, 0.85)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '14px',
                            zIndex: 9998,
                          }}
                        >
                          <div
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              width: '100%',
                              maxWidth: '420px',
                              maxHeight: '80vh',
                              overflowY: 'auto',
                              background: t.cardBg,
                              border: `1.5px solid ${resNum === ghSelectedBox ? '#10b981' : '#2563eb'}`,
                              borderRadius: '16px',
                              padding: '14px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <div style={{ fontSize: '15px', fontWeight: 900, color: t.textPrimary }}>
                                  {ghCat} • नंबर [{String(ghSelectedBox).padStart(2, '0')}] {resNum === ghSelectedBox ? '🎯 PASS' : ''}
                                </div>
                                <div style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 800 }}>
                                  Total: ₹{(ghTotals[ghSelectedBox] || 0).toLocaleString('en-IN')} ({selectedNumItems.length} Slips)
                                </div>
                              </div>
                              <button
                                onClick={() => setGhSelectedBox(null)}
                                style={{ background: 'transparent', border: 'none', color: t.textSecondary, cursor: 'pointer' }}
                              >
                                <X size={18} />
                              </button>
                            </div>
                            {selectedNumItems.length === 0 ? (
                              <p style={{ fontSize: '11.5px', color: t.textMuted, textAlign: 'center', padding: '14px 0' }}>
                                इस नंबर पर कोई स्लिप नहीं मिली।
                              </p>
                            ) : (
                              selectedNumItems.map((it, idx) => {
                                const cObj = customers.find((c) => c.id === (batchToCustMap.get(it.batchId) || it.customerId));
                                const cLabel = cObj?.name || cObj?.phone || it.customerName || 'Group / Direct';
                                const rawSlip = batchSources[it.batchId] || '';
                                return (
                                  <div
                                    key={`${it.id}_${idx}`}
                                    style={{
                                      background: t.inputBg,
                                      border: `1px solid ${t.cardBorder}`,
                                      borderRadius: '10px',
                                      padding: '8px 10px',
                                      fontSize: '11px',
                                    }}
                                  >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                                      <span style={{ color: t.textPrimary }}>👤 {cLabel}</span>
                                      <span style={{ color: '#34d399' }}>₹{Number(it.amount).toLocaleString('en-IN')}</span>
                                    </div>
                                    {it.timestamp && (
                                      <div style={{ fontSize: '9.5px', color: t.textSecondary }}>{it.timestamp}</div>
                                    )}
                                    {rawSlip && (
                                      <pre style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '10px', color: t.textSecondary, maxHeight: '70px', overflowY: 'auto' }}>
                                        {rawSlip}
                                      </pre>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()
              ) : toolsView === 'moti_jodi' ? (
                <>
                  {/* Moti Jodi Header */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        onClick={() => setToolsView('menu')}
                        title="Back to Menu"
                        style={{
                          background: t.inputBg,
                          border: `1px solid ${t.cardBorder}`,
                          color: t.textPrimary,
                          borderRadius: '8px',
                          padding: '5px 7px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <ArrowLeft size={15} />
                      </button>
                      <div>
                        <h2 style={{ fontSize: '15px', fontWeight: 700, color: t.textPrimary }}>
                          🔥 {activeCategory} — Top Jodis
                        </h2>
                        <p style={{ fontSize: '11px', color: t.textSecondary }}>
                          Total: ₹{mainCategoryTotals[activeCategory].toLocaleString('en-IN')} ({filteredRankedList.length}
                          {motiMinAmount > 0 ? ` / ${rankedList.length}` : ''} Jodis)
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setToolsView(null)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: t.textSecondary,
                        cursor: 'pointer',
                      }}
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {/* Moti Jodi Threshold Filter (hidden in dedicated Cut Result Display) */}
                  {!(cutApplied && motiMinAmount > 0) ? (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px',
                      alignItems: 'center',
                      background: t.inputBg,
                      border: `1px solid ${t.cardBorder}`,
                      borderRadius: '10px',
                      padding: '8px',
                    }}
                  >
                    {[
                      { label: 'All', val: 0 },
                      { label: '₹300+', val: 300 },
                      { label: '₹500+', val: 500 },
                      { label: '₹800+', val: 800 },
                      { label: '₹1,000+', val: 1000 },
                    ].map((preset) => {
                      const activePreset = motiMinAmount === preset.val;
                      return (
                        <button
                          key={preset.val}
                          type="button"
                          onClick={() => {
                            setMotiMinAmount(preset.val);
                            if (preset.val === 0) setCutApplied(false);
                          }}
                          style={{
                            background: activePreset ? t.accent : t.cardBg,
                            color: activePreset ? '#ffffff' : t.textPrimary,
                            border: `1px solid ${activePreset ? t.accent : t.cardBorder}`,
                            borderRadius: '999px',
                            padding: '4px 9px',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        width: '100%',
                        marginTop: '4px',
                      }}
                    >
                      <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 600 }}>
                        Amount:
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={motiMinAmount || ''}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          const nextVal = Number.isFinite(v) && v > 0 ? v : 0;
                          setMotiMinAmount(nextVal);
                          if (nextVal === 0) setCutApplied(false);
                        }}
                        placeholder="e.g. 70 or 800"
                        style={{
                          flex: 1,
                          background: t.cardBg,
                          border: `1px solid ${t.cardBorder}`,
                          borderRadius: '8px',
                          padding: '6px 8px',
                          color: t.textPrimary,
                          fontSize: '12px',
                          fontWeight: 700,
                          outline: 'none',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (motiMinAmount > 0) {
                            setCutApplied((prev) => !prev);
                          } else {
                            showToast('Enter an amount first (e.g. 70 or 800)');
                          }
                        }}
                        style={{
                          background: cutApplied && motiMinAmount > 0 ? '#059669' : t.accent,
                          border: 'none',
                          color: '#ffffff',
                          borderRadius: '8px',
                          padding: '6px 12px',
                          fontSize: '12px',
                          fontWeight: 800,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {cutApplied && motiMinAmount > 0 ? `Cut ON (-₹${motiMinAmount})` : 'Cut'}
                      </button>
                    </div>
                  </div>
                  ) : null}

                  {cutApplied && motiMinAmount > 0 && (() => {
                    const cutItems = filteredRankedList.filter((x) => x.amount > motiMinAmount);
                    const cutTotal = cutItems.reduce((s, x) => s + (x.amount - motiMinAmount), 0);
                    return (
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: t.accentSoft,
                          border: `1px solid ${t.accent}`,
                          borderRadius: '10px',
                          padding: '8px 10px',
                          fontSize: '12px',
                          fontWeight: 700,
                          color: t.accentText,
                          gap: '8px',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setCutApplied(false)}
                          style={{
                            background: t.cardBg,
                            border: `1px solid ${t.cardBorder}`,
                            color: t.textPrimary,
                            borderRadius: '7px',
                            padding: '4px 8px',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          ← Back
                        </button>
                        <span>
                          ✂️ Cut (-₹{motiMinAmount}) • {cutItems.length} Jodis
                        </span>
                        <span style={{ color: t.textPrimary }}>
                          ₹{cutTotal.toLocaleString('en-IN')}
                        </span>
                      </div>
                    );
                  })()}

                  {/* Multi-Select Copy Bar */}
                  {(() => {
                    const visibleMotiRows =
                      cutApplied && motiMinAmount > 0
                        ? filteredRankedList.filter((x) => x.amount > motiMinAmount)
                        : filteredRankedList;
                    const visibleSet = new Set(visibleMotiRows.map((x) => x.number));
                    const activeSelRows = visibleMotiRows.filter((x) =>
                      motiSelectedNums.includes(x.number)
                    );
                    const activeSelSum = activeSelRows.reduce(
                      (s, x) =>
                        s + (cutApplied && motiMinAmount > 0 ? x.amount - motiMinAmount : x.amount),
                      0
                    );
                    return (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '6px',
                          background: activeSelRows.length > 0 ? 'rgba(16, 185, 129, 0.14)' : t.inputBg,
                          border: `1px solid ${activeSelRows.length > 0 ? '#10b981' : t.cardBorder}`,
                          borderRadius: '10px',
                          padding: '7px 10px',
                        }}
                      >
                        {activeSelRows.length > 0 ? (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                const payload = formatGameJodisCopy(
                                  activeCategory,
                                  activeSelRows.map((x) => ({
                                    number: x.number,
                                    amount:
                                      cutApplied && motiMinAmount > 0
                                        ? x.amount - motiMinAmount
                                        : x.amount,
                                  }))
                                );
                                try {
                                  await copyTextReliable(payload);
                                  showToast(
                                    `✅ Copied ${activeSelRows.length} selected numbers (₹${activeSelSum})`
                                  );
                                } catch {
                                  showToast('Copy failed');
                                }
                              }}
                              style={{
                                flex: 1,
                                background: '#10b981',
                                border: 'none',
                                color: '#052e16',
                                borderRadius: '8px',
                                padding: '7px 10px',
                                fontSize: '12px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              📋 Copy Selected ({activeSelRows.length}J • ₹
                              {activeSelSum.toLocaleString('en-IN')})
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setMotiSelectedNums((prev) => prev.filter((n) => !visibleSet.has(n)))
                              }
                              style={{
                                background: 'rgba(244, 63, 94, 0.16)',
                                border: '1px solid rgba(244, 63, 94, 0.4)',
                                color: '#fb7185',
                                borderRadius: '8px',
                                padding: '7px 9px',
                                fontSize: '11px',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              Clear
                            </button>
                          </>
                        ) : (
                          <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 600 }}>
                            ☑️ Select numbers to forward and copy together
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  {/* Moti Jodi List (Highest to Lowest + Multi-Select + Per-Row Copy Button) */}
                  <div
                    className="grid-scroll"
                    style={{
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      maxHeight: '300px',
                    }}
                  >
                    {filteredRankedList.length === 0 ? (
                      <p
                        style={{
                          fontSize: '13px',
                          color: t.textMuted,
                          textAlign: 'center',
                          padding: '24px 0',
                        }}
                      >
                        {rankedList.length === 0
                          ? `No jodi entries in ${activeCategory} yet.`
                          : `No jodi at ₹${motiMinAmount} or above — tap "All" above.`}
                      </p>
                    ) : (
                      (cutApplied && motiMinAmount > 0
                        ? filteredRankedList.filter((x) => x.amount > motiMinAmount)
                        : filteredRankedList
                      ).map((item, idx) => {
                        const displayAmt =
                          cutApplied && motiMinAmount > 0
                            ? item.amount - motiMinAmount
                            : item.amount;
                        const tier = tierByAmount[item.amount];
                        const catTotal = mainCategoryTotals[activeCategory] || 1;
                        const pct = ((item.amount / catTotal) * 100).toFixed(1);
                        const isRowCopied = copiedKey === item.number;
                        const isChecked = motiSelectedNums.includes(item.number);

                        let badgeLabel = `#${idx + 1}`;
                        let rowBg = t.inputBg;
                        let rowBorder = t.cardBorder;
                        let badgeColor = t.textSecondary;

                        if (isChecked) {
                          rowBg = 'rgba(16, 185, 129, 0.14)';
                          rowBorder = '#10b981';
                        } else if (tier === 'top') {
                          badgeLabel = '👑 Top';
                          rowBg = t.accentSoft;
                          rowBorder = t.accent;
                          badgeColor = t.accentText;
                        }

                        const jodiEntries = entries.filter(
                          (e) => e.category === activeCategory && e.number === item.number
                        );
                        const isExpanded = expandedJodi === item.number;

                        return (
                          <div
                            key={item.number}
                            style={{
                              background: rowBg,
                              border: `1.5px solid ${rowBorder}`,
                              borderRadius: '10px',
                              padding: '8px 10px',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '8px',
                              }}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setMotiSelectedNums((prev) =>
                                    prev.includes(item.number)
                                      ? prev.filter((n) => n !== item.number)
                                      : [...prev, item.number]
                                  );
                                }}
                                style={{
                                  width: '26px',
                                  height: '26px',
                                  borderRadius: '7px',
                                  border: `1.5px solid ${isChecked ? '#10b981' : t.cardBorder}`,
                                  background: isChecked ? '#10b981' : t.cardBg,
                                  color: isChecked ? '#052e16' : t.textSecondary,
                                  fontWeight: 900,
                                  fontSize: '14px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  flexShrink: 0,
                                }}
                              >
                                {isChecked ? '✓' : ''}
                              </button>
                              <div
                                onClick={() =>
                                  setExpandedJodi(isExpanded ? null : item.number)
                                }
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  flex: 1,
                                  cursor: 'pointer',
                                }}
                              >
                                <span
                                  style={{
                                    fontSize: '10px',
                                    fontWeight: 800,
                                    color: badgeColor,
                                    minWidth: '48px',
                                  }}
                                >
                                  {badgeLabel}
                                </span>
                                <div>
                                  <div
                                    style={{
                                      fontSize: '14px',
                                      fontWeight: 800,
                                      color: t.textPrimary,
                                    }}
                                  >
                                    Jodi {String(item.number).padStart(2, '0')}
                                  </div>
                                  <div style={{ fontSize: '10px', color: t.textMuted }}>
                                    {cutApplied && motiMinAmount > 0
                                      ? `Orig: ₹${item.amount.toLocaleString('en-IN')} − Cut: ₹${motiMinAmount}`
                                      : `${jodiEntries.length}x • ${pct}%`} {isExpanded ? '▴' : '▾'}
                                  </div>
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span
                                  style={{
                                    fontSize: '14px',
                                    fontWeight: 800,
                                    color: t.accentText,
                                  }}
                                >
                                  ₹{displayAmt.toLocaleString('en-IN')}
                                </span>
                                <button
                                  onClick={() => handleCopySingleJodi(item.number, displayAmt)}
                                  title="Copy this Jodi"
                                  style={{
                                    background: isRowCopied ? t.accent : t.cardBg,
                                    border: `1px solid ${isRowCopied ? t.accent : t.cardBorder}`,
                                    color: isRowCopied ? '#ffffff' : t.textPrimary,
                                    borderRadius: '8px',
                                    padding: '6px 8px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                  }}
                                >
                                  {isRowCopied ? <Check size={13} /> : <Copy size={13} />}
                                  {isRowCopied ? 'Copied' : 'Copy'}
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div
                                style={{
                                  marginTop: '8px',
                                  paddingTop: '8px',
                                  borderTop: `1px dashed ${t.cardBorder}`,
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '5px',
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    color: tier === 'top' ? '#fde68a' : t.textSecondary,
                                  }}
                                >
                                  <span>
                                    {jodiEntries.length} entries totaling ₹{item.amount.toLocaleString('en-IN')}:
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setToolsView(null);
                                      setSelectedBox(item.number);
                                    }}
                                    style={{
                                      background: 'transparent',
                                      border: `1px solid ${t.cardBorder}`,
                                      color: tier === 'top' ? '#fbbf24' : t.accentText,
                                      borderRadius: '6px',
                                      padding: '2px 7px',
                                      fontSize: '10px',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    Open Box
                                  </button>
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                                  {jodiEntries.map((ent, eIdx) => (
                                    <span
                                      key={ent.id}
                                      style={{
                                        fontSize: '11px',
                                        padding: '3px 7px',
                                        borderRadius: '6px',
                                        background: t.cardBg,
                                        border: `1px solid ${t.cardBorder}`,
                                        color: t.textPrimary,
                                        fontWeight: 600,
                                      }}
                                    >
                                      #{jodiEntries.length - eIdx}: ₹{ent.amount}
                                      {ent.time ? ` (${ent.time})` : ''}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Bottom Copy & Cut Buttons */}
                  {filteredRankedList.length > 0 && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={handleCopyAllMotiJodi}
                        style={{
                          flex: 1,
                          background: copiedKey === 'ALL' ? '#059669' : t.accent,
                          border: 'none',
                          color: '#ffffff',
                          borderRadius: '12px',
                          padding: '11px',
                          fontSize: '12px',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                        }}
                      >
                        {copiedKey === 'ALL' ? <Check size={15} /> : <Copy size={15} />}
                        {copiedKey === 'ALL'
                          ? 'Copied ✓'
                          : `Copy All (${filteredRankedList.length})`}
                      </button>
                      {motiMinAmount > 0 && filteredRankedList.some((x) => x.amount > motiMinAmount) && (
                        <button
                          onClick={async () => {
                            const cutItems = filteredRankedList
                              .filter((x) => x.amount > motiMinAmount)
                              .map((x) => ({ number: x.number, amount: x.amount - motiMinAmount }));
                            const cutText = formatGameJodisCopy(activeCategory, cutItems);
                            try {
                              await copyTextReliable(cutText);
                              setCopiedKey('CUT');
                              setTimeout(() => setCopiedKey(null), 1500);
                              showToast(`Copied ${cutItems.length} cut jodis (>₹${motiMinAmount})`);
                            } catch {
                              showToast('Copy failed');
                            }
                          }}
                          style={{
                            flex: 1,
                            background: copiedKey === 'CUT' ? '#059669' : t.inputBg,
                            border: `1.5px solid ${t.accent}`,
                            color: copiedKey === 'CUT' ? '#ffffff' : t.accentText,
                            borderRadius: '12px',
                            padding: '11px',
                            fontSize: '12px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                          }}
                        >
                          {copiedKey === 'CUT' ? <Check size={15} /> : <Copy size={15} />}
                          {copiedKey === 'CUT' ? 'Cut Copied ✓' : `Copy Cut (>₹${motiMinAmount})`}
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : toolsView === 'share_image' ? (
                <>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        onClick={() => setToolsView('menu')}
                        title="Back to Menu"
                        style={{
                          background: t.inputBg,
                          border: `1px solid ${t.cardBorder}`,
                          color: t.textPrimary,
                          borderRadius: '8px',
                          padding: '5px 7px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <ArrowLeft size={15} />
                      </button>
                      <div>
                        <h2 style={{ fontSize: '15px', fontWeight: 700, color: t.textPrimary }}>
                          🖼️ {activeCategory} — 01 to 100 Chart Image
                        </h2>
                        <p style={{ fontSize: '11px', color: t.textSecondary }}>
                          Share or download with total and name below
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setToolsView(null)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: t.textSecondary,
                        cursor: 'pointer',
                      }}
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {/* Owner / Party Name for Footer */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <label style={{ fontSize: '11px', color: t.textSecondary, whiteSpace: 'nowrap' }}>
                      Name on Image:
                    </label>
                    <input
                      type="text"
                      value={chartOwnerName}
                      onChange={(e) => setChartOwnerName(e.target.value)}
                      placeholder="Enter your or party name"
                      style={{
                        flex: 1,
                        background: t.inputBg,
                        border: `1px solid ${t.cardBorder}`,
                        borderRadius: '8px',
                        padding: '7px 10px',
                        color: t.textPrimary,
                        fontSize: '12px',
                        fontWeight: 600,
                        outline: 'none',
                      }}
                    />
                  </div>

                  {/* Live Generated Chart Preview */}
                  <div
                    className="grid-scroll"
                    style={{
                      overflowY: 'auto',
                      maxHeight: '340px',
                      borderRadius: '10px',
                      border: `1px solid ${t.cardBorder}`,
                      background: '#0b1120',
                    }}
                  >
                    {chartImageUrl && (
                      <img
                        src={chartImageUrl}
                        alt={`${activeCategory} 01-100 Chart`}
                        style={{ width: '100%', display: 'block', borderRadius: '10px' }}
                      />
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={handleShareChartImage}
                      style={{
                        flex: 1,
                        background: '#059669',
                        border: 'none',
                        color: '#ffffff',
                        borderRadius: '10px',
                        padding: '11px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <Share2 size={15} />
                      Share
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadChartImage}
                      style={{
                        flex: 1,
                        background: '#0284c7',
                        border: 'none',
                        color: '#ffffff',
                        borderRadius: '10px',
                        padding: '11px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <Download size={15} />
                      Download PNG
                    </button>
                  </div>
                </>
              ) : toolsView === 'cloud_backup' ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        onClick={() => setToolsView('menu')}
                        title="Back to Menu"
                        style={{
                          background: t.inputBg,
                          border: `1px solid ${t.cardBorder}`,
                          color: t.textPrimary,
                          borderRadius: '8px',
                          padding: '5px 7px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <ArrowLeft size={15} />
                      </button>
                      <div>
                        <h2 style={{ fontSize: '15px', fontWeight: 800, color: '#34d399' }}>
                          ☁️ Cloud Auto-Backup (5:30 AM)
                        </h2>
                        <p style={{ fontSize: '11px', color: t.textSecondary }}>
                          Daily automatic backup of Customers, P&amp;L, and Entries
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setToolsView(null)}
                      style={{ background: 'transparent', border: 'none', color: t.textSecondary, cursor: 'pointer' }}
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '10px', padding: '10px', fontSize: '11.5px', color: t.textSecondary, lineHeight: 1.45 }}>
                    <strong style={{ color: '#34d399' }}>How it works:</strong> Connect Google Drive or OneDrive on any <strong>one</strong> synced phone (e.g. your secondary phone). Every day at <strong>5:30 AM</strong>, all synced data, Customer Khata, and Profit/Loss backups will upload automatically.
                  </div>

                  {window.SunnyNativeBridge?.getDriveStatus ? (
                    <div style={{
                      background: driveStatus.connected ? 'rgba(16, 185, 129, 0.10)' : 'rgba(167, 139, 250, 0.10)',
                      border: `1px solid ${driveStatus.connected ? 'rgba(16,185,129,0.4)' : 'rgba(167,139,250,0.4)'}`,
                      borderRadius: '12px',
                      padding: '12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 800, color: driveStatus.connected ? '#34d399' : '#a78bfa' }}>
                          Google Drive (5:30 AM)
                        </div>
                        <div style={{ fontSize: '11px', color: t.textSecondary, marginTop: '2px' }}>
                          {driveStatus.connected ? `Connected: ${driveStatus.account}` : 'Tap Connect and choose your Google account'}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                        {driveStatus.connected && (
                          <button
                            onClick={() => {
                              setCloudBackupMsg('⏳ Uploading to Google Drive...');
                              showToast('⏳ Uploading to Google Drive...');
                              window.SunnyNativeBridge.triggerDriveBackupNow();
                            }}
                            style={{ background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.5)', color: '#34d399', borderRadius: '8px', padding: '6px 10px', fontSize: '11px', fontWeight: 800, cursor: 'pointer' }}
                          >
                            Backup Now
                          </button>
                        )}
                        <button
                          onClick={() => driveStatus.connected ? window.SunnyNativeBridge.disconnectGoogleDrive() : window.SunnyNativeBridge.connectGoogleDrive()}
                          style={{
                            background: driveStatus.connected ? 'rgba(239,68,68,0.15)' : '#7c3aed',
                            border: `1px solid ${driveStatus.connected ? 'rgba(239,68,68,0.4)' : '#7c3aed'}`,
                            color: driveStatus.connected ? '#f87171' : '#ffffff',
                            borderRadius: '8px',
                            padding: '6px 12px',
                            fontSize: '11px',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {driveStatus.connected ? 'Disconnect' : 'Connect'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ background: t.inputBg, border: `1px solid ${t.cardBorder}`, borderRadius: '10px', padding: '10px', fontSize: '11.5px', color: t.textMuted }}>
                      Google Drive / OneDrive auto-backup works in the Android APK app.
                    </div>
                  )}

                  {window.SunnyNativeBridge?.getOneDriveStatus && (
                    <div style={{
                      background: oneDriveStatus.connected ? 'rgba(16, 185, 129, 0.10)' : 'rgba(56, 189, 248, 0.10)',
                      border: `1px solid ${oneDriveStatus.connected ? 'rgba(16,185,129,0.4)' : 'rgba(56,189,248,0.4)'}`,
                      borderRadius: '12px',
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 800, color: oneDriveStatus.connected ? '#34d399' : '#38bdf8' }}>
                            Microsoft OneDrive (5:30 AM)
                          </div>
                          <div style={{ fontSize: '11px', color: t.textSecondary, marginTop: '2px' }}>
                            {oneDriveStatus.connected ? `Connected: ${oneDriveStatus.account}` : 'Enter Azure App Client ID & tap Connect'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                          {oneDriveStatus.connected && (
                            <button
                              onClick={() => {
                                setCloudBackupMsg('⏳ Uploading to OneDrive...');
                                showToast('⏳ Uploading to OneDrive...');
                                window.SunnyNativeBridge.triggerOneDriveBackupNow();
                              }}
                              style={{ background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.5)', color: '#34d399', borderRadius: '8px', padding: '6px 10px', fontSize: '11px', fontWeight: 800, cursor: 'pointer' }}
                            >
                              Backup Now
                            </button>
                          )}
                          <button
                            onClick={() => {
                              if (oneDriveStatus.connected) {
                                window.SunnyNativeBridge.disconnectOneDrive();
                              } else {
                                if (!oneDriveClientIdInput.trim()) {
                                  showToast('Please enter OneDrive Azure Client ID first');
                                  return;
                                }
                                window.SunnyNativeBridge.connectOneDrive(oneDriveClientIdInput.trim());
                              }
                            }}
                            style={{
                              background: oneDriveStatus.connected ? 'rgba(239,68,68,0.15)' : '#0284c7',
                              border: `1px solid ${oneDriveStatus.connected ? 'rgba(239,68,68,0.4)' : '#0284c7'}`,
                              color: oneDriveStatus.connected ? '#f87171' : '#ffffff',
                              borderRadius: '8px',
                              padding: '6px 12px',
                              fontSize: '11px',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            {oneDriveStatus.connected ? 'Disconnect' : 'Connect'}
                          </button>
                        </div>
                      </div>
                      {!oneDriveStatus.connected && (
                        <input
                          type="text"
                          value={oneDriveClientIdInput}
                          onChange={(e) => setOneDriveClientIdInput(e.target.value)}
                          placeholder="Enter Microsoft Azure App Client ID..."
                          style={{ width: '100%', background: t.frameBg, border: `1px solid ${t.cardBorder}`, borderRadius: '8px', padding: '7px 9px', fontSize: '12px', color: t.textPrimary }}
                        />
                      )}
                      {oneDriveCodePrompt && !oneDriveStatus.connected && (
                        <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#fbbf24' }}>
                          Code: {oneDriveCodePrompt.code} (Copied! Open {oneDriveCodePrompt.url})
                        </div>
                      )}
                    </div>
                  )}

                  {cloudBackupMsg && (
                    <div style={{ background: t.inputBg, border: '1px solid #38bdf8', borderRadius: '9px', padding: '8px 10px', fontSize: '11.5px', fontWeight: 800, color: '#38bdf8' }}>
                      {cloudBackupMsg}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                    <button
                      onClick={() => {
                        const payload = JSON.stringify(
                          {
                            version: 2,
                            exportedAt: new Date().toISOString(),
                            customers,
                            customerBatches,
                            plHistory,
                            gameResults,
                            entries,
                            jodiRatePer10,
                            khataInactiveDays,
                          },
                          null,
                          2
                        );
                        const fileName = `sunny-khata-backup-${getTodayDateKey()}.json`;
                        if (window.SunnyNativeBridge?.exportBackupJson) {
                          const ok = window.SunnyNativeBridge.exportBackupJson(fileName, payload);
                          if (ok) {
                            showToast('☁️ Choose Google Drive / WhatsApp (Also saved in Documents ✓)');
                            return;
                          }
                        }
                        const blob = new Blob([payload], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = fileName;
                        a.click();
                        URL.revokeObjectURL(url);
                        showToast('📥 Full Khata backup downloaded ✓');
                      }}
                      style={{ flex: 1, background: 'rgba(16, 185, 129, 0.16)', border: '1px solid rgba(16, 185, 129, 0.45)', color: '#34d399', borderRadius: '10px', padding: '10px', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}
                    >
                      📤 Export Manual Backup
                    </button>
                    <button
                      onClick={() => {
                        setToolsView('customer_khata');
                        setTimeout(() => khataImportRef.current?.click(), 150);
                      }}
                      style={{ flex: 1, background: 'rgba(56, 189, 248, 0.16)', border: '1px solid rgba(56, 189, 248, 0.45)', color: '#38bdf8', borderRadius: '10px', padding: '10px', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}
                    >
                      📥 Restore Backup
                    </button>
                  </div>
                </>
              ) : toolsView === 'cloud_sync' ? (
                <>
                  {/* Free 4-Phone Live Sync Settings */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        onClick={() => setToolsView('menu')}
                        title="Back to Menu"
                        style={{
                          background: t.inputBg,
                          border: `1px solid ${t.cardBorder}`,
                          color: t.textPrimary,
                          borderRadius: '8px',
                          padding: '5px 7px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <ArrowLeft size={15} />
                      </button>
                      <div>
                        <h2 style={{ fontSize: '15px', fontWeight: 800, color: '#6ee7b7' }}>
                          📡 4-Phone Free Live Sync (₹0)
                        </h2>
                        <p style={{ fontSize: '11px', color: t.textSecondary }}>
                          {syncEnabled
                            ? syncStatus === 'live'
                              ? `🟢 Connected: ${connectedCount} devices${lastSyncTime ? ` • Last sync: ${lastSyncTime}` : ''}`
                              : '🟡 Connecting...'
                            : '⚪ Currently Off'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setToolsView(null)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: t.textSecondary,
                        cursor: 'pointer',
                      }}
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div
                    style={{
                      background: t.inputBg,
                      border: `1px solid ${t.cardBorder}`,
                      borderRadius: '12px',
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div style={{ fontSize: '12px', color: t.textSecondary, lineHeight: '1.45' }}>
                      Enter the same <strong>Sync Code</strong> on all your phones (4 or more) and turn ON. Any numbers added on one phone will sync instantly to all others — 100% free!
                    </div>

                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="text"
                        value={syncRoomId}
                        onChange={(e) => setSyncRoomId(e.target.value)}
                        placeholder="Enter room code (e.g. sunny-live-8899)"
                        style={{
                          flex: 1,
                          background: t.cardBg,
                          border: `1px solid ${t.cardBorder}`,
                          borderRadius: '8px',
                          padding: '9px 10px',
                          color: t.textPrimary,
                          fontSize: '13px',
                          fontWeight: 700,
                          outline: 'none',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const code = `sunny-${Math.floor(1000 + Math.random() * 9000)}`;
                          setSyncRoomId(code);
                          showToast(`New code generated: ${code}`);
                        }}
                        style={{
                          background: t.cardBg,
                          border: `1px solid ${t.cardBorder}`,
                          color: t.accentText,
                          borderRadius: '8px',
                          padding: '9px 10px',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        🎲 New Code
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          let activeCode = syncRoomId.trim();
                          if (!activeCode && !syncEnabled) {
                            activeCode = `sunny-${Math.floor(1000 + Math.random() * 9000)}`;
                            setSyncRoomId(activeCode);
                          }
                          const next = !syncEnabled;
                          setSyncEnabled(next);
                          if (next) {
                            setTimeout(() => pushSyncSnapshot(entries), 200);
                          }
                          showToast(
                            next
                              ? `🟢 Live Sync enabled (Code: ${activeCode})`
                              : '⚪ Live Sync disabled'
                          );
                        }}
                        style={{
                          flex: 1.5,
                          background: syncEnabled ? '#e11d48' : '#059669',
                          border: 'none',
                          color: '#ffffff',
                          borderRadius: '10px',
                          padding: '11px',
                          fontSize: '13px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {syncEnabled ? 'Turn Sync OFF' : '✅ Enable Live Sync'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!cleanSyncTopic) {
                            showToast('Please enter Sync Code first');
                            return;
                          }
                          pullSyncHistory(true);
                        }}
                        style={{
                          flex: 1,
                          background: '#0284c7',
                          border: 'none',
                          color: '#ffffff',
                          borderRadius: '10px',
                          padding: '11px',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '5px',
                        }}
                      >
                        <RefreshCw size={14} />
                        Sync Now
                      </button>
                    </div>

                    {/* This Phone Name + Connected Phones List */}
                    <div
                      style={{
                        borderTop: `1px solid ${t.cardBorder}`,
                        paddingTop: '10px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <div style={{ fontSize: '11px', fontWeight: 800, color: t.accentText }}>
                        📱 This Phone Name (Apne Phone Ka Naam)
                      </div>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <input
                          type="text"
                          value={deviceName}
                          onChange={(e) => setDeviceName(e.target.value)}
                          placeholder="e.g. Main Phone / Ashok OneDrive"
                          style={{
                            flex: 1,
                            background: t.cardBg,
                            border: `1px solid ${t.cardBorder}`,
                            borderRadius: '8px',
                            padding: '8px 10px',
                            color: t.textPrimary,
                            fontSize: '12px',
                            fontWeight: 700,
                            outline: 'none',
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            pullSyncHistory(false);
                            showToast(`Saved phone name: ${deviceName}`);
                          }}
                          style={{
                            background: 'rgba(16, 185, 129, 0.18)',
                            border: '1px solid rgba(16, 185, 129, 0.45)',
                            color: '#34d399',
                            borderRadius: '8px',
                            padding: '8px 10px',
                            fontSize: '11px',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          Save
                        </button>
                      </div>
                      <div style={{ fontSize: '10px', color: t.textSecondary }}>
                        ID: <strong>{deviceId}</strong>
                      </div>

                      <div style={{ fontSize: '11px', fontWeight: 800, color: '#6ee7b7', marginTop: '4px' }}>
                        🔗 Connected Phones ({1 + connectedPeers.length})
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <div
                          style={{
                            background: t.cardBg,
                            border: '1px solid rgba(16, 185, 129, 0.4)',
                            borderRadius: '8px',
                            padding: '7px 10px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: '11px',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 800, color: '#34d399' }}>
                              🟢 {deviceName || 'This Phone'} (This Phone)
                            </div>
                            <div style={{ fontSize: '10px', color: t.textSecondary }}>{deviceId}</div>
                          </div>
                          <div style={{ textAlign: 'right', fontSize: '10px', color: t.textPrimary, fontWeight: 700 }}>
                            {entries.length} items
                          </div>
                        </div>

                        {connectedPeers.length === 0 ? (
                          <div style={{ fontSize: '10.5px', color: t.textSecondary, padding: '4px 2px' }}>
                            No other phone detected yet. Tap "Sync Now" on all phones.
                          </div>
                        ) : (
                          connectedPeers.map((p) => (
                            <div
                              key={p.id}
                              style={{
                                background: t.cardBg,
                                border: `1px solid ${p.online ? 'rgba(16, 185, 129, 0.35)' : t.cardBorder}`,
                                borderRadius: '8px',
                                padding: '7px 10px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                fontSize: '11px',
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 800, color: t.textPrimary }}>
                                  {p.online ? '🟢' : '🟡'} {p.name}
                                </div>
                                <div style={{ fontSize: '10px', color: t.textSecondary }}>
                                  {p.id} • {new Date(p.ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </div>
                              <div style={{ textAlign: 'right', fontSize: '10px', color: t.textSecondary }}>
                                {typeof p.entriesCount === 'number' ? (
                                  <>
                                    <div style={{ fontWeight: 700, color: t.textPrimary }}>{p.entriesCount} items</div>
                                    <div>₹{(p.grandTotal || 0).toLocaleString('en-IN')}</div>
                                  </>
                                ) : (
                                  <span>{p.online ? 'Online' : 'Idle'}</span>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : toolsView === 'daily_report' ? (
                (() => {
                  const rateVal = Number(jodiRatePer10) || 950;
                  const todayKey = getTodayDateKey();
                  const yesterdayKey = getTodayDateKey(Date.now() - 86400000);

                  // Collect all available dateKeys (Today, Yesterday, plus any historical dates)
                  const dateSet = new Set([todayKey, yesterdayKey]);
                  customerBatches.forEach((b) => {
                    if (b?.dateKey) dateSet.add(b.dateKey);
                  });
                  plHistory.forEach((h) => {
                    if (h?.dateKey) dateSet.add(h.dateKey);
                  });
                  const allDateKeys = [...dateSet].sort((a, b) => b.localeCompare(a)).slice(0, 14);
                  const activeDateKey = dailyReportDateKey || todayKey;

                  // Results for activeDateKey
                  const dayResultMap = new Map();
                  plHistory.forEach((h) => {
                    if (h.dateKey === activeDateKey) {
                      const ex = dayResultMap.get(h.category);
                      if (!ex || (h.savedAt || 0) >= ex.savedAt) {
                        dayResultMap.set(h.category, {
                          resultNum: h.resultNum,
                          rateMult: Number(h.rateMult) || rateVal / 10,
                          savedAt: h.savedAt || 0,
                        });
                      }
                    }
                  });
                  if (activeDateKey === todayKey) {
                    CATEGORIES.forEach((cat) => {
                      const r = String(gameResults?.[cat] ?? '').replace(/\D/g, '').slice(0, 2);
                      if (r.length === 2) {
                        dayResultMap.set(cat, {
                          resultNum: normalizeJodiNumber(r),
                          rateMult: rateVal / 10,
                          savedAt: Date.now(),
                        });
                      }
                    });
                  }

                  const dayBatches = customerBatches.filter((b) => b.dateKey === activeDateKey);

                  // Group dayBatches by customerId (including __GROUP__)
                  const custDayMap = new Map();
                  for (const b of dayBatches) {
                    const cid = b.customerId || '__GROUP__';
                    if (!custDayMap.has(cid)) {
                      const custObj =
                        cid === '__GROUP__'
                          ? { id: '__GROUP__', name: 'Group (No Khata)', phone: '' }
                          : customers.find((c) => c.id === cid) || {
                              id: cid,
                              name: b.customerName || 'Unknown',
                              phone: '',
                            };
                      custDayMap.set(cid, {
                        cust: custObj,
                        isGroup: cid === '__GROUP__',
                        sale: 0,
                        declaredSale: 0,
                        payout: 0,
                        slips: 0,
                        gamesSet: new Set(),
                      });
                    }
                    const rec = custDayMap.get(cid);
                    const bSale = Number(b.total) || 0;
                    rec.sale += bSale;
                    rec.slips += 1;
                    if (b.category) rec.gamesSet.add(b.category);
                    const resInfo = dayResultMap.get(b.category);
                    if (resInfo) {
                      rec.declaredSale += bSale;
                      const custObj = rec.cust;
                      const mult = custObj?.ratePer10 ? Number(custObj.ratePer10) / 10 : resInfo.rateMult;
                      const hitAmt = (b.items || []).reduce(
                        (s, it) => (it.number === resInfo.resultNum ? s + (Number(it.amount) || 0) : s),
                        0
                      );
                      rec.payout += Math.round(hitAmt * mult);
                    }
                  }

                  const playedRows = [...custDayMap.values()]
                    .map((r) => ({ ...r, net: r.declaredSale - r.payout }))
                    .sort((a, b) => a.net - b.net || b.sale - a.sale);

                  const playedCustomerOnlyCount = playedRows.filter((r) => !r.isGroup).length;
                  const getAbsentForGame = (targetCat) =>
                    customers
                      .filter((c) => {
                        const rec = custDayMap.get(c.id);
                        if (!rec) return true;
                        return targetCat !== 'ALL' && !rec.gamesSet.has(targetCat);
                      })
                      .map((c) => {
                        const lastTs = Number(c.lastActiveAt || c.firstSeenAt || 0);
                        const daysAgo =
                          lastTs > 0 ? Math.max(0, Math.floor((Date.now() - lastTs) / 86400000)) : null;
                        return { cust: c, daysAgo };
                      })
                      .sort((a, b) => (a.daysAgo ?? 999) - (b.daysAgo ?? 999));

                  const absentList = getAbsentForGame('ALL');
                  const filteredAbsentList =
                    dailyReportAbsentGame === 'ALL'
                      ? absentList
                      : getAbsentForGame(dailyReportAbsentGame);
                  const absentCountsByGame = { ALL: absentList.length };
                  CATEGORIES.forEach((cat) => {
                    absentCountsByGame[cat] = getAbsentForGame(cat).length;
                  });
                  const playedInAbsentGameCount = Math.max(0, customers.length - filteredAbsentList.length);

                  // 6-Game Breakdown for activeDateKey (combines customerBatches + plHistory so yesterday/past sheet totals are never missed!)
                  const gameBreakdown = CATEGORIES.map((cat) => {
                    const gBatches = dayBatches.filter((b) => b.category === cat);
                    const uniqueCusts = new Set(
                      gBatches.filter((b) => b.customerId && b.customerId !== '__GROUP__').map((b) => b.customerId)
                    );
                    const resInfo = dayResultMap.get(cat);
                    const savedPlRec = plHistory.find((h) => h.dateKey === activeDateKey && h.category === cat);
                    let gSale = 0;
                    let gPayout = 0;
                    gBatches.forEach((b) => {
                      gSale += Number(b.total) || 0;
                      if (resInfo) {
                        const custObj = customers.find((c) => c.id === b.customerId);
                        const mult = custObj?.ratePer10 ? Number(custObj.ratePer10) / 10 : resInfo.rateMult;
                        const hitAmt = (b.items || []).reduce(
                          (s, it) => (it.number === resInfo.resultNum ? s + (Number(it.amount) || 0) : s),
                          0
                        );
                        gPayout += Math.round(hitAmt * mult);
                      }
                    });
                    const finalSale = Math.max(gSale, savedPlRec ? Number(savedPlRec.totalSale) || 0 : 0);
                    const finalPayout = Math.max(gPayout, savedPlRec ? Number(savedPlRec.payout) || 0 : 0);
                    const finalResNum = resInfo?.resultNum || savedPlRec?.resultNum || null;
                    const finalNet = finalResNum ? finalSale - finalPayout : null;
                    return {
                      cat,
                      custCount: uniqueCusts.size,
                      slipCount: gBatches.length,
                      sale: finalSale,
                      resNum: finalResNum,
                      payout: finalPayout,
                      net: finalNet,
                    };
                  });

                  const totalDaySale = gameBreakdown.reduce((s, g) => s + g.sale, 0);
                  const totalDayDeclared = gameBreakdown.reduce((s, g) => s + (g.resNum ? g.sale : 0), 0);
                  const totalDayPayout = gameBreakdown.reduce((s, g) => s + g.payout, 0);
                  const totalDayNet = totalDayDeclared - totalDayPayout;
                  const winnersCount = playedRows.filter((r) => r.declaredSale > 0 && r.net < 0).length;
                  const losersCount = playedRows.filter((r) => r.declaredSale > 0 && r.net >= 0).length;

                  const copyDailyReport = () => {
                    const lbl =
                      activeDateKey === todayKey
                        ? `Today (${activeDateKey})`
                        : activeDateKey === yesterdayKey
                          ? `Yesterday (${activeDateKey})`
                          : activeDateKey;
                    const lines = [
                      `DAILY REPORT — ${lbl}`,
                      `Total Customers: ${customers.length} | Played: ${playedCustomerOnlyCount} | Absent: ${absentList.length}`,
                      `Total Sale: ₹${totalDaySale.toLocaleString('en-IN')} | Payout: ₹${totalDayPayout.toLocaleString('en-IN')} | Net: ${totalDayNet >= 0 ? '+₹' : '-₹'}${Math.abs(totalDayNet).toLocaleString('en-IN')}`,
                      '',
                      '--- 6 GAMES ---',
                      ...gameBreakdown.map(
                        (g) =>
                          `${g.cat}: ${g.custCount} Cust | Sale ₹${g.sale}${g.resNum ? ` | [${g.resNum}] Net ${g.net >= 0 ? '+₹' : '-₹'}${Math.abs(g.net)}` : ' | Pending'}`
                      ),
                      '',
                      `--- ABSENT (${absentList.length}) ---`,
                      ...absentList.slice(0, 30).map((a) => `- ${a.cust.name || a.cust.phone}`),
                    ];
                    navigator.clipboard?.writeText(lines.join('\n'));
                    showToast('Daily Report copied');
                  };

                  return (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => setToolsView('menu')}
                            style={{
                              background: t.inputBg,
                              border: `1px solid ${t.cardBorder}`,
                              color: t.textPrimary,
                              borderRadius: '8px',
                              padding: '5px 7px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <ArrowLeft size={15} />
                          </button>
                          <div>
                            <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#38bdf8' }}>
                              Daily Report
                            </h2>
                            <p style={{ fontSize: '10.5px', color: t.textSecondary }}>
                              Total Customers: {customers.length} • Complete Day Summary
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={copyDailyReport}
                          style={{
                            background: 'rgba(56, 189, 248, 0.16)',
                            border: '1px solid rgba(56, 189, 248, 0.45)',
                            color: '#38bdf8',
                            borderRadius: '8px',
                            padding: '6px 10px',
                            fontSize: '11px',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          Copy Report
                        </button>
                      </div>

                      {/* Date Selector */}
                      <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '2px' }}>
                        {allDateKeys.map((dk) => {
                          const active = activeDateKey === dk;
                          const label =
                            dk === todayKey
                              ? `Today (${dk.slice(5)})`
                              : dk === yesterdayKey
                                ? `Yesterday • Kal ka Hisab (${dk.slice(5)})`
                                : dk;
                          return (
                            <button
                              key={dk}
                              onClick={() => setDailyReportDateKey(dk)}
                              style={{
                                flexShrink: 0,
                                background: active ? '#0284c7' : t.inputBg,
                                border: `1px solid ${active ? '#0284c7' : t.cardBorder}`,
                                color: active ? '#ffffff' : t.textPrimary,
                                borderRadius: '8px',
                                padding: '5px 10px',
                                fontSize: '11px',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      {/* 4 KPI Summary Cards */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '7px' }}>
                        <div style={{ background: t.inputBg, border: `1px solid ${t.cardBorder}`, borderRadius: '10px', padding: '8px 10px' }}>
                          <div style={{ fontSize: '10px', color: t.textSecondary, fontWeight: 700 }}>
                            Total Customers: {customers.length}
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: 900, color: '#38bdf8', marginTop: '2px' }}>
                            Played: {playedCustomerOnlyCount} • Absent: {absentList.length}
                          </div>
                        </div>
                        <div
                          style={{
                            background: totalDayNet >= 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.14)',
                            border: `1px solid ${totalDayNet >= 0 ? 'rgba(16, 185, 129, 0.45)' : 'rgba(244, 63, 94, 0.45)'}`,
                            borderRadius: '10px',
                            padding: '8px 10px',
                          }}
                        >
                          <div style={{ fontSize: '10px', color: t.textSecondary, fontWeight: 700 }}>
                            Sale ₹{totalDaySale.toLocaleString('en-IN')} • Bhugtan ₹{totalDayPayout.toLocaleString('en-IN')}
                          </div>
                          <div style={{ fontSize: '14px', fontWeight: 900, color: totalDayNet >= 0 ? '#34d399' : '#fb7185', marginTop: '2px' }}>
                            {totalDayNet >= 0 ? `Bachat: +₹${totalDayNet.toLocaleString('en-IN')}` : `Loss: -₹${Math.abs(totalDayNet).toLocaleString('en-IN')}`}
                          </div>
                        </div>
                      </div>

                      {/* Sub-Tabs: Games (6) | Played | Absent */}
                      <div style={{ display: 'flex', gap: '5px' }}>
                        {[
                          { id: 'games', label: '6 Games' },
                          { id: 'played', label: `Played (${playedRows.length})` },
                          { id: 'absent', label: `Absent (${absentList.length})` },
                        ].map((tab) => {
                          const active = dailyReportSubTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              onClick={() => setDailyReportSubTab(tab.id)}
                              style={{
                                flex: 1,
                                background: active ? '#7c3aed' : t.inputBg,
                                border: `1px solid ${active ? '#7c3aed' : t.cardBorder}`,
                                color: active ? '#ffffff' : t.textPrimary,
                                borderRadius: '8px',
                                padding: '6px 8px',
                                fontSize: '11px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Sub-Tab Content */}
                      <div
                        className="grid-scroll"
                        style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '7px', flex: 1, minHeight: '220px' }}
                      >
                        {dailyReportSubTab === 'games' ? (
                          <>
                            {/* Quick Result Editor for Active Date (e.g. Yesterday / Past Date) */}
                            <div
                              style={{
                                flexShrink: 0,
                                background: t.inputBg,
                                border: `1px solid ${t.cardBorder}`,
                                borderRadius: '10px',
                                padding: '8px 10px',
                              }}
                            >
                              <div style={{ fontSize: '10px', fontWeight: 800, color: '#a78bfa', marginBottom: '6px' }}>
                                🎯 {activeDateKey === todayKey ? 'Today' : activeDateKey === yesterdayKey ? 'Yesterday (Kal)' : activeDateKey} Results (Enter/Edit):
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '4px' }}>
                                {CATEGORIES.map((cat) => {
                                  const curRes = dayResultMap.get(cat)?.resultNum || '';
                                  return (
                                    <div key={`dr-res-${cat}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                                      <span style={{ fontSize: '9px', fontWeight: 800, color: t.textSecondary }}>{cat}</span>
                                      <input
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={2}
                                        defaultValue={curRes}
                                        key={`${activeDateKey}_${cat}_${curRes}`}
                                        placeholder="--"
                                        onBlur={(e) => {
                                          const clean = e.target.value.replace(/\D/g, '').slice(0, 2);
                                          if (clean.length !== 2 || clean === curRes) return;
                                          const resNum = normalizeJodiNumber(clean);
                                          const rateMult = rateVal / 10;
                                          if (activeDateKey === todayKey) {
                                            setGameResults((prev) => ({ ...(prev || {}), [cat]: resNum }));
                                          }
                                          const gBatches = dayBatches.filter((b) => b.category === cat);
                                          const gSale = gBatches.reduce((s, b) => s + (Number(b.total) || 0), 0);
                                          let gPayout = 0;
                                          let gBetOnRes = 0;
                                          gBatches.forEach((b) => {
                                            const custObj = customers.find((c) => c.id === b.customerId);
                                            const mult = custObj?.ratePer10 ? Number(custObj.ratePer10) / 10 : rateMult;
                                            const hitAmt = (b.items || []).reduce(
                                              (s, it) => (it.number === resNum ? s + (Number(it.amount) || 0) : s),
                                              0
                                            );
                                            gBetOnRes += hitAmt;
                                            gPayout += Math.round(hitAmt * mult);
                                          });
                                          const jantriMap = {};
                                          if (activeDateKey === todayKey) {
                                            entries.forEach((en) => {
                                              if (en.category === cat && Number(en.amount) > 0) {
                                                const nk = String(en.number).padStart(2, '0');
                                                jantriMap[nk] = (jantriMap[nk] || 0) + Number(en.amount);
                                              }
                                            });
                                          } else {
                                            gBatches.forEach((b) => {
                                              (b.items || []).forEach((it) => {
                                                const amt = Number(it?.amount) || 0;
                                                if (it?.number && amt > 0) {
                                                  const nk = String(it.number).padStart(2, '0');
                                                  jantriMap[nk] = (jantriMap[nk] || 0) + amt;
                                                }
                                              });
                                            });
                                          }
                                          const [dY, dM, dD] = activeDateKey.split('-').map(Number);
                                          const dLabel = new Date(dY, dM - 1, dD).toLocaleDateString('en-IN', {
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric',
                                          });
                                          setPlHistory((prev) => {
                                            const filtered = prev.filter(
                                              (h) => !(h.dateKey === activeDateKey && h.category === cat)
                                            );
                                            return [
                                              {
                                                id: `${activeDateKey}_${cat}_${Date.now()}`,
                                                dateKey: activeDateKey,
                                                dateLabel: dLabel,
                                                category: cat,
                                                totalSale: gSale,
                                                resultNum: resNum,
                                                betOnResult: gBetOnRes,
                                                ratePer10: rateVal,
                                                rateMult,
                                                payout: gPayout,
                                                net: gSale - gPayout,
                                                jantriMap,
                                                savedAt: Date.now(),
                                              },
                                              ...filtered,
                                            ];
                                          });
                                          if (activeDateKey === todayKey) {
                                            categoryClearAtRef.current[cat] = Date.now();
                                            persistSyncMeta();
                                            setEntries((prev) => prev.filter((en) => en.category !== cat));
                                            setGameResults((prev) => {
                                              if (!prev || !(cat in prev)) return prev;
                                              const next = { ...prev };
                                              delete next[cat];
                                              return next;
                                            });
                                            showToast(`✅ ${cat} [${resNum}] Hisab में सेव & ${cat} क्लियर हो गया!`);
                                          }
                                          showToast(`✅ ${cat} [${resNum}] saved for ${activeDateKey}`);
                                        }}
                                        style={{
                                          width: '100%',
                                          textAlign: 'center',
                                          background: t.cardBg,
                                          border: `1px solid ${curRes ? '#10b981' : t.cardBorder}`,
                                          borderRadius: '6px',
                                          padding: '4px 2px',
                                          fontSize: '12px',
                                          fontWeight: 900,
                                          color: curRes ? '#34d399' : t.textPrimary,
                                          outline: 'none',
                                        }}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                            {gameBreakdown.map((g) => (
                            <button
                              key={g.cat}
                              type="button"
                              onClick={() => {
                                setDailyReportAbsentGame(g.cat);
                                setDailyReportSubTab('absent');
                              }}
                              style={{
                                flexShrink: 0,
                                width: '100%',
                                textAlign: 'left',
                                background: t.inputBg,
                                border: `1px solid ${
                                  g.net !== null
                                    ? g.net >= 0
                                      ? 'rgba(16, 185, 129, 0.45)'
                                      : 'rgba(244, 63, 94, 0.5)'
                                    : t.cardBorder
                                }`,
                                borderRadius: '10px',
                                padding: '9px 11px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              <div>
                                <div style={{ fontSize: '13px', fontWeight: 800, color: '#38bdf8' }}>
                                  {g.cat} {g.resNum ? `[${g.resNum}]` : '(Pending)'}
                                </div>
                                <div style={{ fontSize: '10.5px', color: t.textSecondary, marginTop: '2px' }}>
                                  {g.custCount} Played • {Math.max(0, customers.length - g.custCount)} Absent • {g.slipCount} Slips • Sale ₹{g.sale.toLocaleString('en-IN')}
                                </div>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                {g.net !== null ? (
                                  <div style={{ fontSize: '13px', fontWeight: 900, color: g.net >= 0 ? '#34d399' : '#fb7185' }}>
                                    {g.net >= 0 ? `+₹${g.net.toLocaleString('en-IN')}` : `-₹${Math.abs(g.net).toLocaleString('en-IN')}`}
                                    <div style={{ fontSize: '9px' }}>Hit ₹{g.payout.toLocaleString('en-IN')}</div>
                                  </div>
                                ) : (
                                  <span style={{ fontSize: '10px', color: t.textMuted }}>No Result</span>
                                )}
                              </div>
                            </button>
                          ))}
                          </>
                        ) : dailyReportSubTab === 'played' ? (
                          playedRows.length === 0 ? (
                            <p style={{ fontSize: '12px', color: t.textMuted, textAlign: 'center', padding: '24px 0' }}>
                              No customer activity on this date.
                            </p>
                          ) : (
                            <>
                              <div style={{ fontSize: '10.5px', color: t.textSecondary, fontWeight: 700, padding: '0 2px' }}>
                                Profit to You: {losersCount} • Loss to You (Customer Won): {winnersCount}
                              </div>
                              {playedRows.map((r) => {
                                const isP = r.net >= 0;
                                return (
                                  <button
                                    key={r.cust.id}
                                    onClick={() => {
                                      if (r.isGroup) {
                                        setKhataTab('group');
                                        setSelectedCustomerId(null);
                                      } else {
                                        setSelectedCustomerId(r.cust.id);
                                      }
                                      setToolsView('customer_khata');
                                    }}
                                    style={{
                                      flexShrink: 0,
                                      width: '100%',
                                      textAlign: 'left',
                                      background: t.inputBg,
                                      border: `1px solid ${r.declaredSale > 0 ? (isP ? 'rgba(16, 185, 129, 0.45)' : 'rgba(244, 63, 94, 0.5)') : t.cardBorder}`,
                                      borderRadius: '10px',
                                      padding: '9px 11px',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <div style={{ fontSize: '13px', fontWeight: 800, color: t.textPrimary }}>
                                        {r.cust.name || r.cust.phone}
                                      </div>
                                      {r.declaredSale > 0 ? (
                                        <span style={{ fontSize: '12.5px', fontWeight: 900, color: isP ? '#34d399' : '#fb7185' }}>
                                          {isP ? `+₹${r.net.toLocaleString('en-IN')} PROFIT` : `-₹${Math.abs(r.net).toLocaleString('en-IN')} LOSS`}
                                        </span>
                                      ) : (
                                        <span style={{ fontSize: '10px', color: t.textMuted }}>Pending</span>
                                      )}
                                    </div>
                                    <div style={{ fontSize: '10px', color: t.textSecondary, marginTop: '2px' }}>
                                      Sale: ₹{r.sale.toLocaleString('en-IN')} • Hit: ₹{r.payout.toLocaleString('en-IN')} • {r.slips} Slips
                                    </div>
                                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '5px' }}>
                                      {CATEGORIES.map((cat) => {
                                        const played = r.gamesSet.has(cat);
                                        return (
                                          <span
                                            key={cat}
                                            style={{
                                              fontSize: '9.5px',
                                              fontWeight: 800,
                                              padding: '2px 5px',
                                              borderRadius: '4px',
                                              background: played ? 'rgba(16, 185, 129, 0.16)' : 'rgba(148, 163, 184, 0.10)',
                                              color: played ? '#34d399' : t.textMuted,
                                              border: `1px solid ${played ? 'rgba(16, 185, 129, 0.4)' : t.cardBorder}`,
                                            }}
                                          >
                                            {cat} {played ? '✓' : '✗'}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </button>
                                );
                              })}
                            </>
                          )
                        ) : (
                          <>
                            {/* Game-wise Absent Filter Pills */}
                            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', flexShrink: 0 }}>
                              {['ALL', ...CATEGORIES].map((cat) => {
                                const isSel = dailyReportAbsentGame === cat;
                                const cnt = absentCountsByGame[cat] ?? 0;
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => setDailyReportAbsentGame(cat)}
                                    style={{
                                      background: isSel ? '#f59e0b' : t.inputBg,
                                      border: `1px solid ${isSel ? '#f59e0b' : t.cardBorder}`,
                                      color: isSel ? '#111827' : t.textPrimary,
                                      borderRadius: '7px',
                                      padding: '4px 8px',
                                      fontSize: '10.5px',
                                      fontWeight: 800,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {cat === 'ALL' ? `All Day (${cnt})` : `${cat} (${cnt})`}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Live Total / Played / Absent Summary */}
                            <div
                              style={{
                                flexShrink: 0,
                                background: 'rgba(245, 158, 11, 0.10)',
                                border: '1px solid rgba(245, 158, 11, 0.35)',
                                borderRadius: '9px',
                                padding: '7px 10px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '6px',
                                fontSize: '11px',
                                fontWeight: 800,
                              }}
                            >
                              <span style={{ color: t.textSecondary }}>
                                Total: <strong style={{ color: t.textPrimary }}>{customers.length}</strong>
                              </span>
                              <span style={{ color: '#34d399' }}>
                                ✓ Played ({dailyReportAbsentGame}): {playedInAbsentGameCount}
                              </span>
                              <span style={{ color: '#fbbf24' }}>
                                ⏳ Absent: {filteredAbsentList.length}
                              </span>
                            </div>

                            {filteredAbsentList.length === 0 ? (
                              <p style={{ fontSize: '12px', color: '#34d399', textAlign: 'center', padding: '24px 0', fontWeight: 700 }}>
                                🎉 {dailyReportAbsentGame === 'ALL' ? 'No absent customers — everyone played today!' : `All ${customers.length} customers played in ${dailyReportAbsentGame}!`}
                              </p>
                            ) : (
                              filteredAbsentList.map((a) => (
                                <button
                                  key={a.cust.id}
                                  onClick={() => {
                                    setSelectedCustomerId(a.cust.id);
                                    setToolsView('customer_khata');
                                  }}
                                  style={{
                                    flexShrink: 0,
                                    width: '100%',
                                    textAlign: 'left',
                                    background: t.inputBg,
                                    border: `1px solid ${t.cardBorder}`,
                                    borderRadius: '10px',
                                    padding: '9px 11px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <div>
                                    <div style={{ fontSize: '13px', fontWeight: 800, color: t.textPrimary }}>
                                      {a.cust.name || a.cust.phone}
                                    </div>
                                    {a.cust.phone && (
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                                        {a.cust.name !== a.cust.phone && (
                                          <span style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 700 }}>
                                            {a.cust.phone}
                                          </span>
                                        )}
                                        <span
                                          role="button"
                                          tabIndex={0}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            navigator.clipboard?.writeText(a.cust.phone).catch(() => {});
                                            showToast(`📋 Copied ${a.cust.phone}`);
                                          }}
                                          style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '3px',
                                            fontSize: '9.5px',
                                            fontWeight: 800,
                                            color: '#38bdf8',
                                            background: 'rgba(56, 189, 248, 0.14)',
                                            border: '1px solid rgba(56, 189, 248, 0.4)',
                                            borderRadius: '5px',
                                            padding: '2px 6px',
                                            cursor: 'pointer',
                                          }}
                                        >
                                          <Copy size={10} /> Copy
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                  <div style={{ textAlign: 'right', fontSize: '10.5px', fontWeight: 700, color: '#fbbf24' }}>
                                    {a.daysAgo === null
                                      ? 'No games yet'
                                      : a.daysAgo === 0
                                        ? 'Active Today'
                                        : `${a.daysAgo}d ago`}
                                  </div>
                                </button>
                              ))
                            )}
                          </>
                        )}
                      </div>
                    </>
                  );
                })()
              ) : toolsView === 'customer_khata' ? (
                (() => {
                  const rateVal = Number(jodiRatePer10) || 950;
                  const todayKey = getTodayDateKey();

                  // Build lookup of declared results: key = `${dateKey}_${cat}` -> { resultNum, rateMult }
                  const resultMap = new Map();
                  plHistory.forEach((h) => {
                    const k = `${h.dateKey}_${h.category}`;
                    const ex = resultMap.get(k);
                    if (!ex || (h.savedAt || 0) >= ex.savedAt) {
                      resultMap.set(k, {
                        resultNum: h.resultNum,
                        rateMult: Number(h.rateMult) || rateVal / 10,
                        savedAt: h.savedAt || 0,
                      });
                    }
                  });
                  CATEGORIES.forEach((cat) => {
                    const r = String(gameResults?.[cat] ?? '').replace(/\D/g, '').slice(0, 2);
                    if (r.length === 2) {
                      resultMap.set(`${todayKey}_${cat}`, {
                        resultNum: normalizeJodiNumber(r),
                        rateMult: rateVal / 10,
                        savedAt: Date.now(),
                      });
                    }
                  });

                  const computeCustomerStats = (cust) => {
                    const batches = customerBatches.filter((b) => b.customerId === cust.id);
                    const effRateMult = cust.ratePer10 ? Number(cust.ratePer10) / 10 : null;
                    let totalSale = 0;
                    let totalPayout = 0;
                    let declaredSale = 0;
                    const byCat = {};
                    CATEGORIES.forEach((c) => {
                      byCat[c] = { sale: 0, declaredSale: 0, payout: 0, count: 0 };
                    });

                    const enrichedBatches = batches.map((b) => {
                      const sale = Number(b.total) || 0;
                      totalSale += sale;
                      if (byCat[b.category]) {
                        byCat[b.category].sale += sale;
                        byCat[b.category].count += 1;
                      }
                      const resInfo = resultMap.get(`${b.dateKey}_${b.category}`);
                      let payout = 0;
                      let betOnWin = 0;
                      if (resInfo) {
                        declaredSale += sale;
                        const mult = effRateMult ?? resInfo.rateMult;
                        betOnWin = (b.items || []).reduce(
                          (s, it) => (it.number === resInfo.resultNum ? s + (Number(it.amount) || 0) : s),
                          0
                        );
                        payout = Math.round(betOnWin * mult);
                        totalPayout += payout;
                        if (byCat[b.category]) {
                          byCat[b.category].declaredSale += sale;
                          byCat[b.category].payout += payout;
                        }
                      }
                      return {
                        ...b,
                        resNum: resInfo?.resultNum || null,
                        betOnWin,
                        payout,
                        net: resInfo ? sale - payout : null,
                      };
                    });

                    const tier = getCustomerTier(cust, khataInactiveDays);
                    const net = declaredSale - totalPayout;

                    // Group batches by dateKey to compute Day-by-Day Loss & Day Gap
                    const dayMap = new Map();
                    for (const b of enrichedBatches) {
                      const dk = b.dateKey || 'unknown';
                      if (!dayMap.has(dk)) {
                        dayMap.set(dk, {
                          dateKey: dk,
                          dateLabel: b.dateLabel || dk,
                          sale: 0,
                          declaredSale: 0,
                          payout: 0,
                          games: [],
                          batches: [],
                        });
                      }
                      const dRec = dayMap.get(dk);
                      const bSale = Number(b.total) || 0;
                      dRec.sale += bSale;
                      if (b.resNum) {
                        dRec.declaredSale += bSale;
                        dRec.payout += Number(b.payout) || 0;
                      }
                      if (b.category && !dRec.games.includes(b.category)) {
                        dRec.games.push(b.category);
                      }
                      dRec.batches.push(b);
                    }
                    const chronoDays = [...dayMap.values()].sort((a, b) =>
                      a.dateKey.localeCompare(b.dateKey)
                    );
                    let lastGapDays = 0;
                    let maxGapDays = 0;
                    let lossDaysCount = 0;
                    for (let di = 0; di < chronoDays.length; di++) {
                      const dRec = chronoDays[di];
                      dRec.net = dRec.declaredSale - dRec.payout;
                      if (dRec.declaredSale > 0 && dRec.net < 0) lossDaysCount++;
                      if (di === 0) {
                        dRec.gapDays = null;
                        dRec.gapLabel = 'First Day';
                      } else {
                        const prevMs = Date.parse(chronoDays[di - 1].dateKey);
                        const currMs = Date.parse(dRec.dateKey);
                        const gap =
                          Number.isFinite(prevMs) && Number.isFinite(currMs)
                            ? Math.max(0, Math.round((currMs - prevMs) / 86400000))
                            : null;
                        dRec.gapDays = gap;
                        dRec.gapLabel =
                          gap === null
                            ? ''
                            : gap <= 1
                              ? 'Next Day'
                              : `After ${gap} Days`;
                        if (gap !== null) {
                          lastGapDays = gap;
                          if (gap > maxGapDays) maxGapDays = gap;
                        }
                      }
                    }
                    const dayRecords = [...chronoDays].reverse();

                    return {
                      cust,
                      tier,
                      batches: enrichedBatches,
                      dayRecords,
                      lossDaysCount,
                      lastGapDays,
                      maxGapDays,
                      totalSale,
                      declaredSale,
                      totalPayout,
                      net,
                      byCat,
                    };
                  };

                  const formatShortDate = (ts) => {
                    if (!ts) return 'Today';
                    try {
                      return new Date(ts).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: '2-digit',
                      });
                    } catch {
                      return '';
                    }
                  };

                  const getCustDisplay = (cust) => {
                    const rawName = (cust?.name || '').trim();
                    const rawPhone = (cust?.phone || '').trim();
                    const digitsName = rawName.replace(/\D/g, '');
                    const isPhoneOnly =
                      (!rawName && Boolean(rawPhone)) ||
                      (digitsName.length >= 10 && digitsName.length === rawName.replace(/[\s+\-()]/g, '').length);
                    if (isPhoneOnly) {
                      return {
                        primary: `📞 ${rawPhone || rawName}`,
                        subPhone: '',
                        isPhoneOnly: true,
                      };
                    }
                    return {
                      primary: `👤 ${rawName || 'Unknown'}`,
                      subPhone: rawPhone && rawPhone !== rawName ? rawPhone : '',
                      isPhoneOnly: false,
                    };
                  };

                  const sortStats = (list) => {
                    return [...list].sort((a, b) => {
                      if (khataSortBy === 'name') {
                        return (a.cust.name || a.cust.phone || '').localeCompare(
                          b.cust.name || b.cust.phone || '',
                          'en',
                          { numeric: true, sensitivity: 'base' }
                        );
                      }
                      if (khataSortBy === 'sale') {
                        if (b.totalSale !== a.totalSale) return b.totalSale - a.totalSale;
                      } else if (khataSortBy === 'loss') {
                        if (a.net !== b.net) return a.net - b.net;
                      } else {
                        const tDiff = (b.cust.lastActiveAt || 0) - (a.cust.lastActiveAt || 0);
                        if (tDiff !== 0) return tDiff;
                      }
                      return (a.cust.name || '').localeCompare(b.cust.name || '', 'en', {
                        numeric: true,
                        sensitivity: 'base',
                      });
                    });
                  };

                  const rawAllStats = customers.map((c) => {
                    const st = computeCustomerStats(c);
                    if (khataPnlGame === 'ALL' && khataListDateFilter === 'all') {
                      return { ...st, gameSale: st.totalSale, gamePayout: st.totalPayout, gameDeclaredSale: st.declaredSale, gameNet: st.net };
                    }
                    let gSale = 0;
                    let gDecl = 0;
                    let gPay = 0;
                    st.batches.forEach((b) => {
                      if (khataListDateFilter === 'today' && b.dateKey !== todayKey) return;
                      if (khataPnlGame !== 'ALL' && b.category !== khataPnlGame) return;
                      const s = Number(b.total) || 0;
                      gSale += s;
                      if (b.resNum) {
                        gDecl += s;
                        gPay += Number(b.payout) || 0;
                      }
                    });
                    return {
                      ...st,
                      totalSale: gSale,
                      totalPayout: gPay,
                      declaredSale: gDecl,
                      net: gDecl - gPay,
                    };
                  }).filter((st) => (khataPnlGame === 'ALL' && khataListDateFilter === 'all') || st.totalSale > 0);
                  const allStats = sortStats(rawAllStats);
                  const groupStats = computeCustomerStats({
                    id: '__GROUP__',
                    name: 'Group (No Khata)',
                    phone: '',
                    activeDays: [],
                  });
                  const dailyList = allStats.filter((s) => s.tier === 'daily');
                  const newList = allStats.filter((s) => s.tier === 'new');
                  const occList = allStats.filter((s) => s.tier === 'occasional');
                  const cashCustList = allStats.filter((s) => Boolean(s.cust.isCashPunter));
                  const hrCustList = allStats.filter((s) => (hitAndRunMap.get(s.cust.id) || 0) >= 2);
                  const profitCustList = allStats
                    .filter(
                      (s) =>
                        (khataPnlGame !== 'ALL' || khataListDateFilter === 'today')
                          ? (s.declaredSale > 0 && s.net >= 0)
                          : (s.cust.manualTier === 'profit' || (s.declaredSale > 0 && s.net >= 0 && s.cust.manualTier !== 'loss'))
                    )
                    .sort((a, b) => b.net - a.net || b.totalSale - a.totalSale);
                  const lossCustList = allStats
                    .filter(
                      (s) =>
                        (khataPnlGame !== 'ALL' || khataListDateFilter === 'today')
                          ? (s.declaredSale > 0 && s.net < 0)
                          : (s.cust.manualTier === 'loss' || (s.declaredSale > 0 && s.net < 0 && s.cust.manualTier !== 'profit'))
                    )
                    .sort((a, b) => a.net - b.net || b.totalSale - a.totalSale);
                  const pnlList = [...allStats].sort((a, b) => a.net - b.net || b.totalSale - a.totalSale);
                  const bulk40CustList = allStats.filter((s) =>
                    s.batches.some((b) => b.isBulk40 || new Set((b.items || []).map((x) => Number(x.number))).size > 40)
                  );

                  const q = khataSearch.trim().toLowerCase();
                  const activeList = (
                    khataTab === 'daily'
                      ? dailyList
                      : khataTab === 'new'
                        ? newList
                        : khataTab === 'cash_cust'
                          ? cashCustList
                          : khataTab === 'hit_run'
                            ? hrCustList
                            : khataTab === 'profit_cust'
                            ? profitCustList
                            : khataTab === 'loss_cust'
                              ? lossCustList
                              : khataTab === 'bulk40'
                                ? bulk40CustList
                                : khataTab === 'occasional'
                                  ? occList
                                  : khataTab === 'pnl'
                                    ? pnlList
                                    : allStats
                  ).filter(
                    (s) =>
                      !q ||
                      (s.cust.name || '').toLowerCase().includes(q) ||
                      (s.cust.phone || '').includes(q)
                  );

                  const selectedStats = selectedCustomerId
                    ? allStats.find((s) => s.cust.id === selectedCustomerId) || null
                    : null;

                  const exportKhataBackup = () => {
                    const payload = JSON.stringify(
                      {
                        version: 1,
                        exportedAt: new Date().toISOString(),
                        customers,
                        customerBatches,
                        plHistory,
                        gameResults,
                        jodiRatePer10,
                        khataInactiveDays,
                      },
                      null,
                      2
                    );
                    const fileName = `sunny-khata-backup-${todayKey}.json`;
                    if (window.SunnyNativeBridge?.exportBackupJson) {
                      const ok = window.SunnyNativeBridge.exportBackupJson(fileName, payload);
                      if (ok) {
                        showToast('☁️ Choose Google Drive / WhatsApp (Also saved in Documents ✓)');
                        return;
                      }
                    }
                    const blob = new Blob([payload], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = fileName;
                    a.click();
                    URL.revokeObjectURL(url);
                    showToast('📥 Full Khata backup downloaded ✓');
                  };

                  const handleImportBackup = (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      try {
                        const data = JSON.parse(String(reader.result || '{}'));
                        if (Array.isArray(data.customers)) {
                          setCustomers((prev) => {
                            const map = new Map(prev.map((c) => [c.id, c]));
                            data.customers.forEach((c) => {
                              if (c?.id) map.set(c.id, c);
                            });
                            return [...map.values()];
                          });
                        }
                        if (Array.isArray(data.customerBatches)) {
                          setCustomerBatches((prev) => {
                            const map = new Map(prev.map((b) => [b.id, b]));
                            data.customerBatches.forEach((b) => {
                              if (b?.id) map.set(b.id, b);
                            });
                            return [...map.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
                          });
                        }
                        if (Array.isArray(data.plHistory)) {
                          setPlHistory((prev) => {
                            const map = new Map(prev.map((h) => [h.id, h]));
                            data.plHistory.forEach((h) => {
                              if (h?.id) map.set(h.id, h);
                            });
                            return [...map.values()];
                          });
                        }
                        showToast('✅ Full Khata restored from backup!');
                      } catch {
                        showToast('❌ Invalid backup file');
                      }
                    };
                    reader.readAsText(file);
                    e.target.value = '';
                  };

                  const addManualCustomer = (asCash = false) => {
                    const nm = khataNewNameInput.trim();
                    if (!nm) return;
                    const hasH2HCode = KHATA_H2H_REGEX.test(nm);
                    const hasM2HCode = KHATA_M2H_REGEX.test(nm);
                    const cleanNm = stripKhataModeCodes(nm) || nm;
                    const finalAsCash = hasH2HCode ? true : hasM2HCode ? false : Boolean(asCash);
                    const digitsOnly = cleanNm.replace(/\D/g, '');
                    const existingCust = findMatchingCustomer(customers, cleanNm, digitsOnly);
                    if (existingCust) {
                      if (Boolean(existingCust.isCashPunter) === finalAsCash) {
                        showToast('Customer already exists');
                        return;
                      }
                      setCustomers((prev) =>
                        prev.map((c) => {
                          if (c.id !== existingCust.id) return c;
                          const aliases = Array.isArray(c.aliases) ? [...c.aliases] : [];
                          if (cleanNm && !aliases.some((a) => a.toLowerCase() === cleanNm.toLowerCase())) {
                            aliases.push(cleanNm);
                          }
                          if (nm && !aliases.some((a) => a.toLowerCase() === nm.toLowerCase())) {
                            aliases.push(nm);
                          }
                          return {
                            ...c,
                            aliases,
                            isCashPunter: finalAsCash,
                            forcePass: finalAsCash,
                          };
                        })
                      );
                      setKhataNewNameInput('');
                      showToast(finalAsCash ? `💵 ${existingCust.name} -> Cash Punter (H2H/S2S) ✓` : `🌅 ${existingCust.name} -> Morning Khata ✓`);
                      return;
                    }
                    const nowTs = Date.now();
                    const initialAliases = cleanNm.toLowerCase() === nm.toLowerCase() ? [cleanNm] : [cleanNm, nm];
                    setCustomers((prev) => [
                      {
                        id: `cust-${nowTs}-${Math.random().toString(36).slice(2, 6)}`,
                        name: cleanNm,
                        aliases: initialAliases,
                        phone: digitsOnly.length === 10 ? digitsOnly : '',
                        ratePer10: null,
                        manualTier: null,
                        isCashPunter: finalAsCash,
                        forcePass: finalAsCash,
                        forceSafe: false,
                        firstSeenAt: nowTs,
                        lastActiveAt: nowTs,
                        activeDays: [],
                        totalGamesCount: 0,
                        totalSaleAllTime: 0,
                      },
                      ...prev,
                    ]);
                    setKhataNewNameInput('');
                    showToast(finalAsCash ? `💵 Cash Punter ${cleanNm} added ✓` : `🌅 Morning Customer ${cleanNm} added ✓`);
                  };

                  if (selectedStats) {
                    const { cust, tier, batches, totalSale, totalPayout, net, byCat } = selectedStats;
                    const tierLabel =
                      tier === 'daily' ? 'Daily' : tier === 'new' ? 'New' : 'Occasional';
                    const disp = getCustDisplay(cust);
                    const joinedStr = formatShortDate(cust.firstSeenAt);
                    const lastStr = formatShortDate(cust.lastActiveAt);
                    const avatarChar = (cust.name || cust.phone || 'C').trim().charAt(0).toUpperCase();
                    return (
                      <>
                        {/* Executive Customer Profile Header Card */}
                        <div
                          style={{
                            background: themeMode === 'light'
                              ? 'linear-gradient(135deg, #eff6ff 0%, #f0f9ff 100%)'
                              : 'linear-gradient(135deg, rgba(29,78,216,0.22) 0%, rgba(3,105,161,0.16) 100%)',
                            border: '1.5px solid rgba(56, 189, 248, 0.35)',
                            borderRadius: '16px',
                            padding: '12px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '10px',
                            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.12)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                            <button
                              onClick={() => setSelectedCustomerId(null)}
                              style={{
                                background: themeMode === 'light' ? '#ffffff' : 'rgba(15,23,42,0.55)',
                                border: `1px solid ${t.cardBorder}`,
                                color: t.textPrimary,
                                borderRadius: '10px',
                                padding: '7px 8px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <ArrowLeft size={16} />
                            </button>
                            <div
                              style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '12px',
                                background: 'linear-gradient(135deg, #1d4ed8, #0284c7)',
                                color: '#ffffff',
                                fontWeight: 900,
                                fontSize: '17px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                boxShadow: '0 3px 10px rgba(29, 78, 216, 0.35)',
                              }}
                            >
                              {avatarChar}
                            </div>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <h2 style={{ fontSize: '15.5px', fontWeight: 900, color: t.textPrimary, margin: 0 }}>
                                  {disp.primary}
                                </h2>
                                <span
                                  style={{
                                    fontSize: '9.5px',
                                    fontWeight: 800,
                                    padding: '2px 7px',
                                    borderRadius: '999px',
                                    background: 'rgba(37, 99, 235, 0.18)',
                                    color: themeMode === 'light' ? '#1d4ed8' : '#60a5fa',
                                    border: '1px solid rgba(59, 130, 246, 0.35)',
                                  }}
                                >
                                  {tierLabel}
                                </span>
                              </div>
                              {(disp.subPhone || cust.phone) && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                                  {disp.subPhone && (
                                    <span style={{ fontSize: '11.5px', color: themeMode === 'light' ? '#0369a1' : '#38bdf8', fontWeight: 800 }}>
                                      📞 {disp.subPhone}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const numToCopy = cust.phone || disp.subPhone;
                                      navigator.clipboard?.writeText(numToCopy).catch(() => {});
                                      showToast(`📋 Copied ${numToCopy}`);
                                    }}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                      fontSize: '10px',
                                      fontWeight: 800,
                                      color: themeMode === 'light' ? '#0369a1' : '#38bdf8',
                                      background: 'rgba(56, 189, 248, 0.14)',
                                      border: '1px solid rgba(56, 189, 248, 0.4)',
                                      borderRadius: '999px',
                                      padding: '2px 8px',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <Copy size={10} /> Copy
                                  </button>
                                </div>
                              )}
                              <p style={{ fontSize: '10px', color: t.textSecondary, marginTop: '3px', fontWeight: 600 }}>
                                {(cust.activeDays || []).length} Days • {batches.length} Slips • {joinedStr} → {lastStr}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Manual Category Move */}
                        <div
                          style={{
                            display: 'flex',
                            gap: '4px',
                            flexWrap: 'wrap',
                            background: t.inputBg,
                            border: `1px solid ${t.cardBorder}`,
                            borderRadius: '12px',
                            padding: '4px',
                          }}
                        >
                          {[
                            { k: null, label: 'Auto' },
                            { k: 'daily', label: 'Daily' },
                            { k: 'profit', label: 'Profit' },
                            { k: 'loss', label: 'Loss' },
                            { k: 'occasional', label: 'Occasional' },
                          ].map((opt) => {
                            const active = (cust.manualTier ?? null) === opt.k;
                            const activeColor =
                              opt.k === 'profit'
                                ? '#059669'
                                : opt.k === 'loss'
                                  ? '#e11d48'
                                  : '#2563eb';
                            return (
                              <button
                                key={String(opt.k)}
                                onClick={() =>
                                  setCustomers((prev) =>
                                    prev.map((c) =>
                                      c.id === cust.id
                                        ? {
                                            ...c,
                                            manualTier: opt.k,
                                            forceSafe: opt.k === 'profit',
                                            forcePass: opt.k === 'loss',
                                          }
                                        : c
                                    )
                                  )
                                }
                                style={{
                                  flex: '1 1 auto',
                                  background: active ? activeColor : 'transparent',
                                  border: 'none',
                                  color: active ? '#ffffff' : t.textSecondary,
                                  borderRadius: '8px',
                                  padding: '6px 8px',
                                  fontSize: '10.5px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  boxShadow: active ? '0 2px 6px rgba(0,0,0,0.18)' : 'none',
                                }}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Risk Shield Control (Auto / Always Pass / Keep Safe) */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            flexWrap: 'wrap',
                            background: t.inputBg,
                            border: `1px solid ${t.cardBorder}`,
                            borderRadius: '12px',
                            padding: '7px 8px',
                          }}
                        >
                          <span style={{ fontSize: '10px', fontWeight: 800, color: themeMode === 'light' ? '#1d4ed8' : '#60a5fa' }}>
                            🛡️ Risk Shield:
                          </span>
                          {[
                            { mode: 'auto', label: 'Auto (Loss/15d+)', active: !cust.forcePass && !cust.forceSafe, col: '#2563eb' },
                            { mode: 'pass', label: 'Always Aage Pass', active: Boolean(cust.forcePass), col: '#e11d48' },
                            { mode: 'safe', label: 'Keep Safe', active: Boolean(cust.forceSafe), col: '#059669' },
                          ].map((rm) => (
                            <button
                              key={rm.mode}
                              type="button"
                              onClick={() => {
                                setCustomers((prev) =>
                                  prev.map((c) =>
                                    c.id === cust.id
                                      ? {
                                          ...c,
                                          forcePass: rm.mode === 'pass',
                                          forceSafe: rm.mode === 'safe',
                                        }
                                      : c
                                  )
                                );
                                showToast(`🛡️ ${disp.primary}: ${rm.label}`);
                              }}
                              style={{
                                flex: '1 1 auto',
                                background: rm.active ? rm.col : t.cardBg,
                                border: `1px solid ${rm.active ? rm.col : t.cardBorder}`,
                                color: rm.active ? '#ffffff' : t.textPrimary,
                                borderRadius: '8px',
                                padding: '5px 8px',
                                fontSize: '10px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {rm.label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              const nextCash = !cust.isCashPunter;
                              setCustomers((prev) =>
                                prev.map((c) =>
                                  c.id === cust.id
                                    ? {
                                        ...c,
                                        isCashPunter: nextCash,
                                        forcePass: nextCash ? true : c.forcePass,
                                        forceSafe: nextCash ? false : c.forceSafe,
                                      }
                                    : c
                                )
                              );
                              showToast(
                                nextCash
                                  ? `💵 ${disp.primary}: Cash Punter ON (100% आगे पास)`
                                  : `🌅 ${disp.primary}: Morning Khata पर शिफ्ट`
                              );
                            }}
                            style={{
                              flex: '1 1 auto',
                              background: cust.isCashPunter ? '#0284c7' : t.cardBg,
                              border: `1px solid ${cust.isCashPunter ? '#0284c7' : t.cardBorder}`,
                              color: cust.isCashPunter ? '#ffffff' : (themeMode === 'light' ? '#0369a1' : '#38bdf8'),
                              borderRadius: '8px',
                              padding: '5px 8px',
                              fontSize: '10px',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            {cust.isCashPunter ? '💵 Cash Punter ✓' : '💵 Cash बनाएं'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const defDate = khataDetailDateKey && khataDetailDateKey !== 'ALL' ? khataDetailDateKey : todayKey;
                              const dayPays = (Array.isArray(cust.payments) ? cust.payments : []).filter((p) => p.dateKey === defDate);
                              const dayRec = dayPays.filter((p) => p.type === 'received').reduce((s, p) => s + (Number(p.amount) || 0), 0);
                              const dayPaid = dayPays.filter((p) => p.type === 'paid').reduce((s, p) => s + (Number(p.amount) || 0), 0);
                              setBillReportModal({
                                cust,
                                partyName: disp.primary || cust.name || '',
                                partyPhone: cust.phone || '',
                                dateKey: defDate,
                                fromCat: 'DB',
                                toCat: 'DS',
                                openingBal: '0',
                                custPaidAmt: String(dayRec || 0),
                                wePaidAmt: String(dayPaid || 0),
                              });
                            }}
                            style={{
                              flex: '1 1 100%',
                              marginTop: '4px',
                              background: 'linear-gradient(135deg, #1d4ed8, #0284c7)',
                              border: 'none',
                              color: '#ffffff',
                              borderRadius: '10px',
                              padding: '9px 12px',
                              fontSize: '12px',
                              fontWeight: 900,
                              cursor: 'pointer',
                              boxShadow: '0 4px 12px rgba(29, 78, 216, 0.35)',
                            }}
                          >
                            🧾 Bill Image (SUNNY GROUP Report) भेजें
                          </button>
                        </div>

                        {/* Customer Lifetime P&L Summary */}
                        {(() => {
                          const custPayments = Array.isArray(cust.payments) ? cust.payments : [];
                          const totalPaid = custPayments
                            .filter((p) => p.type === 'paid')
                            .reduce((s, p) => s + (Number(p.amount) || 0), 0);
                          const totalGot = custPayments
                            .filter((p) => p.type === 'received')
                            .reduce((s, p) => s + (Number(p.amount) || 0), 0);
                          const remBal = net - totalGot + totalPaid;

                          const addCustPayment = (payType) => {
                            const amt = parseFloat(khataPayAmt);
                            if (!amt || amt <= 0) {
                              showToast('Enter amount (₹)');
                              return;
                            }
                            const nowTs = Date.now();
                            const newPay = {
                              id: `pay-${nowTs}-${Math.random().toString(36).slice(2, 6)}`,
                              type: payType,
                              amount: amt,
                              note: khataPayNote.trim(),
                              dateKey: getTodayDateKey(),
                              createdAt: nowTs,
                            };
                            const nextPayments = [newPay, ...custPayments];
                            const updatedCust = {
                              ...cust,
                              payments: nextPayments,
                              paymentsUpdatedAt: nowTs,
                              lastActiveAt: Math.max(cust.lastActiveAt || 0, nowTs),
                            };
                            setCustomers((prev) => prev.map((c) => (c.id === cust.id ? updatedCust : c)));
                            pushDeltaSync([], {}, [updatedCust]);
                            setTimeout(() => pushSyncSnapshot(entriesRef.current), 150);
                            setKhataPayAmt('');
                            setKhataPayNote('');
                            showToast(
                              payType === 'paid'
                                ? `Saved Paid ₹${amt.toLocaleString('en-IN')}`
                                : `Saved Received ₹${amt.toLocaleString('en-IN')}`
                            );
                          };

                          const deleteCustPayment = (payId) => {
                            const nowTs = Date.now();
                            const nextPayments = custPayments.filter((p) => p.id !== payId);
                            const updatedCust = {
                              ...cust,
                              payments: nextPayments,
                              paymentsUpdatedAt: nowTs,
                              lastActiveAt: Math.max(cust.lastActiveAt || 0, nowTs),
                            };
                            setCustomers((prev) => prev.map((c) => (c.id === cust.id ? updatedCust : c)));
                            pushDeltaSync([], {}, [updatedCust]);
                            setTimeout(() => pushSyncSnapshot(entriesRef.current), 150);
                            showToast('Payment entry deleted');
                          };

                          return (
                            <>
                              <div
                                style={{
                                  background: net >= 0 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(244, 63, 94, 0.14)',
                                  border: `1px solid ${net >= 0 ? 'rgba(16, 185, 129, 0.45)' : 'rgba(244, 63, 94, 0.45)'}`,
                                  borderRadius: '12px',
                                  padding: '10px 12px',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                }}
                              >
                                <div>
                                  <div style={{ fontSize: '11px', color: t.textSecondary }}>
                                    काम आया (Sale): <strong>₹{totalSale.toLocaleString('en-IN')}</strong>
                                  </div>
                                  <div style={{ fontSize: '11px', color: t.textSecondary }}>
                                    जोड़ी लगी (Payout): <strong>₹{totalPayout.toLocaleString('en-IN')}</strong>
                                  </div>
                                  <div style={{ fontSize: '10.5px', color: '#34d399', fontWeight: 800, marginTop: '2px' }}>
                                    ➕ देके गया (मिला): ₹{totalGot.toLocaleString('en-IN')}
                                  </div>
                                  <div style={{ fontSize: '10.5px', color: '#fb7185', fontWeight: 800 }}>
                                    ➖ लेके गया (दिया): ₹{totalPaid.toLocaleString('en-IN')}
                                  </div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontSize: '16px', fontWeight: 900, color: net >= 0 ? '#34d399' : '#fb7185' }}>
                                    {net >= 0 ? '+₹' : '-₹'}
                                    {Math.abs(net).toLocaleString('en-IN')}
                                  </div>
                                  <div style={{ fontSize: '10px', fontWeight: 700, color: net >= 0 ? '#34d399' : '#fb7185' }}>
                                    {net >= 0 ? 'टोटल प्लस (PROFIT)' : 'टोटल माइनस (LOSS)'}
                                  </div>
                                  {(() => {
                                    const cashNet = Math.round((totalGot - totalPaid) * 100) / 100;
                                    return (
                                      <div
                                        style={{
                                          fontSize: '10px',
                                          fontWeight: 800,
                                          color: cashNet >= 0 ? '#34d399' : '#fb7185',
                                          marginTop: '2px',
                                        }}
                                      >
                                        कैश: {cashNet >= 0 ? '+₹' : '-₹'}
                                        {Math.abs(cashNet).toLocaleString('en-IN')}
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>

                              {/* Payment / Lena-Dena Tracker */}
                              <div
                                style={{
                                  background: t.inputBg,
                                  border: `1px solid ${t.cardBorder}`,
                                  borderRadius: '12px',
                                  padding: '9px 11px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '7px',
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                                  <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
                                    💰 Payments (Paid: ₹{totalPaid.toLocaleString('en-IN')} • Got: ₹{totalGot.toLocaleString('en-IN')})
                                  </span>
                                  <span
                                    style={{
                                      fontSize: '11px',
                                      fontWeight: 900,
                                      color: remBal === 0 ? '#34d399' : remBal > 0 ? '#fbbf24' : '#fb7185',
                                    }}
                                  >
                                    {remBal === 0
                                      ? '✅ Settled (₹0)'
                                      : remBal > 0
                                        ? `To Receive: ₹${remBal.toLocaleString('en-IN')}`
                                        : `To Pay: ₹${Math.abs(remBal).toLocaleString('en-IN')}`}
                                  </span>
                                </div>

                                <div style={{ display: 'flex', gap: '5px' }}>
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    value={khataPayAmt}
                                    onChange={(e) => setKhataPayAmt(e.target.value)}
                                    placeholder="₹ Amount (e.g. 1900)"
                                    style={{
                                      width: '44%',
                                      background: t.frameBg,
                                      border: `1px solid ${t.cardBorder}`,
                                      borderRadius: '8px',
                                      padding: '6px 8px',
                                      color: t.textPrimary,
                                      fontSize: '12px',
                                      fontWeight: 700,
                                    }}
                                  />
                                  <input
                                    type="text"
                                    value={khataPayNote}
                                    onChange={(e) => setKhataPayNote(e.target.value)}
                                    placeholder="Note (e.g. 950+950)"
                                    style={{
                                      flex: 1,
                                      background: t.frameBg,
                                      border: `1px solid ${t.cardBorder}`,
                                      borderRadius: '8px',
                                      padding: '6px 8px',
                                      color: t.textPrimary,
                                      fontSize: '12px',
                                    }}
                                  />
                                </div>

                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <button
                                    type="button"
                                    onClick={() => addCustPayment('paid')}
                                    style={{
                                      flex: 1,
                                      background: 'rgba(244, 63, 94, 0.16)',
                                      border: '1px solid #f43f5e',
                                      color: '#fb7185',
                                      borderRadius: '8px',
                                      padding: '6px 8px',
                                      fontSize: '11px',
                                      fontWeight: 800,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    ➖ Paid
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => addCustPayment('received')}
                                    style={{
                                      flex: 1,
                                      background: 'rgba(16, 185, 129, 0.16)',
                                      border: '1px solid #10b981',
                                      color: '#34d399',
                                      borderRadius: '8px',
                                      padding: '6px 8px',
                                      fontSize: '11px',
                                      fontWeight: 800,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    ➕ Received
                                  </button>
                                </div>

                                {custPayments.length > 0 && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '110px', overflowY: 'auto' }}>
                                    {custPayments.slice(0, 10).map((p) => (
                                      <div
                                        key={p.id}
                                        style={{
                                          display: 'flex',
                                          justifyContent: 'space-between',
                                          alignItems: 'center',
                                          fontSize: '10.5px',
                                          padding: '4px 7px',
                                          borderRadius: '6px',
                                          background: t.frameBg,
                                          border: `1px solid ${t.cardBorder}`,
                                        }}
                                      >
                                        <span style={{ color: p.type === 'paid' ? '#fb7185' : '#34d399', fontWeight: 800 }}>
                                          {p.type === 'paid' ? '➖ Paid' : '➕ Got'} ₹{Number(p.amount).toLocaleString('en-IN')}
                                          {p.note ? ` • ${p.note}` : ''} ({p.dateKey})
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => deleteCustPayment(p.id)}
                                          style={{
                                            background: 'transparent',
                                            border: 'none',
                                            color: t.textMuted,
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            fontWeight: 800,
                                          }}
                                        >
                                          ×
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </>
                          );
                        })()}

                        {/* Date-Filtered 6-Game Matrix (shows Today or Selected Date clearly — never mixes old dates!) */}
                        {(() => {
                          const effDateKey = khataDetailDateKey || todayKey;
                          const dateBatches =
                            effDateKey === 'ALL'
                              ? batches
                              : batches.filter((b) => b.dateKey === effDateKey);
                          const dateByCat = {};
                          CATEGORIES.forEach((c) => {
                            dateByCat[c] = { sale: 0, declaredSale: 0, payout: 0, count: 0 };
                          });
                          dateBatches.forEach((b) => {
                            const bc = dateByCat[b.category];
                            if (!bc) return;
                            const s = Number(b.total) || 0;
                            bc.sale += s;
                            bc.count += 1;
                            if (b.resNum) {
                              bc.declaredSale += s;
                              bc.payout += Number(b.payout) || 0;
                            }
                          });
                          const dateTotalSale = dateBatches.reduce((s, b) => s + (Number(b.total) || 0), 0);
                          const dateDeclSale = dateBatches.reduce((s, b) => (b.resNum ? s + (Number(b.total) || 0) : s), 0);
                          const dateTotalPay = dateBatches.reduce((s, b) => s + (Number(b.payout) || 0), 0);
                          const dateNetVal = dateDeclSale - dateTotalPay;
                          const dateHeaderLabel =
                            effDateKey === 'ALL'
                              ? 'All Time (सभी दिन)'
                              : effDateKey === todayKey
                                ? `Today (${todayKey.slice(5)})`
                                : effDateKey;
                          return (
                            <>
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: '6px',
                                  flexWrap: 'wrap',
                                  background: 'rgba(56, 189, 248, 0.09)',
                                  border: '1px solid rgba(56, 189, 248, 0.28)',
                                  borderRadius: '9px',
                                  padding: '5px 8px',
                                }}
                              >
                                <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#38bdf8' }}>
                                  📅 {dateHeaderLabel}: ₹{dateTotalSale.toLocaleString('en-IN')}
                                  {dateDeclSale > 0 && (
                                    <span style={{ color: dateNetVal >= 0 ? '#34d399' : '#fb7185', marginLeft: '5px' }}>
                                      ({dateNetVal >= 0 ? `+₹${dateNetVal.toLocaleString('en-IN')} Profit` : `-₹${Math.abs(dateNetVal).toLocaleString('en-IN')} Loss`})
                                    </span>
                                  )}
                                </div>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                  {[
                                    { k: todayKey, l: 'Today' },
                                    { k: 'ALL', l: 'All Time' },
                                  ].map((dk) => {
                                    const act = effDateKey === dk.k;
                                    return (
                                      <button
                                        key={dk.k}
                                        type="button"
                                        onClick={() => setKhataDetailDateKey(dk.k)}
                                        style={{
                                          background: act ? '#0284c7' : t.inputBg,
                                          border: `1px solid ${act ? '#0284c7' : t.cardBorder}`,
                                          color: act ? '#ffffff' : t.textSecondary,
                                          borderRadius: '6px',
                                          padding: '2px 7px',
                                          fontSize: '9.5px',
                                          fontWeight: 800,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        {dk.l}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                                {CATEGORIES.map((cat) => {
                                  const info = dateByCat[cat];
                                  const hasRes = info.count > 0 && info.declaredSale > 0;
                                  const catNet = info.declaredSale - info.payout;
                                  const isSel = khataDetailMode === 'slips' && khataDetailGameFilter === cat;
                                  const borderCol = isSel
                                    ? '#f59e0b'
                                    : hasRes
                                      ? catNet >= 0
                                        ? 'rgba(16, 185, 129, 0.5)'
                                        : 'rgba(244, 63, 94, 0.55)'
                                      : info.count > 0
                                        ? '#38bdf8'
                                        : t.cardBorder;
                                  return (
                                    <button
                                      key={cat}
                                      type="button"
                                      onClick={() => {
                                        if (info.count === 0) return;
                                        if (khataDetailMode === 'slips' && khataDetailGameFilter === cat) {
                                          setKhataDetailGameFilter('ALL');
                                        } else {
                                          setKhataDetailGameFilter(cat);
                                          setKhataDetailMode('slips');
                                        }
                                      }}
                                      style={{
                                        textAlign: 'left',
                                        background: isSel ? 'rgba(245, 158, 11, 0.14)' : t.inputBg,
                                        border: `1px solid ${borderCol}`,
                                        borderRadius: '9px',
                                        padding: '6px 8px',
                                        cursor: info.count > 0 ? 'pointer' : 'default',
                                      }}
                                    >
                                      <div style={{ fontSize: '11px', fontWeight: 800, color: info.count > 0 ? '#38bdf8' : t.textMuted }}>
                                        {cat} ({info.count})
                                      </div>
                                      <div style={{ fontSize: '10.5px', fontWeight: 700, color: t.textPrimary }}>
                                        {info.count > 0 ? `₹${info.sale.toLocaleString('en-IN')}` : 'Not Played'}
                                      </div>
                                      {hasRes && (
                                        <div
                                          style={{
                                            fontSize: '10px',
                                            fontWeight: 900,
                                            marginTop: '1px',
                                            color: catNet >= 0 ? '#34d399' : '#fb7185',
                                          }}
                                        >
                                          {catNet >= 0
                                            ? `+₹${catNet.toLocaleString('en-IN')} PROFIT`
                                            : `-₹${Math.abs(catNet).toLocaleString('en-IN')} LOSS`}
                                        </div>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </>
                          );
                        })()}

                        {/* View Mode: Day-by-Day Record vs All Slips */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', gap: '5px' }}>
                            {[
                              { id: 'days', label: `Day Record (${selectedStats.dayRecords.length})` },
                              { id: 'slips', label: `All Slips (${batches.length})` },
                            ].map((m) => (
                              <button
                                key={m.id}
                                onClick={() => setKhataDetailMode(m.id)}
                                style={{
                                  background: khataDetailMode === m.id ? '#7c3aed' : t.inputBg,
                                  border: `1px solid ${khataDetailMode === m.id ? '#7c3aed' : t.cardBorder}`,
                                  color: khataDetailMode === m.id ? '#ffffff' : t.textPrimary,
                                  borderRadius: '7px',
                                  padding: '4px 9px',
                                  fontSize: '10.5px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                {m.label}
                              </button>
                            ))}
                          </div>
                          {khataDetailMode === 'days' && (
                            <button
                              onClick={() => setKhataDetailLossOnly((v) => !v)}
                              style={{
                                background: khataDetailLossOnly ? '#e11d48' : t.inputBg,
                                border: `1px solid ${khataDetailLossOnly ? '#e11d48' : t.cardBorder}`,
                                color: khataDetailLossOnly ? '#ffffff' : '#fb7185',
                                borderRadius: '7px',
                                padding: '4px 9px',
                                fontSize: '10.5px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {khataDetailLossOnly ? 'Loss Days Only ✓' : `Loss Days (${selectedStats.lossDaysCount})`}
                            </button>
                          )}
                        </div>

                        {/* Customer Day-by-Day Record or All Slips */}
                        <div
                          className="grid-scroll"
                          style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, minHeight: '220px' }}
                        >
                          {khataDetailMode === 'days' ? (
                            (() => {
                              const shownDays = khataDetailLossOnly
                                ? selectedStats.dayRecords.filter((d) => d.declaredSale > 0 && d.net < 0)
                                : selectedStats.dayRecords;
                              if (shownDays.length === 0) {
                                return (
                                  <p style={{ fontSize: '12px', color: t.textMuted, textAlign: 'center', padding: '18px 0' }}>
                                    {khataDetailLossOnly ? 'No loss days recorded.' : 'No day records yet.'}
                                  </p>
                                );
                              }
                              return shownDays.map((dRec) => {
                                const isDayLoss = dRec.declaredSale > 0 && dRec.net < 0;
                                const isDayOpen = expandedCustBatchId === `day_${cust.id}_${dRec.dateKey}`;
                                return (
                                  <div
                                    key={dRec.dateKey}
                                    style={{
                                      flexShrink: 0,
                                      background: t.inputBg,
                                      border: `1px solid ${
                                        dRec.declaredSale > 0
                                          ? isDayLoss
                                            ? 'rgba(244, 63, 94, 0.55)'
                                            : 'rgba(16, 185, 129, 0.45)'
                                          : t.cardBorder
                                      }`,
                                      borderRadius: '11px',
                                      padding: '9px 11px',
                                      fontSize: '11px',
                                    }}
                                  >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                                      <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                          <span style={{ fontSize: '12.5px', fontWeight: 800, color: t.textPrimary }}>
                                            {dRec.dateLabel}
                                          </span>
                                          {dRec.gapLabel && (
                                            <span
                                              style={{
                                                fontSize: '9.5px',
                                                fontWeight: 800,
                                                padding: '2px 6px',
                                                borderRadius: '5px',
                                                background:
                                                  dRec.gapDays >= 7
                                                    ? 'rgba(251, 191, 36, 0.18)'
                                                    : 'rgba(56, 189, 248, 0.15)',
                                                color: dRec.gapDays >= 7 ? '#fbbf24' : '#38bdf8',
                                              }}
                                            >
                                              {dRec.gapLabel}
                                            </span>
                                          )}
                                        </div>
                                        <div style={{ fontSize: '10px', color: t.textSecondary, marginTop: '2px' }}>
                                          Games: {dRec.games.join(', ')} • Sale: ₹{dRec.sale.toLocaleString('en-IN')}
                                          {dRec.payout > 0 ? ` • Hit: ₹${dRec.payout.toLocaleString('en-IN')}` : ''}
                                        </div>
                                      </div>
                                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                        {dRec.declaredSale > 0 ? (
                                          <div style={{ fontSize: '13px', fontWeight: 900, color: isDayLoss ? '#fb7185' : '#34d399' }}>
                                            {isDayLoss ? `-₹${Math.abs(dRec.net).toLocaleString('en-IN')}` : `+₹${dRec.net.toLocaleString('en-IN')}`}
                                            <div style={{ fontSize: '9px' }}>{isDayLoss ? 'LOSS' : 'PROFIT'}</div>
                                          </div>
                                        ) : (
                                          <span style={{ fontSize: '10px', color: t.textMuted }}>Pending</span>
                                        )}
                                      </div>
                                    </div>

                                    <div style={{ marginTop: '6px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (isDayOpen && khataDayViewType === 'hisab') {
                                            setExpandedCustBatchId(null);
                                          } else {
                                            setKhataDayViewType('hisab');
                                            setExpandedCustBatchId(`day_${cust.id}_${dRec.dateKey}`);
                                          }
                                        }}
                                        style={{
                                          background: isDayOpen && khataDayViewType === 'hisab' ? '#0284c7' : 'rgba(56, 189, 248, 0.14)',
                                          border: '1px solid rgba(56, 189, 248, 0.45)',
                                          color: isDayOpen && khataDayViewType === 'hisab' ? '#ffffff' : '#38bdf8',
                                          borderRadius: '6px',
                                          padding: '4px 9px',
                                          fontSize: '10px',
                                          fontWeight: 800,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        📊 हिसाब (DB-DS)
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (isDayOpen && khataDayViewType === 'slips') {
                                            setExpandedCustBatchId(null);
                                          } else {
                                            setKhataDayViewType('slips');
                                            setExpandedCustBatchId(`day_${cust.id}_${dRec.dateKey}`);
                                          }
                                        }}
                                        style={{
                                          background: isDayOpen && khataDayViewType === 'slips' ? '#7c3aed' : 'rgba(167, 139, 250, 0.15)',
                                          border: '1px solid rgba(167, 139, 250, 0.4)',
                                          color: isDayOpen && khataDayViewType === 'slips' ? '#ffffff' : '#a78bfa',
                                          borderRadius: '6px',
                                          padding: '4px 9px',
                                          fontSize: '10px',
                                          fontWeight: 800,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        📄 पर्चियाँ ({dRec.batches.length})
                                      </button>
                                    </div>

                                    {isDayOpen && khataDayViewType === 'hisab' && (() => {
                                      const dayCatMap = {};
                                      CATEGORIES.forEach((c) => {
                                        dayCatMap[c] = { sale: 0, decl: 0, pay: 0, cnt: 0 };
                                      });
                                      dRec.batches.forEach((b) => {
                                        const m = dayCatMap[b.category];
                                        if (!m) return;
                                        const s = Number(b.total) || 0;
                                        m.sale += s;
                                        m.cnt += 1;
                                        if (b.resNum) {
                                          m.decl += s;
                                          m.pay += Number(b.payout) || 0;
                                        }
                                      });
                                      return (
                                        <div style={{ marginTop: '7px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
                                          {CATEGORIES.map((c) => {
                                            const info = dayCatMap[c];
                                            const hasR = info.cnt > 0 && info.decl > 0;
                                            const cNet = info.decl - info.pay;
                                            return (
                                              <div
                                                key={`dh-${c}`}
                                                style={{
                                                  background: t.cardBg,
                                                  border: `1px solid ${hasR ? (cNet >= 0 ? 'rgba(16,185,129,0.45)' : 'rgba(244,63,94,0.5)') : t.cardBorder}`,
                                                  borderRadius: '7px',
                                                  padding: '5px 7px',
                                                }}
                                              >
                                                <div style={{ fontSize: '10px', fontWeight: 800, color: info.cnt > 0 ? '#38bdf8' : t.textMuted }}>
                                                  {c} ({info.cnt})
                                                </div>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: t.textPrimary }}>
                                                  {info.cnt > 0 ? `₹${info.sale.toLocaleString('en-IN')}` : '-'}
                                                </div>
                                                {hasR && (
                                                  <div style={{ fontSize: '9.5px', fontWeight: 900, color: cNet >= 0 ? '#34d399' : '#fb7185' }}>
                                                    {cNet >= 0 ? `+₹${cNet}` : `-₹${Math.abs(cNet)}`}
                                                  </div>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      );
                                    })()}

                                    {isDayOpen && khataDayViewType === 'slips' && (
                                      <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                        {dRec.batches.map((b) => {
                                          const txt =
                                            (b.rawText && b.rawText.trim()) ||
                                            (b.items || []).map((it) => `${it.number}=${it.amount}`).join(', ');
                                          return (
                                            <div
                                              key={b.id}
                                              style={{
                                                background: themeMode === 'light' ? 'rgba(15,23,42,0.04)' : 'rgba(0,0,0,0.28)',
                                                border: `1px solid ${t.cardBorder}`,
                                                borderRadius: '7px',
                                                padding: '6px 8px',
                                              }}
                                            >
                                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, color: '#38bdf8', marginBottom: '2px' }}>
                                                <span>{b.category} ({b.time}) • ₹{Number(b.total).toLocaleString('en-IN')}</span>
                                                {b.resNum && (
                                                  <span style={{ color: b.net >= 0 ? '#34d399' : '#fb7185' }}>
                                                    [{b.resNum}] {b.net >= 0 ? `+₹${b.net}` : `-₹${Math.abs(b.net)}`}
                                                  </span>
                                                )}
                                              </div>
                                              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: 'inherit', fontSize: '10.5px', color: t.textPrimary }}>
                                                {txt}
                                              </pre>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              });
                            })()
                          ) : batches.length === 0 ? (
                            <p style={{ fontSize: '12px', color: t.textMuted, textAlign: 'center', padding: '18px 0' }}>
                              No slips found for this customer.
                            </p>
                          ) : (
                            (khataDetailGameFilter === 'ALL'
                              ? batches
                              : batches.filter((b) => b.category === khataDetailGameFilter)
                            ).map((b) => {
                              const parchaText =
                                (b.rawText && b.rawText.trim()) ||
                                (b.items || []).map((it) => `${it.number}=${it.amount}`).join(', ');
                              return (
                                <div
                                  key={b.id}
                                  style={{
                                    flexShrink: 0,
                                    background: t.inputBg,
                                    border: `1px solid ${
                                      b.resNum
                                        ? b.net >= 0
                                          ? 'rgba(16, 185, 129, 0.45)'
                                          : 'rgba(244, 63, 94, 0.55)'
                                        : t.cardBorder
                                    }`,
                                    borderRadius: '11px',
                                    padding: '9px 11px',
                                    fontSize: '11px',
                                  }}
                                >
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 800 }}>
                                    <span style={{ color: '#38bdf8' }}>
                                      {b.category} • {b.dateLabel} ({b.time})
                                    </span>
                                    <span style={{ color: t.textPrimary, fontSize: '12px' }}>
                                      ₹{Number(b.total).toLocaleString('en-IN')}
                                    </span>
                                  </div>

                                  {b.resNum && (
                                    <div
                                      style={{
                                        marginTop: '5px',
                                        padding: '5px 8px',
                                        borderRadius: '7px',
                                        background: b.net >= 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.15)',
                                        fontWeight: 800,
                                        color: b.net >= 0 ? '#34d399' : '#fb7185',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        flexWrap: 'wrap',
                                        gap: '4px',
                                      }}
                                    >
                                      <span>
                                        Result [{b.resNum}]{' '}
                                        {b.betOnWin > 0
                                          ? `• Hit: ₹${b.betOnWin} -> ₹${b.payout.toLocaleString('en-IN')}`
                                          : '• No Hit'}
                                      </span>
                                      <span>
                                        {b.net >= 0 ? `+₹${b.net.toLocaleString('en-IN')} PROFIT` : `-₹${Math.abs(b.net).toLocaleString('en-IN')} LOSS`}
                                      </span>
                                    </div>
                                  )}

                                  {parchaText && (
                                    <div
                                      style={{
                                        marginTop: '6px',
                                        background: themeMode === 'light' ? 'rgba(15,23,42,0.04)' : 'rgba(0,0,0,0.28)',
                                        border: `1px solid ${t.cardBorder}`,
                                        borderRadius: '8px',
                                        padding: '6px 8px',
                                      }}
                                    >
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                                        <span style={{ fontSize: '10px', fontWeight: 700, color: t.textSecondary }}>
                                          Slip:
                                        </span>
                                        <button
                                          onClick={() => {
                                            navigator.clipboard?.writeText(parchaText);
                                            showToast('Slip copied');
                                          }}
                                          style={{
                                            background: 'rgba(56, 189, 248, 0.15)',
                                            border: '1px solid rgba(56, 189, 248, 0.4)',
                                            color: '#38bdf8',
                                            borderRadius: '5px',
                                            padding: '2px 6px',
                                            fontSize: '9px',
                                            fontWeight: 800,
                                            cursor: 'pointer',
                                          }}
                                        >
                                          Copy
                                        </button>
                                      </div>
                                      <pre
                                        style={{
                                          margin: 0,
                                          whiteSpace: 'pre-wrap',
                                          wordBreak: 'break-word',
                                          fontFamily: 'inherit',
                                          fontSize: '11px',
                                          lineHeight: 1.4,
                                          color: t.textPrimary,
                                          maxHeight: '110px',
                                          overflowY: 'auto',
                                        }}
                                      >
                                        {parchaText}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      </>
                    );
                  }

                  return (
                    <>
                      {/* Executive Khata Book Header Banner */}
                      <div
                        style={{
                          background: themeMode === 'light'
                            ? 'linear-gradient(135deg, #eff6ff 0%, #f0f9ff 100%)'
                            : 'linear-gradient(135deg, rgba(29,78,216,0.24) 0%, rgba(3,105,161,0.18) 100%)',
                          border: '1.5px solid rgba(56, 189, 248, 0.35)',
                          borderRadius: '14px',
                          padding: '10px 12px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                          <button
                            onClick={() => setToolsView('menu')}
                            style={{
                              background: themeMode === 'light' ? '#ffffff' : 'rgba(15,23,42,0.5)',
                              border: `1px solid ${t.cardBorder}`,
                              color: t.textPrimary,
                              borderRadius: '9px',
                              padding: '6px 8px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <ArrowLeft size={15} />
                          </button>
                          <div>
                            <h2 style={{ fontSize: '15.5px', fontWeight: 900, color: themeMode === 'light' ? '#1e3a8a' : '#60a5fa', margin: 0 }}>
                              📒 Customer Khata ({customers.length})
                            </h2>
                            <p style={{ fontSize: '10px', color: t.textSecondary, margin: '2px 0 0', fontWeight: 600 }}>
                              Permanent Ledger • Auto-Synced & Safe
                            </p>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '5px' }}>
                          <button
                            onClick={exportKhataBackup}
                            style={{
                              background: 'rgba(16, 185, 129, 0.16)',
                              border: '1px solid rgba(16, 185, 129, 0.45)',
                              color: themeMode === 'light' ? '#047857' : '#34d399',
                              borderRadius: '8px',
                              padding: '5px 9px',
                              fontSize: '10px',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            Backup
                          </button>
                          <button
                            onClick={() => khataImportRef.current?.click()}
                            style={{
                              background: 'rgba(37, 99, 235, 0.16)',
                              border: '1px solid rgba(59, 130, 246, 0.45)',
                              color: themeMode === 'light' ? '#1d4ed8' : '#60a5fa',
                              borderRadius: '8px',
                              padding: '5px 9px',
                              fontSize: '10px',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            Restore
                          </button>
                          <button
                            onClick={() => setKhataShowOptions((v) => !v)}
                            title="Backup & Auto-Move Settings"
                            style={{
                              background: khataShowOptions ? '#2563eb' : (themeMode === 'light' ? '#ffffff' : 'rgba(15,23,42,0.5)'),
                              border: `1px solid ${khataShowOptions ? '#2563eb' : t.cardBorder}`,
                              color: khataShowOptions ? '#ffffff' : t.textPrimary,
                              borderRadius: '8px',
                              padding: '5px 8px',
                              fontSize: '10px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              ⚙️
                            </button>
                            <input
                              ref={khataImportRef}
                              type="file"
                              accept="*/*"
                              onChange={handleImportBackup}
                              style={{ display: 'none' }}
                            />
                          </div>
                        </div>

                        {/* Collapsible Options (Drive Auto-Backup + Inactive Days) */}
                        {khataShowOptions && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {window.SunnyNativeBridge && (
                              <div style={{
                                background: driveStatus.connected
                                  ? 'rgba(16, 185, 129, 0.10)'
                                  : 'rgba(167, 139, 250, 0.10)',
                                border: `1px solid ${driveStatus.connected ? 'rgba(16,185,129,0.4)' : 'rgba(167,139,250,0.4)'}`,
                                borderRadius: '10px',
                                padding: '8px 10px',
                              }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <div>
                                    <div style={{ fontSize: '11px', fontWeight: 800, color: driveStatus.connected ? '#34d399' : '#a78bfa' }}>
                                      Google Drive Auto-Backup (5:30 AM)
                                    </div>
                                    <div style={{ fontSize: '10px', color: t.textSecondary, marginTop: '1px' }}>
                                      {driveStatus.connected ? `Connected: ${driveStatus.account}` : 'Connect once for daily 5:30 AM backup'}
                                    </div>
                                  </div>
                                  <div style={{ display: 'flex', gap: '5px' }}>
                                    {driveStatus.connected && (
                                      <button
                                        onClick={() => window.SunnyNativeBridge.triggerDriveBackupNow()}
                                        style={{
                                          background: 'rgba(16,185,129,0.2)',
                                          border: '1px solid rgba(16,185,129,0.5)',
                                          color: '#34d399',
                                          borderRadius: '7px',
                                          padding: '4px 8px',
                                          fontSize: '10px',
                                          fontWeight: 800,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        Now
                                      </button>
                                    )}
                                    <button
                                      onClick={() => driveStatus.connected
                                        ? window.SunnyNativeBridge.disconnectGoogleDrive()
                                        : window.SunnyNativeBridge.connectGoogleDrive()}
                                      style={{
                                        background: driveStatus.connected ? 'rgba(239,68,68,0.15)' : 'rgba(167,139,250,0.2)',
                                        border: `1px solid ${driveStatus.connected ? 'rgba(239,68,68,0.4)' : 'rgba(167,139,250,0.5)'}`,
                                        color: driveStatus.connected ? '#f87171' : '#a78bfa',
                                        borderRadius: '7px',
                                        padding: '4px 9px',
                                        fontSize: '10px',
                                        fontWeight: 800,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      {driveStatus.connected ? 'Disconnect' : 'Connect'}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}

                            {window.SunnyNativeBridge?.getOneDriveStatus && (
                              <div style={{
                                background: oneDriveStatus.connected
                                  ? 'rgba(16, 185, 129, 0.10)'
                                  : 'rgba(56, 189, 248, 0.10)',
                                border: `1px solid ${oneDriveStatus.connected ? 'rgba(16,185,129,0.4)' : 'rgba(56,189,248,0.4)'}`,
                                borderRadius: '10px',
                                padding: '8px 10px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '6px',
                              }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <div>
                                    <div style={{ fontSize: '11px', fontWeight: 800, color: oneDriveStatus.connected ? '#34d399' : '#38bdf8' }}>
                                      OneDrive Auto-Backup (5:30 AM)
                                    </div>
                                    <div style={{ fontSize: '10px', color: t.textSecondary, marginTop: '1px' }}>
                                      {oneDriveStatus.connected ? `Connected: ${oneDriveStatus.account}` : 'Microsoft OneDrive (Azure Client ID)'}
                                    </div>
                                  </div>
                                  <div style={{ display: 'flex', gap: '5px' }}>
                                    {oneDriveStatus.connected && (
                                      <button
                                        onClick={() => window.SunnyNativeBridge.triggerOneDriveBackupNow()}
                                        style={{
                                          background: 'rgba(16,185,129,0.2)',
                                          border: '1px solid rgba(16,185,129,0.5)',
                                          color: '#34d399',
                                          borderRadius: '7px',
                                          padding: '4px 8px',
                                          fontSize: '10px',
                                          fontWeight: 800,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        Now
                                      </button>
                                    )}
                                    <button
                                      onClick={() => {
                                        if (oneDriveStatus.connected) {
                                          window.SunnyNativeBridge.disconnectOneDrive();
                                        } else {
                                          if (!oneDriveClientIdInput.trim()) {
                                            showToast('Please enter OneDrive Azure Client ID first');
                                            return;
                                          }
                                          window.SunnyNativeBridge.connectOneDrive(oneDriveClientIdInput.trim());
                                        }
                                      }}
                                      style={{
                                        background: oneDriveStatus.connected ? 'rgba(239,68,68,0.15)' : 'rgba(56,189,248,0.2)',
                                        border: `1px solid ${oneDriveStatus.connected ? 'rgba(239,68,68,0.4)' : 'rgba(56,189,248,0.5)'}`,
                                        color: oneDriveStatus.connected ? '#f87171' : '#38bdf8',
                                        borderRadius: '7px',
                                        padding: '4px 9px',
                                        fontSize: '10px',
                                        fontWeight: 800,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      {oneDriveStatus.connected ? 'Disconnect' : 'Connect'}
                                    </button>
                                  </div>
                                </div>
                                {!oneDriveStatus.connected && (
                                  <input
                                    type="text"
                                    value={oneDriveClientIdInput}
                                    onChange={(e) => setOneDriveClientIdInput(e.target.value)}
                                    placeholder="Enter Microsoft Azure App Client ID..."
                                    style={{
                                      width: '100%',
                                      background: t.frameBg,
                                      border: `1px solid ${t.cardBorder}`,
                                      borderRadius: '7px',
                                      padding: '5px 8px',
                                      fontSize: '11px',
                                      color: t.textPrimary,
                                    }}
                                  />
                                )}
                                {oneDriveCodePrompt && !oneDriveStatus.connected && (
                                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24' }}>
                                    Code: {oneDriveCodePrompt.code} (Copied! Open {oneDriveCodePrompt.url})
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Backup History (Gaya ya Nahi) */}
                            {window.SunnyNativeBridge?.getBackupHistory && (
                              <div
                                style={{
                                  background: t.inputBg,
                                  border: `1px solid ${t.cardBorder}`,
                                  borderRadius: '10px',
                                  padding: '8px 10px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '6px',
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
                                    📋 Backup History (Gaya ya Nahi)
                                  </span>
                                  <button
                                    type="button"
                                    onClick={refreshBackupHistory}
                                    style={{
                                      background: 'transparent',
                                      border: `1px solid ${t.cardBorder}`,
                                      color: t.textSecondary,
                                      borderRadius: '6px',
                                      padding: '2px 7px',
                                      fontSize: '9.5px',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    ↻ Refresh
                                  </button>
                                </div>
                                <div style={{ fontSize: '9.5px', color: t.textSecondary }}>
                                  Auto-backup runs at 5:30 AM. If phone is off at 4 AM, it auto-sends as soon as phone turns ON after 5:30 AM.
                                </div>
                                {backupHistory.length === 0 ? (
                                  <div style={{ fontSize: '10.5px', color: t.textMuted, padding: '2px 0' }}>
                                    No backup attempts recorded yet. Tap "Backup Now" to test.
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '140px', overflowY: 'auto' }}>
                                    {backupHistory.slice(0, 10).map((bh, idx) => {
                                      const ok = bh.status === 'Success';
                                      return (
                                        <div
                                          key={`${bh.ts}_${idx}`}
                                          style={{
                                            background: t.cardBg,
                                            border: `1px solid ${ok ? 'rgba(16, 185, 129, 0.35)' : 'rgba(244, 63, 94, 0.4)'}`,
                                            borderRadius: '7px',
                                            padding: '5px 8px',
                                            fontSize: '10px',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            gap: '6px',
                                          }}
                                        >
                                          <div style={{ minWidth: 0 }}>
                                            <div style={{ fontWeight: 800, color: ok ? '#34d399' : '#fb7185' }}>
                                              {ok ? '✅' : '❌'} {bh.target} • {bh.status} ({bh.trigger})
                                            </div>
                                            {bh.detail && (
                                              <div style={{ fontSize: '9.5px', color: t.textSecondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {bh.detail}
                                              </div>
                                            )}
                                          </div>
                                          <div style={{ fontSize: '9.5px', color: t.textSecondary, flexShrink: 0, fontWeight: 700 }}>
                                            {bh.timeStr}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}

                            <div
                              style={{
                                background: 'rgba(245, 158, 11, 0.1)',
                                border: '1px solid rgba(245, 158, 11, 0.35)',
                                borderRadius: '10px',
                                padding: '8px 10px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '6px',
                              }}
                            >
                              <div style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24' }}>
                                💵 Cash Punter Cut-off Times (आगे भेजने का आखिरी समय)
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
                                {CATEGORIES.map((c) => (
                                  <div key={`cut-${c}`} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                    <span style={{ fontSize: '9.5px', fontWeight: 800, color: t.textSecondary }}>{c}</span>
                                    <input
                                      type="time"
                                      value={cashCutoffTimes[c] || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        const nowTs = Date.now();
                                        cashCutoffUpdatedAtRef.current = nowTs;
                                        setCashCutoffTimes((prev) => {
                                          const next = { ...prev, [c]: val };
                                          try {
                                            localStorage.setItem('sunny_cash_cutoff_times_v2', JSON.stringify(next));
                                            localStorage.setItem('sunny_cash_cutoff_ts_v1', String(nowTs));
                                          } catch {}
                                          pushDeltaSync([], {}, [], [], [], [], {
                                            cashCutoffTimes: next,
                                            cashCutoffUpdatedAt: nowTs,
                                          });
                                          setTimeout(() => pushSyncSnapshot(entriesRef.current), 100);
                                          return next;
                                        });
                                      }}
                                      style={{
                                        background: t.cardBg,
                                        border: `1px solid ${t.cardBorder}`,
                                        borderRadius: '6px',
                                        padding: '3px 5px',
                                        fontSize: '10.5px',
                                        fontWeight: 700,
                                        color: t.textPrimary,
                                      }}
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div
                              style={{
                                background: t.inputBg,
                                border: `1px solid ${t.cardBorder}`,
                                borderRadius: '10px',
                                padding: '6px 10px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 600 }}>
                                Move inactive to Occasional after:
                              </span>
                              <div style={{ display: 'flex', gap: '4px' }}>
                                {[2, 3, 5, 7].map((d) => (
                                  <button
                                    key={d}
                                    onClick={() => setKhataInactiveDays(d)}
                                    style={{
                                      background: khataInactiveDays === d ? '#7c3aed' : t.cardBg,
                                      border: `1px solid ${khataInactiveDays === d ? '#7c3aed' : t.cardBorder}`,
                                      color: khataInactiveDays === d ? '#ffffff' : t.textPrimary,
                                      borderRadius: '6px',
                                      padding: '3px 7px',
                                      fontSize: '10px',
                                      fontWeight: 800,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {d}d
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Quick Add + Search */}
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <input
                            type="text"
                            value={khataNewNameInput}
                            onChange={(e) => setKhataNewNameInput(e.target.value)}
                            placeholder="Add Customer Name or Phone..."
                            style={{
                              flex: 1,
                              background: t.inputBg,
                              border: `1px solid ${t.cardBorder}`,
                              color: t.textPrimary,
                              borderRadius: '8px',
                              padding: '7px 10px',
                              fontSize: '12px',
                              outline: 'none',
                            }}
                          />
                          <button
                            onClick={() => addManualCustomer(false)}
                            style={{
                              background: '#7c3aed',
                              border: 'none',
                              color: '#ffffff',
                              borderRadius: '8px',
                              padding: '7px 10px',
                              fontSize: '11.5px',
                              fontWeight: 800,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            + Morning
                          </button>
                          <button
                            onClick={() => addManualCustomer(true)}
                            style={{
                              background: '#d97706',
                              border: 'none',
                              color: '#ffffff',
                              borderRadius: '8px',
                              padding: '7px 10px',
                              fontSize: '11.5px',
                              fontWeight: 800,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            💵 + Cash
                          </button>
                        </div>

                        <input
                          type="text"
                          value={khataSearch}
                          onChange={(e) => setKhataSearch(e.target.value)}
                          placeholder="Search Customer..."
                          style={{
                            width: '100%',
                            background: t.inputBg,
                            border: `1px solid ${t.cardBorder}`,
                            color: t.textPrimary,
                            borderRadius: '8px',
                            padding: '7px 10px',
                            fontSize: '12px',
                            outline: 'none',
                          }}
                        />

                        {/* Sort Bar */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '10px', color: t.textSecondary, fontWeight: 700 }}>
                            Sort:
                          </span>
                          {[
                            { id: 'recent', label: 'Recent' },
                            { id: 'name', label: 'A-Z' },
                            { id: 'sale', label: 'Top Sale' },
                            { id: 'loss', label: 'Top Loss' },
                          ].map((opt) => {
                            const active = khataSortBy === opt.id;
                            return (
                              <button
                                key={opt.id}
                                onClick={() => setKhataSortBy(opt.id)}
                                style={{
                                  background: active ? 'rgba(56, 189, 248, 0.22)' : t.inputBg,
                                  border: `1px solid ${active ? '#38bdf8' : t.cardBorder}`,
                                  color: active ? '#38bdf8' : t.textSecondary,
                                  borderRadius: '6px',
                                  padding: '3px 7px',
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Clean 4-Card Category Grid (Total | Daily | Profit | Loss) */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                          {[
                            { label: 'Total', val: allStats.length, sub: 'Customers', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)', tab: 'all' },
                            { label: 'Daily', val: dailyList.length, sub: 'Regular', color: '#a78bfa', bg: 'rgba(167, 139, 250, 0.14)', tab: 'daily' },
                            { label: 'Profit', val: profitCustList.length, sub: `+₹${profitCustList.reduce((s, r) => s + Math.max(0, r.net), 0).toLocaleString('en-IN')}`, color: '#34d399', bg: 'rgba(16, 185, 129, 0.14)', tab: 'profit_cust' },
                            { label: 'Loss', val: lossCustList.length, sub: `-₹${Math.abs(lossCustList.reduce((s, r) => s + Math.min(0, r.net), 0)).toLocaleString('en-IN')}`, color: '#fb7185', bg: 'rgba(244, 63, 94, 0.14)', tab: 'loss_cust' },
                          ].map((k) => {
                            const active = khataTab === k.tab;
                            return (
                              <button
                                key={k.label}
                                type="button"
                                onClick={() => setKhataTab(k.tab)}
                                style={{
                                  background: k.bg,
                                  border: active ? `2px solid ${k.color}` : `1px solid ${t.cardBorder}`,
                                  borderRadius: '11px',
                                  padding: '8px 5px',
                                  textAlign: 'center',
                                  cursor: 'pointer',
                                  boxShadow: active ? `0 0 10px ${k.bg}` : 'none',
                                }}
                              >
                                <div style={{ fontSize: '10px', fontWeight: 800, color: k.color }}>{k.label}</div>
                                <div style={{ fontSize: '16px', fontWeight: 900, color: t.textPrimary, marginTop: '1px' }}>{k.val}</div>
                                <div style={{ fontSize: '9px', fontWeight: 700, color: k.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.sub}</div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Secondary Categories + Clean Game Dropdown */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                            {[
                              { id: 'new', label: `New (${newList.length})`, color: '#7c3aed' },
                              { id: 'cash_cust', label: `💵 Cash (${cashCustList.length})`, color: '#d97706' },
                              { id: 'hit_run', label: `🚨 Hit&Run (${hrCustList.length})`, color: '#e11d48' },
                              { id: 'bulk40', label: `📦 40+ (${bulk40CustList.length})`, color: '#f97316' },
                              { id: 'group', label: `Group (${groupStats.batches.length})`, color: '#0ea5e9' },
                              { id: 'occasional', label: `Occasional (${occList.length})`, color: '#7c3aed' },
                            ].map((tab) => {
                              const active = khataTab === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setKhataTab(tab.id)}
                                  style={{
                                    background: active ? tab.color : t.inputBg,
                                    border: `1px solid ${active ? tab.color : t.cardBorder}`,
                                    color: active ? '#ffffff' : t.textPrimary,
                                    borderRadius: '8px',
                                    padding: '5px 9px',
                                    fontSize: '10.5px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  {tab.label}
                                </button>
                              );
                            })}
                          </div>
                          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <button
                              type="button"
                              onClick={() => setKhataListDateFilter((v) => (v === 'today' ? 'all' : 'today'))}
                              style={{
                                background: khataListDateFilter === 'today' ? '#10b981' : t.inputBg,
                                border: `1px solid ${khataListDateFilter === 'today' ? '#10b981' : t.cardBorder}`,
                                color: khataListDateFilter === 'today' ? '#052e16' : t.textPrimary,
                                borderRadius: '8px',
                                padding: '5px 8px',
                                fontSize: '10.5px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {khataListDateFilter === 'today' ? '📅 Today ✓' : '📅 All Time'}
                            </button>
                            <select
                              value={khataPnlGame}
                            onChange={(e) => setKhataPnlGame(e.target.value)}
                            style={{
                              background: khataPnlGame === 'ALL' ? t.inputBg : '#0284c7',
                              border: `1px solid ${khataPnlGame === 'ALL' ? t.cardBorder : '#0284c7'}`,
                              color: khataPnlGame === 'ALL' ? t.textPrimary : '#ffffff',
                              borderRadius: '8px',
                              padding: '5px 8px',
                              fontSize: '10.5px',
                              fontWeight: 800,
                              outline: 'none',
                              cursor: 'pointer',
                            }}
                          >
                            <option value="ALL" style={{ color: '#0f172a', background: '#ffffff' }}>🎮 All Games</option>
                            {CATEGORIES.map((cat) => (
                              <option key={`kf-opt-${cat}`} value={cat} style={{ color: '#0f172a', background: '#ffffff' }}>
                                {cat} Game
                              </option>
                            ))}
                          </select>
                          </div>
                        </div>

                      {khataTab === 'group' ? (
                        (() => {
                          const filteredGroupBatches = (
                            khataGroupGame === 'ALL'
                              ? groupStats.batches
                              : groupStats.batches.filter((b) => b.category === khataGroupGame)
                          ).filter(
                            (b) =>
                              !q ||
                              (b.rawText || '').toLowerCase().includes(q) ||
                              (b.category || '').toLowerCase().includes(q)
                          );
                          const gSale = filteredGroupBatches.reduce((s, b) => s + (Number(b.total) || 0), 0);
                          const gDeclaredSale = filteredGroupBatches.reduce(
                            (s, b) => (b.resNum ? s + (Number(b.total) || 0) : s),
                            0
                          );
                          const gPayout = filteredGroupBatches.reduce((s, b) => s + (Number(b.payout) || 0), 0);
                          const gNet = gDeclaredSale - gPayout;

                          return (
                            <>
                              {/* 6-Game Filter Pills for Group */}
                              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                {['ALL', ...CATEGORIES].map((cat) => {
                                  const active = khataGroupGame === cat;
                                  const cnt =
                                    cat === 'ALL'
                                      ? groupStats.batches.length
                                      : groupStats.byCat[cat]?.count || 0;
                                  return (
                                    <button
                                      key={cat}
                                      onClick={() => setKhataGroupGame(cat)}
                                      style={{
                                        background: active ? '#0ea5e9' : t.inputBg,
                                        border: `1px solid ${active ? '#0ea5e9' : t.cardBorder}`,
                                        color: active ? '#ffffff' : t.textPrimary,
                                        borderRadius: '7px',
                                        padding: '4px 8px',
                                        fontSize: '10px',
                                        fontWeight: 800,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      {cat === 'ALL' ? `All (${cnt})` : `${cat} (${cnt})`}
                                    </button>
                                  );
                                })}
                              </div>

                              {/* 6-Game Group Quick Matrix */}
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
                                {CATEGORIES.map((cat) => {
                                  const info = groupStats.byCat[cat];
                                  const isSel = khataGroupGame === cat;
                                  return (
                                    <button
                                      key={cat}
                                      onClick={() => setKhataGroupGame(isSel ? 'ALL' : cat)}
                                      style={{
                                        textAlign: 'left',
                                        background: isSel ? 'rgba(14, 165, 233, 0.18)' : t.inputBg,
                                        border: `1px solid ${isSel ? '#0ea5e9' : info.count > 0 ? 'rgba(56, 189, 248, 0.4)' : t.cardBorder}`,
                                        borderRadius: '8px',
                                        padding: '5px 7px',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      <div style={{ fontSize: '10px', fontWeight: 800, color: info.count > 0 ? '#38bdf8' : t.textMuted }}>
                                        {cat} ({info.count})
                                      </div>
                                      <div style={{ fontSize: '11px', fontWeight: 700, color: t.textPrimary }}>
                                        ₹{info.sale.toLocaleString('en-IN')}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Group Summary Banner */}
                              <div
                                style={{
                                  background: gNet >= 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.14)',
                                  border: `1px solid ${gNet >= 0 ? 'rgba(16, 185, 129, 0.4)' : 'rgba(244, 63, 94, 0.45)'}`,
                                  borderRadius: '10px',
                                  padding: '8px 10px',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  fontSize: '11px',
                                }}
                              >
                                <div>
                                  <div style={{ fontWeight: 800, color: t.textPrimary }}>
                                    Group ({khataGroupGame === 'ALL' ? 'All Games' : khataGroupGame}) • {filteredGroupBatches.length} Slips
                                  </div>
                                  <div style={{ fontSize: '10px', color: t.textSecondary }}>
                                    Total Sale: ₹{gSale.toLocaleString('en-IN')}
                                    {gPayout > 0 ? ` • Hit: ₹${gPayout.toLocaleString('en-IN')}` : ''}
                                  </div>
                                </div>
                                {gDeclaredSale > 0 && (
                                  <div style={{ textAlign: 'right', fontWeight: 900, color: gNet >= 0 ? '#34d399' : '#fb7185' }}>
                                    {gNet >= 0 ? `+₹${gNet.toLocaleString('en-IN')}` : `-₹${Math.abs(gNet).toLocaleString('en-IN')}`}
                                    <div style={{ fontSize: '9px' }}>{gNet >= 0 ? 'PROFIT' : 'LOSS'}</div>
                                  </div>
                                )}
                              </div>

                              {/* Group Parcha List */}
                              <div
                                className="grid-scroll"
                                style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, minHeight: '200px' }}
                              >
                                {filteredGroupBatches.length === 0 ? (
                                  <p style={{ fontSize: '12px', color: t.textMuted, textAlign: 'center', padding: '18px 0' }}>
                                    {khataGroupGame === 'ALL'
                                      ? 'No Group slips yet. Work added without a customer goes here automatically.'
                                      : `No Group slips in ${khataGroupGame} yet.`}
                                  </p>
                                ) : (
                                  filteredGroupBatches.map((b) => {
                                    const parchaText =
                                      (b.rawText && b.rawText.trim()) ||
                                      (b.items || []).map((it) => `${it.number}=${it.amount}`).join(', ');
                                    return (
                                      <div
                                        key={b.id}
                                        style={{
                                          flexShrink: 0,
                                          background: t.inputBg,
                                          border: `1px solid ${
                                            b.resNum
                                              ? b.net >= 0
                                                ? 'rgba(16, 185, 129, 0.45)'
                                                : 'rgba(244, 63, 94, 0.55)'
                                              : t.cardBorder
                                          }`,
                                          borderRadius: '10px',
                                          padding: '8px 10px',
                                          fontSize: '11px',
                                        }}
                                      >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 800 }}>
                                          <span style={{ color: '#38bdf8' }}>
                                            👥 {b.category} • {b.dateLabel} ({b.time})
                                          </span>
                                          <span style={{ color: t.textPrimary }}>₹{Number(b.total).toLocaleString('en-IN')}</span>
                                        </div>

                                        {b.resNum && (
                                          <div
                                            style={{
                                              marginTop: '4px',
                                              padding: '4px 7px',
                                              borderRadius: '6px',
                                              background: b.net >= 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.15)',
                                              fontWeight: 800,
                                              color: b.net >= 0 ? '#34d399' : '#fb7185',
                                              display: 'flex',
                                              justifyContent: 'space-between',
                                              flexWrap: 'wrap',
                                              gap: '4px',
                                            }}
                                          >
                                            <span>
                                              Result [{b.resNum}]{' '}
                                              {b.betOnWin > 0
                                                ? `• Hit: ₹${b.betOnWin} -> ₹${b.payout.toLocaleString('en-IN')}`
                                                : '• No Hit'}
                                            </span>
                                            <span>
                                              {b.net >= 0 ? `+₹${b.net.toLocaleString('en-IN')} PROFIT` : `-₹${Math.abs(b.net).toLocaleString('en-IN')} LOSS`}
                                            </span>
                                          </div>
                                        )}

                                        {parchaText && (
                                          <div
                                            style={{
                                              marginTop: '5px',
                                              background: themeMode === 'light' ? 'rgba(15,23,42,0.04)' : 'rgba(0,0,0,0.28)',
                                              border: `1px solid ${t.cardBorder}`,
                                              borderRadius: '7px',
                                              padding: '5px 7px',
                                            }}
                                          >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                                              <span style={{ fontSize: '9.5px', fontWeight: 700, color: t.textSecondary }}>
                                                Group Slip:
                                              </span>
                                              <button
                                                onClick={() => {
                                                  navigator.clipboard?.writeText(parchaText);
                                                  showToast('Group slip copied');
                                                }}
                                                style={{
                                                  background: 'rgba(56, 189, 248, 0.15)',
                                                  border: '1px solid rgba(56, 189, 248, 0.4)',
                                                  color: '#38bdf8',
                                                  borderRadius: '5px',
                                                  padding: '2px 6px',
                                                  fontSize: '9px',
                                                  fontWeight: 800,
                                                  cursor: 'pointer',
                                                }}
                                              >
                                                Copy
                                              </button>
                                            </div>
                                            <pre
                                              style={{
                                                margin: 0,
                                                whiteSpace: 'pre-wrap',
                                                wordBreak: 'break-word',
                                                fontFamily: 'inherit',
                                                fontSize: '10.5px',
                                                color: t.textPrimary,
                                                maxHeight: '95px',
                                                overflowY: 'auto',
                                              }}
                                            >
                                              {parchaText}
                                            </pre>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </>
                          );
                        })()
                      ) : khataTab === 'pnl' ? (
                        (() => {
                          const pnlSource =
                            groupStats.batches.length > 0 ? [...allStats, groupStats] : allStats;
                          const gameRows = pnlSource
                            .map((s) => {
                              const matchingBatches = s.batches.filter(
                                (b) =>
                                  (khataPnlGame === 'ALL' || b.category === khataPnlGame) &&
                                  (khataListDateFilter !== 'today' || b.dateKey === todayKey)
                              );
                              if (matchingBatches.length === 0) return null;
                              let sale = 0;
                              let declaredSale = 0;
                              let payout = 0;
                              let betOnWin = 0;
                              const winningHits = [];
                              matchingBatches.forEach((b) => {
                                sale += Number(b.total) || 0;
                                if (b.resNum) {
                                  declaredSale += Number(b.total) || 0;
                                  payout += Number(b.payout) || 0;
                                  betOnWin += Number(b.betOnWin) || 0;
                                  if (b.betOnWin > 0) {
                                    winningHits.push(`${b.category} [${b.resNum}] × ₹${b.betOnWin}`);
                                  }
                                }
                              });
                              const netVal = declaredSale - payout;
                              return {
                                cust: s.cust,
                                tier: s.tier,
                                batches: matchingBatches,
                                sale,
                                declaredSale,
                                payout,
                                betOnWin,
                                winningHits,
                                net: netVal,
                              };
                            })
                            .filter(Boolean)
                            .filter(
                              (r) =>
                                !q ||
                                (r.cust.name || '').toLowerCase().includes(q) ||
                                (r.cust.phone || '').includes(q)
                            )
                            .sort((a, b) => a.net - b.net || b.payout - a.payout || b.sale - a.sale);

                          const sumSale = gameRows.reduce((acc, r) => acc + r.sale, 0);
                          const sumPayout = gameRows.reduce((acc, r) => acc + r.payout, 0);
                          const sumNet = gameRows.reduce((acc, r) => acc + r.net, 0);

                          return (
                            <>
                              {/* Game Filter Pills for Result / Loss */}
                              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                {['ALL', ...CATEGORIES].map((cat) => {
                                  const active = khataPnlGame === cat;
                                  const resInfo = cat !== 'ALL' ? resultMap.get(`${todayKey}_${cat}`) : null;
                                  return (
                                    <button
                                      key={cat}
                                      onClick={() => setKhataPnlGame(cat)}
                                      style={{
                                        background: active ? '#0ea5e9' : t.inputBg,
                                        border: `1px solid ${active ? '#0ea5e9' : t.cardBorder}`,
                                        color: active ? '#ffffff' : t.textPrimary,
                                        borderRadius: '7px',
                                        padding: '4px 8px',
                                        fontSize: '10px',
                                        fontWeight: 800,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      {cat === 'ALL' ? 'All Games' : resInfo ? `${cat} [${resInfo.resultNum}]` : cat}
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Summary Bar */}
                              <div
                                style={{
                                  background: sumNet >= 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.14)',
                                  border: `1px solid ${sumNet >= 0 ? 'rgba(16, 185, 129, 0.4)' : 'rgba(244, 63, 94, 0.45)'}`,
                                  borderRadius: '10px',
                                  padding: '7px 10px',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  fontSize: '11px',
                                }}
                              >
                                <span style={{ color: t.textPrimary, fontWeight: 700 }}>
                                  {gameRows.length} Customers • Sale ₹{sumSale.toLocaleString('en-IN')} • Hit ₹
                                  {sumPayout.toLocaleString('en-IN')}
                                </span>
                                <span style={{ fontWeight: 900, color: sumNet >= 0 ? '#34d399' : '#fb7185' }}>
                                  {sumNet >= 0 ? `+₹${sumNet.toLocaleString('en-IN')}` : `-₹${Math.abs(sumNet).toLocaleString('en-IN')}`}
                                </span>
                              </div>

                              {/* 2-Box Side-by-Side Split: Left = PROFIT | Right = LOSS */}
                              {(() => {
                                const profitRows = gameRows
                                  .filter((r) => r.declaredSale > 0 && r.net >= 0)
                                  .sort((a, b) => b.net - a.net || b.sale - a.sale);
                                const lossRows = gameRows
                                  .filter((r) => r.declaredSale > 0 && r.net < 0)
                                  .sort((a, b) => a.net - b.net || b.payout - a.payout);
                                const profitBoxTotal = profitRows.reduce((s, r) => s + r.net, 0);
                                const lossBoxTotal = lossRows.reduce((s, r) => s + r.net, 0);
                                return (
                                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                    {/* LEFT BOX: PROFIT */}
                                    <div
                                      style={{
                                        background: 'rgba(16, 185, 129, 0.08)',
                                        border: '1px solid rgba(16, 185, 129, 0.45)',
                                        borderRadius: '12px',
                                        padding: '9px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '5px',
                                        minHeight: '170px',
                                        maxHeight: '235px',
                                        overflowY: 'auto',
                                      }}
                                    >
                                      <div style={{ fontSize: '11px', fontWeight: 900, color: '#34d399', display: 'flex', justifyContent: 'space-between', paddingBottom: '3px', borderBottom: '1px solid rgba(16, 185, 129, 0.25)' }}>
                                        <span>PROFIT ({profitRows.length})</span>
                                        <span>+₹{profitBoxTotal.toLocaleString('en-IN')}</span>
                                      </div>
                                      {profitRows.length === 0 ? (
                                        <div style={{ fontSize: '10px', color: t.textMuted, padding: '8px 0', textAlign: 'center' }}>
                                          No Profit
                                        </div>
                                      ) : (
                                        profitRows.map((r) => {
                                          const disp = getCustDisplay(r.cust);
                                          const khataTag =
                                            r.cust.id === '__GROUP__'
                                              ? '👥 Group'
                                              : r.cust.isCashPunter
                                                ? '💵 Cash'
                                                : '🌅 Morning';
                                          return (
                                            <button
                                              key={r.cust.id}
                                              onClick={() =>
                                                r.cust.id === '__GROUP__'
                                                  ? setKhataTab('group')
                                                  : setSelectedCustomerId(r.cust.id)
                                              }
                                              style={{
                                                background: t.inputBg,
                                                border: '1px solid rgba(16, 185, 129, 0.25)',
                                                borderRadius: '6px',
                                                padding: '5px 6px',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                gap: '4px',
                                                cursor: 'pointer',
                                                textAlign: 'left',
                                              }}
                                            >
                                              <div style={{ minWidth: 0, flex: 1 }}>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: t.textPrimary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                  {disp.primary}
                                                </div>
                                                <div style={{ fontSize: '8.5px', color: t.textSecondary, fontWeight: 700 }}>
                                                  {khataTag} • Sale ₹{r.sale.toLocaleString('en-IN')}
                                                </div>
                                              </div>
                                              <span style={{ fontSize: '10px', fontWeight: 900, color: '#34d399', flexShrink: 0 }}>
                                                +₹{r.net.toLocaleString('en-IN')}
                                              </span>
                                            </button>
                                          );
                                        })
                                      )}
                                    </div>

                                    {/* RIGHT BOX: LOSS */}
                                    <div
                                      style={{
                                        background: 'rgba(244, 63, 94, 0.08)',
                                        border: '1px solid rgba(244, 63, 94, 0.45)',
                                        borderRadius: '12px',
                                        padding: '9px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '5px',
                                        minHeight: '170px',
                                        maxHeight: '235px',
                                        overflowY: 'auto',
                                      }}
                                    >
                                      <div style={{ fontSize: '11px', fontWeight: 900, color: '#fb7185', display: 'flex', justifyContent: 'space-between', paddingBottom: '3px', borderBottom: '1px solid rgba(244, 63, 94, 0.25)' }}>
                                        <span>LOSS ({lossRows.length})</span>
                                        <span>-₹{Math.abs(lossBoxTotal).toLocaleString('en-IN')}</span>
                                      </div>
                                      {lossRows.length === 0 ? (
                                        <div style={{ fontSize: '10px', color: t.textMuted, padding: '8px 0', textAlign: 'center' }}>
                                          No Loss
                                        </div>
                                      ) : (
                                        lossRows.map((r) => {
                                          const disp = getCustDisplay(r.cust);
                                          const khataTag =
                                            r.cust.id === '__GROUP__'
                                              ? '👥 Group'
                                              : r.cust.isCashPunter
                                                ? '💵 Cash'
                                                : '🌅 Morning';
                                          return (
                                            <button
                                              key={r.cust.id}
                                              onClick={() =>
                                                r.cust.id === '__GROUP__'
                                                  ? setKhataTab('group')
                                                  : setSelectedCustomerId(r.cust.id)
                                              }
                                              style={{
                                                background: t.inputBg,
                                                border: '1px solid rgba(244, 63, 94, 0.3)',
                                                borderRadius: '6px',
                                                padding: '5px 6px',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                gap: '4px',
                                                cursor: 'pointer',
                                                textAlign: 'left',
                                              }}
                                            >
                                              <div style={{ minWidth: 0, flex: 1 }}>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: t.textPrimary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                  {disp.primary}
                                                </div>
                                                <div style={{ fontSize: '8.5px', color: t.textSecondary, fontWeight: 700 }}>
                                                  {khataTag} • Sale ₹{r.sale.toLocaleString('en-IN')} • Hit ₹{r.payout.toLocaleString('en-IN')}
                                                </div>
                                              </div>
                                              <span style={{ fontSize: '10px', fontWeight: 900, color: '#fb7185', flexShrink: 0 }}>
                                                -₹{Math.abs(r.net).toLocaleString('en-IN')}
                                              </span>
                                            </button>
                                          );
                                        })
                                      )}
                                    </div>
                                  </div>
                                );
                              })()}

                              {/* Game-wise Customer Loss & Jodi List */}
                              <div
                                className="grid-scroll"
                                style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '7px', maxHeight: '260px' }}
                              >
                                {gameRows.length === 0 ? (
                                  <p style={{ fontSize: '12px', color: t.textMuted, textAlign: 'center', padding: '20px 0' }}>
                                    No customer work in this game yet.
                                  </p>
                                ) : (
                                  gameRows.map((r) => {
                                    const disp = getCustDisplay(r.cust);
                                    const isP = r.net >= 0;
                                    const isExpanded = expandedCustBatchId === `pnl_${r.cust.id}`;
                                    return (
                                      <div
                                        key={r.cust.id}
                                        style={{
                                          flexShrink: 0,
                                          background: t.inputBg,
                                          border: `1px solid ${
                                            r.declaredSale > 0
                                              ? isP
                                                ? 'rgba(16, 185, 129, 0.4)'
                                                : 'rgba(244, 63, 94, 0.55)'
                                              : t.cardBorder
                                          }`,
                                          borderRadius: '10px',
                                          padding: '9px 11px',
                                          fontSize: '11px',
                                        }}
                                      >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                                          <button
                                            onClick={() =>
                                              r.cust.id === '__GROUP__'
                                                ? setKhataTab('group')
                                                : setSelectedCustomerId(r.cust.id)
                                            }
                                            style={{
                                              background: 'none',
                                              border: 'none',
                                              padding: 0,
                                              textAlign: 'left',
                                              cursor: 'pointer',
                                              flex: 1,
                                            }}
                                          >
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: t.textPrimary }}>
                                              {disp.primary}
                                            </div>
                                            <div style={{ fontSize: '10px', color: t.textSecondary, marginTop: '2px' }}>
                                              {r.batches.length} Slips • Sale ₹{r.sale.toLocaleString('en-IN')}
                                              {r.payout > 0 ? ` • Hit ₹${r.payout.toLocaleString('en-IN')}` : ''}
                                            </div>
                                          </button>
                                          <div style={{ textAlign: 'right' }}>
                                            {r.declaredSale > 0 ? (
                                              <div style={{ fontSize: '13px', fontWeight: 900, color: isP ? '#34d399' : '#fb7185' }}>
                                                {isP ? `+₹${r.net.toLocaleString('en-IN')}` : `-₹${Math.abs(r.net).toLocaleString('en-IN')}`}
                                                <div style={{ fontSize: '9px' }}>{isP ? 'PROFIT' : 'LOSS'}</div>
                                              </div>
                                            ) : (
                                              <span style={{ fontSize: '10px', color: t.textMuted }}>Pending Result</span>
                                            )}
                                          </div>
                                        </div>

                                        {r.winningHits.length > 0 && (
                                          <div style={{ marginTop: '4px', fontSize: '10px', fontWeight: 800, color: '#fbbf24' }}>
                                            Hit: {r.winningHits.join(' | ')} -&gt; Payout ₹{r.payout.toLocaleString('en-IN')}
                                          </div>
                                        )}

                                        <div style={{ marginTop: '5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                          <button
                                            onClick={() =>
                                              setExpandedCustBatchId(isExpanded ? null : `pnl_${r.cust.id}`)
                                            }
                                            style={{
                                              background: 'rgba(167, 139, 250, 0.15)',
                                              border: '1px solid rgba(167, 139, 250, 0.4)',
                                              color: '#a78bfa',
                                              borderRadius: '6px',
                                              padding: '3px 8px',
                                              fontSize: '10px',
                                              fontWeight: 800,
                                              cursor: 'pointer',
                                            }}
                                          >
                                            {isExpanded ? 'Hide Slips' : `View Slips (${r.batches.length})`}
                                          </button>
                                          <button
                                            onClick={() =>
                                              r.cust.id === '__GROUP__'
                                                ? setKhataTab('group')
                                                : setSelectedCustomerId(r.cust.id)
                                            }
                                            style={{
                                              background: 'none',
                                              border: 'none',
                                              color: '#38bdf8',
                                              fontSize: '10px',
                                              fontWeight: 700,
                                              cursor: 'pointer',
                                            }}
                                          >
                                            Open &rsaquo;
                                          </button>
                                        </div>

                                        {isExpanded && (
                                          <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                            {r.batches.map((b) => {
                                              const txt =
                                                (b.rawText && b.rawText.trim()) ||
                                                (b.items || []).map((it) => `${it.number}=${it.amount}`).join(', ');
                                              return (
                                                <div
                                                  key={b.id}
                                                  style={{
                                                    background: themeMode === 'light' ? 'rgba(15,23,42,0.04)' : 'rgba(0,0,0,0.28)',
                                                    border: `1px solid ${t.cardBorder}`,
                                                    borderRadius: '7px',
                                                    padding: '5px 7px',
                                                  }}
                                                >
                                                  <div style={{ fontSize: '10px', fontWeight: 700, color: '#38bdf8', marginBottom: '2px' }}>
                                                    {b.category} • {b.dateLabel} ({b.time}) • ₹{Number(b.total).toLocaleString('en-IN')}
                                                  </div>
                                                  <pre
                                                    style={{
                                                      margin: 0,
                                                      whiteSpace: 'pre-wrap',
                                                      wordBreak: 'break-word',
                                                      fontFamily: 'inherit',
                                                      fontSize: '10.5px',
                                                      color: t.textPrimary,
                                                    }}
                                                  >
                                                    {txt}
                                                  </pre>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </>
                          );
                        })()
                      ) : (
                        /* Customer List */
                        (() => {
                          const gameFilteredList =
                            khataPnlGame === 'ALL'
                              ? activeList
                              : activeList.filter((s) => (s.byCat?.[khataPnlGame]?.count || 0) > 0);
                          return (
                        <div
                          className="grid-scroll"
                          style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, minHeight: '240px' }}
                        >
                          {gameFilteredList.length === 0 ? (
                            <p style={{ fontSize: '12px', color: t.textMuted, textAlign: 'center', padding: '22px 0' }}>
                              {khataPnlGame === 'ALL' ? 'No customers in this list.' : `No players played ${khataPnlGame} in this tab.`}
                            </p>
                          ) : (
                            gameFilteredList.map((s) => {
                              const gInfo = khataPnlGame !== 'ALL' ? s.byCat?.[khataPnlGame] : null;
                              const hasDeclaredForView = gInfo ? gInfo.declaredSale > 0 : s.declaredSale > 0;
                              const dispNet = gInfo
                                ? (gInfo.declaredSale > 0 ? gInfo.declaredSale - gInfo.payout : 0)
                                : s.net;
                              const dispSale = gInfo ? gInfo.sale : s.totalSale;
                              const isP = dispNet >= 0;
                              const disp = getCustDisplay(s.cust);
                              const tierTag =
                                s.tier === 'daily' ? 'Daily' : s.tier === 'new' ? 'New' : 'Occasional';
                              const joinedStr = formatShortDate(s.cust.firstSeenAt);
                              const lastStr = formatShortDate(s.cust.lastActiveAt);
                              // Today's live pending bets per category
                              const todayLiveByCat = {};
                              s.batches.forEach((b) => {
                                if (b.dateKey === todayKey && !resultMap.has(`${todayKey}_${b.category}`)) {
                                  todayLiveByCat[b.category] = (todayLiveByCat[b.category] || 0) + (Number(b.total) || 0);
                                }
                              });
                              const todayLiveStr = Object.entries(todayLiveByCat)
                                .map(([c, amt]) => `${c} ₹${amt.toLocaleString('en-IN')}`)
                                .join(', ');
                              let maxBulkJodis = 0;
                              s.batches.forEach((b) => {
                                const jCnt = b.uniqueJodiCount || new Set((b.items || []).map((x) => Number(x.number))).size;
                                if ((b.isBulk40 || jCnt > 40) && jCnt > maxBulkJodis) {
                                  maxBulkJodis = jCnt;
                                }
                              });
                              const isBulkPlayer = maxBulkJodis > 0;
                              const cAvatar = (s.cust.name || s.cust.phone || 'C').trim().charAt(0).toUpperCase();
                              const avatarGrad = hasDeclaredForView
                                ? isP
                                  ? 'linear-gradient(135deg, #059669, #10b981)'
                                  : 'linear-gradient(135deg, #e11d48, #f43f5e)'
                                : 'linear-gradient(135deg, #1d4ed8, #0284c7)';
                              return (
                                <button
                                  key={s.cust.id}
                                  onClick={() => setSelectedCustomerId(s.cust.id)}
                                  style={{
                                    flexShrink: 0,
                                    width: '100%',
                                    textAlign: 'left',
                                    background: t.cardBg,
                                    border: `1.5px solid ${hasDeclaredForView ? (isP ? 'rgba(16, 185, 129, 0.35)' : 'rgba(244, 63, 94, 0.38)') : 'rgba(56, 189, 248, 0.35)'}`,
                                    borderRadius: '14px',
                                    padding: '11px 12px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '10px',
                                    cursor: 'pointer',
                                    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.08)',
                                  }}
                                >
                                  <div
                                    style={{
                                      width: '38px',
                                      height: '38px',
                                      borderRadius: '11px',
                                      background: avatarGrad,
                                      color: '#ffffff',
                                      fontWeight: 900,
                                      fontSize: '15px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0,
                                    }}
                                  >
                                    {cAvatar}
                                  </div>
                                  <div style={{ minWidth: 0, flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                                      <span style={{ fontSize: '13.5px', fontWeight: 900, color: t.textPrimary }}>
                                        {disp.primary}
                                      </span>
                                      {gInfo && (
                                        <span style={{ fontSize: '9.5px', fontWeight: 800, color: '#0284c7', background: 'rgba(56,189,248,0.14)', borderRadius: '999px', padding: '2px 6px' }}>
                                          {khataPnlGame}: ₹{dispSale.toLocaleString('en-IN')}
                                        </span>
                                      )}
                                      {isBulkPlayer && (
                                        <span style={{ fontSize: '9.5px', fontWeight: 800, color: '#ea580c', background: 'rgba(249,115,22,0.14)', borderRadius: '999px', padding: '2px 6px' }}>
                                          📦 {maxBulkJodis}
                                        </span>
                                      )}
                                      <span
                                        style={{
                                          fontSize: '9px',
                                          fontWeight: 800,
                                          padding: '2px 7px',
                                          borderRadius: '999px',
                                          background: 'rgba(37, 99, 235, 0.14)',
                                          color: themeMode === 'light' ? '#1d4ed8' : '#60a5fa',
                                        }}
                                      >
                                        {tierTag}
                                      </span>
                                    </div>
                                    {disp.subPhone && (
                                      <div style={{ fontSize: '10.5px', color: themeMode === 'light' ? '#0369a1' : '#38bdf8', fontWeight: 700, marginTop: '2px' }}>
                                        📞 {disp.subPhone}
                                      </div>
                                    )}
                                    <div style={{ fontSize: '10px', color: t.textSecondary, marginTop: '2px' }}>
                                      {joinedStr} → {lastStr} • {(s.cust.activeDays || []).length}d • {s.batches.length} Slips
                                      {s.lossDaysCount > 0 ? ` • Loss ${s.lossDaysCount}d` : ''}
                                      {s.maxGapDays >= 2 ? ` • Gap ${s.maxGapDays}d` : ''}
                                    </div>
                                    <div style={{ fontSize: '11px', color: t.textPrimary, fontWeight: 800, marginTop: '2px' }}>
                                      Sale: ₹{s.totalSale.toLocaleString('en-IN')}
                                      {s.totalPayout > 0 ? ` • Hit: ₹${s.totalPayout.toLocaleString('en-IN')}` : ''}
                                    </div>
                                    {todayLiveStr && (
                                      <div style={{ fontSize: '10px', color: '#0284c7', fontWeight: 800, marginTop: '2px' }}>
                                        ⏳ Live Today: {todayLiveStr}
                                      </div>
                                    )}
                                  </div>
                                  <div
                                    style={{
                                      textAlign: 'right',
                                      flexShrink: 0,
                                      padding: '6px 9px',
                                      borderRadius: '10px',
                                      background: hasDeclaredForView
                                        ? isP
                                          ? 'rgba(16, 185, 129, 0.14)'
                                          : 'rgba(244, 63, 94, 0.14)'
                                        : 'rgba(2, 132, 199, 0.14)',
                                    }}
                                  >
                                    {hasDeclaredForView ? (
                                      <div style={{ fontSize: '13px', fontWeight: 900, color: isP ? '#059669' : '#e11d48' }}>
                                        {isP ? '+₹' : '-₹'}
                                        {Math.abs(dispNet).toLocaleString('en-IN')}
                                        <div style={{ fontSize: '8.5px', letterSpacing: '0.4px' }}>{isP ? 'PROFIT' : 'LOSS'}</div>
                                      </div>
                                    ) : (
                                      <div style={{ fontSize: '11px', color: '#0284c7', fontWeight: 900 }}>
                                        ⏳ Live
                                      </div>
                                    )}
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                          );
                        })()
                      )}
                    </>
                  );
                })()
              ) : toolsView === 'aage_pass' ? (
                (() => {
                  const todayKey = getTodayDateKey();
                  const yesterdayKey = getTodayDateKey(Date.now() - 86400000);
                  const activeDateKey = dailyReportDateKey || todayKey;
                  const selCat = khataPnlGame === 'ALL' ? activeCategory : khataPnlGame;
                  const riskCustIds = new Set(
                    customers
                      .filter((c) => c.forcePass || c.manualTier === 'loss')
                      .map((c) => c.id)
                  );
                  const dateSet = new Set([todayKey, yesterdayKey]);
                  customerBatches.forEach((b) => { if (b?.dateKey) dateSet.add(b.dateKey); });
                  plHistory.forEach((h) => { if (h?.dateKey) dateSet.add(h.dateKey); });
                  const allDateKeys = [...dateSet].sort((a, b) => b.localeCompare(a)).slice(0, 14);

                  const plLookup = new Map();
                  plHistory.forEach((h) => {
                    if (h?.dateKey && h?.category) plLookup.set(`${h.dateKey}_${h.category}`, h);
                  });

                  const getBatchPassMain = (b) => {
                    const isCustRisk = b.isRiskPass || riskCustIds.has(b.customerId);
                    const pItems = Array.isArray(b.passItems)
                      ? b.passItems
                      : isCustRisk
                        ? (b.items || [])
                        : [];
                    const mItems = Array.isArray(b.mainItems)
                      ? b.mainItems
                      : isCustRisk
                        ? []
                        : (b.items || []);
                    return { pItems, mItems };
                  };

                  const dateCatBatches = customerBatches.filter(
                    (b) => b.dateKey === activeDateKey && b.category === selCat
                  );
                  const passMap = new Map();
                  const mainMap = new Map();
                  const combinedMap = new Map();
                  const favMap = new Map();
                  const custMap = new Map();
                  let totalPassAmt = 0;
                  let totalMainAmt = 0;
                  let totalFavAmt = 0;

                  dateCatBatches.forEach((b) => {
                    const { pItems, mItems } = getBatchPassMain(b);
                    let fItems = Array.isArray(b.favItems) ? b.favItems : [];
                    if (!Array.isArray(b.favItems) && Array.isArray(b.items) && b.items.length >= 2) {
                      const sItems = [...b.items].sort((a, b2) => (Number(b2.amount) || 0) - (Number(a.amount) || 0));
                      const bMax = Number(sItems[0]?.amount || 0);
                      const bMed = Number(sItems[Math.floor(sItems.length / 2)]?.amount || 0);
                      const bCut = Math.max(bMed * 2, 25);
                      if (bMed > 0 && bMax >= bCut) {
                        fItems = b.items.filter((x) => Number(x.amount) >= bCut);
                      }
                    }

                    let pSum = 0;
                    pItems.forEach((it) => {
                      const amt = Number(it?.amount) || 0;
                      if (!it?.number || amt <= 0) return;
                      const numKey = String(it.number).padStart(2, '0');
                      passMap.set(numKey, (passMap.get(numKey) || 0) + amt);
                      combinedMap.set(numKey, (combinedMap.get(numKey) || 0) + amt);
                      pSum += amt;
                    });
                    totalPassAmt += pSum;

                    mItems.forEach((it) => {
                      const amt = Number(it?.amount) || 0;
                      if (!it?.number || amt <= 0) return;
                      const numKey = String(it.number).padStart(2, '0');
                      mainMap.set(numKey, (mainMap.get(numKey) || 0) + amt);
                      combinedMap.set(numKey, (combinedMap.get(numKey) || 0) + amt);
                      totalMainAmt += amt;
                    });

                    fItems.forEach((it) => {
                      const amt = Number(it?.amount) || 0;
                      if (!it?.number || amt <= 0) return;
                      const numKey = String(it.number).padStart(2, '0');
                      favMap.set(numKey, (favMap.get(numKey) || 0) + amt);
                      totalFavAmt += amt;
                    });

                    if (pSum > 0) {
                      const cid = b.customerId || b.customerName || 'Unknown';
                      if (!custMap.has(cid)) {
                        custMap.set(cid, {
                          name: b.customerName || 'Unknown',
                          total: 0,
                          slipTotal: 0,
                          reason: b.riskReason || 'Loss / Risky',
                          slips: 0,
                        });
                      }
                      const cr = custMap.get(cid);
                      cr.total += pSum;
                      cr.slipTotal += Number(b.total) || 0;
                      cr.slips += 1;
                    }
                  });

                  const activeMap =
                    aagePassBookTab === 'main'
                      ? mainMap
                      : aagePassBookTab === 'combined'
                        ? combinedMap
                        : aagePassBookTab === 'fav'
                          ? favMap
                          : passMap;
                  const activeTotal =
                    aagePassBookTab === 'main'
                      ? totalMainAmt
                      : aagePassBookTab === 'combined'
                        ? totalPassAmt + totalMainAmt
                        : aagePassBookTab === 'fav'
                          ? totalFavAmt
                          : totalPassAmt;
                  const totalRiskAmt = totalPassAmt;
                  const combinedNums = [...activeMap.entries()]
                    .map(([number, amount]) => ({ number, amount }))
                    .sort((a, b) => Number(a.number) - Number(b.number));
                  const riskCustList = [...custMap.values()].sort((a, b) => b.total - a.total);
                  const copyText = combinedNums.map((x) => `${x.number}=${x.amount}`).join(', ');

                  const sentKey = `${activeDateKey}_${selCat}`;
                  const sentAt = Number(aagePassSentAt?.[sentKey] || 0);
                  const afterPassMap = new Map();
                  let totalAfterPassAmt = 0;
                  dateCatBatches.forEach((b) => {
                    if (!sentAt || Number(b.createdAt || 0) <= sentAt) return;
                    const { pItems } = getBatchPassMain(b);
                    pItems.forEach((it) => {
                      const amt = Number(it?.amount) || 0;
                      if (!it?.number || amt <= 0) return;
                      const nk = String(it.number).padStart(2, '0');
                      afterPassMap.set(nk, (afterPassMap.get(nk) || 0) + amt);
                      totalAfterPassAmt += amt;
                    });
                  });
                  const afterPassNums = [...afterPassMap.entries()]
                    .map(([number, amount]) => ({ number, amount }))
                    .sort((a, b) => Number(a.number) - Number(b.number));

                  const defaultRateMult = (Number(jodiRatePer10) || 950) / 10;
                  const selPlRec = plLookup.get(`${activeDateKey}_${selCat}`);
                  const selResNum = selPlRec?.resultNum ? String(selPlRec.resultNum).padStart(2, '0') : '';
                  const selRateMult = Number(selPlRec?.rateMult) || defaultRateMult;
                  const selPassHit = selResNum ? (passMap.get(selResNum) || 0) : 0;
                  const selPassPayout = Math.round(selPassHit * selRateMult);
                  const selPassComm = Math.round(totalPassAmt * 0.1);
                  const selPassPayable = totalPassAmt - selPassComm;
                  const selPassNet = selResNum ? (selPassPayout - selPassPayable) : 0;

                  // Watchdog: alert if any Profit (PP) customer has turned into overall Loss
                  const profitToLossAlerts = [];
                  customers.forEach((c) => {
                    if (!(c.manualTier === 'profit' || c.forceSafe)) return;
                    let cSale = 0;
                    let cPay = 0;
                    const cMult = c.ratePer10 ? Number(c.ratePer10) / 10 : defaultRateMult;
                    customerBatches.forEach((b) => {
                      if (b.customerId !== c.id) return;
                      const rec = plLookup.get(`${b.dateKey}_${b.category}`);
                      if (!rec?.resultNum) return;
                      cSale += Number(b.total) || 0;
                      const hit = (b.items || []).reduce((s, it) => (it.number === rec.resultNum ? s + (Number(it.amount) || 0) : s), 0);
                      cPay += Math.round(hit * (c.ratePer10 ? cMult : Number(rec.rateMult) || cMult));
                    });
                    if (cSale > 0 && cSale - cPay < 0) {
                      profitToLossAlerts.push({ id: c.id, name: c.name, loss: cPay - cSale });
                    }
                  });

                  // Date-by-date Separate Daily Hisab: Aage Pass vs Main Book
                  const dateHisabList = allDateKeys.map((dk) => {
                    const dayBatches = customerBatches.filter((b) => b.dateKey === dk);
                    let dayPass = 0;
                    let dayMain = 0;
                    let dayPayout = 0;
                    let dayMainPayout = 0;
                    let declaredGames = 0;
                    const catPassMaps = new Map();
                    const catMainMaps = new Map();
                    dayBatches.forEach((b) => {
                      const { pItems, mItems } = getBatchPassMain(b);
                      if (!catPassMaps.has(b.category)) catPassMaps.set(b.category, new Map());
                      if (!catMainMaps.has(b.category)) catMainMaps.set(b.category, new Map());
                      const cmap = catPassMaps.get(b.category);
                      const mmap = catMainMaps.get(b.category);
                      pItems.forEach((it) => {
                        const amt = Number(it?.amount) || 0;
                        if (!it?.number || amt <= 0) return;
                        const nk = String(it.number).padStart(2, '0');
                        cmap.set(nk, (cmap.get(nk) || 0) + amt);
                        dayPass += amt;
                      });
                      mItems.forEach((it) => {
                        const amt = Number(it?.amount) || 0;
                        if (!it?.number || amt <= 0) return;
                        const nk = String(it.number).padStart(2, '0');
                        mmap.set(nk, (mmap.get(nk) || 0) + amt);
                        dayMain += amt;
                      });
                    });
                    CATEGORIES.forEach((cat) => {
                      const rec = plLookup.get(`${dk}_${cat}`);
                      if (rec?.resultNum) {
                        declaredGames += 1;
                        const rk = String(rec.resultNum).padStart(2, '0');
                        const mult = Number(rec.rateMult) || defaultRateMult;
                        const cmap = catPassMaps.get(cat);
                        const mmap = catMainMaps.get(cat);
                        dayPayout += Math.round((cmap ? (cmap.get(rk) || 0) : 0) * mult);
                        dayMainPayout += Math.round((mmap ? (mmap.get(rk) || 0) : 0) * mult);
                      }
                    });
                    const dayComm = Math.round(dayPass * 0.1);
                    const dayPayable = dayPass - dayComm;
                    const dayNet = declaredGames > 0 ? (dayPayout - dayPayable) : 0;
                    const dayMainNet = declaredGames > 0 ? (dayMain - dayMainPayout) : 0;
                    return { dk, dayPass, dayMain, dayComm, dayPayable, dayPayout, dayNet, dayMainPayout, dayMainNet, declaredGames };
                  }).filter((d) => d.dayPass > 0 || d.dayMain > 0 || d.dk === activeDateKey);

                  const handleMarkSent = () => {
                    const next = { ...(aagePassSentAt || {}), [sentKey]: Date.now() };
                    setAagePassSentAt(next);
                    localStorage.setItem('sunny_aage_pass_sent_at_v1', JSON.stringify(next));
                    showToast(`✅ ${selCat} Aage Pass Sent lock ho gaya! Ab naya Loss kaam "Time-Ke-Baad" mein aayega.`);
                  };

                  const handleMergeAfterCutoffToMain = () => {
                    if (!sentAt || totalAfterPassAmt <= 0) return;
                    setCustomerBatches((prev) =>
                      prev.map((b) => {
                        if (b.dateKey !== activeDateKey || b.category !== selCat || Number(b.createdAt || 0) <= sentAt) return b;
                        const { pItems, mItems } = getBatchPassMain(b);
                        if (pItems.length === 0) return b;
                        return {
                          ...b,
                          passItems: [],
                          mainItems: [...mItems, ...pItems],
                          isRiskPass: false,
                          riskReason: '',
                        };
                      })
                    );
                    showToast(`🔀 ${selCat} Time-Ke-Baad (₹${totalAfterPassAmt}) Main Book mein Merge ho gaya!`);
                  };

                  const handleMergePassToMain = () => {
                    if (totalPassAmt <= 0) return;
                    setCustomerBatches((prev) =>
                      prev.map((b) => {
                        if (b.dateKey !== activeDateKey || b.category !== selCat) return b;
                        const { pItems, mItems } = getBatchPassMain(b);
                        if (pItems.length === 0) return b;
                        return {
                          ...b,
                          passItems: [],
                          mainItems: [...mItems, ...pItems],
                          isRiskPass: false,
                          riskReason: '',
                        };
                      })
                    );
                    setAagePassBookTab('combined');
                    showToast(`🔀 ${selCat} Aage Pass (₹${totalPassAmt}) Main Book mein joda gaya!`);
                  };

                  const handleClearCatPass = () => {
                    if (totalPassAmt <= 0) return;
                    setCustomerBatches((prev) =>
                      prev.map((b) => {
                        if (b.dateKey !== activeDateKey || b.category !== selCat) return b;
                        const { pItems, mItems } = getBatchPassMain(b);
                        if (pItems.length === 0) return b;
                        return {
                          ...b,
                          passItems: [],
                          mainItems: mItems,
                          isRiskPass: false,
                          riskReason: '',
                        };
                      })
                    );
                    showToast(`🗑️ ${selCat} Aage Pass (${activeDateKey}) clear ho gaya!`);
                  };

                  return (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => setToolsView('menu')}
                            style={{
                              background: t.inputBg,
                              border: `1px solid ${t.cardBorder}`,
                              color: t.textPrimary,
                              borderRadius: '8px',
                              padding: '5px 7px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <ArrowLeft size={15} />
                          </button>
                          <div>
                            <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#fbbf24' }}>
                              🛡️ Aage Pass List ({selCat})
                            </h2>
                            <p style={{ fontSize: '10.5px', color: t.textSecondary }}>
                              Loss / Gap (15d+) / New Customers — Safe Forward List
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => setToolsView(null)}
                          style={{ background: 'transparent', border: 'none', color: t.textSecondary, cursor: 'pointer' }}
                        >
                          <X size={20} />
                        </button>
                      </div>

                      {/* Date-by-Date Selector for Aage Pass */}
                      <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '2px' }}>
                        {allDateKeys.map((dk) => {
                          const active = activeDateKey === dk;
                          const label = dk === todayKey ? `Today (${dk.slice(5)})` : dk === yesterdayKey ? `Yesterday (${dk.slice(5)})` : dk;
                          return (
                            <button
                              key={`ap-dt-${dk}`}
                              type="button"
                              onClick={() => setDailyReportDateKey(dk)}
                              style={{
                                flexShrink: 0,
                                background: active ? '#f59e0b' : t.inputBg,
                                border: `1px solid ${active ? '#f59e0b' : t.cardBorder}`,
                                color: active ? '#0f172a' : t.textPrimary,
                                borderRadius: '8px',
                                padding: '4px 9px',
                                fontSize: '10.5px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {CATEGORIES.map((cat) => {
                          const active = selCat === cat;
                          return (
                            <button
                              key={`ap-${cat}`}
                              type="button"
                              onClick={() => setKhataPnlGame(cat)}
                              style={{
                                flex: '1 1 auto',
                                background: active ? '#f59e0b' : t.inputBg,
                                border: `1px solid ${active ? '#f59e0b' : t.cardBorder}`,
                                color: active ? '#0f172a' : t.textPrimary,
                                borderRadius: '8px',
                                padding: '5px 8px',
                                fontSize: '11px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>

                      {/* Configurable Jodi Auto-Pass Limit + Set Button */}
                      <div
                        style={{
                          background: t.inputBg,
                          border: `1px solid ${t.cardBorder}`,
                          borderRadius: '10px',
                          padding: '8px 10px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#fbbf24' }}>
                            ⚙️ Auto-Pass Limit: {aagePassLimit > 0 ? `Above ₹${aagePassLimit}` : 'OFF (Anchor Only)'}
                          </span>
                          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <input
                              type="number"
                              value={aagePassLimitInput}
                              onChange={(e) => setAagePassLimitInput(e.target.value)}
                              placeholder="100"
                              style={{
                                width: '58px',
                                background: t.cardBg,
                                border: `1px solid ${t.cardBorder}`,
                                borderRadius: '6px',
                                padding: '3px 6px',
                                fontSize: '11px',
                                fontWeight: 800,
                                color: t.textPrimary,
                                textAlign: 'center',
                                outline: 'none',
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const val = Math.max(0, Number(aagePassLimitInput) || 0);
                                setAagePassLimit(val);
                                localStorage.setItem('sunny_aage_pass_limit_v1', String(val));
                                showToast(val > 0 ? `✅ Auto-Pass Limit set: Above ₹${val}` : 'Auto-Pass Limit turned OFF');
                              }}
                              style={{
                                background: '#10b981',
                                border: 'none',
                                color: '#052e16',
                                borderRadius: '6px',
                                padding: '4px 10px',
                                fontSize: '10.5px',
                                fontWeight: 900,
                                cursor: 'pointer',
                              }}
                            >
                              Set
                            </button>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                          {[100, 150, 200, 250, 300, 0].map((lim) => (
                            <button
                              key={`lim-${lim}`}
                              type="button"
                              onClick={() => {
                                setAagePassLimit(lim);
                                setAagePassLimitInput(String(lim));
                                localStorage.setItem('sunny_aage_pass_limit_v1', String(lim));
                                showToast(lim > 0 ? `✅ Auto-Pass Limit: Above ₹${lim}` : 'Auto-Pass Limit OFF');
                              }}
                              style={{
                                flex: '1 1 auto',
                                background: aagePassLimit === lim ? '#f59e0b' : t.cardBg,
                                border: `1px solid ${aagePassLimit === lim ? '#f59e0b' : t.cardBorder}`,
                                color: aagePassLimit === lim ? '#0f172a' : t.textPrimary,
                                borderRadius: '6px',
                                padding: '3px 6px',
                                fontSize: '10px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {lim === 0 ? 'OFF' : `₹${lim}+`}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 4-Book Toggle Tabs: Main Jantri (All), Aage Pass, Favorite, Safe */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                        {[
                          { id: 'combined', label: `🔀 मेन जंत्री`, amt: totalPassAmt + totalMainAmt, col: '#38bdf8' },
                          { id: 'pass', label: `🛡️ आगे पास`, amt: totalPassAmt, col: '#f59e0b' },
                          { id: 'fav', label: `⭐ फेवरेट`, amt: totalFavAmt, col: '#c084fc' },
                          { id: 'main', label: `📒 सिर्फ अपना`, amt: totalMainAmt, col: '#10b981' },
                        ].map((bt) => {
                          const active = aagePassBookTab === bt.id;
                          return (
                            <button
                              key={`bt-${bt.id}`}
                              type="button"
                              onClick={() => setAagePassBookTab(bt.id)}
                              style={{
                                background: active ? bt.col : t.inputBg,
                                border: `1px solid ${active ? bt.col : t.cardBorder}`,
                                color: active ? '#0f172a' : t.textPrimary,
                                borderRadius: '9px',
                                padding: '6px 5px',
                                textAlign: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              <div style={{ fontSize: '10.5px', fontWeight: 900 }}>{bt.label}</div>
                              <div style={{ fontSize: '11px', fontWeight: 800 }}>₹{bt.amt.toLocaleString('en-IN')}</div>
                            </button>
                          );
                        })}
                      </div>

                      {/* 1-Click Sent / Merge to Main / Clear Selected Game Pass */}
                      {totalPassAmt > 0 && (
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {(!sentAt || totalAfterPassAmt > 0) && (
                            <button
                              type="button"
                              onClick={handleMarkSent}
                              style={{
                                background: 'rgba(245, 158, 11, 0.18)',
                                border: '1px solid rgba(245, 158, 11, 0.6)',
                                color: '#fbbf24',
                                borderRadius: '8px',
                                padding: '6px 8px',
                                fontSize: '10.5px',
                                fontWeight: 900,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {sentAt ? '✅ Extra Sent' : '✅ Sent / आगे भेजा'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleMergePassToMain}
                            style={{
                              flex: 1,
                              background: 'rgba(16, 185, 129, 0.16)',
                              border: '1px solid rgba(16, 185, 129, 0.55)',
                              color: '#34d399',
                              borderRadius: '8px',
                              padding: '6px 8px',
                              fontSize: '10.5px',
                              fontWeight: 900,
                              cursor: 'pointer',
                            }}
                          >
                            🔀 {selCat} Pass → Main में जोड़ें
                          </button>
                          <button
                            type="button"
                            onClick={handleClearCatPass}
                            style={{
                              background: 'rgba(244, 63, 94, 0.14)',
                              border: '1px solid rgba(244, 63, 94, 0.5)',
                              color: '#fb7185',
                              borderRadius: '8px',
                              padding: '6px 10px',
                              fontSize: '10.5px',
                              fontWeight: 900,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            🗑️ Clear {selCat}
                          </button>
                        </div>
                      )}

                      {/* Profit -> Loss Auto-Alert */}
                      {profitToLossAlerts.length > 0 && (
                        <div
                          style={{
                            background: 'rgba(244, 63, 94, 0.14)',
                            border: '1px solid rgba(244, 63, 94, 0.5)',
                            borderRadius: '10px',
                            padding: '7px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '5px',
                          }}
                        >
                          <div style={{ fontSize: '10.5px', fontWeight: 900, color: '#fb7185' }}>
                            ⚠️ Profit (PP) से Loss में गए कस्टमर:
                          </div>
                          {profitToLossAlerts.map((pa) => (
                            <div key={`pal-${pa.id}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px' }}>
                              <span style={{ fontWeight: 800, color: t.textPrimary }}>{pa.name} (-₹{pa.loss.toLocaleString('en-IN')})</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomers((prev) =>
                                    prev.map((c) => (c.id === pa.id ? { ...c, manualTier: 'loss', forcePass: true, forceSafe: false } : c))
                                  );
                                  showToast(`🛡️ ${pa.name} -> Loss (LL) mein shift ho gaya!`);
                                }}
                                style={{
                                  background: '#fb7185',
                                  border: 'none',
                                  color: '#0f172a',
                                  borderRadius: '6px',
                                  padding: '3px 8px',
                                  fontSize: '10px',
                                  fontWeight: 900,
                                  cursor: 'pointer',
                                }}
                              >
                                LL में शिफ्ट करें
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Time-Ke-Baad (After-Cutoff) Loss Bucket */}
                      {sentAt > 0 && totalAfterPassAmt > 0 && (
                        <div
                          style={{
                            background: 'rgba(168, 85, 247, 0.14)',
                            border: '1px solid rgba(168, 85, 247, 0.55)',
                            borderRadius: '10px',
                            padding: '8px 10px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '10.5px', fontWeight: 900, color: '#c084fc' }}>
                              ⏳ Time-Ke-Baad ({selCat}) Loss: ₹{totalAfterPassAmt.toLocaleString('en-IN')}
                            </div>
                            <div style={{ fontSize: '9.5px', color: t.textSecondary }}>
                              {afterPassNums.map((x) => `${x.number}=${x.amount}`).join(', ')}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleMergeAfterCutoffToMain}
                            style={{
                              background: '#a855f7',
                              border: 'none',
                              color: '#ffffff',
                              borderRadius: '7px',
                              padding: '5px 9px',
                              fontSize: '10px',
                              fontWeight: 900,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            🔀 Main में Merge
                          </button>
                        </div>
                      )}

                      <div
                        style={{
                          background: aagePassBookTab === 'main' ? 'rgba(16, 185, 129, 0.14)' : aagePassBookTab === 'combined' ? 'rgba(56, 189, 248, 0.14)' : aagePassBookTab === 'fav' ? 'rgba(192, 132, 252, 0.14)' : 'rgba(245, 158, 11, 0.14)',
                          border: `1px solid ${aagePassBookTab === 'main' ? 'rgba(16, 185, 129, 0.45)' : aagePassBookTab === 'combined' ? 'rgba(56, 189, 248, 0.45)' : aagePassBookTab === 'fav' ? 'rgba(192, 132, 252, 0.45)' : 'rgba(245, 158, 11, 0.45)'}`,
                          borderRadius: '11px',
                          padding: '10px 12px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '10.5px', fontWeight: 700, color: t.textSecondary }}>
                            {aagePassBookTab === 'main' ? `Main Book (${selCat})` : aagePassBookTab === 'combined' ? `Combined (${selCat})` : aagePassBookTab === 'fav' ? `⭐ Favorite Numbers (${selCat})` : `${activeDateKey === todayKey ? 'Today' : activeDateKey} ${selCat} Aage Pass`} ({combinedNums.length} Jodis)
                          </div>
                          <div style={{ fontSize: '17px', fontWeight: 900, color: aagePassBookTab === 'main' ? '#34d399' : aagePassBookTab === 'combined' ? '#38bdf8' : aagePassBookTab === 'fav' ? '#c084fc' : '#fbbf24', marginTop: '1px' }}>
                            ₹{activeTotal.toLocaleString('en-IN')}
                          </div>
                          {aagePassBookTab === 'pass' && totalRiskAmt > 0 && (
                            <div style={{ fontSize: '10px', fontWeight: 800, color: '#34d399', marginTop: '2px' }}>
                              10% Comm: +₹{selPassComm.toLocaleString('en-IN')} • 90% Payable: ₹{selPassPayable.toLocaleString('en-IN')}
                            </div>
                          )}
                          {aagePassBookTab === 'pass' && totalRiskAmt > 0 && selResNum && (
                            <div style={{ fontSize: '10px', fontWeight: 900, color: selPassNet >= 0 ? '#34d399' : '#fb7185', marginTop: '2px' }}>
                              Result [{selResNum}] Hit: ₹{selPassHit} • Wapas: ₹{selPassPayout.toLocaleString('en-IN')} • Net: {selPassNet >= 0 ? '+' : '-'}₹{Math.abs(selPassNet).toLocaleString('en-IN')}
                            </div>
                          )}
                        </div>
                        {combinedNums.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(`*${selCat} ${aagePassBookTab.toUpperCase()} (₹${activeTotal})*\n${copyText}`).catch(() => {});
                              showToast(`📋 ${selCat} ${aagePassBookTab} List copied (₹${activeTotal})`);
                            }}
                            style={{
                              background: aagePassBookTab === 'main' ? '#10b981' : aagePassBookTab === 'combined' ? '#38bdf8' : '#f59e0b',
                              border: 'none',
                              color: '#0f172a',
                              borderRadius: '8px',
                              padding: '8px 12px',
                              fontSize: '11.5px',
                              fontWeight: 900,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            📋 Copy List
                          </button>
                        )}
                      </div>

                      <div className="grid-scroll" style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                        {combinedNums.length === 0 ? (
                          <div style={{ fontSize: '12px', color: t.textMuted, textAlign: 'center', padding: '18px 8px' }}>
                            {activeDateKey} {selCat} mein koi risky / loss / gap slip nahi aayi hai.
                          </div>
                        ) : (
                          <>
                            <div style={{ fontSize: '11px', fontWeight: 800, color: t.textSecondary }}>
                              Numbers to Forward ({combinedNums.length}):
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '5px' }}>
                              {combinedNums.map((it) => (
                                <div
                                  key={`apn-${it.number}`}
                                  style={{
                                    background: t.inputBg,
                                    border: '1px solid rgba(245, 158, 11, 0.35)',
                                    borderRadius: '8px',
                                    padding: '6px 4px',
                                    textAlign: 'center',
                                  }}
                                >
                                  <div style={{ fontSize: '13px', fontWeight: 900, color: '#fbbf24' }}>{it.number}</div>
                                  <div style={{ fontSize: '10.5px', fontWeight: 700, color: t.textPrimary }}>₹{it.amount}</div>
                                </div>
                              ))}
                            </div>
                            <div style={{ fontSize: '11px', fontWeight: 800, color: t.textSecondary, marginTop: '4px' }}>
                              Risky Customers ({riskCustList.length}):
                            </div>
                            {riskCustList.map((rc, idx) => (
                              <div
                                key={`apc-${idx}`}
                                style={{
                                  background: t.inputBg,
                                  border: `1px solid ${t.cardBorder}`,
                                  borderRadius: '8px',
                                  padding: '7px 10px',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  fontSize: '11px',
                                }}
                              >
                                <div>
                                  <div style={{ fontWeight: 800, color: t.textPrimary }}>{rc.name}</div>
                                  <div style={{ fontSize: '9.5px', color: '#fb7185' }}>{rc.reason} • {rc.slips} slips</div>
                                </div>
                                <div style={{ fontWeight: 900, color: '#fbbf24' }}>₹{rc.total.toLocaleString('en-IN')}</div>
                              </div>
                            ))}
                          </>
                        )}

                        {/* Separate Date-by-Date Daily Hisab: Aage Pass vs Main Book */}
                        <div style={{ fontSize: '11px', fontWeight: 900, color: '#fbbf24', marginTop: '6px' }}>
                          📅 Daily Hisab (Aage Pass अलग • Main Book अलग):
                        </div>
                        {dateHisabList.map((dh) => {
                          const isSelDate = dh.dk === activeDateKey;
                          return (
                            <button
                              key={`ap-dh-${dh.dk}`}
                              type="button"
                              onClick={() => setDailyReportDateKey(dh.dk)}
                              style={{
                                width: '100%',
                                textAlign: 'left',
                                background: isSelDate ? 'rgba(245, 158, 11, 0.14)' : t.inputBg,
                                border: `1px solid ${isSelDate ? '#f59e0b' : t.cardBorder}`,
                                borderRadius: '8px',
                                padding: '7px 10px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '3px',
                                fontSize: '11px',
                                cursor: 'pointer',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: t.textPrimary }}>
                                <span>{dh.dk === todayKey ? `Today (${dh.dk})` : dh.dk === yesterdayKey ? `Yesterday (${dh.dk})` : dh.dk}</span>
                                <span style={{ fontSize: '10px', color: t.textSecondary }}>
                                  {dh.declaredGames === 0 ? 'Result Pending' : `${dh.declaredGames}/6 Games`}
                                </span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                                <span style={{ color: '#fbbf24' }}>
                                  🛡️ Pass: ₹{dh.dayPass.toLocaleString('en-IN')} (Wapas: ₹{dh.dayPayout.toLocaleString('en-IN')})
                                </span>
                                <span style={{ fontWeight: 900, color: dh.declaredGames === 0 ? t.textMuted : dh.dayNet >= 0 ? '#34d399' : '#fb7185' }}>
                                  {dh.declaredGames === 0 ? '-' : `${dh.dayNet >= 0 ? '+' : '-'}₹${Math.abs(dh.dayNet).toLocaleString('en-IN')}`}
                                </span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                                <span style={{ color: '#34d399' }}>
                                  📒 Main: ₹{dh.dayMain.toLocaleString('en-IN')} (Dena: ₹{dh.dayMainPayout.toLocaleString('en-IN')})
                                </span>
                                <span style={{ fontWeight: 900, color: dh.declaredGames === 0 ? t.textMuted : dh.dayMainNet >= 0 ? '#34d399' : '#fb7185' }}>
                                  {dh.declaredGames === 0 ? '-' : `${dh.dayMainNet >= 0 ? '+' : '-'}₹${Math.abs(dh.dayMainNet).toLocaleString('en-IN')}`}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  );
                })()
              ) : toolsView === 'result_declare' ? (
                (() => {
                  const todayKey = getTodayDateKey();
                  const yesterdayKey = getTodayDateKey(Date.now() - 86400000);
                  const activeDateKey = dailyReportDateKey || todayKey;
                  const rateVal = Number(jodiRatePer10) || 950;
                  const rateMult = rateVal / 10;
                  const dateSet = new Set([todayKey, yesterdayKey]);
                  customerBatches.forEach((b) => { if (b?.dateKey) dateSet.add(b.dateKey); });
                  plHistory.forEach((h) => { if (h?.dateKey) dateSet.add(h.dateKey); });
                  const allDateKeys = [...dateSet].sort((a, b) => b.localeCompare(a)).slice(0, 10);

                  const saveDateResult = (cat, rawVal, forcedDateKey = null) => {
                    const clean = String(rawVal || '').replace(/\D/g, '').slice(0, 2);
                    const nowH = new Date().getHours();
                    const todayHasCatEntries = entries.some((e) => e.category === cat && Number(e.amount) > 0);
                    const yestHasDsWork = customerBatches.some((b) => b.dateKey === yesterdayKey && b.category === 'DS');
                    const yestHasDsRes = plHistory.some((h) => h.dateKey === yesterdayKey && h.category === 'DS');
                    const autoRouteDsToYesterday =
                      !forcedDateKey &&
                      cat === 'DS' &&
                      activeDateKey === todayKey &&
                      !todayHasCatEntries &&
                      nowH >= 5 &&
                      nowH < 13 &&
                      (yestHasDsWork || !yestHasDsRes);
                    const targetDateKey = forcedDateKey || (autoRouteDsToYesterday ? yesterdayKey : activeDateKey);

                    if (targetDateKey === todayKey) {
                      setGameResults((prev) => {
                        const next = { ...(prev || {}) };
                        if (clean.length === 2) next[cat] = normalizeJodiNumber(clean);
                        else delete next[cat];
                        return next;
                      });
                    }
                    if (clean.length !== 2) return;
                    const resNum = normalizeJodiNumber(clean);
                    const gBatches = customerBatches.filter(
                      (b) =>
                        b.dateKey === targetDateKey &&
                        b.category === cat &&
                        !(b.customerId && cashCustIdSet.has(b.customerId) && !b.forceMorningBatch)
                    );
                    const batchSale = gBatches.reduce((s, b) => s + (Number(b.total) || 0), 0);
                    const liveSale = targetDateKey === todayKey ? (Number(mainCategoryTotals?.[cat]) || 0) : 0;
                    const finalSale = Math.max(batchSale, liveSale);
                    let gPayout = 0;
                    let gBet = 0;
                    if (targetDateKey === todayKey && liveSale >= batchSale) {
                      gBet = entries.reduce(
                        (s, e) => (e.category === cat && e.number === resNum && entryMatchesBoxFilter(e, 'all') ? s + (Number(e.amount) || 0) : s),
                        0
                      );
                      gPayout = Math.round(gBet * rateMult);
                    } else {
                      gBatches.forEach((b) => {
                        const custObj = customers.find((c) => c.id === b.customerId);
                        const mult = custObj?.ratePer10 ? Number(custObj.ratePer10) / 10 : rateMult;
                        const hitAmt = (b.items || []).reduce(
                          (s, it) => (it.number === resNum ? s + (Number(it.amount) || 0) : s),
                          0
                        );
                        gBet += hitAmt;
                        gPayout += Math.round(hitAmt * mult);
                      });
                    }
                    // Snapshot full Jantri for Hisab detail & result re-calculation
                    const jantriMap = {};
                    if (targetDateKey === todayKey && liveSale >= batchSale) {
                      entries.forEach((e) => {
                        if (e.category === cat && Number(e.amount) > 0 && entryMatchesBoxFilter(e, 'all')) {
                          const nk = String(e.number).padStart(2, '0');
                          jantriMap[nk] = (jantriMap[nk] || 0) + Number(e.amount);
                        }
                      });
                    } else {
                      gBatches.forEach((b) => {
                        (b.items || []).forEach((it) => {
                          const amt = Number(it?.amount) || 0;
                          if (it?.number && amt > 0) {
                            const nk = String(it.number).padStart(2, '0');
                            jantriMap[nk] = (jantriMap[nk] || 0) + amt;
                          }
                        });
                      });
                    }
                    const [dY, dM, dD] = targetDateKey.split('-').map(Number);
                    const dLabel = new Date(dY, dM - 1, dD).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    });
                    const saveTs = Date.now();
                    const newPlId = `${targetDateKey}_${cat}_${saveTs}`;
                    setPlHistory((prev) => {
                      const filtered = prev.filter((h) => !(h.dateKey === targetDateKey && h.category === cat));
                      return [
                        {
                          id: newPlId,
                          dateKey: targetDateKey,
                          dateLabel: dLabel,
                          category: cat,
                          totalSale: finalSale,
                          resultNum: resNum,
                          betOnResult: gBet,
                          ratePer10: rateVal,
                          rateMult,
                          payout: gPayout,
                          net: finalSale - gPayout,
                          jantriMap,
                          savedAt: saveTs,
                        },
                        ...filtered,
                      ];
                    });
                    // Snapshot full entries for Game History (so Main Screen can be cleared cleanly after result)
                    const archivedItems = [];
                    if (targetDateKey === todayKey && liveSale >= batchSale) {
                      entries.forEach((e) => {
                        if (e.category === cat && Number(e.amount) > 0) {
                          const cid = batchToCustMap.get(e.batchId) || e.customerId || '';
                          const cObj = customers.find((c) => c.id === cid);
                          archivedItems.push({
                            ...e,
                            customerId: cid,
                            customerName: cObj?.name || cObj?.phone || e.customerName || 'Group / Direct',
                          });
                        }
                      });
                    } else {
                      gBatches.forEach((b) => {
                        const cObj = customers.find((c) => c.id === b.customerId);
                        (b.items || []).forEach((it, idx) => {
                          const amt = Number(it?.amount) || 0;
                          if (it?.number && amt > 0) {
                            archivedItems.push({
                              id: it.id || `${b.id}_${idx}`,
                              number: Number(it.number),
                              amount: amt,
                              category: cat,
                              batchId: b.batchId || b.id,
                              customerId: b.customerId || '',
                              customerName: cObj?.name || cObj?.phone || b.customerName || 'Group / Direct',
                              timestamp: b.time || '',
                              createdAt: b.createdAt || Date.now(),
                            });
                          }
                        });
                      });
                    }
                    if (archivedItems.length > 0) {
                      setGameHistory((prev) => {
                        const filtered = prev.filter((gh) => !(gh.dateKey === targetDateKey && gh.category === cat));
                        return [
                          {
                            id: `gh_${targetDateKey}_${cat}_${Date.now()}`,
                            dateKey: targetDateKey,
                            dateLabel: dLabel,
                            category: cat,
                            resultNum: resNum,
                            totalSale: finalSale,
                            entries: archivedItems,
                            savedAt: Date.now(),
                          },
                          ...filtered,
                        ];
                      });
                    }

                    // Clear this game from Main Screen after result is declared (archived safely in Game History)
                    // Keep categoryClearAt strictly earlier than saveTs so savedRec stays visible in Profit/Loss!
                    if (targetDateKey === todayKey) {
                      categoryClearAtRef.current[cat] = saveTs - 10;
                      persistSyncMeta();
                      const nextEntries = entriesRef.current.filter((e) => e.category !== cat);
                      entriesRef.current = nextEntries;
                      setEntries(nextEntries);
                      try {
                        localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(nextEntries));
                      } catch {}
                      pushDeltaSync([], {}, [], [], [], [], { categoryClearAt: categoryClearAtRef.current });
                      setTimeout(() => pushSyncSnapshot(nextEntries), 80);
                    }

                    setExpandedPlId(newPlId);
                    setPlBoxFilter('all');
                    showToast(
                      autoRouteDsToYesterday
                        ? `📅 DS [${String(resNum).padStart(2, '0')}] कल (${yesterdayKey}) के हिसाब में सेव — आज का DS खाली रहेगा!`
                        : `✅ ${cat} [${String(resNum).padStart(2, '0')}] रिजल्ट सेव — Game History में शिफ्ट हो गया!`
                    );
                  };

                  return (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => setToolsView('menu')}
                            style={{
                              background: t.inputBg,
                              border: `1px solid ${t.cardBorder}`,
                              color: t.textPrimary,
                              borderRadius: '8px',
                              padding: '5px 7px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <ArrowLeft size={15} />
                          </button>
                          <div>
                            <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#2dd4bf' }}>
                              🎯 Result Declare
                            </h2>
                            <p style={{ fontSize: '10.5px', color: t.textSecondary }}>
                              Enter 2-digit winning number per game
                            </p>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setPlBoxFilter('all');
                              setPlTab('final');
                              setPlGameFilter('ALL');
                              setToolsView('profit_loss');
                            }}
                            style={{
                              background: 'rgba(56, 189, 248, 0.16)',
                              border: '1px solid rgba(56, 189, 248, 0.45)',
                              color: '#38bdf8',
                              borderRadius: '8px',
                              padding: '5px 8px',
                              fontSize: '10.5px',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            📊 Box History
                          </button>
                          <button
                            onClick={() => setToolsView(null)}
                            style={{ background: 'transparent', border: 'none', color: t.textSecondary, cursor: 'pointer' }}
                          >
                            <X size={20} />
                          </button>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '2px' }}>
                        {allDateKeys.map((dk) => {
                          const active = activeDateKey === dk;
                          const label = dk === todayKey ? `Today (${dk.slice(5)})` : dk === yesterdayKey ? `Yesterday (${dk.slice(5)})` : dk;
                          return (
                            <button
                              key={dk}
                              onClick={() => setDailyReportDateKey(dk)}
                              style={{
                                flexShrink: 0,
                                background: active ? '#0d9488' : t.inputBg,
                                border: `1px solid ${active ? '#0d9488' : t.cardBorder}`,
                                color: active ? '#ffffff' : t.textPrimary,
                                borderRadius: '8px',
                                padding: '5px 10px',
                                fontSize: '11px',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', overflowY: 'auto', flex: 1 }}>
                        {CATEGORIES.map((cat) => {
                          const savedRec = plHistory.find((h) => h.dateKey === activeDateKey && h.category === cat);
                          const liveRes = activeDateKey === todayKey ? String(gameResults?.[cat] ?? '').replace(/\D/g, '').slice(0, 2) : '';
                          const curRes = liveRes.length === 2 ? String(normalizeJodiNumber(liveRes)).padStart(2, '0') : (savedRec?.resultNum ? String(savedRec.resultNum).padStart(2, '0') : '');
                          const rdKey = `${activeDateKey}_${cat}`;
                          const inputVal = rdKey in rdInputs ? rdInputs[rdKey] : curRes;
                          const removeDateResult = () => {
                            setPlHistory((prev) => prev.filter((h) => !(h.dateKey === activeDateKey && h.category === cat)));
                            if (activeDateKey === todayKey) {
                              setGameResults((prev) => {
                                if (!prev || !(cat in prev)) return prev;
                                const next = { ...prev };
                                delete next[cat];
                                return next;
                              });
                              pushDeltaSync([], {}, [], [], [], [], {
                                gameResults: { [cat]: '' },
                                gameResultsDate: todayKey,
                              });
                            }
                            setRdInputs((prev) => ({ ...prev, [rdKey]: '' }));
                            showToast(`🗑️ ${cat} Result हटा दिया गया — अब Pending है!`);
                          };
                          return (
                            <div
                              key={`rd-${cat}`}
                              style={{
                                background: t.inputBg,
                                border: `1px solid ${curRes ? 'rgba(16, 185, 129, 0.45)' : t.cardBorder}`,
                                borderRadius: '10px',
                                padding: '9px 11px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '8px',
                              }}
                            >
                              <div>
                                <div style={{ fontSize: '14px', fontWeight: 900, color: t.textPrimary }}>{cat}</div>
                                <div style={{ fontSize: '10.5px', color: curRes ? '#34d399' : '#fbbf24', fontWeight: 700 }}>
                                  {curRes ? `Declared: [${curRes}]` : '⏳ Result Pending'}
                                  {savedRec ? ` • Sale ₹${(savedRec.totalSale || 0).toLocaleString('en-IN')}` : ''}
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={2}
                                  value={inputVal}
                                  placeholder="--"
                                  onChange={(e) => {
                                    const v = e.target.value.replace(/\D/g, '').slice(0, 2);
                                    setRdInputs((prev) => ({ ...prev, [rdKey]: v }));
                                  }}
                                  style={{
                                    width: '48px',
                                    textAlign: 'center',
                                    background: t.cardBg,
                                    border: `1.5px solid ${curRes ? '#10b981' : t.cardBorder}`,
                                    borderRadius: '8px',
                                    padding: '6px 4px',
                                    fontSize: '14px',
                                    fontWeight: 900,
                                    color: curRes ? '#34d399' : t.textPrimary,
                                    outline: 'none',
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const clean = String(inputVal || '').replace(/\D/g, '').slice(0, 2);
                                    if (clean.length !== 2) {
                                      showToast('2 digit result number dalein (e.g. 05, 62)');
                                      return;
                                    }
                                    saveDateResult(cat, clean);
                                  }}
                                  style={{
                                    background: '#10b981',
                                    border: 'none',
                                    color: '#052e16',
                                    borderRadius: '7px',
                                    padding: '6px 9px',
                                    fontSize: '10.5px',
                                    fontWeight: 900,
                                    cursor: 'pointer',
                                  }}
                                >
                                  💾 Save
                                </button>
                                {(curRes || savedRec) && (
                                  <button
                                    type="button"
                                    onClick={removeDateResult}
                                    title="Remove Result"
                                    style={{
                                      background: 'rgba(244, 63, 94, 0.16)',
                                      border: '1px solid rgba(244, 63, 94, 0.5)',
                                      color: '#fb7185',
                                      borderRadius: '7px',
                                      padding: '6px 8px',
                                      fontSize: '10.5px',
                                      fontWeight: 900,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    🗑️
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  );
                })()
              ) : toolsView === 'rate_setting' ? (
                (() => {
                  const customRateCustomers = customers.filter((c) => c.ratePer10 && Number(c.ratePer10) > 0);
                  return (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => setToolsView('menu')}
                            style={{
                              background: t.inputBg,
                              border: `1px solid ${t.cardBorder}`,
                              color: t.textPrimary,
                              borderRadius: '8px',
                              padding: '5px 7px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <ArrowLeft size={15} />
                          </button>
                          <div>
                            <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#fbbf24' }}>
                              💰 Rate Setting
                            </h2>
                            <p style={{ fontSize: '10.5px', color: t.textSecondary }}>
                              Jodi Payout Rate (per ₹10) & Customer Rates
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => setToolsView(null)}
                          style={{ background: 'transparent', border: 'none', color: t.textSecondary, cursor: 'pointer' }}
                        >
                          <X size={20} />
                        </button>
                      </div>

                      <div
                        style={{
                          background: t.inputBg,
                          border: `1px solid ${t.cardBorder}`,
                          borderRadius: '12px',
                          padding: '12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 800, color: t.textPrimary }}>
                              Global Default Rate (per ₹10)
                            </div>
                            <div style={{ fontSize: '11px', color: t.textSecondary }}>
                              ₹10 par ₹{jodiRatePer10} ({(Number(jodiRatePer10 || 0) / 10).toFixed(1)}x)
                            </div>
                          </div>
                          <input
                            type="number"
                            value={jodiRatePer10}
                            onChange={(e) => setJodiRatePer10(Number(e.target.value) || 0)}
                            style={{
                              width: '86px',
                              textAlign: 'center',
                              background: t.cardBg,
                              border: '1.5px solid #d97706',
                              borderRadius: '8px',
                              padding: '7px 8px',
                              fontSize: '15px',
                              fontWeight: 900,
                              color: '#fbbf24',
                              outline: 'none',
                            }}
                          />
                        </div>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {[900, 920, 950, 960, 980, 1000].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                setJodiRatePer10(preset);
                                showToast(`Global Rate set to ₹${preset}/10`);
                              }}
                              style={{
                                flex: '1 1 auto',
                                background: Number(jodiRatePer10) === preset ? '#d97706' : t.cardBg,
                                border: `1px solid ${Number(jodiRatePer10) === preset ? '#d97706' : t.cardBorder}`,
                                color: Number(jodiRatePer10) === preset ? '#ffffff' : t.textPrimary,
                                borderRadius: '8px',
                                padding: '6px 8px',
                                fontSize: '11px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              ₹{preset}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div style={{ fontSize: '11.5px', fontWeight: 800, color: t.textSecondary }}>
                        Custom Customer Rates ({customRateCustomers.length})
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', flex: 1 }}>
                        {customRateCustomers.length === 0 ? (
                          <div style={{ fontSize: '11.5px', color: t.textMuted, padding: '8px 2px' }}>
                            Sabhi customers par Global Rate (₹{jodiRatePer10}/10) lagu hai. Kisi customer ka alag rate set karne ke liye Customer Khata mein us customer ko kholein.
                          </div>
                        ) : (
                          customRateCustomers.map((c) => (
                            <div
                              key={`cr-${c.id}`}
                              style={{
                                background: t.inputBg,
                                border: `1px solid ${t.cardBorder}`,
                                borderRadius: '9px',
                                padding: '8px 10px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                              }}
                            >
                              <div>
                                <div style={{ fontSize: '12.5px', fontWeight: 800, color: t.textPrimary }}>{c.name || c.phone}</div>
                                <div style={{ fontSize: '10px', color: '#fbbf24', fontWeight: 700 }}>
                                  Custom Rate: ₹{c.ratePer10}/10 ({(Number(c.ratePer10) / 10).toFixed(1)}x)
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomers((prev) =>
                                    prev.map((x) => (x.id === c.id ? { ...x, ratePer10: null } : x))
                                  );
                                  showToast(`${c.name || c.phone} reset to Global Rate`);
                                }}
                                style={{
                                  background: 'rgba(239, 68, 68, 0.14)',
                                  border: '1px solid rgba(239, 68, 68, 0.4)',
                                  color: '#f87171',
                                  borderRadius: '7px',
                                  padding: '4px 8px',
                                  fontSize: '10px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                Reset
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  );
                })()
              ) : toolsView === 'profit_loss' ? (
                (() => {
                  const rateVal = Number(jodiRatePer10) || 0;
                  const rateMult = rateVal / 10;
                  const todayKey = getTodayDateKey();
                  const yesterdayKey = getTodayDateKey(Date.now() - 86400000);
                  const activePlDateKey = dailyReportDateKey || todayKey;
                  const isPlToday = activePlDateKey === todayKey;
                  const [tY, tM, tD] = activePlDateKey.split('-').map(Number);
                  const todayLabel = new Date(tY, tM - 1, tD).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  });

                  const plDateSet = new Set([todayKey, yesterdayKey]);
                  plHistory.forEach((h) => { if (h?.dateKey) plDateSet.add(h.dateKey); });
                  customerBatches.forEach((b) => { if (b?.dateKey) plDateSet.add(b.dateKey); });
                  const plAllDateKeys = [...plDateSet].sort((a, b) => b.localeCompare(a)).slice(0, 14);

                  const gameRows = CATEGORIES.map((cat) => {
                    const catClearedAt = isPlToday ? (categoryClearAtRef.current?.[cat] || 0) : 0;
                    const savedRec = plHistory.find(
                      (h) =>
                        h.dateKey === activePlDateKey &&
                        h.category === cat &&
                        (!isPlToday || (h.savedAt || 0) >= catClearedAt - 5000)
                    );
                    const isEditing = isPlToday && Boolean(editingPlCats?.[cat]);
                    const isLockedSaved = Boolean(savedRec) && !isEditing;

                    const rawRes = isPlToday
                      ? String(gameResults?.[cat] ?? '').replace(/\D/g, '').slice(0, 2)
                      : '';
                    const hasLiveResult = isPlToday && rawRes.length === 2;
                    const liveResNum = hasLiveResult ? normalizeJodiNumber(rawRes) : '';
                    const dayCatBatches = customerBatches.filter(
                      (b) =>
                        b.dateKey === activePlDateKey &&
                        b.category === cat &&
                        !(b.customerId && cashCustIdSet.has(b.customerId) && !b.forceMorningBatch)
                    );
                    const batchSale = dayCatBatches.reduce((s, b) => s + (Number(b.total) || 0), 0);
                    const liveSale = isPlToday ? (Number(mainCategoryTotals?.[cat]) || 0) : batchSale;
                    const liveBetOnRes = hasLiveResult
                      ? entries.reduce(
                          (sum, e) =>
                            e.category === cat && e.number === liveResNum && entryMatchesBoxFilter(e, 'all')
                              ? sum + (Number(e.amount) || 0)
                              : sum,
                          0
                        )
                      : 0;
                    const livePayout = hasLiveResult ? Math.round(liveBetOnRes * rateMult) : 0;
                    const liveNet = hasLiveResult ? liveSale - livePayout : 0;

                    const hasResult = isLockedSaved ? true : hasLiveResult;
                    const resNum = isLockedSaved ? savedRec.resultNum : liveResNum;
                    const sale = isLockedSaved ? Math.max(Number(savedRec.totalSale) || 0, batchSale) : liveSale;
                    const usedRateMult = isLockedSaved ? Number(savedRec.rateMult) || rateMult : rateMult;
                    let betOnRes = isLockedSaved ? Number(savedRec.betOnResult) || 0 : liveBetOnRes;
                    let payout = isLockedSaved ? Number(savedRec.payout) || 0 : livePayout;
                    if (isLockedSaved && resNum > 0 && betOnRes === 0) {
                      const nk = String(resNum).padStart(2, '0');
                      const fromJantri = Number(savedRec?.jantriMap?.[nk]) || 0;
                      const ghMatch = gameHistory.find((g) => g.dateKey === activePlDateKey && g.category === cat);
                      const fromGh = ghMatch && Array.isArray(ghMatch.entries)
                        ? ghMatch.entries.reduce((s, e) => (Number(e.number) === resNum ? s + (Number(e.amount) || 0) : s), 0)
                        : 0;
                      const fromBatch = dayCatBatches.reduce(
                        (s, b) => s + (b.items || []).reduce((ss, it) => (Number(it.number) === resNum ? ss + (Number(it.amount) || 0) : ss), 0),
                        0
                      );
                      const recoveredHit = Math.max(fromJantri, fromGh, fromBatch);
                      if (recoveredHit > 0) {
                        betOnRes = recoveredHit;
                        payout = Math.round(recoveredHit * usedRateMult);
                      }
                    }
                    const net = isLockedSaved ? sale - payout : liveNet;

                    return {
                      cat,
                      rawRes,
                      hasResult,
                      resNum,
                      sale,
                      betOnRes,
                      payout,
                      net,
                      usedRateMult,
                      savedRec,
                      isLockedSaved,
                      isEditing,
                    };
                  });

                  const declaredRows = gameRows.filter((r) => r.hasResult);
                  const unsavedDeclaredRows = declaredRows.filter((r) => !r.isLockedSaved);
                  const totalDeclaredSale = declaredRows.reduce((s, r) => s + r.sale, 0);
                  const totalDeclaredPayout = declaredRows.reduce((s, r) => s + r.payout, 0);
                  const grandNet = totalDeclaredSale - totalDeclaredPayout;

                  const saveRowsToHistory = (rowsToSave) => {
                    if (!rowsToSave.length) return;
                    setPlHistory((prev) => {
                      const next = [...prev];
                      rowsToSave.forEach((row) => {
                        const idx = next.findIndex(
                          (item) =>
                            item.dateKey === todayKey &&
                            item.category === row.cat
                        );
                        const jantriMap = {};
                        entries.forEach((en) => {
                          if (en.category === row.cat && Number(en.amount) > 0) {
                            const nk = String(en.number).padStart(2, '0');
                            jantriMap[nk] = (jantriMap[nk] || 0) + Number(en.amount);
                          }
                        });
                        const rec = {
                          id: idx >= 0 ? next[idx].id : `${todayKey}_${row.cat}_${Date.now()}`,
                          dateKey: todayKey,
                          dateLabel: todayLabel,
                          category: row.cat,
                          totalSale: row.sale,
                          resultNum: row.resNum,
                          betOnResult: row.betOnRes,
                          ratePer10: rateVal,
                          rateMult,
                          payout: row.payout,
                          net: row.net,
                          jantriMap,
                          savedAt: Date.now(),
                        };
                        if (idx >= 0) {
                          next[idx] = rec;
                        } else {
                          next.unshift(rec);
                        }
                      });
                      return next.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
                    });
                    setEditingPlCats((prev) => {
                      const next = { ...(prev || {}) };
                      rowsToSave.forEach((r) => {
                        delete next[r.cat];
                      });
                      return next;
                    });
                    const clearedSet = new Set(rowsToSave.map((r) => r.cat));
                    rowsToSave.forEach((r) => {
                      categoryClearAtRef.current[r.cat] = Date.now();
                    });
                    persistSyncMeta();
                    setEntries((prev) => prev.filter((en) => !clearedSet.has(en.category)));
                    setGameResults((prev) => {
                      if (!prev) return prev;
                      const next = { ...prev };
                      clearedSet.forEach((c) => { delete next[c]; });
                      return next;
                    });
                  };

                  // Overall running status = saved history + any unsaved declared games from today
                  const savedHistoryNet = plHistory.reduce((s, h) => s + (Number(h.net) || 0), 0);
                  const unsavedTodayDelta = declaredRows.reduce((s, r) => {
                    if (r.savedRec) {
                      return s + (r.net - (Number(r.savedRec.net) || 0));
                    }
                    return s + r.net;
                  }, 0);
                  const overallRunningNet = savedHistoryNet + unsavedTodayDelta;

                  // Filtered history for Final Hisaab tab
                  const filteredHistory =
                    plGameFilter === 'ALL'
                      ? plHistory
                      : plHistory.filter((h) => h.category === plGameFilter);
                  const histSale = filteredHistory.reduce((s, h) => s + (Number(h.totalSale) || 0), 0);
                  const histPayout = filteredHistory.reduce((s, h) => s + (Number(h.payout) || 0), 0);
                  const histNet = histSale - histPayout;

                  const formatHisaabText = (heading, items, sumSale, sumPayout, sumNet) => {
                    const blocks = items.map((h) => {
                      const netVal = Number(h.net) || 0;
                      const netSign = netVal >= 0 ? '+₹' : '-₹';
                      const tag = netVal >= 0 ? 'PROFIT ✅' : 'LOSS ❌';
                      return [
                        `*${h.category}*  [${h.resultNum}]  (${h.dateLabel})`,
                        `Total Game: ₹${Number(h.totalSale).toLocaleString('en-IN')}`,
                        `Jodi Lagi: ₹${Number(h.betOnResult).toLocaleString('en-IN')} × ${h.rateMult} = ₹${Number(h.payout).toLocaleString('en-IN')}`,
                        `Hisaab: *${netSign}${Math.abs(netVal).toLocaleString('en-IN')}* (${tag})`,
                      ].join('\n');
                    });
                    const grandSign = sumNet >= 0 ? '+₹' : '-₹';
                    const grandTag = sumNet >= 0 ? 'PROFIT ✅' : 'LOSS ❌';
                    return [
                      heading,
                      '━━━━━━━━━━━━━━',
                      ...blocks.flatMap((b, i) => (i > 0 ? ['', b] : [b])),
                      '━━━━━━━━━━━━━━',
                      `💰 *Total Game:* ₹${sumSale.toLocaleString('en-IN')}`,
                      `🎯 *Total Lagi:* ₹${sumPayout.toLocaleString('en-IN')}`,
                      `📊 *FINAL HISAAB:* *${grandSign}${Math.abs(sumNet).toLocaleString('en-IN')}* (${grandTag})`,
                    ].join('\n');
                  };

                  const copyFinalHisaab = () => {
                    const title =
                      plGameFilter === 'ALL'
                        ? '📊 *FINAL HISAAB (ALL GAMES)*'
                        : `📊 *FINAL HISAAB (${plGameFilter})*`;
                    const text = formatHisaabText(title, filteredHistory, histSale, histPayout, histNet);
                    navigator.clipboard?.writeText(text).then(() => {
                      setPlCopied(true);
                      setTimeout(() => setPlCopied(false), 1800);
                    });
                  };

                  const copyTodayHisaab = () => {
                    const items = declaredRows.map((r) => ({
                      category: r.cat,
                      resultNum: r.resNum,
                      dateLabel: todayLabel,
                      totalSale: r.sale,
                      betOnResult: r.betOnRes,
                      rateMult: r.usedRateMult,
                      payout: r.payout,
                      net: r.net,
                    }));
                    const text = formatHisaabText(`📊 *Today's Summary (${todayLabel})*`, items, totalDeclaredSale, totalDeclaredPayout, grandNet);
                    navigator.clipboard?.writeText(text).then(() => {
                      setPlCopied(true);
                      setTimeout(() => setPlCopied(false), 1800);
                    });
                  };

                  return (
                    <>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => setToolsView('menu')}
                            title="Back to Menu"
                            style={{
                              background: t.inputBg,
                              border: `1px solid ${t.cardBorder}`,
                              color: t.textPrimary,
                              borderRadius: '8px',
                              padding: '5px 7px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <ArrowLeft size={15} />
                          </button>
                          <div>
                            <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#34d399', letterSpacing: '-0.2px' }}>
                              Profit &amp; Loss
                            </h2>
                            <p style={{ fontSize: '10.5px', color: t.textSecondary }}>
                              Today&apos;s Result, Rate &amp; Final History
                            </p>
                          </div>
                        </div>
                        {plTab === 'today' && declaredRows.length > 0 && (
                          <button
                            onClick={() => {
                              if (
                                window.confirm(
                                  'Clear all unsaved results for today? (Saved Final History stays safe)'
                                )
                              ) {
                                setGameResults({});
                              }
                            }}
                            style={{
                              background: 'rgba(244, 63, 94, 0.14)',
                              border: '1px solid rgba(244, 63, 94, 0.35)',
                              color: '#fb7185',
                              borderRadius: '8px',
                              padding: '5px 10px',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Clear Results
                          </button>
                        )}
                      </div>

                      {/* Hero Overall Status Card */}
                      <div
                        style={{
                          background:
                            overallRunningNet >= 0
                              ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.20), rgba(6, 95, 70, 0.30))'
                              : 'linear-gradient(135deg, rgba(244, 63, 94, 0.20), rgba(136, 19, 55, 0.30))',
                          border:
                            overallRunningNet >= 0
                              ? '1px solid rgba(16, 185, 129, 0.5)'
                              : '1px solid rgba(244, 63, 94, 0.5)',
                          borderRadius: '14px',
                          padding: '12px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '10px',
                          boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '11px', fontWeight: 700, color: t.textSecondary, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                            Overall Balance ({plHistory.length} Saved)
                          </div>
                          <div style={{ display: 'flex', gap: '8px', marginTop: '4px', fontSize: '11px', fontWeight: 700 }}>
                            <span style={{ color: t.textPrimary }}>
                              History: {savedHistoryNet >= 0 ? '+₹' : '-₹'}
                              {Math.abs(savedHistoryNet).toLocaleString('en-IN')}
                            </span>
                            <span style={{ color: t.textMuted }}>•</span>
                            <span style={{ color: grandNet >= 0 ? '#34d399' : '#fb7185' }}>
                              Today: {grandNet >= 0 ? '+₹' : '-₹'}
                              {Math.abs(grandNet).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div
                            style={{
                              fontSize: '20px',
                              fontWeight: 900,
                              color: overallRunningNet >= 0 ? '#34d399' : '#fb7185',
                              lineHeight: 1.1,
                            }}
                          >
                            {overallRunningNet >= 0 ? '+₹' : '-₹'}
                            {Math.abs(overallRunningNet).toLocaleString('en-IN')}
                          </div>
                          <div
                            style={{
                              fontSize: '9.5px',
                              fontWeight: 800,
                              color: overallRunningNet >= 0 ? '#34d399' : '#fb7185',
                              marginTop: '2px',
                            }}
                          >
                            {overallRunningNet >= 0 ? 'OVERALL PROFIT' : 'OVERALL LOSS'}
                          </div>
                        </div>
                      </div>

                      {/* Segmented Control: Today vs Final History */}
                      <div
                        style={{
                          display: 'flex',
                          gap: '4px',
                          background: 'rgba(15, 23, 42, 0.55)',
                          padding: '4px',
                          borderRadius: '11px',
                          border: `1px solid ${t.cardBorder}`,
                        }}
                      >
                        <button
                          onClick={() => setPlTab('today')}
                          style={{
                            flex: 1,
                            background: plTab === 'today' ? '#0284c7' : 'transparent',
                            border: 'none',
                            color: plTab === 'today' ? '#ffffff' : t.textSecondary,
                            borderRadius: '8px',
                            padding: '7px 8px',
                            fontSize: '12px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            boxShadow: plTab === 'today' ? '0 2px 6px rgba(0,0,0,0.22)' : 'none',
                          }}
                        >
                          Today&apos;s Games
                        </button>
                        <button
                          onClick={() => setPlTab('final')}
                          style={{
                            flex: 1,
                            background: plTab === 'final' ? '#10b981' : 'transparent',
                            border: 'none',
                            color: plTab === 'final' ? '#052e16' : t.textSecondary,
                            borderRadius: '8px',
                            padding: '7px 8px',
                            fontSize: '11.5px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            boxShadow: plTab === 'final' ? '0 2px 6px rgba(0,0,0,0.22)' : 'none',
                          }}
                        >
                          Final ({plHistory.length})
                        </button>
                        <button
                          onClick={() => setPlTab('cash')}
                          style={{
                            flex: 1,
                            background: plTab === 'cash' ? '#d97706' : 'transparent',
                            border: 'none',
                            color: plTab === 'cash' ? '#ffffff' : t.textSecondary,
                            borderRadius: '8px',
                            padding: '7px 8px',
                            fontSize: '11.5px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            boxShadow: plTab === 'cash' ? '0 2px 6px rgba(0,0,0,0.22)' : 'none',
                          }}
                        >
                          💵 Cash Hisab
                        </button>
                      </div>

                      {plTab === 'cash' ? (() => {
                        const activeDateKey = activePlDateKey;
                        const allDateKeys = plAllDateKeys;
                        const cashBatchesForDate = (customerBatches || []).filter(
                          (b) => b?.dateKey === activeDateKey && b?.customerId && cashCustIdSet.has(b.customerId)
                        );
                        const uRate = Number(cashUpperRate) || 90;
                        const myRate = rateMult;
                        const commPct = Number(cashCommPct) || 0;
                        const hissaPct = Number(cashHissaPct) || 0;

                        const resByCat = {};
                        plHistory.forEach((h) => {
                          if (h?.dateKey === activeDateKey && h?.category && h?.resultNum) {
                            resByCat[h.category] = Number(h.resultNum);
                          }
                        });
                        if (activeDateKey === todayKey) {
                          Object.entries(gameResults || {}).forEach(([c, rn]) => {
                            if (rn) resByCat[c] = Number(rn);
                          });
                        }

                        const gameRows = CATEGORIES.map((cat) => {
                          const gBatches = cashBatchesForDate.filter((b) => b.category === cat);
                          const sent = Math.round(gBatches.reduce((s, b) => s + (Number(b.total) || 0), 0));
                          const resNum = resByCat[cat] || 0;
                          let hit = 0;
                          if (resNum > 0) {
                            gBatches.forEach((b) => {
                              (b.items || []).forEach((it) => {
                                if (Number(it.number) === resNum) hit += Number(it.amount) || 0;
                              });
                            });
                          }
                          hit = Math.round(hit * 100) / 100;
                          const upperRet = Math.round(hit * uRate);
                          const custPay = Math.round(hit * myRate);
                          const comm = Math.round((sent * commPct) / 100);
                          const partnerPool = sent - upperRet - comm;
                          const hissa = resNum > 0 ? Math.round((partnerPool * hissaPct) / 100) : 0;
                          const myNet = comm + hissa + (upperRet - custPay);
                          const partnerSettle = (sent - custPay) - myNet; // >0 give to upper, <0 take from upper
                          return { cat, sent, resNum, hit, upperRet, custPay, comm, hissa, myNet, partnerSettle, count: gBatches.length };
                        });

                        const totSent = gameRows.reduce((s, r) => s + r.sent, 0);
                        const totHit = gameRows.reduce((s, r) => s + r.hit, 0);
                        const totUpperRet = gameRows.reduce((s, r) => s + r.upperRet, 0);
                        const totCustPay = gameRows.reduce((s, r) => s + r.custPay, 0);
                        const totComm = gameRows.reduce((s, r) => s + r.comm, 0);
                        const totHissa = gameRows.reduce((s, r) => s + r.hissa, 0);
                        const totMyNet = gameRows.reduce((s, r) => s + r.myNet, 0);
                        const totPartnerSettle = gameRows.reduce((s, r) => s + r.partnerSettle, 0);

                        const copyCashHisab = async () => {
                          const lines = [
                            `*💵 Cash Punter Hisab (${activeDateKey})*`,
                            `कुल आगे भेजा: ₹${totSent.toLocaleString('en-IN')}`,
                            `कमीशन (${commPct}%): +₹${totComm.toLocaleString('en-IN')}`,
                            `हिस्सा (${hissaPct}%): ${totHissa >= 0 ? '+' : '-'}₹${Math.abs(totHissa).toLocaleString('en-IN')}`,
                            `आगे से वापसी (${uRate}x): ₹${totUpperRet.toLocaleString('en-IN')} | कस्टमर को (${myRate}x): ₹${totCustPay.toLocaleString('en-IN')}`,
                            totPartnerSettle >= 0
                              ? `👉 आगे वाले को देना है: ₹${totPartnerSettle.toLocaleString('en-IN')}`
                              : `👉 आगे वाले से लेना है: ₹${Math.abs(totPartnerSettle).toLocaleString('en-IN')}`,
                            `✅ आपकी नेट बचत: ${totMyNet >= 0 ? '+' : '-'}₹${Math.abs(totMyNet).toLocaleString('en-IN')}`,
                            '',
                            ...gameRows
                              .filter((r) => r.sent > 0)
                              .map(
                                (r) =>
                                  `${r.cat}: भेजा ₹${r.sent}${r.resNum ? ` • [${String(r.resNum).padStart(2, '0')}] लगा ₹${r.hit} (वापसी ₹${r.upperRet})` : ' • Pending'}`
                              ),
                          ];
                          try {
                            await copyTextReliable(lines.join('\n'));
                            showToast('📋 पूरा Cash Hisab कॉपी हो गया!');
                          } catch {}
                        };

                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', gap: '4px', overflowX: 'auto', paddingBottom: '2px' }}>
                              {allDateKeys.map((dk) => {
                                const act = dk === activeDateKey;
                                return (
                                  <button
                                    key={`ch-d-${dk}`}
                                    type="button"
                                    onClick={() => setDailyReportDateKey(dk)}
                                    style={{
                                      flexShrink: 0,
                                      background: act ? '#d97706' : t.inputBg,
                                      border: `1px solid ${act ? '#f59e0b' : t.cardBorder}`,
                                      color: act ? '#ffffff' : t.textPrimary,
                                      borderRadius: '8px',
                                      padding: '4px 9px',
                                      fontSize: '10.5px',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {dk === todayKey ? `Today (${dk.slice(5)})` : dk === yesterdayKey ? `Yesterday (${dk.slice(5)})` : dk}
                                  </button>
                                );
                              })}
                            </div>

                            <div
                              style={{
                                background: 'rgba(245, 158, 11, 0.12)',
                                border: '1.5px solid rgba(245, 158, 11, 0.45)',
                                borderRadius: '12px',
                                padding: '10px 12px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '6px',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '12px', fontWeight: 900, color: '#fbbf24' }}>
                                  💵 कुल Cash हिसाब ({activeDateKey})
                                </span>
                                <button
                                  type="button"
                                  onClick={copyCashHisab}
                                  style={{
                                    background: '#f59e0b',
                                    border: 'none',
                                    color: '#451a03',
                                    borderRadius: '7px',
                                    padding: '4px 9px',
                                    fontSize: '10px',
                                    fontWeight: 900,
                                    cursor: 'pointer',
                                  }}
                                >
                                  📋 Copy Hisab
                                </button>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
                                <div>
                                  <div style={{ fontSize: '9px', color: t.textSecondary }}>आगे रेट</div>
                                  <input
                                    type="number"
                                    value={cashUpperRate}
                                    onChange={(e) => {
                                      setCashUpperRate(e.target.value);
                                      localStorage.setItem('sunny_cash_upper_rate_v1', e.target.value);
                                    }}
                                    style={{ width: '100%', background: t.cardBg, border: `1px solid ${t.cardBorder}`, borderRadius: '6px', padding: '3px 6px', fontSize: '11px', fontWeight: 800, color: t.textPrimary }}
                                  />
                                </div>
                                <div>
                                  <div style={{ fontSize: '9px', color: t.textSecondary }}>कमीशन (%)</div>
                                  <input
                                    type="number"
                                    value={cashCommPct}
                                    onChange={(e) => {
                                      setCashCommPct(e.target.value);
                                      localStorage.setItem('sunny_cash_comm_pct_v1', e.target.value);
                                    }}
                                    style={{ width: '100%', background: t.cardBg, border: `1px solid ${t.cardBorder}`, borderRadius: '6px', padding: '3px 6px', fontSize: '11px', fontWeight: 800, color: t.textPrimary }}
                                  />
                                </div>
                                <div>
                                  <div style={{ fontSize: '9px', color: t.textSecondary }}>हिस्सा (%)</div>
                                  <input
                                    type="number"
                                    value={cashHissaPct}
                                    onChange={(e) => {
                                      setCashHissaPct(e.target.value);
                                      localStorage.setItem('sunny_cash_hissa_pct_v1', e.target.value);
                                    }}
                                    style={{ width: '100%', background: t.cardBg, border: `1px solid ${t.cardBorder}`, borderRadius: '6px', padding: '3px 6px', fontSize: '11px', fontWeight: 800, color: t.textPrimary }}
                                  />
                                </div>
                              </div>
                              <div style={{ fontSize: '11px', color: t.textPrimary, lineHeight: 1.5 }}>
                                • <strong>कुल आगे भेजा काम:</strong> ₹{totSent.toLocaleString('en-IN')}
                                <br />• <strong>कुल जोड़ी खुली:</strong> ₹{totHit.toLocaleString('en-IN')} → आगे से ({uRate}x): <strong>₹{totUpperRet.toLocaleString('en-IN')}</strong> | कस्टमर को ({myRate}x): <strong>₹{totCustPay.toLocaleString('en-IN')}</strong>
                                <br />• <strong>कमीशन ({commPct}%):</strong> <strong style={{ color: '#34d399' }}>+₹{totComm.toLocaleString('en-IN')}</strong> • <strong>हिस्सा ({hissaPct}%):</strong> <strong style={{ color: totHissa >= 0 ? '#34d399' : '#fb7185' }}>{totHissa >= 0 ? `+₹${totHissa.toLocaleString('en-IN')}` : `-₹${Math.abs(totHissa).toLocaleString('en-IN')}`}</strong>
                              </div>
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  borderTop: `1px dashed ${t.cardBorder}`,
                                  paddingTop: '6px',
                                  fontSize: '12px',
                                  fontWeight: 900,
                                }}
                              >
                                <span style={{ color: totPartnerSettle >= 0 ? '#fbbf24' : '#38bdf8' }}>
                                  {totPartnerSettle === 0
                                    ? '✅ आगे वाले से बराबर (₹0)'
                                    : totPartnerSettle > 0
                                      ? `👉 आगे वाले को देना है: ₹${totPartnerSettle.toLocaleString('en-IN')}`
                                      : `👉 आगे वाले से लेना है: ₹${Math.abs(totPartnerSettle).toLocaleString('en-IN')}`}
                                </span>
                                <span style={{ color: totMyNet >= 0 ? '#34d399' : '#fb7185' }}>
                                  नेट: {totMyNet >= 0 ? `+₹${totMyNet.toLocaleString('en-IN')}` : `-₹${Math.abs(totMyNet).toLocaleString('en-IN')}`}
                                </span>
                              </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                              {gameRows.map((gr) => (
                                <div
                                  key={`cg-${gr.cat}`}
                                  style={{
                                    background: t.inputBg,
                                    border: `1px solid ${gr.sent > 0 ? 'rgba(245, 158, 11, 0.4)' : t.cardBorder}`,
                                    borderRadius: '9px',
                                    padding: '7px 10px',
                                    fontSize: '11px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                  }}
                                >
                                  <div>
                                    <div style={{ fontWeight: 800, color: gr.sent > 0 ? '#fbbf24' : t.textMuted }}>
                                      {gr.cat} {gr.resNum ? `[${String(gr.resNum).padStart(2, '0')}]` : ''} • भेजा: ₹{gr.sent.toLocaleString('en-IN')}
                                    </div>
                                    {gr.sent > 0 && (
                                      <div style={{ fontSize: '9.5px', color: t.textSecondary }}>
                                        लगी: ₹{gr.hit} (आगे ₹{gr.upperRet}) • कमीशन: +₹{gr.comm} • हिस्सा: {gr.hissa >= 0 ? `+₹${gr.hissa}` : `-₹${Math.abs(gr.hissa)}`}
                                      </div>
                                    )}
                                  </div>
                                  <div style={{ textAlign: 'right', fontWeight: 900, fontSize: '10.5px', color: gr.sent === 0 ? t.textMuted : gr.partnerSettle >= 0 ? '#fbbf24' : '#38bdf8' }}>
                                    {gr.sent === 0
                                      ? '-'
                                      : gr.partnerSettle >= 0
                                        ? `देना ₹${gr.partnerSettle.toLocaleString('en-IN')}`
                                        : `लेना ₹${Math.abs(gr.partnerSettle).toLocaleString('en-IN')}`}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })() : plTab === 'today' ? (
                        <>
                          {/* Date-by-Date Selector + Quick Links */}
                          <div
                            style={{
                              background: t.inputBg,
                              border: `1px solid ${t.cardBorder}`,
                              borderRadius: '12px',
                              padding: '9px 10px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '7px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                              <span style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
                                📅 Select Date ({todayLabel})
                              </span>
                              <input
                                type="date"
                                value={activePlDateKey}
                                onChange={(e) => {
                                  if (e.target.value) setDailyReportDateKey(e.target.value);
                                }}
                                style={{
                                  background: t.cardBg,
                                  border: `1px solid ${t.cardBorder}`,
                                  borderRadius: '7px',
                                  padding: '3px 7px',
                                  fontSize: '10.5px',
                                  fontWeight: 700,
                                  color: t.textPrimary,
                                  outline: 'none',
                                }}
                              />
                            </div>
                            <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '2px' }}>
                              {plAllDateKeys.map((dk) => {
                                const active = activePlDateKey === dk;
                                const lbl = dk === todayKey ? 'Today' : dk === yesterdayKey ? 'Yesterday' : dk.slice(5);
                                return (
                                  <button
                                    key={`pl-dk-${dk}`}
                                    type="button"
                                    onClick={() => setDailyReportDateKey(dk)}
                                    style={{
                                      flexShrink: 0,
                                      background: active ? '#0284c7' : t.cardBg,
                                      border: `1px solid ${active ? '#0284c7' : t.cardBorder}`,
                                      color: active ? '#ffffff' : t.textPrimary,
                                      borderRadius: '7px',
                                      padding: '4px 9px',
                                      fontSize: '10.5px',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {lbl}
                                  </button>
                                );
                              })}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: t.textSecondary }}>
                              <span>Rate: ₹{rateVal}/10 ({rateMult}x)</span>
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button
                                  type="button"
                                  onClick={() => setToolsView('result_declare')}
                                  style={{ background: 'rgba(13,148,136,0.16)', border: '1px solid rgba(13,148,136,0.45)', color: '#2dd4bf', borderRadius: '6px', padding: '2px 7px', fontSize: '10px', fontWeight: 800, cursor: 'pointer' }}
                                >
                                  🎯 Result Declare
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setToolsView('rate_setting')}
                                  style={{ background: 'rgba(217,119,6,0.16)', border: '1px solid rgba(217,119,6,0.45)', color: '#fbbf24', borderRadius: '6px', padding: '2px 7px', fontSize: '10px', fontWeight: 800, cursor: 'pointer' }}
                                >
                                  💰 Rate
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Today's Summary + Save All Button */}
                          <div
                            style={{
                              background: t.inputBg,
                              border: `1px solid ${t.cardBorder}`,
                              borderRadius: '12px',
                              padding: '10px 12px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '10px',
                              }}
                            >
                              <div>
                                <div style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 700 }}>
                                  Today&apos;s Declared ({declaredRows.length}/{CATEGORIES.length} Games)
                                </div>
                                <div style={{ fontSize: '11px', color: t.textSecondary, marginTop: '2px' }}>
                                  Sale: ₹{totalDeclaredSale.toLocaleString('en-IN')} • Hit: ₹
                                  {totalDeclaredPayout.toLocaleString('en-IN')}
                                </div>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <div
                                  style={{
                                    fontSize: '15px',
                                    fontWeight: 800,
                                    color:
                                      declaredRows.length === 0
                                        ? t.textSecondary
                                        : grandNet >= 0
                                          ? '#34d399'
                                          : '#fb7185',
                                  }}
                                >
                                  {declaredRows.length === 0
                                    ? '—'
                                    : `${grandNet >= 0 ? '+₹' : '-₹'}${Math.abs(grandNet).toLocaleString('en-IN')}`}
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              {declaredRows.length > 0 && unsavedDeclaredRows.length > 0 && (
                                <button
                                  onClick={() => saveRowsToHistory(unsavedDeclaredRows)}
                                  style={{
                                    flex: 1.4,
                                    background: '#10b981',
                                    border: 'none',
                                    color: '#052e16',
                                    borderRadius: '9px',
                                    padding: '8px 10px',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                >
                                  💾 Save ({unsavedDeclaredRows.length} Games)
                                </button>
                              )}
                              {declaredRows.length > 0 && (
                                <button
                                  onClick={copyTodayHisaab}
                                  style={{
                                    flex: 1,
                                    background: plCopied ? 'rgba(16, 185, 129, 0.2)' : 'rgba(56, 189, 248, 0.16)',
                                    border: '1px solid rgba(56, 189, 248, 0.4)',
                                    color: plCopied ? '#34d399' : '#38bdf8',
                                    borderRadius: '9px',
                                    padding: '8px 10px',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                >
                                  {plCopied ? '✓ Copied!' : '📋 Copy Summary'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setToolsView('pl_history')}
                                style={{
                                  flex: 1,
                                  background: 'rgba(244, 63, 94, 0.14)',
                                  border: '1px solid rgba(244, 63, 94, 0.45)',
                                  color: '#fb7185',
                                  borderRadius: '9px',
                                  padding: '8px 10px',
                                  fontSize: '11.5px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                🔍 Loss X-Ray / Hisab
                              </button>
                            </div>
                          </div>

                          {/* Game-wise Result & Detailed Hisaab Breakdown */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {gameRows.map((row) => {
                              const isProfit = row.net >= 0;
                              return (
                                <div
                                  key={row.cat}
                                  style={{
                                    background: t.inputBg,
                                    border: row.hasResult
                                      ? isProfit
                                        ? '1px solid rgba(16, 185, 129, 0.4)'
                                        : '1px solid rgba(244, 63, 94, 0.4)'
                                      : `1px solid ${t.cardBorder}`,
                                    borderRadius: '11px',
                                    padding: '10px 11px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '7px',
                                  }}
                                >
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      gap: '8px',
                                    }}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      <span
                                        style={{
                                          background: 'rgba(56, 189, 248, 0.16)',
                                          color: '#38bdf8',
                                          border: '1px solid rgba(56, 189, 248, 0.35)',
                                          borderRadius: '7px',
                                          padding: '3px 8px',
                                          fontSize: '12px',
                                          fontWeight: 800,
                                          minWidth: '34px',
                                          textAlign: 'center',
                                        }}
                                      >
                                        {row.cat}
                                      </span>
                                      <div style={{ fontSize: '12px', fontWeight: 700, color: t.textPrimary }}>
                                        Total Game: ₹{row.sale.toLocaleString('en-IN')}
                                      </div>
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                      {row.hasResult ? (
                                        <span
                                          style={{
                                            background: 'rgba(16, 185, 129, 0.16)',
                                            border: '1px solid rgba(16, 185, 129, 0.45)',
                                            color: '#34d399',
                                            borderRadius: '7px',
                                            padding: '4px 9px',
                                            fontSize: '12px',
                                            fontWeight: 800,
                                          }}
                                        >
                                          Result: [{row.resNum}]
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setToolsView('result_declare')}
                                          style={{
                                            background: 'rgba(56, 189, 248, 0.14)',
                                            border: '1px solid rgba(56, 189, 248, 0.4)',
                                            color: '#38bdf8',
                                            borderRadius: '7px',
                                            padding: '4px 8px',
                                            fontSize: '10.5px',
                                            fontWeight: 700,
                                            cursor: 'pointer',
                                          }}
                                        >
                                          + Set Result
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  {row.hasResult && (
                                    <div
                                      style={{
                                        background: 'rgba(15, 23, 42, 0.45)',
                                        borderRadius: '8px',
                                        padding: '7px 9px',
                                        fontSize: '11px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '3px',
                                      }}
                                    >
                                      <div style={{ display: 'flex', justifyContent: 'space-between', color: t.textSecondary }}>
                                        <span>Jodi [{row.resNum}] Hit: ₹{row.betOnRes.toLocaleString('en-IN')} × {row.usedRateMult}</span>
                                        <span style={{ color: '#fbbf24', fontWeight: 700 }}>
                                          ₹{row.payout.toLocaleString('en-IN')}
                                        </span>
                                      </div>
                                      <div
                                        style={{
                                          display: 'flex',
                                          justifyContent: 'space-between',
                                          borderTop: `1px dashed ${t.cardBorder}`,
                                          paddingTop: '4px',
                                          marginTop: '2px',
                                          fontWeight: 800,
                                        }}
                                      >
                                        <span style={{ color: t.textPrimary }}>
                                          Net (₹{row.sale.toLocaleString('en-IN')} − ₹{row.payout.toLocaleString('en-IN')}):
                                        </span>
                                        <span style={{ color: isProfit ? '#34d399' : '#fb7185' }}>
                                          {isProfit ? '+₹' : '-₹'}
                                          {Math.abs(row.net).toLocaleString('en-IN')} ({isProfit ? 'PROFIT' : 'LOSS'})
                                        </span>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </>
                      ) : (
                        /* Final Hisaab & Game-wise History */
                        <>
                          {/* Game Filter Pills */}
                          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                            {['ALL', ...CATEGORIES].map((cat) => {
                              const active = plGameFilter === cat;
                              return (
                                <button
                                  key={cat}
                                  onClick={() => setPlGameFilter(cat)}
                                  style={{
                                    background: active ? '#38bdf8' : t.inputBg,
                                    border: active ? '1px solid #38bdf8' : `1px solid ${t.cardBorder}`,
                                    color: active ? '#082f49' : t.textPrimary,
                                    borderRadius: '8px',
                                    padding: '5px 10px',
                                    fontSize: '11px',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                >
                                  {cat === 'ALL' ? 'Final Hisaab (All)' : cat}
                                </button>
                              );
                            })}
                          </div>

                          {/* Filtered Summary Card */}
                          <div
                            style={{
                              background: t.inputBg,
                              border:
                                filteredHistory.length === 0
                                  ? `1px solid ${t.cardBorder}`
                                  : histNet >= 0
                                    ? '1px solid rgba(16, 185, 129, 0.5)'
                                    : '1px solid rgba(244, 63, 94, 0.5)',
                              borderRadius: '12px',
                              padding: '10px 12px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '6px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8' }}>
                                {plGameFilter === 'ALL' ? 'Total Final Summary' : `${plGameFilter} Final Summary`} ({filteredHistory.length})
                              </span>
                              {filteredHistory.length > 0 && (
                                <button
                                  onClick={copyFinalHisaab}
                                  style={{
                                    background: plCopied ? 'rgba(16, 185, 129, 0.2)' : 'rgba(56, 189, 248, 0.16)',
                                    border: '1px solid rgba(56, 189, 248, 0.35)',
                                    color: plCopied ? '#34d399' : '#38bdf8',
                                    borderRadius: '7px',
                                    padding: '4px 9px',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  {plCopied ? '✓ Copied' : '📋 Copy Hisaab'}
                                </button>
                              )}
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: t.textSecondary }}>
                              <span>Total Game:</span>
                              <span style={{ color: t.textPrimary, fontWeight: 700 }}>
                                ₹{histSale.toLocaleString('en-IN')}
                              </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: t.textSecondary }}>
                              <span>Total Jodi Lagi:</span>
                              <span style={{ color: '#fbbf24', fontWeight: 700 }}>
                                ₹{histPayout.toLocaleString('en-IN')}
                              </span>
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                borderTop: `1px dashed ${t.cardBorder}`,
                                paddingTop: '6px',
                                fontSize: '13px',
                                fontWeight: 900,
                              }}
                            >
                              <span style={{ color: t.textPrimary }}>Final Net:</span>
                              <span style={{ color: histNet >= 0 ? '#34d399' : '#fb7185' }}>
                                {histNet >= 0 ? '+₹' : '-₹'}
                                {Math.abs(histNet).toLocaleString('en-IN')} ({histNet >= 0 ? 'PROFIT' : 'LOSS'})
                              </span>
                            </div>
                          </div>

                          {/* History Records */}
                          {filteredHistory.length === 0 ? (
                            <div
                              style={{
                                background: t.inputBg,
                                border: `1px solid ${t.cardBorder}`,
                                borderRadius: '12px',
                                padding: '22px 14px',
                                textAlign: 'center',
                                fontSize: '12px',
                                color: t.textSecondary,
                              }}
                            >
                              No saved summary yet. Enter results in Today P&amp;L and tap Save.
                            </div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                              {filteredHistory.map((h) => {
                                const isP = h.net >= 0;
                                const isOpen = expandedPlId === h.id;
                                const hBatches = customerBatches.filter(
                                  (b) => b.dateKey === h.dateKey && b.category === h.category
                                );
                                const resKey = String(h.resultNum || '').padStart(2, '0');
                                const hMult = Number(h.rateMult) || ((Number(jodiRatePer10) || 950) / 10);

                                // Build jantri numbers list from saved jantriMap or hBatches
                                const jMap = new Map();
                                if (h.jantriMap && typeof h.jantriMap === 'object') {
                                  Object.entries(h.jantriMap).forEach(([k, v]) => {
                                    if (Number(v) > 0) jMap.set(String(k).padStart(2, '0'), Number(v));
                                  });
                                } else {
                                  hBatches.forEach((b) => {
                                    (b.items || []).forEach((it) => {
                                      const amt = Number(it?.amount) || 0;
                                      if (it?.number && amt > 0) {
                                        const nk = String(it.number).padStart(2, '0');
                                        jMap.set(nk, (jMap.get(nk) || 0) + amt);
                                      }
                                    });
                                  });
                                }
                                const jList = [...jMap.entries()]
                                  .map(([number, amount]) => ({ number, amount }))
                                  .sort((a, b) => Number(a.number) - Number(b.number));

                                // Aggregate customer hits/totals for this game + Fav/Group/Private hit totals
                                let favHitTotal = 0;
                                let groupHitTotal = 0;
                                let privateHitTotal = 0;
                                const custBreakdown = new Map();
                                hBatches.forEach((b) => {
                                  const cid = b.customerId || b.customerName || 'Group';
                                  if (!custBreakdown.has(cid)) {
                                    custBreakdown.set(cid, {
                                      name: b.customerName || 'Group',
                                      sale: 0,
                                      hitAmt: 0,
                                      favHitAmt: 0,
                                      winAmt: 0,
                                    });
                                  }
                                  const rec = custBreakdown.get(cid);
                                  rec.sale += Number(b.total) || 0;
                                  const custObj = customers.find((c) => c.id === b.customerId);
                                  const cMult = custObj?.ratePer10 ? Number(custObj.ratePer10) / 10 : hMult;
                                  const favSet = new Set((b.favNumbers || []).map((x) => Number(x)));
                                  const isGroupBatch = !b.customerId || b.customerId === '__GROUP__' || b.isGroup;
                                  let hit = 0;
                                  let fHit = 0;
                                  (b.items || []).forEach((it) => {
                                    if (String(it.number).padStart(2, '0') === resKey) {
                                      const a = Number(it.amount) || 0;
                                      hit += a;
                                      if (favSet.has(Number(it.number))) fHit += a;
                                    }
                                  });
                                  rec.hitAmt += hit;
                                  rec.favHitAmt += fHit;
                                  rec.winAmt += Math.round(hit * cMult);
                                  favHitTotal += fHit;
                                  if (isGroupBatch) groupHitTotal += hit;
                                  else privateHitTotal += hit;
                                });
                                const custRows = [...custBreakdown.values()].sort((a, b) => b.winAmt - a.winAmt || b.sale - a.sale);

                                // Filter-aware Jantri Box (All / Fav / Group / Private / Loss / 40+ / New / Profit)
                                const filteredBoxMap = new Map();
                                if (plBoxFilter === 'all' && jList.length > 0 && hBatches.length === 0) {
                                  jList.forEach((ji) => filteredBoxMap.set(ji.number, ji.amount));
                                } else if (plBoxFilter === 'all' && jList.length > 0) {
                                  jList.forEach((ji) => filteredBoxMap.set(ji.number, ji.amount));
                                } else {
                                  hBatches.forEach((b) => {
                                    const custObj = customers.find((c) => c.id === b.customerId);
                                    const isGroupBatch = !b.customerId || b.customerId === '__GROUP__' || b.isGroup;
                                    const jCnt = b.uniqueJodiCount || new Set((b.items || []).map((x) => Number(x.number))).size;
                                    const meta = b.customerId ? custFilterMetaMap.get(b.customerId) : null;
                                    if (plBoxFilter === 'group' && !isGroupBatch) return;
                                    if (plBoxFilter === 'private' && isGroupBatch) return;
                                    if (plBoxFilter === 'bulk40' && !(b.isBulk40 || jCnt > 40)) return;
                                    if (plBoxFilter === 'loss' && !(meta?.isLoss || custObj?.forcePass || custObj?.manualTier === 'loss')) return;
                                    if (plBoxFilter === 'profit' && !(meta?.isProfit || custObj?.forceSafe || custObj?.manualTier === 'profit')) return;
                                    if (plBoxFilter === 'new' && meta?.tier !== 'new') return;
                                    const favSet = new Set((b.favNumbers || []).map((x) => Number(x)));
                                    (b.items || []).forEach((it) => {
                                      const amt = Number(it.amount) || 0;
                                      if (amt <= 0) return;
                                      if (plBoxFilter === 'fav' && !favSet.has(Number(it.number))) return;
                                      const nk = String(it.number).padStart(2, '0');
                                      filteredBoxMap.set(nk, (filteredBoxMap.get(nk) || 0) + amt);
                                    });
                                  });
                                }
                                const filteredJList = [...filteredBoxMap.entries()]
                                  .map(([number, amount]) => ({ number, amount: Math.round(amount * 100) / 100 }))
                                  .sort((a, b) => Number(a.number) - Number(b.number));
                                const filteredBoxTotal = Math.round(filteredJList.reduce((s, x) => s + x.amount, 0) * 100) / 100;
                                const filteredResHit = filteredBoxMap.get(resKey) || 0;

                                const handleUpdateHistoryResult = () => {
                                  const clean = String(editPlResultVal || '').replace(/\D/g, '').slice(0, 2);
                                  if (clean.length !== 2) {
                                    showToast('2 digit result number dalein (e.g. 05, 36)');
                                    return;
                                  }
                                  const newResNum = normalizeJodiNumber(clean);
                                  const newResKey = String(newResNum).padStart(2, '0');
                                  let newBet = 0;
                                  let newPayout = 0;
                                  const bSale = hBatches.reduce((s, b) => s + (Number(b.total) || 0), 0);
                                  if (h.jantriMap && Object.keys(h.jantriMap).length > 0 && bSale < Number(h.totalSale || 0)) {
                                    newBet = Number(h.jantriMap[newResKey] || 0);
                                    newPayout = Math.round(newBet * hMult);
                                  } else {
                                    hBatches.forEach((b) => {
                                      const custObj = customers.find((c) => c.id === b.customerId);
                                      const cMult = custObj?.ratePer10 ? Number(custObj.ratePer10) / 10 : hMult;
                                      const hit = (b.items || []).reduce(
                                        (s, it) => (it.number === newResNum ? s + (Number(it.amount) || 0) : s),
                                        0
                                      );
                                      newBet += hit;
                                      newPayout += Math.round(hit * cMult);
                                    });
                                  }
                                  setPlHistory((prev) =>
                                    prev.map((item) =>
                                      item.id === h.id
                                        ? {
                                            ...item,
                                            resultNum: newResNum,
                                            betOnResult: newBet,
                                            payout: newPayout,
                                            net: Number(item.totalSale || 0) - newPayout,
                                            savedAt: Date.now(),
                                          }
                                        : item
                                    )
                                  );
                                  if (h.dateKey === getTodayDateKey()) {
                                    setGameResults((prev) => ({ ...(prev || {}), [h.category]: newResNum }));
                                  }
                                  showToast(`✅ ${h.category} Result updated to [${newResKey}]!`);
                                };

                                return (
                                  <div
                                    key={h.id}
                                    style={{
                                      background: t.inputBg,
                                      border: isP
                                        ? '1px solid rgba(16, 185, 129, 0.35)'
                                        : '1px solid rgba(244, 63, 94, 0.35)',
                                      borderRadius: '11px',
                                      padding: '9px 11px',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '4px',
                                    }}
                                  >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                                        <span
                                          style={{
                                            background: 'rgba(56, 189, 248, 0.16)',
                                            color: '#38bdf8',
                                            borderRadius: '6px',
                                            padding: '2px 7px',
                                            fontSize: '11px',
                                            fontWeight: 800,
                                          }}
                                        >
                                          {h.category}
                                        </span>
                                        <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 600 }}>
                                          {h.dateLabel}
                                        </span>
                                      </div>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (isOpen) {
                                              setExpandedPlId(null);
                                            } else {
                                              setExpandedPlId(h.id);
                                              setEditPlResultVal(resKey);
                                            }
                                          }}
                                          style={{
                                            background: isOpen ? '#38bdf8' : 'rgba(56, 189, 248, 0.16)',
                                            border: '1px solid rgba(56, 189, 248, 0.45)',
                                            color: isOpen ? '#0f172a' : '#38bdf8',
                                            borderRadius: '6px',
                                            padding: '2px 8px',
                                            fontSize: '10px',
                                            fontWeight: 800,
                                            cursor: 'pointer',
                                          }}
                                        >
                                          {isOpen ? '▲ बंद करें' : '📋 देखें / Edit'}
                                        </button>
                                        <button
                                          onClick={() =>
                                            setPlHistory((prev) => prev.filter((item) => item.id !== h.id))
                                          }
                                          title="Delete entry"
                                          style={{
                                            background: 'transparent',
                                            border: 'none',
                                            color: '#fb7185',
                                            fontSize: '14px',
                                            fontWeight: 700,
                                            cursor: 'pointer',
                                            padding: '0 4px',
                                          }}
                                        >
                                          ×
                                        </button>
                                      </div>
                                    </div>
                                    <div style={{ fontSize: '11px', color: t.textPrimary, fontWeight: 600 }}>
                                      Total Game: ₹{Number(h.totalSale).toLocaleString('en-IN')}
                                    </div>
                                    <div style={{ fontSize: '11px', color: t.textSecondary }}>
                                      Jodi [{h.resultNum}] Hit: ₹{Number(h.betOnResult).toLocaleString('en-IN')} × {h.rateMult} = ₹
                                      {Number(h.payout).toLocaleString('en-IN')}
                                    </div>
                                    <div
                                      style={{
                                        fontSize: '12px',
                                        fontWeight: 800,
                                        color: isP ? '#34d399' : '#fb7185',
                                      }}
                                    >
                                      Net: {isP ? '+₹' : '-₹'}
                                      {Math.abs(h.net).toLocaleString('en-IN')} ({isP ? 'PROFIT' : 'LOSS'})
                                    </div>

                                    {isOpen && (
                                      <div
                                        style={{
                                          marginTop: '6px',
                                          paddingTop: '8px',
                                          borderTop: `1px dashed ${t.cardBorder}`,
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: '8px',
                                        }}
                                      >
                                        {/* Inline Result Edit */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'space-between' }}>
                                          <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#fbbf24' }}>
                                            ✏️ रिजल्ट बदलें:
                                          </span>
                                          <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                                            <input
                                              type="text"
                                              inputMode="numeric"
                                              maxLength={2}
                                              value={editPlResultVal}
                                              onChange={(e) => setEditPlResultVal(e.target.value.replace(/\D/g, '').slice(0, 2))}
                                              style={{
                                                width: '50px',
                                                background: t.cardBg,
                                                border: `1px solid ${t.cardBorder}`,
                                                borderRadius: '6px',
                                                padding: '3px 6px',
                                                fontSize: '12px',
                                                fontWeight: 900,
                                                color: t.textPrimary,
                                                textAlign: 'center',
                                                outline: 'none',
                                              }}
                                            />
                                            <button
                                              type="button"
                                              onClick={handleUpdateHistoryResult}
                                              style={{
                                                background: '#10b981',
                                                border: 'none',
                                                color: '#052e16',
                                                borderRadius: '6px',
                                                padding: '4px 10px',
                                                fontSize: '10.5px',
                                                fontWeight: 900,
                                                cursor: 'pointer',
                                              }}
                                            >
                                              Update
                                            </button>
                                          </div>
                                        </div>

                                        {/* Loss X-Ray: Exact Source of Loss/Profit */}
                                        {hBatches.length > 0 && (() => {
                                          const xray = {
                                            bulk40: { label: '📦 40+ जोड़ी वाले', sale: 0, win: 0, culprit: '', culpritWin: 0, culpritJodis: 0 },
                                            group: { label: '👥 Group वाले', sale: 0, win: 0, culprit: '', culpritWin: 0, culpritJodis: 0 },
                                            profit: { label: '✅ Profit कस्टमर', sale: 0, win: 0, culprit: '', culpritWin: 0, culpritJodis: 0 },
                                            loss: { label: '🛡️ Loss कस्टमर', sale: 0, win: 0, culprit: '', culpritWin: 0, culpritJodis: 0 },
                                            newOther: { label: '🆕 New / अन्य', sale: 0, win: 0, culprit: '', culpritWin: 0, culpritJodis: 0 },
                                          };
                                          hBatches.forEach((b) => {
                                            const custObj = customers.find((c) => c.id === b.customerId);
                                            const cMult = custObj?.ratePer10 ? Number(custObj.ratePer10) / 10 : hMult;
                                            const jCnt = b.uniqueJodiCount || new Set((b.items || []).map((x) => Number(x.number))).size;
                                            const hit = (b.items || []).reduce(
                                              (s, it) => (String(it.number).padStart(2, '0') === resKey ? s + (Number(it.amount) || 0) : s),
                                              0
                                            );
                                            const win = Math.round(hit * cMult);
                                            const sale = Number(b.total) || 0;
                                            let key = 'newOther';
                                            if (b.isBulk40 || jCnt > 40) key = 'bulk40';
                                            else if (b.customerId === '__GROUP__' || b.isGroup) key = 'group';
                                            else if (custObj?.manualTier === 'profit' || custObj?.forceSafe) key = 'profit';
                                            else if (custObj?.manualTier === 'loss' || custObj?.forcePass) key = 'loss';
                                            const bk = xray[key];
                                            bk.sale += sale;
                                            bk.win += win;
                                            if (win > bk.culpritWin || (!bk.culprit && sale > 0)) {
                                              bk.culprit = b.customerName || 'Group';
                                              bk.culpritWin = win;
                                              bk.culpritJodis = jCnt;
                                            }
                                          });
                                          const rows = Object.values(xray)
                                            .filter((r) => r.sale > 0)
                                            .map((r) => ({ ...r, net: r.sale - r.win }))
                                            .sort((a, b) => a.net - b.net);
                                          if (rows.length === 0) return null;
                                          const worst = rows[0];
                                          return (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                              <div style={{ fontSize: '10.5px', fontWeight: 900, color: '#38bdf8' }}>
                                                🔍 Loss X-Ray (लॉस की असली वजह):
                                              </div>
                                              {worst.net < 0 && (
                                                <div
                                                  style={{
                                                    fontSize: '10.5px',
                                                    fontWeight: 900,
                                                    color: '#fb7185',
                                                    background: 'rgba(244, 63, 94, 0.14)',
                                                    border: '1px solid rgba(244, 63, 94, 0.45)',
                                                    borderRadius: '7px',
                                                    padding: '5px 8px',
                                                  }}
                                                >
                                                  सबसे बड़ा लॉस: {worst.label} ({`-₹${Math.abs(worst.net).toLocaleString('en-IN')}`})
                                                  {worst.culprit ? ` • जैसे ${worst.culprit} (${worst.culpritJodis} नंबर)` : ''}
                                                </div>
                                              )}
                                              {rows.map((xr, xi) => (
                                                <div
                                                  key={`xr-${xi}`}
                                                  style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    background: t.cardBg,
                                                    border: `1px solid ${t.cardBorder}`,
                                                    borderRadius: '6px',
                                                    padding: '4px 8px',
                                                    fontSize: '10px',
                                                  }}
                                                >
                                                  <div>
                                                    <span style={{ fontWeight: 800, color: t.textPrimary }}>{xr.label}</span>
                                                    <span style={{ color: t.textSecondary }}> • काम ₹{xr.sale.toLocaleString('en-IN')} • लगा ₹{xr.win.toLocaleString('en-IN')}</span>
                                                  </div>
                                                  <span style={{ fontWeight: 900, color: xr.net >= 0 ? '#34d399' : '#fb7185' }}>
                                                    {xr.net >= 0 ? '+' : '-'}₹{Math.abs(xr.net).toLocaleString('en-IN')}
                                                  </span>
                                                </div>
                                              ))}
                                            </div>
                                          );
                                        })()}

                                        {/* Customer-wise Breakdown */}
                                        {custRows.length > 0 && (
                                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                            <div style={{ fontSize: '10.5px', fontWeight: 800, color: t.textSecondary }}>
                                              👥 कस्टमर हिसाब ({custRows.length}):
                                            </div>
                                            {custRows.map((cr, idx) => (
                                              <div
                                                key={`hcr-${idx}`}
                                                style={{
                                                  display: 'flex',
                                                  justifyContent: 'space-between',
                                                  alignItems: 'center',
                                                  background: cr.winAmt > 0 ? 'rgba(245, 158, 11, 0.14)' : t.cardBg,
                                                  border: `1px solid ${cr.winAmt > 0 ? 'rgba(245, 158, 11, 0.5)' : t.cardBorder}`,
                                                  borderRadius: '7px',
                                                  padding: '5px 8px',
                                                  fontSize: '10.5px',
                                                }}
                                              >
                                                <div>
                                                  <span style={{ fontWeight: 800, color: t.textPrimary }}>{cr.name}</span>{cr.favHitAmt > 0 && (<span style={{ marginLeft: '5px', background: 'rgba(192, 132, 252, 0.2)', color: '#d8b4fe', borderRadius: '4px', padding: '1px 5px', fontSize: '9px', fontWeight: 900 }}>⭐ Fav ₹{cr.favHitAmt}</span>)}
                                                  <span style={{ color: t.textSecondary }}> • काम: ₹{cr.sale.toLocaleString('en-IN')}</span>
                                                </div>
                                                <div style={{ fontWeight: 900, color: cr.winAmt > 0 ? '#fbbf24' : t.textMuted }}>
                                                  {cr.winAmt > 0 ? `🎯 लगा ₹${cr.hitAmt} → ₹${cr.winAmt.toLocaleString('en-IN')}` : 'नहीं लगा'}
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        )}

                                        {/* Full Jantri Grid with All / Fav / Group / Private Filters */}
                                        {(jList.length > 0 || hBatches.length > 0) && (
                                          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                            <div
                                              style={{
                                                background: 'rgba(245, 158, 11, 0.12)',
                                                border: '1px solid rgba(245, 158, 11, 0.35)',
                                                borderRadius: '7px',
                                                padding: '5px 8px',
                                                fontSize: '10.5px',
                                                fontWeight: 800,
                                                color: '#fbbf24',
                                                lineHeight: 1.4,
                                              }}
                                            >
                                              🎯 [{resKey}] खुला: All ₹{Math.round(h.betOnResult || 0).toLocaleString('en-IN')} • ⭐ Fav ₹{Math.round(favHitTotal).toLocaleString('en-IN')} • 👥 Group ₹{Math.round(groupHitTotal).toLocaleString('en-IN')} • 👤 Private ₹{Math.round(privateHitTotal).toLocaleString('en-IN')}
                                            </div>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                              {[
                                                { id: 'all', label: 'All' },
                                                { id: 'fav', label: '⭐ Fav' },
                                                { id: 'group', label: 'Group' },
                                                { id: 'private', label: 'Private' },
                                                { id: 'loss', label: 'Loss' },
                                                { id: 'bulk40', label: '📦 40+' },
                                                { id: 'new', label: 'New' },
                                                { id: 'profit', label: 'Profit' },
                                              ].map((fp) => {
                                                const act = plBoxFilter === fp.id;
                                                return (
                                                  <button
                                                    key={`plf-${fp.id}`}
                                                    type="button"
                                                    onClick={() => setPlBoxFilter(fp.id)}
                                                    style={{
                                                      background: act ? '#8b5cf6' : t.cardBg,
                                                      border: `1px solid ${act ? '#8b5cf6' : t.cardBorder}`,
                                                      color: act ? '#ffffff' : t.textSecondary,
                                                      borderRadius: '6px',
                                                      padding: '3px 7px',
                                                      fontSize: '10px',
                                                      fontWeight: 800,
                                                      cursor: 'pointer',
                                                    }}
                                                  >
                                                    {fp.label}
                                                  </button>
                                                );
                                              })}
                                            </div>
                                            <div style={{ fontSize: '10.5px', fontWeight: 800, color: t.textSecondary }}>
                                              📒 बॉक्स ({filteredJList.length} जोड़ियाँ • टोटल ₹{filteredBoxTotal.toLocaleString('en-IN')} • [{resKey}] लगा ₹{filteredResHit.toLocaleString('en-IN')}):
                                            </div>
                                            {filteredJList.length === 0 ? (
                                              <div style={{ fontSize: '10.5px', color: t.textMuted, padding: '6px 0' }}>
                                                इस फ़िल्टर में कोई नंबर नहीं मिला
                                              </div>
                                            ) : (
                                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                                                {filteredJList.map((ji) => {
                                                  const isHit = ji.number === resKey;
                                                  return (
                                                    <div
                                                      key={`hj-${ji.number}`}
                                                      style={{
                                                        background: isHit ? 'rgba(245, 158, 11, 0.25)' : t.cardBg,
                                                        border: `1.5px solid ${isHit ? '#f59e0b' : t.cardBorder}`,
                                                        borderRadius: '6px',
                                                        padding: '4px',
                                                        textAlign: 'center',
                                                      }}
                                                    >
                                                      <div style={{ fontSize: '11.5px', fontWeight: 900, color: isHit ? '#fbbf24' : t.textPrimary }}>{ji.number}</div>
                                                      <div style={{ fontSize: '9.5px', fontWeight: 700, color: t.textSecondary }}>₹{ji.amount}</div>
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </>
                      )}
                    </>
                  );
                })()
              ) : toolsView === 'failed_patterns' ? (
                <>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        onClick={() => setToolsView('menu')}
                        title="Back to Menu"
                        style={{
                          background: t.inputBg,
                          border: `1px solid ${t.cardBorder}`,
                          color: t.textPrimary,
                          borderRadius: '8px',
                          padding: '5px 7px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <ArrowLeft size={15} />
                      </button>
                      <div>
                        <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#fb7185' }}>
                          ⚠️ Failed Patterns History ({failedPatterns.length})
                        </h2>
                        <p style={{ fontSize: '11px', color: t.textSecondary }}>
                          Copy and send these so we can fix them quickly
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => pullFailedBackup(true)}
                        title="Sync Failed Patterns from all 4 phones"
                        style={{
                          background: 'rgba(2, 132, 199, 0.16)',
                          border: '1px solid #38bdf8',
                          color: '#38bdf8',
                          borderRadius: '8px',
                          padding: '4px 8px',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        🔄 Sync 4 Phones
                      </button>
                      {failedPatterns.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setFailedPatterns([]);
                            showToast('Failed Patterns History cleared');
                          }}
                          style={{
                            background: 'rgba(225, 29, 72, 0.14)',
                            border: '1px solid #f43f5e',
                            color: '#fb7185',
                            borderRadius: '8px',
                            padding: '4px 8px',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Clear
                        </button>
                      )}
                      <button
                        onClick={() => setToolsView(null)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: t.textSecondary,
                          cursor: 'pointer',
                        }}
                      >
                        <X size={20} />
                      </button>
                    </div>
                  </div>

                  <div
                    className="grid-scroll"
                    style={{
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      maxHeight: '360px',
                    }}
                  >
                    {(() => {
                      const evaluated = failedPatterns.map((fp) => {
                        const parsed = analyzeWhatsAppText(fp.rawLine || '');
                        const tot = Math.round(parsed.results.reduce((s, x) => s + x.amount, 0) * 100) / 100;
                        const decl = extractDeclaredTotal(fp.rawLine || '');
                        const isFixed =
                          parsed.results.length > 0 &&
                          parsed.failed.length === 0 &&
                          (decl === null || Math.abs(tot - decl) < 0.01);
                        return { fp, isFixed, parsedCount: parsed.results.length, parsedTotal: tot };
                      });
                      const fixedCount = evaluated.filter((x) => x.isFixed).length;
                      const pendingCount = evaluated.length - fixedCount;
                      const visible = evaluated.filter((x) =>
                        failedFilterTab === 'fixed' ? x.isFixed : failedFilterTab === 'pending' ? !x.isFixed : true
                      );
                      return (
                        <>
                          {evaluated.length > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <div style={{ display: 'flex', gap: '4px' }}>
                                {[
                                  { id: 'all', label: `All (${evaluated.length})`, col: '#38bdf8' },
                                  { id: 'pending', label: `⚠️ Wrong/Fail (${pendingCount})`, col: '#fb7185' },
                                  { id: 'fixed', label: `✅ Fixed (${fixedCount})`, col: '#10b981' },
                                ].map((tb) => {
                                  const act = failedFilterTab === tb.id;
                                  return (
                                    <button
                                      key={tb.id}
                                      type="button"
                                      onClick={() => setFailedFilterTab(tb.id)}
                                      style={{
                                        background: act ? tb.col : t.inputBg,
                                        border: `1px solid ${act ? tb.col : t.cardBorder}`,
                                        color: act ? '#ffffff' : t.textSecondary,
                                        borderRadius: '7px',
                                        padding: '4px 8px',
                                        fontSize: '10.5px',
                                        fontWeight: 800,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      {tb.label}
                                    </button>
                                  );
                                })}
                              </div>
                              {fixedCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const fixedIds = new Set(evaluated.filter((x) => x.isFixed).map((x) => x.fp.id));
                                    setFailedPatterns((prev) => prev.filter((p) => !fixedIds.has(p.id)));
                                    showToast(`✅ ${fixedCount} Fixed पैटर्न लिस्ट से हटा दिए गए`);
                                  }}
                                  style={{
                                    background: 'rgba(16, 185, 129, 0.14)',
                                    border: '1px solid #10b981',
                                    color: '#34d399',
                                    borderRadius: '7px',
                                    padding: '4px 8px',
                                    fontSize: '10px',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                >
                                  🧹 Clear Fixed
                                </button>
                              )}
                            </div>
                          )}
                          {visible.length === 0 ? (
                            <p
                              style={{
                                fontSize: '13px',
                                color: t.textMuted,
                                textAlign: 'center',
                                padding: '24px 0',
                              }}
                            >
                              {evaluated.length === 0 ? 'No Failed Patterns yet ✓' : 'इस टैब में कोई पैटर्न नहीं है'}
                            </p>
                          ) : (
                            visible.map(({ fp, isFixed, parsedCount, parsedTotal }) => (
                              <div
                                key={fp.id}
                                style={{
                                  background: isFixed ? 'rgba(16, 185, 129, 0.08)' : t.inputBg,
                                  border: `1px solid ${isFixed ? 'rgba(16, 185, 129, 0.5)' : 'rgba(244, 63, 94, 0.4)'}`,
                                  borderRadius: '10px',
                                  padding: '8px 10px',
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    fontSize: '10px',
                                    color: t.textMuted,
                                    marginBottom: '4px',
                                    gap: '6px',
                                  }}
                                >
                                  <span>
                                    {fp.category} • {fp.time}
                                  </span>
                                  {isFixed ? (
                                    <span
                                      style={{
                                        background: 'rgba(16, 185, 129, 0.2)',
                                        color: '#34d399',
                                        borderRadius: '5px',
                                        padding: '2px 6px',
                                        fontWeight: 900,
                                      }}
                                    >
                                      ✅ FIXED ({parsedCount} nos • ₹{parsedTotal.toLocaleString('en-IN')})
                                    </span>
                                  ) : (
                                    <span style={{ color: '#fb7185', fontWeight: 700 }}>{fp.reason}</span>
                                  )}
                                </div>
                                <div
                            style={{
                              fontSize: '12px',
                              fontWeight: 700,
                              color: t.textPrimary,
                              fontFamily: 'monospace',
                              wordBreak: 'break-word',
                            }}
                          >
                            {fp.rawLine}
                          </div>
                        </div>
                      ))
                    )}
                        </>
                      );
                    })()}
                  </div>

                  {failedPatterns.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyFailedPatterns}
                      style={{
                        width: '100%',
                        background: copiedKey === 'FAILED_ALL' ? '#059669' : '#e11d48',
                        border: 'none',
                        color: '#ffffff',
                        borderRadius: '12px',
                        padding: '12px',
                        fontSize: '13px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      {copiedKey === 'FAILED_ALL' ? <Check size={16} /> : <Copy size={16} />}
                      {copiedKey === 'FAILED_ALL'
                        ? 'Failed History copied ✓'
                        : `Copy All Failed History (${failedPatterns.length})`}
                    </button>
                  )}
                </>
              ) : (
                <>
                  {/* Full Category Entry History View (with Time + Remove button) */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        onClick={() => setToolsView('menu')}
                        title="Back to Menu"
                        style={{
                          background: t.inputBg,
                          border: `1px solid ${t.cardBorder}`,
                          color: t.textPrimary,
                          borderRadius: '8px',
                          padding: '5px 7px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <ArrowLeft size={15} />
                      </button>
                      <div>
                        <h2 style={{ fontSize: '16px', fontWeight: 800, color: t.textPrimary }}>
                          {effectiveHistoryCat === 'ALL' ? 'All Games' : effectiveHistoryCat} — History ({filteredHistoryTransactions.length})
                        </h2>
                        <p style={{ fontSize: '11px', color: t.textSecondary }}>
                          ✓ In Box: {filteredHistoryTransactions.filter((x) => x.inBox !== false).length} • ⏳ Pending: {filteredHistoryTransactions.filter((x) => x.inBox === false).length}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {filteredHistoryTransactions.some((x) => x.inBox === false) && (
                        <button
                          type="button"
                          onClick={() => {
                            const pendingTxs = filteredHistoryTransactions.filter((x) => x.inBox === false);
                            const rmIds = [];
                            pendingTxs.forEach((ptx) => {
                              if (ptx.copySlipId) rmIds.push(ptx.copySlipId);
                              if (ptx.batchId) rmIds.push(ptx.batchId);
                            });
                            copiedSlips.forEach((s) => {
                              if (s && !s.batchId && (effectiveHistoryCat === 'ALL' || s.category === effectiveHistoryCat)) {
                                rmIds.push(s.id);
                              }
                            });
                            const uniq = [...new Set(rmIds.filter(Boolean))];
                            uniq.forEach((id) => deletedIdsRef.current.add(id));
                            persistSyncMeta();
                            setCopiedSlips((prev) =>
                              prev.filter((s) => s && !uniq.includes(s.id) && (s.batchId || (effectiveHistoryCat !== 'ALL' && s.category !== effectiveHistoryCat)))
                            );
                            setCustomerBatches((prev) => prev.filter((b) => !b?.batchId || !uniq.includes(b.batchId)));
                            pushDeltaSync([], {}, [], [], [], uniq);
                            setTimeout(() => pushSyncSnapshot(entriesRef.current), 150);
                            showToast(`Cleared ${pendingTxs.length} Pending entries across all phones`);
                          }}
                          style={{
                            background: 'rgba(225, 29, 72, 0.16)',
                            border: '1px solid #f43f5e',
                            color: '#fb7185',
                            borderRadius: '8px',
                            padding: '4px 8px',
                            fontSize: '10.5px',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          Clear Pending
                        </button>
                      )}
                      <button
                        onClick={() => setToolsView(null)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: t.textSecondary,
                          cursor: 'pointer',
                        }}
                      >
                        <X size={20} />
                      </button>
                    </div>
                  </div>

                  {/* Game Category Filter Pills in History */}
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', paddingBottom: '4px' }}>
                    {['ALL', ...CATEGORIES].map((catOpt) => {
                      const active = effectiveHistoryCat === catOpt;
                      return (
                        <button
                          key={`hist-cat-${catOpt}`}
                          type="button"
                          onClick={() => setHistoryCategoryFilter(catOpt)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            background: active ? t.accent : t.inputBg,
                            color: active ? '#ffffff' : t.textSecondary,
                            border: `1px solid ${active ? t.accent : t.cardBorder}`,
                          }}
                        >
                          {catOpt === 'ALL' ? 'All' : catOpt}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className="grid-scroll"
                    style={{
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      flex: 1,
                      minHeight: '240px',
                    }}
                  >
                    {filteredHistoryTransactions.length === 0 ? (
                      <p
                        style={{
                          fontSize: '13px',
                          color: t.textMuted,
                          textAlign: 'center',
                          padding: '24px 0',
                        }}
                      >
                        No entries in {effectiveHistoryCat === 'ALL' ? 'any game' : effectiveHistoryCat} yet.
                      </p>
                    ) : (
                      filteredHistoryTransactions.map((tx, idx) => {
                        const isOpen = expandedBatchId === tx.batchId;
                        const srcMsg = batchSources[tx.batchId] || tx.rawText || '';
                        const isPendingBox = tx.inBox === false;
                        const previewText = tx.items
                          .slice(0, 5)
                          .map((x) => `${String(x.number).padStart(2, '0')}=₹${x.amount}`)
                          .join(', ') + (tx.items.length > 5 ? ` +${tx.items.length - 5} more` : '');
                        return (
                          <div
                            key={tx.batchId}
                            style={{
                              background: isPendingBox ? 'rgba(245, 158, 11, 0.10)' : t.inputBg,
                              border: `1px solid ${
                                isPendingBox
                                  ? 'rgba(245, 158, 11, 0.55)'
                                  : isOpen
                                    ? t.accent
                                    : t.cardBorder
                              }`,
                              borderRadius: '12px',
                              padding: '10px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '8px',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              <div
                                onClick={() => setExpandedBatchId(isOpen ? null : tx.batchId)}
                                style={{ flex: 1, cursor: 'pointer', minWidth: 0 }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                                  <span
                                    style={{
                                      fontSize: '10px',
                                      fontWeight: 800,
                                      padding: '1px 6px',
                                      borderRadius: '6px',
                                      background: t.accentSoft,
                                      color: t.accentText,
                                    }}
                                  >
                                    {tx.category}
                                  </span>
                                  <span
                                    style={{
                                      fontSize: '9.5px',
                                      fontWeight: 800,
                                      padding: '1px 6px',
                                      borderRadius: '6px',
                                      background: isPendingBox ? 'rgba(245, 158, 11, 0.22)' : 'rgba(16, 185, 129, 0.18)',
                                      color: isPendingBox ? '#fbbf24' : '#34d399',
                                    }}
                                  >
                                    {isPendingBox ? '⏳ Pending' : '✓ In Box'}
                                  </span>
                                  <span
                                    style={{
                                      fontSize: '9.5px',
                                      fontWeight: 800,
                                      padding: '1px 6px',
                                      borderRadius: '6px',
                                      background:
                                        tx.customerName && tx.customerName !== 'Group'
                                          ? 'rgba(139, 92, 246, 0.2)'
                                          : 'rgba(14, 165, 233, 0.18)',
                                      color:
                                        tx.customerName && tx.customerName !== 'Group'
                                          ? '#a78bfa'
                                          : '#38bdf8',
                                    }}
                                  >
                                    {tx.customerName && tx.customerName !== 'Group'
                                      ? `👤 ${tx.customerName}`
                                      : '👥 Group'}
                                  </span>
                                  <span style={{ fontSize: '12px', fontWeight: 800, color: t.textPrimary }}>
                                    #{filteredHistoryTransactions.length - idx} • {tx.items.length}J
                                  </span>
                                  <span style={{ fontSize: '12px', fontWeight: 800, color: t.accentText }}>
                                    ₹{tx.totalAmount.toLocaleString('en-IN')}
                                  </span>
                                  <span style={{ fontSize: '10px', color: t.textMuted }}>
                                    • {tx.time}
                                  </span>
                                </div>
                                <div style={{ fontSize: '11px', color: t.textSecondary, marginTop: '3px' }}>
                                  {previewText} {isOpen ? '▲' : '▼'}
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                                {isPendingBox && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      let cId = tx.customerId || null;
                                      let cName = tx.customerName && tx.customerName !== 'Group' ? tx.customerName : '';
                                      let cPhone = tx.customerPhone || '';
                                      if (!cId && !cName && srcMsg) {
                                        const det = extractCustomerFromText(srcMsg, customers);
                                        cId = det.matchedCustomer?.id || null;
                                        cName = det.matchedCustomer?.name || det.detectedName || '';
                                        cPhone = det.matchedCustomer?.phone || det.detectedPhone || '';
                                      }
                                      commitParsedEntries(
                                        tx.items,
                                        '',
                                        srcMsg,
                                        [tx.category],
                                        {
                                          customerId: cId,
                                          customerName: cName,
                                          customerPhone: cPhone,
                                        }
                                      );
                                      showToast(
                                        `Added to ${tx.category} Box${cName ? ` (${cName})` : ' (Group)'}`
                                      );
                                    }}
                                    style={{
                                      background: '#f59e0b',
                                      border: 'none',
                                      color: '#111827',
                                      borderRadius: '8px',
                                      padding: '6px 9px',
                                      fontSize: '10.5px',
                                      fontWeight: 800,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    + Add to Box
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setHistoryWhatsAppPopup({
                                      batchId: tx.batchId,
                                      category: tx.category,
                                      time: tx.time,
                                      count: tx.items.length,
                                      totalAmount: tx.totalAmount,
                                      rawText: srcMsg,
                                    })
                                  }
                                  title="View exact WhatsApp message"
                                  style={{
                                    background: 'rgba(16, 185, 129, 0.16)',
                                    border: '1px solid #10b981',
                                    color: '#34d399',
                                    borderRadius: '8px',
                                    padding: '6px 8px',
                                    fontSize: '10px',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  WhatsApp
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteHistoryTx(tx)}
                                  title="Delete entire pattern"
                                  style={{
                                    background: 'rgba(225, 29, 72, 0.14)',
                                    border: '1px solid #f43f5e',
                                    color: '#fb7185',
                                    borderRadius: '8px',
                                    padding: '6px 8px',
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  <Trash2 size={12} />
                                  Del
                                </button>
                              </div>
                            </div>

                            {isOpen && (
                              <div
                                style={{
                                  borderTop: `1px dashed ${t.cardBorder}`,
                                  paddingTop: '8px',
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: '5px',
                                }}
                              >
                                {tx.items.map((ent) => (
                                  <span
                                    key={ent.id}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '5px',
                                      background: t.cardBg,
                                      border: `1px solid ${t.cardBorder}`,
                                      borderRadius: '7px',
                                      padding: '3px 7px',
                                      fontSize: '11px',
                                      fontWeight: 700,
                                      color: t.textPrimary,
                                    }}
                                  >
                                    <span>
                                      {String(ent.number).padStart(2, '0')} ={' '}
                                      <span style={{ color: t.accentText }}>₹{ent.amount}</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteEntry(ent.id)}
                                      title="Delete this jodi"
                                      style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: '#fb7185',
                                        cursor: 'pointer',
                                        padding: 0,
                                        fontSize: '12px',
                                        lineHeight: 1,
                                      }}
                                    >
                                      ×
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Box Detail / History Modal */}
        {selectedBox !== null && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(2, 6, 23, 0.65)',
              display: 'flex',
              alignItems: 'flex-end',
              zIndex: 40,
            }}
            onClick={() => setSelectedBox(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                background: t.headerBg,
                borderTopLeftRadius: '20px',
                borderTopRightRadius: '20px',
                borderTop: `1px solid ${t.cardBorder}`,
                padding: '16px',
                maxHeight: '88%',
                minHeight: '58%',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <History size={18} color="#0284c7" />
                  <h2 style={{ fontSize: '16px', fontWeight: 700, color: t.textPrimary }}>
                    {activeCategory} — Numbers {String(selectedBox).padStart(2, '0')}
                  </h2>
                  <span
                    style={{
                      background: t.accentSoft,
                      color: t.accentText,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontSize: '12px',
                      fontWeight: 700,
                    }}
                  >
                    Total: ₹{boxTotals[selectedBox]}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedBox(null)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: t.textSecondary,
                    cursor: 'pointer',
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              <form
                onSubmit={handleAddToSelectedBox}
                style={{ display: 'flex', gap: '8px' }}
              >
                <input
                  type="number"
                  min="1"
                  value={quickBoxAmount}
                  onChange={(e) => setQuickBoxAmount(e.target.value)}
                  placeholder="Enter amount (e.g. 50)"
                  style={{
                    flex: 1,
                    background: t.inputBg,
                    border: `1px solid ${t.cardBorder}`,
                    borderRadius: '10px',
                    padding: '10px',
                    color: t.textPrimary,
                    fontSize: '14px',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    background: t.accent,
                    border: 'none',
                    color: '#ffffff',
                    fontWeight: 700,
                    borderRadius: '10px',
                    padding: '0 16px',
                    cursor: 'pointer',
                  }}
                >
                  + Add
                </button>
              </form>

              {selectedBoxEntries.length > 0 && (
                <div
                  style={{
                    background: 'rgba(56, 189, 248, 0.12)',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    borderRadius: '10px',
                    padding: '8px 11px',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: t.textPrimary,
                    lineHeight: '1.45',
                  }}
                >
                  <div style={{ fontSize: '11px', color: '#38bdf8', marginBottom: '2px' }}>
                    📊 Total Summary ({selectedBoxEntries.length} entries):
                  </div>
                  <div>
                    {selectedBoxEntries.map((x) => `₹${x.amount}`).join(' + ')} ={' '}
                    <strong style={{ color: '#34d399' }}>₹{boxTotals[selectedBox]}</strong>
                  </div>
                </div>
              )}

              <div
                className="grid-scroll"
                style={{
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  flex: '1 1 0',
                  minHeight: '0px',
                }}
              >
                {selectedBoxEntries.length === 0 ? (
                  <p
                    style={{
                      fontSize: '13px',
                      color: t.textMuted,
                      textAlign: 'center',
                      padding: '16px 0',
                    }}
                  >
                    No entries for this number yet.
                  </p>
                ) : (
                  selectedBoxEntries.map((item) => {
                    const srcMsg = (item.batchId && batchSources[item.batchId]) || item.rawText || '';
                    const isExpanded = expandedEntryId === item.id;
                    const msgLines = srcMsg ? srcMsg.split(/\r?\n/).filter((l) => l.trim()) : [];
                    const previewSnippet =
                      msgLines.length > 2 || srcMsg.length > 110
                        ? `${msgLines.slice(0, 2).join('\n').slice(0, 110)}...`
                        : srcMsg;
                    return (
                      <div
                        key={item.id}
                        style={{
                          flexShrink: 0,
                          background: t.inputBg,
                          borderRadius: '10px',
                          border: `1px solid ${isExpanded ? t.accent : t.cardBorder}`,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          onClick={() => srcMsg && setExpandedEntryId(isExpanded ? null : item.id)}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '8px 12px',
                            cursor: srcMsg ? 'pointer' : 'default',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: 800, color: t.textPrimary, fontSize: '13px' }}>
                              ₹{item.amount}
                            </span>
                            <span style={{ fontSize: '11px', color: t.textMuted }}>
                              {new Date(item.createdAt).toLocaleTimeString('hi-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {srcMsg && (msgLines.length > 2 || srcMsg.length > 110) && (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  color: t.accentText,
                                }}
                              >
                                {isExpanded ? '▲ Less' : '▼ Full Slip'}
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {srcMsg && (
                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  try {
                                    await copyTextReliable(srcMsg);
                                    showToast('Slip copied — search in WhatsApp ✓');
                                  } catch {
                                    showToast('Copy failed');
                                  }
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  border: `1px solid ${t.accent}`,
                                  background: t.accentSoft,
                                  color: t.accentText,
                                  fontSize: '10px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                <Copy size={11} /> Copy
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteEntry(item.id);
                              }}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#ef4444',
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                        {srcMsg ? (
                          <div
                            onClick={() => setExpandedEntryId(isExpanded ? null : item.id)}
                            style={{
                              borderTop: `1px dashed ${t.cardBorder}`,
                              padding: '8px 12px',
                              background: themeMode === 'dark' ? 'rgba(15, 23, 42, 0.5)' : '#f8fafc',
                              fontSize: '12px',
                              fontFamily: 'monospace',
                              color: t.textPrimary,
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word',
                              lineHeight: '1.45',
                              cursor: 'pointer',
                              maxHeight: isExpanded ? '180px' : 'none',
                              overflowY: isExpanded ? 'auto' : 'visible',
                            }}
                          >
                            {isExpanded ? srcMsg : previewSnippet}
                          </div>
                        ) : (
                          <div
                            style={{
                              borderTop: `1px dashed ${t.cardBorder}`,
                              padding: '6px 12px',
                              background: themeMode === 'dark' ? 'rgba(15, 23, 42, 0.35)' : '#f8fafc',
                              fontSize: '11px',
                              color: t.textMuted,
                            }}
                          >
                            📝 Manual Entry / Old Data (WhatsApp slip not available)
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* History Exact WhatsApp Message Popup Modal */}
        {historyWhatsAppPopup && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(2, 6, 23, 0.92)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '14px',
              zIndex: 70,
            }}
            onClick={() => setHistoryWhatsAppPopup(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                background: t.cardBg,
                border: '2px solid #10b981',
                borderRadius: '18px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#34d399' }}>
                    💬 Exact WhatsApp Message
                  </h3>
                  <div style={{ fontSize: '11px', color: t.textSecondary, marginTop: '2px' }}>
                    {historyWhatsAppPopup.category} • {historyWhatsAppPopup.count} Jodis • ₹
                    {historyWhatsAppPopup.totalAmount.toLocaleString('en-IN')} • {historyWhatsAppPopup.time}
                  </div>
                </div>
                <button
                  onClick={() => setHistoryWhatsAppPopup(null)}
                  style={{ background: 'transparent', border: 'none', color: t.textSecondary, cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>
              <div
                className="grid-scroll"
                style={{
                  background: t.inputBg,
                  border: `1px solid ${t.cardBorder}`,
                  borderRadius: '12px',
                  padding: '12px',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  color: t.textPrimary,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  maxHeight: '260px',
                  overflowY: 'auto',
                }}
              >
                {historyWhatsAppPopup.rawText ||
                  'Manual entry / Old data (WhatsApp message not saved)'}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setHistoryWhatsAppPopup(null)}
                  style={{
                    flex: 1,
                    background: t.inputBg,
                    border: `1px solid ${t.cardBorder}`,
                    color: t.textPrimary,
                    borderRadius: '10px',
                    padding: '11px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
                {historyWhatsAppPopup.rawText && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await copyTextReliable(historyWhatsAppPopup.rawText);
                        showToast('WhatsApp Message Copied — paste in Search ✓');
                      } catch {
                        showToast('Copy failed');
                      }
                    }}
                    style={{
                      flex: 1.6,
                      background: '#10b981',
                      border: 'none',
                      color: '#000000',
                      borderRadius: '10px',
                      padding: '11px',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                    }}
                  >
                    <Copy size={14} /> Copy WhatsApp Msg
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Focused Full-Screen Confirmation Preview Modal before Adding */}
        {pendingConfirm && (() => {
          if (pendingConfirm.isError) {
            return (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(2, 6, 23, 0.94)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '14px',
                  zIndex: 60,
                }}
                onClick={handleCancelPendingAdd}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    width: '100%',
                    background: t.cardBg,
                    border: '2px solid #f43f5e',
                    borderRadius: '20px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#fb7185' }}>
                      ❌ FAILED — Pattern Not Recognized
                    </h2>
                    <button
                      onClick={handleCancelPendingAdd}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: t.textSecondary,
                        cursor: 'pointer',
                      }}
                    >
                      <X size={20} />
                    </button>
                  </div>
                  <p style={{ fontSize: '12px', color: t.textSecondary }}>
                    This slip was saved to Failed Patterns History.{' '}
                    <strong style={{ color: '#fbbf24' }}>
                      Auto-closing in {failCountdown} seconds...
                    </strong>
                  </p>
                  <div
                    style={{
                      background: t.inputBg,
                      border: '1px solid rgba(244, 63, 94, 0.45)',
                      borderRadius: '10px',
                      padding: '10px',
                      fontSize: '12px',
                      fontFamily: 'monospace',
                      color: t.textPrimary,
                      maxHeight: '150px',
                      overflowY: 'auto',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {pendingConfirm.rawText}
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelPendingAdd}
                    style={{
                      width: '100%',
                      background: '#e11d48',
                      border: 'none',
                      color: '#ffffff',
                      borderRadius: '10px',
                      padding: '12px',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    OK (Return to Chat)
                  </button>
                </div>
              </div>
            );
          }

          const msgTotal = pendingConfirm.results.reduce((s, x) => s + x.amount, 0);
          const declaredTotal = extractDeclaredTotal(pendingConfirm.rawText);
          const currentCatTotal = mainCategoryTotals[activeCategory] || 0;
          const nextCatTotal = currentCatTotal + msgTotal;
          const totalMatches = declaredTotal !== null && Math.abs(declaredTotal - msgTotal) < 0.01;

          const pRawCheck = pendingConfirm.rawText || '';
          const pNameCheck = (pendingConfirm.customerName || '').trim();
          const cleanPNameCheck = stripKhataModeCodes(pNameCheck);
          const pCustCheck =
            (pendingConfirm.customerId && customers.find((c) => c.id === pendingConfirm.customerId)) ||
            (pNameCheck || pendingConfirm.customerPhone
              ? findMatchingCustomer(customers, pNameCheck, pendingConfirm.customerPhone)
              : null);
          const hasH2HCheck = KHATA_H2H_REGEX.test(pRawCheck) || KHATA_H2H_REGEX.test(pNameCheck);
          const hasM2HCheck = KHATA_M2H_REGEX.test(pRawCheck) || KHATA_M2H_REGEX.test(pNameCheck);
          const autoCashPunter = hasH2HCheck || (!hasM2HCheck && Boolean(pCustCheck?.isCashPunter));
          const autoGroupWork = !pendingConfirm.customerId && !cleanPNameCheck && !hasH2HCheck && !hasM2HCheck;
          const resolvedMode =
            pendingConfirm.overrideMode ||
            (autoCashPunter ? 'cash' : autoGroupWork ? 'group' : 'morning');
          const isCashPunterPending = resolvedMode === 'cash';
          const cutoffStrCheck = cashCutoffTimes?.[activeCategory] || '';
          const isCashOverPopup =
            isCashPunterPending && isPastCashCutoff(activeCategory, cashCutoffTimes, Date.now(), true);

          if (isCashOverPopup) {
            const nowStr12 = new Date().toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
            });
            const custDispName = pCustCheck?.name || cleanPNameCheck || 'Cash Punter';
            const gameTitle = CATEGORY_NAMES[activeCategory] || activeCategory;
            return (
              <div
                style={{
                  position: 'fixed',
                  inset: 0,
                  background: '#050811',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '16px',
                  gap: '12px',
                  zIndex: 9998,
                }}
                onClick={handleCancelPendingAdd}
              >
                {/* Official Head Office / Central Exchange Server Closed Card (Screenshot-Ready) */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    width: '100%',
                    background: 'linear-gradient(165deg, #0b1120 0%, #1a0b12 58%, #090d16 100%)',
                    border: '2px solid #ef4444',
                    borderRadius: '18px',
                    padding: '15px',
                    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.9), inset 0 0 0 1px rgba(248, 113, 113, 0.25)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(248, 113, 113, 0.28)', paddingBottom: '8px' }}>
                    <span style={{ fontSize: '9.5px', fontWeight: 900, letterSpacing: '1px', color: '#94a3b8' }}>
                      🌐 CENTRAL EXCHANGE GATEWAY
                    </span>
                    <span style={{ fontSize: '9.5px', fontWeight: 900, color: '#fda4af', background: 'rgba(225, 29, 72, 0.25)', border: '1px solid #f43f5e', borderRadius: '999px', padding: '2px 8px' }}>
                      🔴 PORTAL LOCKED
                    </span>
                  </div>

                  <div style={{ textAlign: 'center', padding: '2px 0' }}>
                    <div style={{ fontSize: '15px', fontWeight: 900, color: '#ffffff', letterSpacing: '0.4px' }}>
                      HEAD OFFICE — BOOKING CLOSED
                    </div>
                    <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#fbbf24', marginTop: '3px' }}>
                      🔒 GAME WINDOW EXPIRED • UPSTREAM SERVER LOCKED
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '7px',
                      background: 'rgba(15, 23, 42, 0.78)',
                      border: '1px solid rgba(148, 163, 184, 0.2)',
                      borderRadius: '12px',
                      padding: '10px',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '9px', color: '#94a3b8', fontWeight: 700 }}>GAME / MARKET</div>
                      <div style={{ fontSize: '12.5px', color: '#fbbf24', fontWeight: 900 }}>
                        {gameTitle} ({activeCategory})
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '9px', color: '#94a3b8', fontWeight: 700 }}>SLIP STATUS</div>
                      <div style={{ fontSize: '12px', color: '#fb7185', fontWeight: 900 }}>❌ REJECTED (LATE)</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '9px', color: '#94a3b8', fontWeight: 700 }}>COMPANY CUT-OFF</div>
                      <div style={{ fontSize: '12px', color: '#34d399', fontWeight: 900 }}>
                        {formatTime12h(cutoffStrCheck)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '9px', color: '#94a3b8', fontWeight: 700 }}>SERVER TIME</div>
                      <div style={{ fontSize: '12px', color: '#fda4af', fontWeight: 900 }}>{nowStr12}</div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'rgba(225, 29, 72, 0.14)',
                      border: '1.5px solid rgba(244, 63, 94, 0.5)',
                      borderRadius: '12px',
                      padding: '10px 12px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '11.5px', fontWeight: 900, color: '#fda4af', marginBottom: '4px' }}>
                      {custDispName} • पर्चा राशि: ₹{msgTotal.toLocaleString('en-IN')} ({pendingConfirm.results.length} जोड़ियाँ)
                    </div>
                    <div style={{ fontSize: '11.5px', lineHeight: 1.5, color: '#f8fafc', fontWeight: 700 }}>
                      ⚠️ UPSTREAM SERVER NOTICE: हेड ऑफिस / मेन कंपनी सर्वर द्वारा इस गेम की बुकिंग विंडो निर्धारित समय ({formatTime12h(cutoffStrCheck)}) पर स्वतः बंद कर दी गई है। आगे की पासिंग लाइन लॉक होने के कारण यह पर्चा सिस्टम द्वारा स्वीकार नहीं किया जा सका।
                    </div>
                  </div>

                  <div
                    style={{
                      textAlign: 'center',
                      fontSize: '9.5px',
                      fontWeight: 900,
                      letterSpacing: '1px',
                      color: '#fca5a5',
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px dashed rgba(248, 113, 113, 0.45)',
                      borderRadius: '8px',
                      padding: '6px',
                    }}
                  >
                    ERR_EXCHANGE_WINDOW_CLOSED_503 • AUTO-SYNC LOCKED
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCancelPendingAdd}
                  style={{
                    width: '100%',
                    maxWidth: '400px',
                    background: '#1e293b',
                    border: '1px solid #334155',
                    color: '#e2e8f0',
                    borderRadius: '10px',
                    padding: '11px',
                    fontSize: '12.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ✕ Close
                </button>
              </div>
            );
          }

          const modeColor =
            resolvedMode === 'cash' ? '#f59e0b' : resolvedMode === 'group' ? '#0ea5e9' : '#10b981';

          return (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(2, 6, 23, 0.94)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '10px',
                zIndex: 60,
              }}
              onClick={handleCancelPendingAdd}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: '100%',
                  maxWidth: '440px',
                  background: t.cardBg,
                  border: `2.5px solid ${modeColor}`,
                  borderRadius: '18px',
                  padding: '12px',
                  maxHeight: '86vh',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                  <h2 style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary }}>
                    {pendingConfirm.step === 2
                      ? `✅ ${activeCategory} — Review Generated Jodis`
                      : `✅ ${activeCategory} — Confirm Add`}
                  </h2>
                  <button
                    onClick={handleCancelPendingAdd}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: t.textSecondary,
                      cursor: 'pointer',
                    }}
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* 1-Tap Bucket Switcher: Cash Punter / Morning / Group */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', flexShrink: 0 }}>
                  {[
                    { id: 'cash', label: '💵 Cash Punter', col: '#f59e0b', textCol: '#451a03' },
                    { id: 'morning', label: '🌅 Morning', col: '#10b981', textCol: '#022c22' },
                    { id: 'group', label: '👥 Group', col: '#0ea5e9', textCol: '#082f49' },
                  ].map((opt) => {
                    const active = resolvedMode === opt.id;
                    return (
                      <button
                        key={`mode-sw-${opt.id}`}
                        type="button"
                        onClick={() =>
                          setPendingConfirm((prev) => {
                            if (!prev) return null;
                            if (opt.id === 'group') {
                              return {
                                ...prev,
                                overrideMode: 'group',
                                customerId: null,
                                customerName: '',
                                customerPhone: '',
                                customerAutoDetected: false,
                              };
                            }
                            return { ...prev, overrideMode: opt.id };
                          })
                        }
                        style={{
                          background: active ? opt.col : t.inputBg,
                          border: `1.5px solid ${active ? opt.col : t.cardBorder}`,
                          color: active ? opt.textCol : t.textSecondary,
                          borderRadius: '9px',
                          padding: '7px 4px',
                          fontSize: '11px',
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '2px' }}>
                {/* Live Cash Punter / Morning Khata / Hit & Run / Group Alert Banner */}
                {(() => {
                  const pCust = pCustCheck;
                  const cleanPName = cleanPNameCheck;
                  const isCashPunterCust = resolvedMode === 'cash';
                  const isGroupWork = resolvedMode === 'group';
                  const hrCount = pCust ? hitAndRunMap.get(pCust.id) || 0 : 0;
                  const cutoffStr = cashCutoffTimes?.[activeCategory] || '';
                  let isCashOver = false;
                  if (isCashPunterCust && /^\d{2}:\d{2}$/.test(cutoffStr)) {
                    const nowD = new Date();
                    const nowMin = nowD.getHours() * 60 + nowD.getMinutes();
                    const [cH, cM] = cutoffStr.split(':').map(Number);
                    const cutMin = cH * 60 + cM;
                    if (activeCategory === 'DS' && cutMin < 360 && nowMin >= 720) {
                      isCashOver = false;
                    } else {
                      isCashOver = nowMin > cutMin;
                    }
                  }
                  const bg = isCashPunterCust
                    ? isCashOver
                      ? 'rgba(225, 29, 72, 0.22)'
                      : 'rgba(245, 158, 11, 0.16)'
                    : hrCount >= 2
                      ? 'rgba(244, 63, 94, 0.16)'
                      : isGroupWork
                        ? 'rgba(56, 189, 248, 0.16)'
                        : 'rgba(16, 185, 129, 0.14)';
                  const brd = isCashPunterCust ? (isCashOver ? '#f43f5e' : '#f59e0b') : hrCount >= 2 ? '#f43f5e' : isGroupWork ? '#38bdf8' : '#10b981';
                  const col = isCashPunterCust ? (isCashOver ? '#fda4af' : '#fbbf24') : hrCount >= 2 ? '#fb7185' : isGroupWork ? '#38bdf8' : '#34d399';
                  const msg = isCashPunterCust
                    ? isCashOver
                      ? `🚨 CASH CUT-OFF OVER (${cutoffStr}) — ${pCust?.name || 'Cash Punter'} का काम Cash में नहीं चढ़ेगा!`
                      : `💵 CASH PUNTER${pCust?.name ? ` • ${pCust.name}` : ''} — 100% आगे पास (Cut-off: ${cutoffStr})`
                    : isGroupWork
                      ? '👥 GROUP — यह काम Group / Main जंत्री में जुड़ेगा'
                      : hrCount >= 2
                        ? `🚨 सावधान! ${pCust?.name || 'कस्टमर'} ${hrCount} बार पास होते ही काम रोक चुका है (Hit & Run)`
                        : `🌅 MORNING KHATA • ${pCust?.name || pendingConfirm.customerName}`;
                  return (
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 900,
                        color: col,
                        background: bg,
                        border: `1.5px solid ${brd}`,
                        borderRadius: '9px',
                        padding: '7px 10px',
                      }}
                    >
                      {msg}
                    </div>
                  );
                })()}

                {/* Duplicate WhatsApp Message Alert + Delete Old Parchi */}
                {pendingConfirm.duplicateMatch && (
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      color: '#fde047',
                      background: 'rgba(234, 179, 8, 0.16)',
                      border: '1.5px solid #eab308',
                      borderRadius: '10px',
                      padding: '8px 10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                    }}
                  >
                    <div>
                      ⚠️ This message is already submitted! ({pendingConfirm.duplicateMatch.category} •{' '}
                      {pendingConfirm.duplicateMatch.time} • {pendingConfirm.duplicateMatch.count}J • ₹
                      {pendingConfirm.duplicateMatch.total.toLocaleString('en-IN')})
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const dm = pendingConfirm.duplicateMatch;
                        const nextEntries = entries.filter((e) => e.batchId !== dm.batchId);
                        setEntries(nextEntries);
                        setCustomerBatches((prev) => prev.filter((b) => b.batchId !== dm.batchId));
                        setBatchSources((prev) => {
                          const next = { ...(prev || {}) };
                          delete next[dm.batchId];
                          return next;
                        });
                        if (syncEnabled) {
                          pushSyncSnapshot(nextEntries);
                        }
                        setPendingConfirm(null);
                        showToast(
                          `🗑️ Old slip (${dm.category} • ₹${dm.total.toLocaleString('en-IN')}) deleted from system`
                        );
                      }}
                      style={{
                        width: '100%',
                        background: '#e11d48',
                        border: 'none',
                        color: '#ffffff',
                        borderRadius: '8px',
                        padding: '8px 10px',
                        fontSize: '12px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      🗑️ Delete Old Slip (Remove from System)
                    </button>
                  </div>
                )}

                {/* Customer Khata Auto-Detect / 1-Tap Selector */}
                <div
                  style={{
                    background: t.inputBg,
                    border: `1px solid ${pendingConfirm.customerName ? '#10b981' : t.cardBorder}`,
                    borderRadius: '11px',
                    padding: '8px 10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: pendingConfirm.customerName ? '#34d399' : t.textSecondary }}>
                      👤 Customer Khata:{' '}
                      {pendingConfirm.customerName
                        ? `${pendingConfirm.customerName}${pendingConfirm.customerAutoDetected ? ' (Auto ✓)' : ''}`
                        : 'Not selected (Optional)'}
                    </span>
                    {pendingConfirm.customerName && (
                      <button
                        type="button"
                        onClick={() =>
                          setPendingConfirm((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  customerId: null,
                                  customerName: '',
                                  customerPhone: '',
                                  customerAutoDetected: false,
                                }
                              : null
                          )
                        }
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#fb7185',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', alignItems: 'center', paddingBottom: '2px' }}>
                    <input
                      type="text"
                      value={pendingConfirm.customerName || ''}
                      onChange={(e) =>
                        setPendingConfirm((prev) =>
                          prev
                            ? {
                                ...prev,
                                customerId: null,
                                customerName: e.target.value,
                                customerAutoDetected: false,
                              }
                            : null
                        )
                      }
                      placeholder="Type name or phone..."
                      style={{
                        width: '125px',
                        flexShrink: 0,
                        background: t.cardBg,
                        border: `1.5px solid ${resolvedMode === 'cash' && !pendingConfirm.customerName ? '#f59e0b' : t.cardBorder}`,
                        color: t.textPrimary,
                        borderRadius: '7px',
                        padding: '5px 8px',
                        fontSize: '11px',
                        fontWeight: 700,
                        outline: 'none',
                      }}
                    />
                    {[...customers]
                      .sort((a, b) => (resolvedMode === 'cash' ? (b.isCashPunter ? 1 : 0) - (a.isCashPunter ? 1 : 0) : 0))
                      .slice(0, 8)
                      .map((c) => {
                      const active =
                        pendingConfirm.customerId === c.id ||
                        (pendingConfirm.customerName || '').trim().toLowerCase() ===
                          (c.name || '').trim().toLowerCase();
                      return (
                        <button
                          key={`chip-${c.id}`}
                          type="button"
                          onClick={() =>
                            setPendingConfirm((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    customerId: c.id,
                                    customerName: c.name,
                                    customerPhone: c.phone || '',
                                    customerAutoDetected: false,
                                    overrideMode: prev.overrideMode === 'cash' ? 'cash' : (c.isCashPunter ? 'cash' : 'morning'),
                                  }
                                : null
                            )
                          }
                          style={{
                            flexShrink: 0,
                            background: active ? (c.isCashPunter || resolvedMode === 'cash' ? '#f59e0b' : '#10b981') : t.cardBg,
                            border: `1px solid ${active ? (c.isCashPunter || resolvedMode === 'cash' ? '#f59e0b' : '#10b981') : t.cardBorder}`,
                            color: active ? '#052e16' : t.textPrimary,
                            borderRadius: '999px',
                            padding: '4px 9px',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {c.isCashPunter ? '💵 ' : ''}{c.name}
                        </button>
                      );
                    })}
                  </div>
                  {resolvedMode === 'cash' && (
                    <div style={{ fontSize: '10px', fontWeight: 800, color: '#f59e0b' }}>
                      {pendingConfirm.customerName
                        ? `✅ "${pendingConfirm.customerName}" Cash Punter लिस्ट में जुड़ जाएगा (आगे से ऑटो-सेलेक्ट होगा)`
                        : '💡 ऊपर नाम लिखें या चुनें — Confirm करते ही Cash Punter लिस्ट में सेव हो जाएगा'}
                    </div>
                  )}
                </div>

                {/* Big Total Match & Game Total Card */}
                <div
                  style={{
                    background: '#000000',
                    border: '1.5px solid #f59e0b',
                    borderRadius: '12px',
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 600 }}>
                      Message Total ({pendingConfirm.results.length} numbers):
                    </span>
                    <span style={{ fontSize: '18px', fontWeight: 800, color: '#fbbf24' }}>
                      ₹{msgTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {declaredTotal !== null && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: totalMatches ? '#6ee7b7' : '#fb7185',
                      }}
                    >
                      <span>Customer Total: ₹{declaredTotal.toLocaleString('en-IN')}</span>
                      <span>{totalMatches ? '✓ Total Matched' : '⚠️ Total Mismatch'}</span>
                    </div>
                  )}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '11px',
                      color: '#94a3b8',
                      borderTop: '1px dashed #334155',
                      paddingTop: '4px',
                      marginTop: '2px',
                    }}
                  >
                    <span>{activeCategory} Game Total (After Add):</span>
                    <strong style={{ color: '#38bdf8' }}>
                      ₹{currentCatTotal.toLocaleString('en-IN')} → ₹{nextCatTotal.toLocaleString('en-IN')}
                    </strong>
                  </div>
                </div>

                {pendingConfirm.failed.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPendingConfirm((prev) => (prev ? { ...prev, viewTab: 'failed' } : null))
                    }
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#fb7185',
                      background: 'rgba(225, 29, 72, 0.12)',
                      border: '1px solid rgba(244, 63, 94, 0.4)',
                      borderRadius: '8px',
                      padding: '6px 9px',
                      cursor: 'pointer',
                    }}
                  >
                    ⚠️ {pendingConfirm.failed.length} line(s) not recognized — view / copy
                  </button>
                )}

                {pendingConfirm.step === 2 ? (
                  <div
                    className="grid-scroll"
                    style={{
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      maxHeight: '260px',
                      padding: '2px 0',
                    }}
                  >
                    {(pendingConfirm.specialPreviews || []).map((sp, sIdx) => (
                      <div
                        key={`step2-${sp.kind}-${sIdx}`}
                        style={{
                          background: t.inputBg,
                          border: `1px solid ${t.accent}`,
                          borderRadius: '10px',
                          padding: '8px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '12px', fontWeight: 800, color: t.accentText }}>
                            {sp.kind === 'haruf' ? '🎯 Haruf' : '🔀 Crossing'}: {sp.raw}
                          </span>
                          <span style={{ fontSize: '11px', fontWeight: 700, color: t.textSecondary }}>
                            {sp.count} Jodis • ₹{sp.total.toLocaleString('en-IN')}
                          </span>
                        </div>
                        {sp.kind === 'crossing' && (
                          <div style={{ display: 'flex', gap: '6px', marginTop: '2px' }}>
                            <button
                              type="button"
                              onClick={() => toggleCrossingJodaCut(sIdx, false)}
                              style={{
                                flex: 1,
                                padding: '4px 6px',
                                borderRadius: '7px',
                                fontSize: '10px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                background: !sp.isJodaCut ? t.accent : t.cardBg,
                                color: !sp.isJodaCut ? '#ffffff' : t.textSecondary,
                                border: `1px solid ${!sp.isJodaCut ? t.accent : t.cardBorder}`,
                              }}
                            >
                              With Joda (Doubles Included)
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCrossingJodaCut(sIdx, true)}
                              style={{
                                flex: 1,
                                padding: '4px 6px',
                                borderRadius: '7px',
                                fontSize: '10px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                background: sp.isJodaCut ? t.accent : t.cardBg,
                                color: sp.isJodaCut ? '#ffffff' : t.textSecondary,
                                border: `1px solid ${sp.isJodaCut ? t.accent : t.cardBorder}`,
                              }}
                            >
                              Joda Cut (No Doubles)
                            </button>
                          </div>
                        )}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                          {(sp.items || []).map((item, jIdx) => (
                            <span
                              key={`${item.number}-${jIdx}`}
                              style={{
                                background: t.cardBg,
                                border: `1px solid ${t.cardBorder}`,
                                borderRadius: '7px',
                                padding: '4px 8px',
                                fontSize: '11px',
                                fontWeight: 700,
                                color: t.textPrimary,
                              }}
                            >
                              {String(item.number).padStart(2, '0')} ={' '}
                              <span style={{ color: t.accentText }}>₹{item.amount}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                    {Array.isArray(pendingConfirm.normalResults) &&
                      pendingConfirm.normalResults.length > 0 && (
                        <div
                          style={{
                            background: t.inputBg,
                            border: `1px solid ${t.cardBorder}`,
                            borderRadius: '10px',
                            padding: '8px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '6px',
                          }}
                        >
                          <div style={{ fontSize: '12px', fontWeight: 800, color: t.textPrimary }}>
                            📌 Normal Jodis ({pendingConfirm.normalResults.length})
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                            {pendingConfirm.normalResults.map((item, idx) => (
                              <span
                                key={`n-${item.number}-${idx}`}
                                style={{
                                  background: t.cardBg,
                                  border: `1px solid ${t.cardBorder}`,
                                  borderRadius: '7px',
                                  padding: '4px 8px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  color: t.textPrimary,
                                }}
                              >
                                {String(item.number).padStart(2, '0')} ={' '}
                                <span style={{ color: t.accentText }}>₹{item.amount}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                ) : (
                  <>
                    {Array.isArray(pendingConfirm.specialPreviews) &&
                      pendingConfirm.specialPreviews.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {pendingConfirm.specialPreviews.map((sp, sIdx) => (
                            <div
                              key={`${sp.kind}-${sIdx}`}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                background: t.accentSoft,
                                border: `1px solid ${t.accent}`,
                                borderRadius: '10px',
                                padding: '8px 10px',
                                gap: '8px',
                              }}
                            >
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontSize: '12px', fontWeight: 800, color: t.accentText }}>
                                  {sp.kind === 'haruf' ? '🎯 Haruf' : '🔀 Crossing'}:{' '}
                                  <span style={{ color: t.textPrimary }}>{sp.raw}</span>
                                </div>
                                <div style={{ fontSize: '10px', color: t.textSecondary, marginTop: '2px' }}>
                                  Tap Confirm to view {sp.count} Jodis (₹{sp.perAmt} each)
                                </div>
                                {sp.kind === 'crossing' && (
                                  <div style={{ display: 'flex', gap: '5px', marginTop: '5px' }}>
                                    <button
                                      type="button"
                                      onClick={() => toggleCrossingJodaCut(sIdx, false)}
                                      style={{
                                        padding: '3px 7px',
                                        borderRadius: '6px',
                                        fontSize: '10px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        background: !sp.isJodaCut ? t.accent : t.cardBg,
                                        color: !sp.isJodaCut ? '#ffffff' : t.textSecondary,
                                        border: `1px solid ${!sp.isJodaCut ? t.accent : t.cardBorder}`,
                                      }}
                                    >
                                      With Joda
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => toggleCrossingJodaCut(sIdx, true)}
                                      style={{
                                        padding: '3px 7px',
                                        borderRadius: '6px',
                                        fontSize: '10px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        background: sp.isJodaCut ? t.accent : t.cardBg,
                                        color: sp.isJodaCut ? '#ffffff' : t.textSecondary,
                                        border: `1px solid ${sp.isJodaCut ? t.accent : t.cardBorder}`,
                                      }}
                                    >
                                      Joda Cut (No Doubles)
                                    </button>
                                  </div>
                                )}
                              </div>
                              <span style={{ fontSize: '14px', fontWeight: 800, color: t.textPrimary, whiteSpace: 'nowrap' }}>
                                ₹{sp.total.toLocaleString('en-IN')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                    <div
                      style={{
                        display: 'flex',
                        gap: '6px',
                        background: t.inputBg,
                        padding: '4px',
                        borderRadius: '10px',
                        border: `1px solid ${t.cardBorder}`,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setPendingConfirm((prev) => (prev ? { ...prev, viewTab: 'numbers' } : null))
                        }
                        style={{
                          flex: 1,
                          padding: '6px 8px',
                          borderRadius: '7px',
                          border: 'none',
                          fontSize: '11px',
                          fontWeight: 800,
                          cursor: 'pointer',
                          background: (pendingConfirm.viewTab || 'numbers') === 'numbers' ? t.accent : 'transparent',
                          color: (pendingConfirm.viewTab || 'numbers') === 'numbers' ? '#ffffff' : t.textSecondary,
                        }}
                      >
                        01–100 View ({pendingConfirm.results.length})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingConfirm((prev) => (prev ? { ...prev, viewTab: 'parchi' } : null))
                        }
                        style={{
                          flex: 1,
                          padding: '6px 8px',
                          borderRadius: '7px',
                          border: 'none',
                          fontSize: '11px',
                          fontWeight: 800,
                          cursor: 'pointer',
                          background: pendingConfirm.viewTab === 'parchi' ? t.accent : 'transparent',
                          color: pendingConfirm.viewTab === 'parchi' ? '#ffffff' : t.textSecondary,
                        }}
                      >
                        Parchi Line View ({(pendingConfirm.lineBreakdown || []).length})
                      </button>
                      {pendingConfirm.failed.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingConfirm((prev) => (prev ? { ...prev, viewTab: 'failed' } : null))
                          }
                          style={{
                            flex: 0.9,
                            padding: '6px 8px',
                            borderRadius: '7px',
                            border: 'none',
                            fontSize: '11px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            background: pendingConfirm.viewTab === 'failed' ? '#e11d48' : 'transparent',
                            color: pendingConfirm.viewTab === 'failed' ? '#ffffff' : '#fb7185',
                          }}
                        >
                          ❌ Failed ({pendingConfirm.failed.length})
                        </button>
                      )}
                    </div>

                    {pendingConfirm.viewTab === 'failed' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '11px', color: '#fb7185', fontWeight: 700 }}>
                            Unparsed Lines (To fix later)
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              const out = pendingConfirm.failed
                                .map((f, idx) => `${idx + 1}. ${f.rawLine}`)
                                .join('\n');
                              try {
                                await copyTextReliable(out);
                                showToast(`${pendingConfirm.failed.length} Failed Lines Copied ✓`);
                              } catch {
                                showToast('Copy failed');
                              }
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '5px 10px',
                              borderRadius: '8px',
                              border: '1px solid rgba(244, 63, 94, 0.6)',
                              background: 'rgba(225, 29, 72, 0.16)',
                              color: '#fda4af',
                              fontSize: '11px',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            <Copy size={12} /> Copy Failed
                          </button>
                        </div>
                        <div
                          className="grid-scroll"
                          style={{
                            overflowY: 'auto',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '5px',
                            maxHeight: '220px',
                            paddingRight: '2px',
                          }}
                        >
                          {pendingConfirm.failed.map((f, fIdx) => (
                            <div
                              key={`fail-tab-${fIdx}`}
                              style={{
                                background: 'rgba(225, 29, 72, 0.12)',
                                border: '1px solid rgba(244, 63, 94, 0.45)',
                                borderRadius: '8px',
                                padding: '6px 9px',
                              }}
                            >
                              <div
                                style={{
                                  fontSize: '11px',
                                  fontFamily: 'monospace',
                                  fontWeight: 700,
                                  color: '#fda4af',
                                  wordBreak: 'break-word',
                                }}
                              >
                                {fIdx + 1}. {f.rawLine}
                              </div>
                              <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
                                {f.reason}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : pendingConfirm.viewTab === 'parchi' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '11px', color: t.textSecondary, fontWeight: 700 }}>
                            Line-by-Line Total Check
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              const linesOut = [
                                `*${activeCategory} Parchi Breakdown*`,
                                ...(pendingConfirm.lineBreakdown || []).map((row) => {
                                  if (row.status === 'parsed') {
                                    return `#${row.lineNo} ${row.raw}  =>  ${row.count} Jodi = ₹${row.total}`;
                                  }
                                  if (row.status === 'included') {
                                    return `#${row.lineNo} ${row.raw}  =>  (${row.note})`;
                                  }
                                  if (row.status === 'failed') {
                                    return `#${row.lineNo} ${row.raw}  =>  ❌ FAILED`;
                                  }
                                  return `#${row.lineNo} ${row.raw}  =>  (Skipped)`;
                                }),
                                `----------------`,
                                `Calculated Total: ₹${msgTotal}`,
                              ];
                              if (declaredTotal !== null) {
                                linesOut.push(`Customer Total: ₹${declaredTotal}`);
                                const diff = msgTotal - declaredTotal;
                                linesOut.push(
                                  diff === 0
                                    ? `Status: Matched ✓`
                                    : `Difference: ${diff > 0 ? '+' : ''}₹${diff}`
                                );
                              }
                              try {
                                await copyTextReliable(linesOut.join('\n'));
                                showToast('Parchi Breakdown Copied ✓');
                              } catch {
                                showToast('Copy failed');
                              }
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '5px 10px',
                              borderRadius: '8px',
                              border: `1px solid ${t.accent}`,
                              background: t.accentSoft,
                              color: t.accentText,
                              fontSize: '11px',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            <Copy size={12} /> Copy Breakdown
                          </button>
                        </div>

                        <div
                          className="grid-scroll"
                          style={{
                            overflowY: 'auto',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '5px',
                            maxHeight: '220px',
                            paddingRight: '2px',
                          }}
                        >
                          {(pendingConfirm.lineBreakdown || []).map((row) => {
                            const isParsed = row.status === 'parsed';
                            const isFailed = row.status === 'failed';
                            const isIncluded = row.status === 'included';
                            return (
                              <div
                                key={`lb-${row.lineNo}`}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: '8px',
                                  background: isFailed
                                    ? 'rgba(225, 29, 72, 0.14)'
                                    : isParsed
                                    ? t.inputBg
                                    : 'rgba(148, 163, 184, 0.08)',
                                  border: `1px solid ${
                                    isFailed
                                      ? 'rgba(244, 63, 94, 0.5)'
                                      : isParsed
                                      ? t.cardBorder
                                      : 'rgba(148, 163, 184, 0.2)'
                                  }`,
                                  borderRadius: '8px',
                                  padding: '6px 9px',
                                }}
                              >
                                <div style={{ minWidth: 0, flex: 1 }}>
                                  <div
                                    style={{
                                      fontSize: '11px',
                                      fontFamily: 'monospace',
                                      fontWeight: 700,
                                      color: isFailed ? '#fda4af' : t.textPrimary,
                                      wordBreak: 'break-word',
                                    }}
                                  >
                                    <span style={{ color: t.textMuted, marginRight: '5px' }}>
                                      #{row.lineNo}
                                    </span>
                                    {row.raw}
                                  </div>
                                </div>
                                <div style={{ textAlign: 'right', whiteSpace: 'nowrap', flexShrink: 0 }}>
                                  {isParsed && (
                                    <span
                                      style={{
                                        fontSize: '11px',
                                        fontWeight: 800,
                                        color: '#fbbf24',
                                      }}
                                    >
                                      {row.count}J • ₹{row.total.toLocaleString('en-IN')}
                                    </span>
                                  )}
                                  {isIncluded && (
                                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#38bdf8' }}>
                                      {row.note}
                                    </span>
                                  )}
                                  {isFailed && (
                                    <span style={{ fontSize: '10px', fontWeight: 800, color: '#fb7185' }}>
                                      ❌ Failed
                                    </span>
                                  )}
                                  {!isParsed && !isIncluded && !isFailed && (
                                    <span style={{ fontSize: '10px', color: t.textMuted }}>
                                      Skipped
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {declaredTotal !== null && !totalMatches && (
                          <div
                            style={{
                              fontSize: '11px',
                              fontWeight: 800,
                              color: '#fb7185',
                              background: 'rgba(225, 29, 72, 0.12)',
                              border: '1px solid rgba(244, 63, 94, 0.4)',
                              borderRadius: '8px',
                              padding: '6px 9px',
                              display: 'flex',
                              justifyContent: 'space-between',
                            }}
                          >
                            <span>Diff (Our Total − Customer):</span>
                            <span>
                              {msgTotal - declaredTotal > 0 ? '+' : ''}₹
                              {(msgTotal - declaredTotal).toLocaleString('en-IN')}
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div
                        className="grid-scroll"
                        style={{
                          overflowY: 'auto',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '6px',
                          maxHeight: '200px',
                          padding: '4px 0',
                        }}
                      >
                        {(pendingConfirm.normalResults || pendingConfirm.results).map((item, idx) => (
                          <span
                            key={`${item.number}-${idx}`}
                            style={{
                              background: t.inputBg,
                              border: `1px solid ${t.cardBorder}`,
                              borderRadius: '8px',
                              padding: '5px 9px',
                              fontSize: '12px',
                              fontWeight: 700,
                              color: t.textPrimary,
                            }}
                          >
                            {String(item.number).padStart(2, '0')} ={' '}
                            <span style={{ color: t.accentText }}>₹{item.amount}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {/* Multi-Game Target Selector (send same parchi to GB + GL + DS in 1 tap) */}
                {(() => {
                  const targets =
                    Array.isArray(pendingConfirm.targetCategories) &&
                    pendingConfirm.targetCategories.length > 0
                      ? pendingConfirm.targetCategories
                      : [activeCategory];
                  return (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        background: t.inputBg,
                        border: `1px solid ${t.cardBorder}`,
                        borderRadius: '12px',
                        padding: '8px 10px',
                      }}
                    >
                      <span style={{ fontSize: '11px', fontWeight: 800, color: t.textSecondary }}>
                        Select target games (choose one or more):
                      </span>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(6, 1fr)',
                          gap: '6px',
                        }}
                      >
                        {CATEGORIES.map((cat) => {
                          const isSel = targets.includes(cat);
                          return (
                            <button
                              key={`confirm-cat-${cat}`}
                              type="button"
                              onClick={() => {
                                setPendingConfirm((prev) => {
                                  if (!prev) return null;
                                  const cur =
                                    Array.isArray(prev.targetCategories) &&
                                    prev.targetCategories.length > 0
                                      ? prev.targetCategories
                                      : [activeCategory];
                                  let next;
                                  if (cur.includes(cat)) {
                                    next = cur.length > 1 ? cur.filter((c) => c !== cat) : cur;
                                  } else {
                                    next = [...cur, cat];
                                  }
                                  return { ...prev, targetCategories: next };
                                });
                              }}
                              style={{
                                padding: '10px 4px',
                                minHeight: '38px',
                                borderRadius: '9px',
                                fontSize: '12px',
                                fontWeight: 800,
                                cursor: 'pointer',
                                background: isSel ? t.accent : t.cardBg,
                                color: isSel ? '#ffffff' : t.textSecondary,
                                border: `1.5px solid ${isSel ? t.accent : t.cardBorder}`,
                              }}
                            >
                              {cat}
                              {isSel ? '✓' : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: '2px', flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (pendingConfirm.step === 2) {
                        setPendingConfirm((prev) => (prev ? { ...prev, step: 1 } : null));
                      } else {
                        handleCancelPendingAdd();
                      }
                    }}
                    style={{
                      flex: 1,
                      background: t.inputBg,
                      border: `1px solid ${t.cardBorder}`,
                      color: t.textPrimary,
                      borderRadius: '10px',
                      padding: '12px 8px',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {pendingConfirm.step === 2 ? '← Back' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    onClick={handleMarkWrongAndSaveFailed}
                    style={{
                      flex: 1.3,
                      background: 'rgba(234, 88, 12, 0.18)',
                      border: '1px solid #f97316',
                      color: '#fdba74',
                      borderRadius: '10px',
                      padding: '12px 8px',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ⚠️ Wrong
                  </button>
                  {(() => {
                    const pCust =
                      (pendingConfirm.customerId && customers.find((c) => c.id === pendingConfirm.customerId)) ||
                      (pendingConfirm.customerName || pendingConfirm.customerPhone
                        ? findMatchingCustomer(customers, pendingConfirm.customerName, pendingConfirm.customerPhone)
                        : null);
                    const cutoffStr = cashCutoffTimes?.[activeCategory] || '';
                    let isCashOver = false;
                    if (pCust?.isCashPunter && /^\d{2}:\d{2}$/.test(cutoffStr)) {
                      const nowD = new Date();
                      const nowMin = nowD.getHours() * 60 + nowD.getMinutes();
                      const [cH, cM] = cutoffStr.split(':').map(Number);
                      const cutMin = cH * 60 + cM;
                      if (!(activeCategory === 'DS' && cutMin < 360 && nowMin >= 720)) {
                        isCashOver = nowMin > cutMin;
                      }
                    }
                    if (isCashOver) {
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            if (pCust?.id) {
                              setCustomers((prev) =>
                                prev.map((c) =>
                                  c.id === pCust.id ? { ...c, isCashPunter: false, forcePass: false } : c
                                )
                              );
                            }
                            showToast('🌅 Self Risk / Morning में शिफ्ट — अब Confirm दबाएँ');
                          }}
                          style={{
                            flex: 1.7,
                            background: '#d97706',
                            border: 'none',
                            color: '#ffffff',
                            borderRadius: '10px',
                            padding: '10px 8px',
                            fontSize: '11px',
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          🌅 Time Over! Self Risk में लें
                        </button>
                      );
                    }
                    return (
                      <button
                        type="button"
                        onClick={handleConfirmPendingAdd}
                        style={{
                          flex: 1.7,
                          background: modeColor,
                          border: 'none',
                          color: resolvedMode === 'cash' ? '#451a03' : '#ffffff',
                          borderRadius: '10px',
                          padding: '12px 8px',
                          fontSize: '12px',
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        {(() => {
                          const targets =
                            Array.isArray(pendingConfirm.targetCategories) &&
                            pendingConfirm.targetCategories.length > 0
                              ? pendingConfirm.targetCategories
                              : [activeCategory];
                          const grandTot = msgTotal * targets.length;
                          const modeTag =
                            resolvedMode === 'cash'
                              ? '💵 Cash में Confirm'
                              : resolvedMode === 'group'
                                ? '👥 Group में Confirm'
                                : '🌅 Morning में Confirm';
                          return targets.length > 1
                            ? `${modeTag} ${targets.join('+')} (₹${grandTot.toLocaleString('en-IN')})`
                            : `${modeTag} (₹${msgTotal.toLocaleString('en-IN')})`;
                        })()}
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          );
        })()}
        {/* Preview Modal for Customer Head-Office Time-Over Popup */}
        {previewCashCutoffPopup && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: '#050811',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              gap: '12px',
              zIndex: 9998,
            }}
            onClick={() => setPreviewCashCutoffPopup(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '400px',
                background: 'linear-gradient(165deg, #0b1120 0%, #1a0b12 58%, #090d16 100%)',
                border: '2px solid #ef4444',
                borderRadius: '18px',
                padding: '15px',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.9), inset 0 0 0 1px rgba(248, 113, 113, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(248, 113, 113, 0.28)', paddingBottom: '8px' }}>
                <span style={{ fontSize: '9.5px', fontWeight: 900, letterSpacing: '1px', color: '#94a3b8' }}>
                  🌐 CENTRAL EXCHANGE GATEWAY
                </span>
                <span style={{ fontSize: '9.5px', fontWeight: 900, color: '#fda4af', background: 'rgba(225, 29, 72, 0.25)', border: '1px solid #f43f5e', borderRadius: '999px', padding: '2px 8px' }}>
                  🔴 PORTAL LOCKED
                </span>
              </div>

              <div style={{ textAlign: 'center', padding: '2px 0' }}>
                <div style={{ fontSize: '15px', fontWeight: 900, color: '#ffffff', letterSpacing: '0.4px' }}>
                  HEAD OFFICE — BOOKING CLOSED
                </div>
                <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#fbbf24', marginTop: '3px' }}>
                  🔒 GAME WINDOW EXPIRED • UPSTREAM SERVER LOCKED
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '7px',
                  background: 'rgba(15, 23, 42, 0.78)',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                  borderRadius: '12px',
                  padding: '10px',
                }}
              >
                <div>
                  <div style={{ fontSize: '9px', color: '#94a3b8', fontWeight: 700 }}>GAME / MARKET</div>
                  <div style={{ fontSize: '12.5px', color: '#fbbf24', fontWeight: 900 }}>
                    {CATEGORY_NAMES[activeCategory] || activeCategory} ({activeCategory})
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '9px', color: '#94a3b8', fontWeight: 700 }}>SLIP STATUS</div>
                  <div style={{ fontSize: '12px', color: '#fb7185', fontWeight: 900 }}>❌ REJECTED (LATE)</div>
                </div>
                <div>
                  <div style={{ fontSize: '9px', color: '#94a3b8', fontWeight: 700 }}>COMPANY CUT-OFF</div>
                  <div style={{ fontSize: '12px', color: '#34d399', fontWeight: 900 }}>
                    {formatTime12h(cashCutoffTimes[activeCategory] || '17:45')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '9px', color: '#94a3b8', fontWeight: 700 }}>SERVER TIME</div>
                  <div style={{ fontSize: '12px', color: '#fda4af', fontWeight: 900 }}>
                    {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: 'rgba(225, 29, 72, 0.14)',
                  border: '1.5px solid rgba(244, 63, 94, 0.5)',
                  borderRadius: '12px',
                  padding: '10px 12px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '11.5px', fontWeight: 900, color: '#fda4af', marginBottom: '4px' }}>
                  Demo Customer • पर्चा राशि: ₹2,400 (12 जोड़ियाँ)
                </div>
                <div style={{ fontSize: '11.5px', lineHeight: 1.5, color: '#f8fafc', fontWeight: 700 }}>
                  ⚠️ UPSTREAM SERVER NOTICE: हेड ऑफिस / मेन कंपनी सर्वर द्वारा इस गेम की बुकिंग विंडो निर्धारित समय ({formatTime12h(cashCutoffTimes[activeCategory] || '17:45')}) पर स्वतः बंद कर दी गई है। आगे की पासिंग लाइन लॉक होने के कारण यह पर्चा सिस्टम द्वारा स्वीकार नहीं किया जा सका।
                </div>
              </div>

              <div
                style={{
                  textAlign: 'center',
                  fontSize: '9.5px',
                  fontWeight: 900,
                  letterSpacing: '1px',
                  color: '#fca5a5',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px dashed rgba(248, 113, 113, 0.45)',
                  borderRadius: '8px',
                  padding: '6px',
                }}
              >
                ERR_EXCHANGE_WINDOW_CLOSED_503 • AUTO-SYNC LOCKED
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPreviewCashCutoffPopup(false)}
              style={{
                width: '100%',
                maxWidth: '400px',
                background: '#1e293b',
                border: '1px solid #334155',
                color: '#e2e8f0',
                borderRadius: '10px',
                padding: '11px',
                fontSize: '12.5px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              ✕ Close
            </button>
          </div>
        )}

        {/* Customer SUNNY GROUP Bill Image Generator Modal */}
        {billReportModal && (() => {
          const { cust, partyName, partyPhone, customerType = cust?.isCashPunter ? 'h2h' : 'morning', billMode = 'simple', dateKey, fromCat = 'DB', toCat = 'DS', openingBal, custPaidAmt, wePaidAmt } = billReportModal;
          const todayK = getTodayDateKey();
          const custRatePer10 = Number(cust?.ratePer10) || Number(jodiRatePer10) || 950;
          const rateMult = custRatePer10 / 10;
          const fIdx = Math.max(0, CATEGORIES.indexOf(fromCat));
          const tIdx = Math.max(0, CATEGORIES.indexOf(toCat));
          const loIdx = Math.min(fIdx, tIdx);
          const hiIdx = Math.max(fIdx, tIdx);
          const activeCats = CATEGORIES.slice(loIdx, hiIdx + 1);
          const rangeLabel = `${CATEGORIES[loIdx]} TO ${CATEGORIES[hiIdx]}`;

          const resMap = {};
          plHistory.forEach((h) => {
            if (h?.dateKey === dateKey && h?.category && h?.resultNum) {
              resMap[h.category] = Number(h.resultNum);
            }
          });
          if (dateKey === todayK) {
            Object.entries(gameResults || {}).forEach(([c, rn]) => {
              if (rn) resMap[c] = Number(rn);
            });
          }

          // Build live entries map by batchId so deleted/edited slips are never miscounted (even after midnight!)
          const liveEntriesByBatch = new Map();
          (entries || []).forEach((e) => {
            if (!e?.batchId) return;
            if (!liveEntriesByBatch.has(e.batchId)) liveEntriesByBatch.set(e.batchId, []);
            liveEntriesByBatch.get(e.batchId).push(e);
          });

          const billRows = activeCats.map((cat) => {
            const cBatches = (customerBatches || []).filter(
              (b) => b.customerId === cust.id && b.dateKey === dateKey && b.category === cat
            );
            let sale = 0;
            let dara = 0;
            const playedItems = [];
            const resNum = resMap[cat] || 0;
            cBatches.forEach((b) => {
              if (b.batchId && deletedIdsRef.current?.has(b.batchId)) return;
              const liveItems = b.batchId ? liveEntriesByBatch.get(b.batchId) : null;
              const itemsToCount =
                liveItems && liveItems.length > 0
                  ? liveItems
                  : (b.items || []).filter((it) => !it?.id || !deletedIdsRef.current?.has(it.id));
              if (itemsToCount.length === 0) return;
              itemsToCount.forEach((it) => playedItems.push(it));
              sale += itemsToCount.reduce((s, it) => s + (Number(it.amount) || 0), 0);
              if (resNum > 0) {
                itemsToCount.forEach((it) => {
                  if (Number(it.number) === resNum) dara += Number(it.amount) || 0;
                });
              }
            });
            sale = Math.round(sale);
            dara = Math.round(dara * 100) / 100;
            const winAmt = Math.round(dara * rateMult);
            const finalAmt = sale - winAmt;
            return {
              cat,
              gameName: (CATEGORY_NAMES[cat] || cat).toUpperCase(),
              resNum,
              sale,
              dara,
              winAmt,
              finalAmt,
              playedItems,
            };
          });

          const imgDataUrl =
            billMode === 'detail'
              ? generateDetailedGameBillDataUrl({
                  partyName,
                  partyPhone,
                  customerType,
                  dateKey,
                  rangeLabel,
                  rows: billRows,
                })
              : generateCustomerBillDataUrl({
                  partyName,
                  partyPhone,
                  customerType,
                  dateKey,
                  rangeLabel,
                  openingBal,
                  custPaidAmt,
                  wePaidAmt,
                  ratePer10: custRatePer10,
                  rows: billRows,
                });

          const saveBillToGallery = () => {
            if (!imgDataUrl) return;
            const suffix = billMode === 'detail' ? '_Detail' : '';
            const fileName = `SunnyGroup_${(partyName || 'Bill').replace(/[^a-zA-Z0-9_-]+/g, '_')}_${dateKey}${suffix}.png`;
            if (window.SunnyNativeBridge?.saveImageToGallery) {
              const ok = window.SunnyNativeBridge.saveImageToGallery(imgDataUrl, fileName);
              if (ok) {
                showToast('✅ Bill Image गैलरी (Pictures/Sunny Group) में Save हो गई!');
                return;
              }
            }
            const a = document.createElement('a');
            a.href = imgDataUrl;
            a.download = fileName;
            a.click();
            showToast('⬇️ PNG डाउनलोड हो गई!');
          };

          const shareBillImage = async () => {
            if (!imgDataUrl) return;
            const fileName = `SunnyGroup_${(partyName || 'Bill').replace(/[^a-zA-Z0-9_-]+/g, '_')}_${dateKey}.png`;
            if (window.SunnyNativeBridge?.shareImageBase64) {
              const ok = window.SunnyNativeBridge.shareImageBase64(imgDataUrl, fileName, `SUNNY GROUP - ${partyName}`);
              if (ok) return;
            }
            try {
              const res = await fetch(imgDataUrl);
              const blob = await res.blob();
              const file = new File([blob], fileName, { type: 'image/png' });
              if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                  files: [file],
                  title: `SUNNY GROUP - ${partyName}`,
                });
                return;
              }
              saveBillToGallery();
            } catch {
              saveBillToGallery();
            }
          };

          return (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(2, 6, 23, 0.94)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '12px',
                zIndex: 9997,
              }}
              onClick={() => setBillReportModal(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: '100%',
                  maxWidth: '460px',
                  maxHeight: '90vh',
                  overflowY: 'auto',
                  background: t.cardBg,
                  border: '2px solid #2563eb',
                  borderRadius: '18px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '9px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '14.5px', fontWeight: 900, color: themeMode === 'light' ? '#1d4ed8' : '#60a5fa' }}>
                    🧾 SUNNY GROUP — Customer Bill Image
                  </h3>
                  <button
                    type="button"
                    onClick={() => setBillReportModal(null)}
                    style={{ background: 'transparent', border: 'none', color: t.textSecondary, cursor: 'pointer' }}
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* 2 Hisab Mode Switcher: Simple Hisab vs Detail Hisab (कैसे खेला) */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  {[
                    { id: 'simple', label: '📄 1. Simple Hisab' },
                    { id: 'detail', label: '🧾 2. Detail (कैसे खेला)' },
                  ].map((bm) => {
                    const active = billMode === bm.id;
                    return (
                      <button
                        key={bm.id}
                        type="button"
                        onClick={() => setBillReportModal((p) => (p ? { ...p, billMode: bm.id } : null))}
                        style={{
                          background: active ? '#1d4ed8' : t.inputBg,
                          border: `1.5px solid ${active ? '#3b82f6' : t.cardBorder}`,
                          color: active ? '#ffffff' : t.textPrimary,
                          borderRadius: '9px',
                          padding: '8px 6px',
                          fontSize: '11.5px',
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        {bm.label}
                      </button>
                    );
                  })}
                </div>

                {/* Editable Name, Phone, Opening Balance & Scope */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <div>
                    <div style={{ fontSize: '9.5px', color: t.textSecondary, fontWeight: 700 }}>Party Name (बदल सकते हैं)</div>
                    <input
                      type="text"
                      value={partyName}
                      onChange={(e) => setBillReportModal((p) => (p ? { ...p, partyName: e.target.value } : null))}
                      style={{ width: '100%', background: t.inputBg, border: `1px solid ${t.cardBorder}`, borderRadius: '7px', padding: '6px 8px', fontSize: '11.5px', fontWeight: 800, color: t.textPrimary }}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: '9.5px', color: t.textSecondary, fontWeight: 700 }}>User Number / ID</div>
                    <input
                      type="text"
                      value={partyPhone}
                      onChange={(e) => setBillReportModal((p) => (p ? { ...p, partyPhone: e.target.value } : null))}
                      placeholder="Mobile No."
                      style={{ width: '100%', background: t.inputBg, border: `1px solid ${t.cardBorder}`, borderRadius: '7px', padding: '6px 8px', fontSize: '11.5px', fontWeight: 800, color: t.textPrimary }}
                    />
                  </div>
                </div>

                {/* Customer Type Seal Toggle (Morning Hisab vs Hand to Hand Payment) */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  {[
                    { id: 'morning', label: '🌅 मॉर्निंग हिसाब (Morning Hisab)', col: '#2563eb' },
                    { id: 'h2h', label: '🤝 हैंड टू हैंड पेमेंट (H2H)', col: '#059669' },
                  ].map((ct) => {
                    const active = customerType === ct.id;
                    return (
                      <button
                        key={ct.id}
                        type="button"
                        onClick={() => setBillReportModal((p) => (p ? { ...p, customerType: ct.id } : null))}
                        style={{
                          background: active ? ct.col : t.inputBg,
                          border: `1.5px solid ${active ? ct.col : t.cardBorder}`,
                          color: active ? '#ffffff' : t.textPrimary,
                          borderRadius: '8px',
                          padding: '6px 8px',
                          fontSize: '11px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {ct.label}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <div>
                    <div style={{ fontSize: '9px', color: t.textSecondary, fontWeight: 700, marginBottom: '2px' }}>कहाँ से (From Game)</div>
                    <select
                      value={fromCat}
                      onChange={(e) => setBillReportModal((p) => (p ? { ...p, fromCat: e.target.value } : null))}
                      style={{ width: '100%', background: t.inputBg, border: '1px solid #10b981', borderRadius: '8px', padding: '6px 8px', fontSize: '11.5px', fontWeight: 800, color: t.textPrimary }}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={`from-${c}`} value={c}>{CATEGORY_NAMES[c]} ({c})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: '9px', color: t.textSecondary, fontWeight: 700, marginBottom: '2px' }}>कहाँ तक (To Game)</div>
                    <select
                      value={toCat}
                      onChange={(e) => setBillReportModal((p) => (p ? { ...p, toCat: e.target.value } : null))}
                      style={{ width: '100%', background: t.inputBg, border: '1px solid #f59e0b', borderRadius: '8px', padding: '6px 8px', fontSize: '11.5px', fontWeight: 800, color: t.textPrimary }}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={`to-${c}`} value={c}>{CATEGORY_NAMES[c]} ({c})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  <div>
                    <div style={{ fontSize: '9px', color: t.textSecondary, fontWeight: 700 }}>Opening ₹</div>
                    <input
                      type="number"
                      value={openingBal}
                      onChange={(e) => setBillReportModal((p) => (p ? { ...p, openingBal: e.target.value } : null))}
                      placeholder="0"
                      style={{ width: '100%', background: t.inputBg, border: `1px solid ${t.cardBorder}`, borderRadius: '7px', padding: '5px 7px', fontSize: '11px', fontWeight: 800, color: t.textPrimary }}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: '9px', color: '#34d399', fontWeight: 700 }}>कस्टमर ने दिए (₹)</div>
                    <input
                      type="number"
                      value={custPaidAmt}
                      onChange={(e) => setBillReportModal((p) => (p ? { ...p, custPaidAmt: e.target.value } : null))}
                      placeholder="350"
                      style={{ width: '100%', background: t.inputBg, border: '1px solid rgba(16,185,129,0.5)', borderRadius: '7px', padding: '5px 7px', fontSize: '11px', fontWeight: 800, color: t.textPrimary }}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: '9px', color: '#fb7185', fontWeight: 700 }}>हमने दिए (₹)</div>
                    <input
                      type="number"
                      value={wePaidAmt}
                      onChange={(e) => setBillReportModal((p) => (p ? { ...p, wePaidAmt: e.target.value } : null))}
                      placeholder="0"
                      style={{ width: '100%', background: t.inputBg, border: '1px solid rgba(244,63,94,0.4)', borderRadius: '7px', padding: '5px 7px', fontSize: '11px', fontWeight: 800, color: t.textPrimary }}
                    />
                  </div>
                </div>

                {(Number(custPaidAmt) > 0 || Number(wePaidAmt) > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      const got = Number(custPaidAmt) || 0;
                      const paid = Number(wePaidAmt) || 0;
                      if (got <= 0 && paid <= 0) return;
                      const nowTs = Date.now();
                      const newPays = [];
                      if (got > 0) {
                        newPays.push({
                          id: `pay-${nowTs}-rec-${Math.random().toString(36).slice(2, 5)}`,
                          type: 'received',
                          amount: got,
                          note: `Bill Slip (${dateKey})`,
                          dateKey,
                          createdAt: nowTs,
                        });
                      }
                      if (paid > 0) {
                        newPays.push({
                          id: `pay-${nowTs}-paid-${Math.random().toString(36).slice(2, 5)}`,
                          type: 'paid',
                          amount: paid,
                          note: `Bill Slip (${dateKey})`,
                          dateKey,
                          createdAt: nowTs,
                        });
                      }
                      const updatedCust = {
                        ...cust,
                        payments: [...newPays, ...(cust.payments || [])],
                        paymentsUpdatedAt: nowTs,
                        lastActiveAt: Math.max(cust.lastActiveAt || 0, nowTs),
                      };
                      setCustomers((prev) => prev.map((c) => (c.id === cust.id ? updatedCust : c)));
                      pushDeltaSync([], {}, [updatedCust]);
                      setTimeout(() => pushSyncSnapshot(entriesRef.current), 150);
                      showToast(`✓ Payment Khata में Save हो गई!`);
                    }}
                    style={{
                      width: '100%',
                      padding: '6px 10px',
                      borderRadius: '8px',
                      background: 'rgba(16,185,129,0.14)',
                      border: '1px solid rgba(16,185,129,0.45)',
                      color: '#10b981',
                      fontSize: '11px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    💾 इस Payment को Customer Khata में भी Save करें
                  </button>
                )}

                {imgDataUrl && (
                  <img
                    src={imgDataUrl}
                    alt="Sunny Group Bill"
                    style={{ width: '100%', borderRadius: '10px', border: '1px solid #334155' }}
                  />
                )}

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={shareBillImage}
                    style={{
                      flex: 1.5,
                      background: '#16a34a',
                      border: 'none',
                      color: '#ffffff',
                      borderRadius: '10px',
                      padding: '11px',
                      fontSize: '12.5px',
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    📤 Share / WhatsApp Image
                  </button>
                  <button
                    type="button"
                    onClick={saveBillToGallery}
                    style={{
                      flex: 1,
                      background: '#2563eb',
                      border: 'none',
                      color: '#ffffff',
                      borderRadius: '10px',
                      padding: '11px',
                      fontSize: '12px',
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    ⬇️ Save to Gallery
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Urgent Repeating Cash Cut-off "काम आगे भेजो" Alert Modal */}
        {dueCashAlertCat && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(2, 6, 23, 0.88)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              zIndex: 9999,
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '400px',
                background: 'linear-gradient(160deg, #1f0a10 0%, #1e1b4b 100%)',
                border: '2.5px solid #f59e0b',
                borderRadius: '20px',
                padding: '18px',
                boxShadow: '0 24px 60px rgba(245, 158, 11, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ textAlign: 'center' }}>
                <div
                  style={{
                    display: 'inline-block',
                    background: '#e11d48',
                    color: '#ffffff',
                    fontSize: '11px',
                    fontWeight: 900,
                    padding: '4px 12px',
                    borderRadius: '999px',
                    letterSpacing: '0.8px',
                  }}
                >
                  🚨 URGENT CASH ALERT • काम आगे भेजो!
                </div>
                <div style={{ marginTop: '10px', fontSize: '18px', fontWeight: 900, color: '#fbbf24' }}>
                  {CATEGORY_NAMES[dueCashAlertCat] || dueCashAlertCat} ({dueCashAlertCat})
                </div>
                <div style={{ marginTop: '4px', fontSize: '13px', fontWeight: 800, color: '#f8fafc' }}>
                  समय: {formatTime12h(cashCutoffTimes[dueCashAlertCat] || '')} हो गया है!
                </div>
              </div>

              <div
                style={{
                  background: 'rgba(245, 158, 11, 0.14)',
                  border: '1.5px solid rgba(245, 158, 11, 0.5)',
                  borderRadius: '12px',
                  padding: '12px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 800, color: '#fde68a' }}>
                  💵 कुल Cash Punter काम (आगे भेजने के लिए)
                </div>
                <div style={{ fontSize: '24px', fontWeight: 900, color: '#ffffff', marginTop: '2px' }}>
                  ₹{Math.round(groupVsPrivateTotals.perCat?.[dueCashAlertCat]?.cash || 0).toLocaleString('en-IN')}
                </div>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#cbd5e1', marginTop: '4px' }}>
                  कृपया तुरंत काम आगे भेजें ताकि कोई नुकसान न लगे!
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  const txt = getCashCopyTextForCat(dueCashAlertCat);
                  if (!txt) {
                    showToast(`❌ ${dueCashAlertCat} में कोई Cash एंट्री नहीं है`);
                    return;
                  }
                  const ok = await copyTextReliable(txt);
                  if (ok) {
                    markCashAlertConfirmed(getTodayDateKey(), dueCashAlertCat);
                    showToast(`✅ ${dueCashAlertCat} Cash Punter कॉपी हो गया — WhatsApp पर पेस्ट करें!`);
                  } else {
                    showToast('❌ Copy failed');
                  }
                }}
                style={{
                  width: '100%',
                  background: '#2563eb',
                  border: 'none',
                  color: '#ffffff',
                  borderRadius: '11px',
                  padding: '12px',
                  fontSize: '13px',
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                📋 तुरंत Cash Data Copy करें (WhatsApp के लिए)
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveCategory(dueCashAlertCat);
                  setBoxViewFilter('cash');
                  markCashAlertConfirmed(getTodayDateKey(), dueCashAlertCat);
                }}
                style={{
                  width: '100%',
                  background: '#f59e0b',
                  border: 'none',
                  color: '#451a03',
                  borderRadius: '11px',
                  padding: '11px',
                  fontSize: '13px',
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                📋 Cash Box खोलें & आगे भेजें
              </button>

              <button
                type="button"
                onClick={() => {
                  markCashAlertConfirmed(getTodayDateKey(), dueCashAlertCat);
                  showToast(`✅ ${dueCashAlertCat} Cash Alert Confirm हो गया!`);
                }}
                style={{
                  width: '100%',
                  background: '#16a34a',
                  border: 'none',
                  color: '#ffffff',
                  borderRadius: '11px',
                  padding: '12px',
                  fontSize: '13px',
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                ✅ हाँ, काम आगे भेज रहा हूँ (Confirm)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
