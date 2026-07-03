import jsPDF from 'jspdf';

// ─── Design tokens ─────────────────────────────────────────────────────────
const C = {
  navy:      [15,  23,  42],
  navyMid:   [30,  41,  59],
  blue:      [37,  99,  235],
  blueLight: [96,  165, 250],
  green:     [16,  185, 129],
  red:       [220, 38,  38],
  orange:    [245, 158, 11],
  purple:    [139, 92,  246],
  slate:     [100, 116, 139],
  gray:      [226, 232, 240],
  bgLight:   [248, 250, 252],
  bgBlue:    [239, 246, 255],
  white:     [255, 255, 255],
  text:      [30,  41,  59],
  muted:     [148, 163, 184],
};

function pct(v) { return `${Number(v).toFixed(1)}%`; }
function score(v) { return `${Number(v).toFixed(1)} / 100`; }

// ─── Main class ─────────────────────────────────────────────────────────────
export class ReportGenerator {
  constructor() {
    this.doc  = null;
    this.y    = 0;
    this.W    = 210;
    this.H    = 297;
    this.L    = 14;
    this.CW   = 210 - 28;
    this._rid = null;
    this._now = null;
  }

  generateComprehensiveReport(sessionData, metrics, eventLogger) {
    this.doc  = new jsPDF({ unit: 'mm', format: 'a4' });
    this._now = new Date();
    this._rid = `RPT-${this._now.getFullYear()}${String(this._now.getMonth()+1).padStart(2,'0')}${String(this._now.getDate()).padStart(2,'0')}-${String(Math.floor(Math.random()*9000)+1000)}`;

    this._pageCover(sessionData, metrics);
    this.doc.addPage();
    this.y = 14;

    this._pageExecutiveDashboard(sessionData, metrics);
    this._sectionEmotionAnalysis(sessionData);
    this._sectionAttentionFocus(sessionData, metrics);
    this._sectionBehavioralBreakdown(metrics, eventLogger);
    this._sectionEngagementTimeline(sessionData);
    this._sectionHeadPoseAndEye(sessionData);
    this._sectionAssessment(sessionData, metrics);
    this._sectionRecommendations(metrics, sessionData, eventLogger);

    this._stampFooters();
    return this.doc;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 1 — COVER
  // ═══════════════════════════════════════════════════════════════════════════
  _pageCover(sessionData, metrics) {
    const d = sessionData || {};

    // Full dark background
    this.doc.setFillColor(...C.navy);
    this.doc.rect(0, 0, this.W, this.H, 'F');

    // Blue accent bar across middle
    this.doc.setFillColor(...C.blue);
    this.doc.rect(0, 105, this.W, 2, 'F');

    // ── Top half: title area ────────────────────────────────────────────────
    // Icon block (colored square as logo placeholder)
    this.doc.setFillColor(...C.blue);
    this.doc.rect(this.L, 30, 12, 12, 'F');
    this.doc.setFillColor(...C.green);
    this.doc.rect(this.L + 14, 30, 6, 6, 'F');
    this.doc.setFillColor(...C.orange);
    this.doc.rect(this.L + 14, 37, 6, 5, 'F');

    // Main title
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(28);
    this.doc.setTextColor(...C.white);
    this.doc.text('AI SMART CLASSROOM', this.L, 62);

    this.doc.setFontSize(20);
    this.doc.setTextColor(...C.blueLight);
    this.doc.text('MONITOR', this.L, 74);

    // Divider line
    this.doc.setDrawColor(...C.blue);
    this.doc.setLineWidth(0.8);
    this.doc.line(this.L, 82, this.L + 80, 82);

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(11);
    this.doc.setTextColor(...C.muted);
    this.doc.text('Comprehensive Engagement & Behavioral', this.L, 91);
    this.doc.text('Analysis Report', this.L, 98);

    // ── Bottom half: session info box ───────────────────────────────────────
    const dur  = d.duration || 0;
    const mins = Math.floor(dur / 60);
    const secs = dur % 60;
    const eng  = d.engagementScore || 0;
    const engStatus = eng >= 75 ? 'EXCELLENT' : eng >= 55 ? 'GOOD' : eng >= 35 ? 'FAIR' : 'NEEDS ATTENTION';
    const date = d.sessionDate || this._now;
    const dateStr = date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    // White info panel
    this.doc.setFillColor(22, 34, 60);
    this.doc.rect(this.L, 115, this.CW, 85, 'F');

    const infoItems = [
      { label: 'SESSION DATE',        value: dateStr },
      { label: 'SESSION TIME',        value: timeStr },
      { label: 'DURATION',            value: `${mins} minutes ${secs} seconds` },
      { label: 'ENGAGEMENT SCORE',    value: `${eng.toFixed(1)} / 100  (${engStatus})` },
      { label: 'TOTAL FRAMES ANALYZED', value: (metrics?.totalDetectionFrames || 0).toLocaleString() },
      { label: 'REPORT ID',           value: this._rid },
    ];

    infoItems.forEach((item, i) => {
      const iy = 125 + i * 13;
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(7);
      this.doc.setTextColor(...C.muted);
      this.doc.text(item.label, this.L + 6, iy);
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(9.5);
      this.doc.setTextColor(...C.white);
      this.doc.text(item.value, this.L + 6, iy + 6);
    });

    // Generated by footer
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(7.5);
    this.doc.setTextColor(...C.muted);
    this.doc.text(
      `Generated on ${this._now.toLocaleString('en-US')}   |   AI Smart Classroom Monitor v3.0`,
      this.W / 2, this.H - 10, { align: 'center' }
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 2 — EXECUTIVE DASHBOARD
  // ═══════════════════════════════════════════════════════════════════════════
  _pageExecutiveDashboard(sessionData, metrics) {
    this._pageHeader('Executive Dashboard', 'High-level performance overview for this monitoring session');

    const d      = sessionData || {};
    const total  = Math.max(metrics?.totalDetectionFrames || 0, 1);
    const dur    = d.duration || 0;
    const eng    = d.engagementScore || 0;
    const avgEng = d.averageEngagement || eng;
    const focPct = ((metrics?.focusCount || 0) / total * 100);
    const drowPct = d.drowsinessRate || 0;
    const stressPct = ((metrics?.stressCount || 0) / total * 100);
    const confPct   = ((metrics?.confusionCount || 0) / total * 100);

    // ── 6-card KPI grid (2 rows × 3) ───────────────────────────────────────
    const cw = (this.CW - 6) / 3;
    const ch = 28;

    const cards = [
      {
        label: 'PEAK ENGAGEMENT',
        value: score(eng),
        sub:   eng >= 75 ? 'EXCELLENT' : eng >= 55 ? 'GOOD' : eng >= 35 ? 'FAIR' : 'POOR',
        color: eng >= 75 ? C.green : eng >= 55 ? C.blue : eng >= 35 ? C.orange : C.red,
      },
      {
        label: 'AVG ENGAGEMENT',
        value: score(avgEng),
        sub:   `Over ${Math.floor(dur/60)}m ${dur%60}s`,
        color: avgEng >= 70 ? C.green : avgEng >= 50 ? C.blue : C.orange,
      },
      {
        label: 'FOCUS RATE',
        value: pct(focPct),
        sub:   focPct >= 70 ? 'STRONG' : focPct >= 50 ? 'MODERATE' : 'LOW',
        color: focPct >= 70 ? C.green : focPct >= 50 ? C.orange : C.red,
      },
      {
        label: 'DROWSINESS RATE',
        value: pct(drowPct),
        sub:   drowPct < 5 ? 'ALERT' : drowPct < 15 ? 'LOW' : 'ELEVATED',
        color: drowPct < 5 ? C.green : drowPct < 15 ? C.orange : C.red,
      },
      {
        label: 'STRESS RATE',
        value: pct(stressPct),
        sub:   stressPct < 5 ? 'CALM' : stressPct < 15 ? 'MODERATE' : 'HIGH',
        color: stressPct < 5 ? C.green : stressPct < 15 ? C.orange : C.red,
      },
      {
        label: 'ANALYSIS FRAMES',
        value: (metrics?.totalDetectionFrames || 0).toLocaleString(),
        sub:   `${Math.round(total / Math.max(dur, 1) * 10) / 10} fps avg`,
        color: C.slate,
      },
    ];

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const card = cards[row * 3 + col];
        const cx   = this.L + col * (cw + 3);
        const cy   = this.y + row * (ch + 4);

        this.doc.setFillColor(...C.bgLight);
        this.doc.rect(cx, cy, cw, ch, 'F');
        this.doc.setFillColor(...card.color);
        this.doc.rect(cx, cy, 2.5, ch, 'F');

        this.doc.setFont('helvetica', 'bold');
        this.doc.setFontSize(6.5);
        this.doc.setTextColor(...C.muted);
        this.doc.text(card.label, cx + 5, cy + 8);

        this.doc.setFont('helvetica', 'bold');
        this.doc.setFontSize(14);
        this.doc.setTextColor(...card.color);
        this.doc.text(card.value, cx + 5, cy + 19);

        this.doc.setFont('helvetica', 'normal');
        this.doc.setFontSize(7);
        this.doc.setTextColor(...C.muted);
        this.doc.text(card.sub, cx + 5, cy + 25);
      }
    }

    this.y += 2 * (ch + 4) + 6;

    // ── Overall rating banner ───────────────────────────────────────────────
    const rating = eng >= 75 ? 'EXCELLENT' : eng >= 55 ? 'GOOD' : eng >= 35 ? 'FAIR' : 'NEEDS ATTENTION';
    const rColor = eng >= 75 ? C.green : eng >= 55 ? C.blue : eng >= 35 ? C.orange : C.red;

    this._checkPage(16);
    this.doc.setFillColor(...rColor);
    this.doc.rect(this.L, this.y, this.CW, 11, 'F');
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(10);
    this.doc.setTextColor(...C.white);
    this.doc.text(`OVERALL PERFORMANCE RATING:  ${rating}`, this.W / 2, this.y + 7.5, { align: 'center' });
    this.y += 17;

    // ── Summary paragraph ───────────────────────────────────────────────────
    const summary = this._buildSummaryText(sessionData, metrics);
    this._checkPage(25);
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(...C.text);
    const lines = this.doc.splitTextToSize(summary, this.CW);
    this.doc.text(lines, this.L, this.y);
    this.y += lines.length * 5.2 + 8;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // EMOTION ANALYSIS
  // ═══════════════════════════════════════════════════════════════════════════
  _sectionEmotionAnalysis(sessionData) {
    this._sectionTitle('Emotion Analysis');

    const ep = sessionData?.emotionPercentages || {};
    const emotions = [
      { label: 'Happy',     value: ep.happy     || 0, color: C.green  },
      { label: 'Neutral',   value: ep.neutral   || 0, color: C.blue   },
      { label: 'Sad',       value: ep.sad       || 0, color: C.slate  },
      { label: 'Angry',     value: ep.angry     || 0, color: C.red    },
      { label: 'Fearful',   value: ep.fearful   || 0, color: C.orange },
      { label: 'Surprised', value: ep.surprised || 0, color: C.purple },
    ].sort((a, b) => b.value - a.value);

    const dominant = emotions[0];
    const labelW = 26;
    const barW   = 108;
    const rowH   = 10;
    const barH   = 5;

    // Column headers
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(7);
    this.doc.setTextColor(...C.muted);
    this.doc.text('EMOTION',     this.L, this.y);
    this.doc.text('DISTRIBUTION (session average)', this.L + labelW, this.y);
    this.doc.text('RATING', this.L + labelW + barW + 28, this.y, { align: 'right' });
    this.y += 5;

    emotions.forEach((e, idx) => {
      this._checkPage(rowH + 2);
      const v    = Math.min(100, Math.max(0, Number(e.value)));
      const fill = (v / 100) * barW;

      // Dominant badge
      if (idx === 0) {
        this.doc.setFillColor(...e.color);
        this.doc.rect(this.L, this.y - 0.5, labelW - 3, barH + 1, 'F');
        this.doc.setFont('helvetica', 'bold');
        this.doc.setFontSize(8);
        this.doc.setTextColor(...C.white);
        this.doc.text(e.label, this.L + 1, this.y + barH - 0.5);
      } else {
        this.doc.setFont('helvetica', 'normal');
        this.doc.setFontSize(9);
        this.doc.setTextColor(...C.text);
        this.doc.text(e.label, this.L, this.y + barH - 0.5);
      }

      // Background bar
      this.doc.setFillColor(...C.gray);
      this.doc.rect(this.L + labelW, this.y, barW, barH, 'F');

      // Fill
      if (fill > 0.2) {
        this.doc.setFillColor(...e.color);
        this.doc.rect(this.L + labelW, this.y, fill, barH, 'F');
      }

      // Percentage label inside/after bar
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(...e.color);
      this.doc.text(pct(v), this.L + labelW + barW + 28, this.y + barH - 0.5, { align: 'right' });

      this.y += rowH;
    });

    // Emotion summary table
    this.y += 3;
    this._checkPage(40);
    this._miniTableHeader(['EMOTION', 'SESSION AVG', 'CATEGORY', 'IMPACT']);
    emotions.forEach((e, idx) => {
      const v    = Number(e.value);
      const cat  = v > 50 ? 'Dominant' : v > 20 ? 'Present' : v > 5 ? 'Mild' : 'Minimal';
      const impact = e.label === 'Happy' ? 'Positive'
        : e.label === 'Neutral' ? 'Neutral'
        : e.label === 'Angry' || e.label === 'Fearful' ? 'Negative'
        : e.label === 'Sad' ? 'Negative' : 'Variable';
      const iColor = impact === 'Positive' ? C.green : impact === 'Negative' ? C.red : C.slate;
      this._miniTableRow(
        [e.label, pct(v), cat, impact],
        idx,
        [null, e.color, null, iColor]
      );
    });
    this.y += 5;

    // Narrative
    this._checkPage(20);
    const narrative = `During this session the student's primary emotional state was ${dominant.label.toLowerCase()} (${pct(dominant.value)} average), which is ${dominant.label === 'Happy' || dominant.label === 'Neutral' ? 'a positive indicator for learning receptivity' : 'a signal that warrants monitoring'}. The overall emotional profile ${Number(ep.happy || 0) + Number(ep.neutral || 0) > 60 ? 'leans constructive, suggesting a comfortable learning environment' : 'shows some negative emotional load that may be affecting concentration and retention'}.`;
    this._paragraph(narrative);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ATTENTION & FOCUS
  // ═══════════════════════════════════════════════════════════════════════════
  _sectionAttentionFocus(sessionData, metrics) {
    this._sectionTitle('Attention & Focus Analysis');

    const d      = sessionData || {};
    const att    = d.attentionDistribution || { focused: 0, distracted: 0, away: 0 };
    const total  = Math.max(metrics?.totalDetectionFrames || 0, 1);
    const focPct = ((metrics?.focusCount || 0) / total * 100);

    // Large focus rate gauge (simulated with nested rectangles)
    this._checkPage(30);
    const gx = this.L, gy = this.y, gw = this.CW, gh = 16;
    this.doc.setFillColor(...C.gray);
    this.doc.rect(gx, gy, gw, gh, 'F');
    const fColor = focPct >= 70 ? C.green : focPct >= 50 ? C.orange : C.red;
    this.doc.setFillColor(...fColor);
    this.doc.rect(gx, gy, gw * (focPct / 100), gh, 'F');
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(11);
    this.doc.setTextColor(...C.white);
    this.doc.text(`OVERALL FOCUS RATE: ${pct(focPct)}`, gx + gw / 2, gy + 10.5, { align: 'center' });
    this.y += gh + 7;

    // Attention distribution bars
    const attData = [
      { label: 'Focused',           value: att.focused    || 0, color: C.green  },
      { label: 'Distracted',        value: att.distracted || 0, color: C.orange },
      { label: 'Away From Screen',  value: att.away       || 0, color: C.red    },
    ];

    this._checkPage(40);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(...C.navyMid);
    this.doc.text('ATTENTION STATE DISTRIBUTION', this.L, this.y);
    this.y += 6;

    attData.forEach((a) => {
      this._checkPage(9);
      const v = Math.min(100, Math.max(0, Number(a.value)));
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(9);
      this.doc.setTextColor(...C.text);
      this.doc.text(a.label, this.L, this.y + 4.5);

      this.doc.setFillColor(...C.gray);
      this.doc.rect(this.L + 40, this.y, 110, 5, 'F');
      if (v > 0.2) {
        this.doc.setFillColor(...a.color);
        this.doc.rect(this.L + 40, this.y, 110 * v / 100, 5, 'F');
      }
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(9);
      this.doc.setTextColor(...a.color);
      this.doc.text(pct(v), this.L + 155, this.y + 4.5);
      this.y += 9;
    });

    this.y += 4;

    // Metrics table
    this._checkPage(50);
    this._miniTableHeader(['FOCUS METRIC', 'COUNT', 'RATE', 'BENCHMARK', 'STATUS']);
    const focusRows = [
      {
        cells: ['Focused Frames',  String(metrics?.focusCount || 0),   pct(focPct),  '> 70%', focPct >= 70 ? 'ABOVE TARGET' : focPct >= 50 ? 'NEAR TARGET' : 'BELOW TARGET'],
        colors: [null, null, null, null, focPct >= 70 ? C.green : focPct >= 50 ? C.orange : C.red],
      },
      {
        cells: ['Drowsy Frames',  String(Math.round((d.drowsinessRate || 0) / 100 * total)), pct(d.drowsinessRate || 0),  '< 10%', (d.drowsinessRate || 0) < 10 ? 'GOOD' : 'ELEVATED'],
        colors: [null, null, null, null, (d.drowsinessRate || 0) < 10 ? C.green : C.red],
      },
      {
        cells: ['Sleep Events',   String(metrics?.sleepCount || 0),   pct((metrics?.sleepCount || 0) / total * 100),   '< 5',   (metrics?.sleepCount || 0) < 5 ? 'ACCEPTABLE' : 'HIGH'],
        colors: [null, null, null, null, (metrics?.sleepCount || 0) < 5 ? C.green : C.red],
      },
    ];
    focusRows.forEach((r, i) => this._miniTableRow(r.cells, i, r.colors));
    this.y += 5;

    // Paragraph
    const focNarrative = `Attention analysis reveals that the student was in a focused state for ${pct(att.focused || 0)} of the session, distracted for ${pct(att.distracted || 0)}, and away from the screen for ${pct(att.away || 0)}. ${focPct >= 70 ? 'These levels indicate strong sustained attention.' : focPct >= 50 ? 'Attention levels are moderate; targeted re-engagement techniques may help.' : 'Low focus rates suggest significant attention difficulties during this session.'}`;
    this._paragraph(focNarrative);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // BEHAVIORAL BREAKDOWN
  // ═══════════════════════════════════════════════════════════════════════════
  _sectionBehavioralBreakdown(metrics, eventLogger) {
    this._sectionTitle('Behavioral Event Breakdown');

    const total = Math.max(metrics?.totalDetectionFrames || 0, 1);
    const sl    = metrics?.sleepCount          || 0;
    const st    = metrics?.stressCount         || 0;
    const co    = metrics?.confusionCount      || 0;
    const mp    = metrics?.multiplePersonCount || 0;

    const rows = [
      {
        category: 'Sleep / Drowsiness',
        events: sl, rate: sl / total * 100,
        severity: sl === 0 ? 'NONE' : sl < 5 ? 'LOW' : sl < 15 ? 'MODERATE' : 'HIGH',
        sevColor: sl === 0 ? C.green : sl < 5 ? C.blue : sl < 15 ? C.orange : C.red,
        detail: sl === 0 ? 'No drowsiness detected — student remained alert.' : `${sl} drowsiness event(s) recorded. ${sl > 10 ? 'Significant fatigue detected.' : 'Minor fatigue present.'}`,
      },
      {
        category: 'Stress Indicators',
        events: st, rate: st / total * 100,
        severity: st === 0 ? 'NONE' : st < 5 ? 'LOW' : st < 15 ? 'MODERATE' : 'HIGH',
        sevColor: st === 0 ? C.green : st < 5 ? C.blue : st < 15 ? C.orange : C.red,
        detail: st === 0 ? 'No stress signals detected — session was relaxed.' : `${st} stress event(s) detected. ${st > 10 ? 'Elevated stress warrants immediate attention.' : 'Mild stress present; monitor ongoing.'}`,
      },
      {
        category: 'Confusion Events',
        events: co, rate: co / total * 100,
        severity: co === 0 ? 'NONE' : co < 5 ? 'LOW' : co < 15 ? 'MODERATE' : 'HIGH',
        sevColor: co === 0 ? C.green : co < 5 ? C.blue : co < 15 ? C.orange : C.red,
        detail: co === 0 ? 'No confusion signals — content was well understood.' : `${co} confusion event(s) identified. Content review may be needed.`,
      },
      {
        category: 'Multiple Persons',
        events: mp, rate: mp / total * 100,
        severity: mp === 0 ? 'NONE' : mp < 3 ? 'LOW' : 'HIGH',
        sevColor: mp === 0 ? C.green : mp < 3 ? C.orange : C.red,
        detail: mp === 0 ? 'Single student confirmed throughout session.' : `${mp} multi-person event(s) detected.`,
      },
    ];

    // Detailed block for each category
    rows.forEach((r, idx) => {
      this._checkPage(28);
      const bx = this.L, by = this.y, bw = this.CW, bh = 22;

      // Card background
      this.doc.setFillColor(...C.bgLight);
      this.doc.rect(bx, by, bw, bh, 'F');

      // Severity side bar
      this.doc.setFillColor(...r.sevColor);
      this.doc.rect(bx, by, 3, bh, 'F');

      // Category title
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(9.5);
      this.doc.setTextColor(...C.navyMid);
      this.doc.text(r.category, bx + 6, by + 7);

      // Count / Rate / Severity
      const stats = [`Events: ${r.events}`, `Rate: ${pct(r.rate)}`, `Severity: ${r.severity}`];
      stats.forEach((s, si) => {
        const sx = bx + 6 + si * 55;
        this.doc.setFont('helvetica', si === 2 ? 'bold' : 'normal');
        this.doc.setFontSize(8.5);
        this.doc.setTextColor(si === 2 ? r.sevColor : C.slate);
        this.doc.text(s, sx, by + 14);
      });

      // Detail text
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8);
      this.doc.setTextColor(...C.muted);
      const dlines = this.doc.splitTextToSize(r.detail, bw - 10);
      this.doc.text(dlines, bx + 6, by + 20);

      this.y += bh + 4;
    });

    this.y += 3;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ENGAGEMENT TIMELINE  (line chart drawn with jsPDF primitives)
  // ═══════════════════════════════════════════════════════════════════════════
  _sectionEngagementTimeline(sessionData) {
    const hist = (sessionData?.emotionHistory || []);
    this._sectionTitle('Engagement Timeline');

    if (hist.length < 2) {
      this._checkPage(10);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(9);
      this.doc.setTextColor(...C.muted);
      this.doc.text('Insufficient timeline data (session too short).', this.L, this.y);
      this.y += 10;
      return;
    }

    this._checkPage(60);

    // Chart dimensions
    const cx = this.L + 12;
    const cy = this.y;
    const cw = this.CW - 14;
    const ch = 45;

    // Background
    this.doc.setFillColor(245, 248, 255);
    this.doc.rect(cx, cy, cw, ch, 'F');

    // Y-axis grid lines + labels (0, 25, 50, 75, 100)
    for (let g = 0; g <= 4; g++) {
      const gy = cy + ch - (g / 4) * ch;
      this.doc.setDrawColor(...C.gray);
      this.doc.setLineWidth(0.2);
      this.doc.line(cx, gy, cx + cw, gy);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(6);
      this.doc.setTextColor(...C.muted);
      this.doc.text(String(g * 25), cx - 1, gy + 1, { align: 'right' });
    }

    // Y-axis label
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(6);
    this.doc.setTextColor(...C.slate);
    this.doc.text('SCORE', this.L, cy + ch / 2 + 2, { angle: 90, align: 'center' });

    // Plot data
    const pts = hist.map((h, i) => ({
      px: cx + (i / (hist.length - 1)) * cw,
      py: cy + ch - Math.max(0, Math.min(100, h.engagement || 0)) / 100 * ch,
      label: h.time || '',
    }));

    // Shaded area (vertical comb)
    this.doc.setDrawColor(219, 234, 254);
    this.doc.setLineWidth(0.6);
    pts.forEach(p => this.doc.line(p.px, p.py, p.px, cy + ch));

    // Main line
    this.doc.setDrawColor(...C.blue);
    this.doc.setLineWidth(0.8);
    for (let i = 1; i < pts.length; i++) {
      this.doc.line(pts[i-1].px, pts[i-1].py, pts[i].px, pts[i].py);
    }

    // Dots
    pts.forEach((p, i) => {
      const isMax = p.py === Math.min(...pts.map(q => q.py));
      const isMin = p.py === Math.max(...pts.map(q => q.py));
      this.doc.setFillColor(...(isMax ? C.green : isMin ? C.red : C.blue));
      this.doc.circle(p.px, p.py, isMax || isMin ? 1.2 : 0.7, 'F');
    });

    // X-axis time labels (show up to 8)
    const step = Math.max(1, Math.floor(pts.length / 8));
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(6);
    this.doc.setTextColor(...C.muted);
    pts.filter((_, i) => i % step === 0 || i === pts.length - 1).forEach(p => {
      this.doc.text(p.label, p.px, cy + ch + 4, { align: 'center' });
    });

    // Chart border
    this.doc.setDrawColor(...C.gray);
    this.doc.setLineWidth(0.3);
    this.doc.rect(cx, cy, cw, ch);

    this.y += ch + 10;

    // Timeline statistics
    const vals  = hist.map(h => h.engagement || 0);
    const avg   = vals.reduce((a, b) => a + b, 0) / vals.length;
    const peak  = Math.max(...vals);
    const low   = Math.min(...vals);
    const peakT = hist[vals.indexOf(peak)]?.time || '-';
    const lowT  = hist[vals.indexOf(low)]?.time  || '-';
    const fHalf = vals.slice(0, Math.ceil(vals.length / 2));
    const sHalf = vals.slice(Math.ceil(vals.length / 2));
    const fAvg  = fHalf.reduce((a, b) => a + b, 0) / fHalf.length;
    const sAvg  = sHalf.reduce((a, b) => a + b, 0) / sHalf.length;
    const trend = sAvg > fAvg + 3 ? 'Rising' : sAvg < fAvg - 3 ? 'Declining' : 'Stable';
    const tCol  = trend === 'Rising' ? C.green : trend === 'Declining' ? C.red : C.blue;

    this._checkPage(20);
    this._miniTableHeader(['METRIC', 'VALUE', 'TIMESTAMP', 'INTERPRETATION']);
    const timelineRows = [
      { cells: ['Average Engagement', score(avg),  '-',    avg >= 70 ? 'Strong session average' : avg >= 50 ? 'Moderate average' : 'Below target'],   colors: [null, C.blue,  null, null] },
      { cells: ['Peak Engagement',    score(peak), peakT,  'Highest performance moment'],   colors: [null, C.green, null, null] },
      { cells: ['Lowest Engagement',  score(low),  lowT,   low < 40 ? 'Attention lapse detected' : 'Minor dip, recovered'], colors: [null, C.red, null, null] },
      { cells: ['Overall Trend',      trend,       '-',    trend === 'Rising' ? 'Student improving through session' : trend === 'Declining' ? 'Engagement faded over time' : 'Consistent throughout'], colors: [null, tCol, null, null] },
    ];
    timelineRows.forEach((r, i) => this._miniTableRow(r.cells, i, r.colors));
    this.y += 5;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // HEAD POSE & EYE TRACKING
  // ═══════════════════════════════════════════════════════════════════════════
  _sectionHeadPoseAndEye(sessionData) {
    this._sectionTitle('Head Pose & Gaze Analysis');
    const hp = sessionData?.headPoseDistribution || {};

    const poses = [
      { label: 'Looking Center (at screen)', value: hp.center || 0, color: C.green  },
      { label: 'Looking Left',               value: hp.left   || 0, color: C.blue   },
      { label: 'Looking Right',              value: hp.right  || 0, color: C.blue   },
      { label: 'Looking Up',                 value: hp.up     || 0, color: C.orange },
      { label: 'Looking Down',               value: hp.down   || 0, color: C.orange },
    ];

    this._checkPage(65);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(...C.navyMid);
    this.doc.text('HEAD DIRECTION DISTRIBUTION', this.L, this.y);
    this.y += 6;

    poses.forEach((p) => {
      this._checkPage(9);
      const v = Math.min(100, Math.max(0, Number(p.value)));
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(...C.text);
      this.doc.text(p.label, this.L, this.y + 4.5);

      this.doc.setFillColor(...C.gray);
      this.doc.rect(this.L + 50, this.y, 100, 5, 'F');
      if (v > 0.2) {
        this.doc.setFillColor(...p.color);
        this.doc.rect(this.L + 50, this.y, v, 5, 'F');
      }
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(...p.color);
      this.doc.text(pct(v), this.L + 155, this.y + 4.5);
      this.y += 9;
    });

    this.y += 3;

    const centerPct = Number(hp.center || 0);
    const narrative = `Head pose data shows the student was looking directly at the screen ${pct(centerPct)} of the session. ${centerPct >= 70 ? 'This strongly suggests consistent on-screen attention.' : centerPct >= 50 ? 'Moderate on-screen gaze with some off-screen activity.' : 'Significant off-screen head movement — possible distraction or discomfort.'} Combined with gaze tracking, this provides a comprehensive picture of physical attention orientation.`;
    this._paragraph(narrative);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // AI ASSESSMENT
  // ═══════════════════════════════════════════════════════════════════════════
  _sectionAssessment(sessionData, metrics) {
    this._sectionTitle('AI-Generated Assessment');

    const d      = sessionData || {};
    const total  = Math.max(metrics?.totalDetectionFrames || 0, 1);
    const eng    = d.engagementScore || 0;
    const avgEng = d.averageEngagement || eng;
    const focPct = ((metrics?.focusCount || 0) / total * 100);
    const sl     = metrics?.sleepCount    || 0;
    const st     = metrics?.stressCount   || 0;
    const co     = metrics?.confusionCount || 0;
    const dur    = d.duration || 0;
    const mins   = Math.floor(dur / 60);
    const secs   = dur % 60;
    const ep     = d.emotionPercentages || {};
    const domEmotion = Object.entries(ep).sort((a, b) => b[1] - a[1])[0]?.[0] || 'neutral';
    const engDist = d.engagementDistribution || { high: 0, medium: 0, low: 0 };

    const level   = eng >= 75 ? 'Excellent' : eng >= 55 ? 'Good' : eng >= 35 ? 'Fair' : 'Poor';
    const lColor  = eng >= 75 ? C.green : eng >= 55 ? C.blue : eng >= 35 ? C.orange : C.red;

    this._checkPage(15);
    this.doc.setFillColor(...lColor);
    this.doc.rect(this.L, this.y, 55, 10, 'F');
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(10);
    this.doc.setTextColor(...C.white);
    this.doc.text(`ASSESSMENT: ${level.toUpperCase()}`, this.L + 27.5, this.y + 7, { align: 'center' });
    this.y += 15;

    const paras = [
      `This ${mins}m ${secs}s monitoring session yielded an average engagement score of ${avgEng.toFixed(1)}/100 with a peak of ${eng.toFixed(1)}/100. The student spent ${pct(engDist.high)} of the session in the high-engagement zone (score ≥ 75), ${pct(engDist.medium)} in the moderate zone (40–74), and ${pct(engDist.low)} in the low-engagement zone (below 40).`,
      `Focus analysis indicates a ${pct(focPct)} on-screen focus rate. The dominant emotional state was ${domEmotion} (${pct(Number(ep[domEmotion] || 0))} average). ${Number(ep.happy || 0) + Number(ep.neutral || 0) > 60 ? 'The session was emotionally constructive, with positive or neutral states dominating.' : 'The elevated presence of negative emotional states (sad, angry, fearful) may indicate underlying factors affecting performance.'}`,
      sl > 0 || st > 0 || co > 0
        ? `Behavioral flags: ${sl > 0 ? `${sl} drowsiness event(s)` : ''} ${st > 0 ? `${st} stress event(s)` : ''} ${co > 0 ? `${co} confusion event(s)` : ''}. ${sl > 5 || st > 5 ? 'These indicators suggest the student may need additional support.' : 'These were minor and should be monitored going forward.'}`
        : 'No significant behavioral flags were detected. The student maintained steady composure throughout the session — a positive indicator of wellbeing and readiness to learn.',
    ].filter(Boolean);

    paras.forEach(p => this._paragraph(p));
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // RECOMMENDATIONS
  // ═══════════════════════════════════════════════════════════════════════════
  _sectionRecommendations(metrics, sessionData, eventLogger) {
    this._sectionTitle('Recommendations & Action Items');

    const total  = Math.max(metrics?.totalDetectionFrames || 0, 1);
    const focPct = ((metrics?.focusCount || 0) / total * 100);
    const sl     = metrics?.sleepCount    || 0;
    const st     = metrics?.stressCount   || 0;
    const co     = metrics?.confusionCount || 0;
    const eng    = sessionData?.engagementScore || 0;
    const ep     = sessionData?.emotionPercentages || {};

    const recs = [];

    // Engagement
    if (eng >= 80) {
      recs.push({ pri: 'LOW',    color: C.green,  text: 'Maintain the current teaching approach — the student is performing at a high level.' });
    } else if (eng >= 55) {
      recs.push({ pri: 'MEDIUM', color: C.orange, text: 'Introduce brief comprehension checks every 10–15 minutes to sustain engagement.' });
    } else {
      recs.push({ pri: 'HIGH',   color: C.red,    text: 'Shift to interactive or activity-based learning to boost engagement significantly.' });
    }

    // Focus
    if (focPct < 50) {
      recs.push({ pri: 'HIGH',   color: C.red,    text: `Focus rate of ${pct(focPct)} is below acceptable threshold. Consider reducing distractions in the learning environment.` });
    } else if (focPct < 70) {
      recs.push({ pri: 'MEDIUM', color: C.orange, text: 'Moderate focus detected. Structured activities with clear objectives may improve on-task behaviour.' });
    }

    // Sleep
    if (sl > 5) {
      recs.push({ pri: 'HIGH',   color: C.red,    text: `${sl} drowsiness events detected — schedule a break immediately and investigate potential fatigue factors.` });
    } else if (sl > 0) {
      recs.push({ pri: 'MEDIUM', color: C.orange, text: 'Mild drowsiness observed. Ensure adequate rest before future sessions.' });
    }

    // Stress
    if (st > 5) {
      recs.push({ pri: 'HIGH',   color: C.red,    text: `High stress load (${st} events). Conduct a one-on-one check-in with the student to identify stressors.` });
    } else if (st > 0) {
      recs.push({ pri: 'MEDIUM', color: C.orange, text: 'Low-level stress indicators present. Monitor in subsequent sessions.' });
    }

    // Confusion
    if (co > 5) {
      recs.push({ pri: 'HIGH',   color: C.red,    text: 'Repeated confusion signals suggest a content gap. Review last covered topic with the student before moving forward.' });
    } else if (co > 0) {
      recs.push({ pri: 'LOW',    color: C.green,  text: 'Minor confusion noted. A brief Q&A check at the start of the next session is advisable.' });
    }

    // Positive emotions
    if (Number(ep.happy || 0) > 30) {
      recs.push({ pri: 'LOW',    color: C.green,  text: `Elevated happy expression (${pct(ep.happy)}) indicates the student is enjoying the session. Replicate the teaching style in future sessions.` });
    }

    if (recs.length === 0) {
      recs.push({ pri: 'LOW', color: C.green, text: 'All metrics within normal range — continue current approach.' });
    }

    // Sort by priority HIGH → MEDIUM → LOW
    const priOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };
    recs.sort((a, b) => priOrder[a.pri] - priOrder[b.pri]);

    recs.forEach((r, i) => {
      this._checkPage(14);
      const ry = this.y;

      // Priority badge
      this.doc.setFillColor(...r.color);
      this.doc.rect(this.L, ry, 18, 7, 'F');
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(6.5);
      this.doc.setTextColor(...C.white);
      this.doc.text(r.pri, this.L + 9, ry + 5, { align: 'center' });

      // Number
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(9);
      this.doc.setTextColor(...C.navyMid);
      this.doc.text(`${i + 1}.`, this.L + 21, ry + 5.5);

      // Text
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(9.5);
      this.doc.setTextColor(...C.text);
      const lines = this.doc.splitTextToSize(r.text, this.CW - 30);
      this.doc.text(lines, this.L + 28, ry + 5.5);

      this.y += Math.max(lines.length * 5.2, 9) + 4;
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // STAMP FOOTER ON EVERY PAGE
  // ═══════════════════════════════════════════════════════════════════════════
  _stampFooters() {
    const n = this.doc.internal.getNumberOfPages();
    for (let p = 1; p <= n; p++) {
      this.doc.setPage(p);
      if (p === 1) continue; // cover page has its own footer

      const fy = this.H - 9;
      this.doc.setDrawColor(...C.gray);
      this.doc.setLineWidth(0.3);
      this.doc.line(this.L, fy - 2, this.W - this.L, fy - 2);

      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(7);
      this.doc.setTextColor(...C.muted);
      this.doc.text(`AI Smart Classroom Monitor  |  Report ${this._rid}  |  ${this._now.toLocaleDateString()}`, this.L, fy + 2);
      this.doc.text(`Page ${p} of ${n}`, this.W - this.L, fy + 2, { align: 'right' });
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // HELPERS
  // ═══════════════════════════════════════════════════════════════════════════
  _pageHeader(title, subtitle) {
    this.doc.setFillColor(...C.navy);
    this.doc.rect(0, 0, this.W, 22, 'F');
    this.doc.setFillColor(...C.blue);
    this.doc.rect(0, 22, this.W, 1.2, 'F');

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(13);
    this.doc.setTextColor(...C.white);
    this.doc.text(title.toUpperCase(), this.L, 13);

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(7.5);
    this.doc.setTextColor(...C.muted);
    this.doc.text(subtitle, this.W - this.L, 13, { align: 'right' });

    this.y = 30;
  }

  _sectionTitle(title) {
    this._checkPage(16);
    this.doc.setFillColor(...C.bgBlue);
    this.doc.rect(this.L, this.y, this.CW, 9, 'F');
    this.doc.setFillColor(...C.blue);
    this.doc.rect(this.L, this.y, 3, 9, 'F');
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(...C.navy);
    this.doc.text(title.toUpperCase(), this.L + 6, this.y + 6.2);
    this.y += 14;
  }

  _miniTableHeader(cols) {
    this._checkPage(10);
    const cw = this.CW / cols.length;
    this.doc.setFillColor(...C.navy);
    this.doc.rect(this.L, this.y, this.CW, 7, 'F');
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(7);
    this.doc.setTextColor(...C.white);
    cols.forEach((h, i) => this.doc.text(h, this.L + 3 + i * cw, this.y + 5));
    this.y += 7;
  }

  _miniTableRow(cells, idx, colors = []) {
    this._checkPage(8);
    const cw = this.CW / cells.length;
    this.doc.setFillColor(...(idx % 2 === 0 ? C.bgLight : C.white));
    this.doc.rect(this.L, this.y, this.CW, 7, 'F');
    this.doc.setDrawColor(...C.gray);
    this.doc.setLineWidth(0.2);
    this.doc.line(this.L, this.y + 7, this.L + this.CW, this.y + 7);
    cells.forEach((cell, i) => {
      this.doc.setFont('helvetica', colors[i] ? 'bold' : 'normal');
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(...(colors[i] || C.text));
      this.doc.text(String(cell), this.L + 3 + i * cw, this.y + 5);
    });
    this.y += 7;
  }

  _paragraph(text) {
    this._checkPage(18);
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(...C.text);
    const lines = this.doc.splitTextToSize(text, this.CW);
    this.doc.text(lines, this.L, this.y);
    this.y += lines.length * 5.2 + 5;
  }

  _checkPage(needed = 10) {
    if (this.y + needed > this.H - 14) {
      this.doc.addPage();
      this.y = 14;
    }
  }

  _buildSummaryText(sessionData, metrics) {
    const d      = sessionData || {};
    const total  = Math.max(metrics?.totalDetectionFrames || 0, 1);
    const eng    = d.engagementScore || 0;
    const avgEng = d.averageEngagement || eng;
    const focPct = ((metrics?.focusCount || 0) / total * 100);
    const dur    = d.duration || 0;
    const mins   = Math.floor(dur / 60);
    const secs   = dur % 60;
    const sl     = metrics?.sleepCount    || 0;
    const st     = metrics?.stressCount   || 0;

    return `This monitoring session lasted ${mins} minutes and ${secs} seconds, analysing ${total.toLocaleString()} frames at the configured detection rate. The student achieved a peak engagement score of ${eng.toFixed(1)}/100 with a session average of ${avgEng.toFixed(1)}/100. On-screen focus was maintained for ${pct(focPct)} of the session. ${sl > 0 ? `Drowsiness was detected ${sl} time(s). ` : ''}${st > 0 ? `Stress indicators were flagged ${st} time(s). ` : ''}Refer to the detailed sections below for a full breakdown of all metrics, trends, and recommendations.`;
  }
}
