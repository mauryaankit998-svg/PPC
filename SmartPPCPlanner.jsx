import { useState, useEffect, useRef, useCallback } from "react";

// ─── MOCK DATA GENERATOR ─────────────────────────────────────────────────────

const WORK_CENTERS = [
  { id: "WC01", name: "CNC Machining", capacity: 480, shift: "3-Shift" },
  { id: "WC02", name: "Welding Bay", capacity: 320, shift: "2-Shift" },
  { id: "WC03", name: "Assembly Line A", capacity: 480, shift: "3-Shift" },
  { id: "WC04", name: "Assembly Line B", capacity: 480, shift: "3-Shift" },
  { id: "WC05", name: "Painting Booth", capacity: 160, shift: "1-Shift" },
  { id: "WC06", name: "Quality Control", capacity: 320, shift: "2-Shift" },
  { id: "WC07", name: "Sheet Metal Press", capacity: 480, shift: "3-Shift" },
  { id: "WC08", name: "Hydraulics Bay", capacity: 240, shift: "2-Shift" },
  { id: "WC09", name: "Heat Treatment", capacity: 160, shift: "1-Shift" },
  { id: "WC10", name: "Packaging Line", capacity: 320, shift: "2-Shift" },
];

const MATERIALS = [
  { code: "RM-1001", desc: "MS Flat Bar 50x10mm", unit: "KG", category: "Raw Material" },
  { code: "RM-1002", desc: "HR Sheet 3mm", unit: "KG", category: "Raw Material" },
  { code: "RM-1003", desc: "Aluminum Rod 25mm", unit: "KG", category: "Raw Material" },
  { code: "RM-1004", desc: "Stainless Steel Pipe 2\"", unit: "MTR", category: "Raw Material" },
  { code: "RM-1005", desc: "Copper Wire 2.5mm", unit: "KG", category: "Raw Material" },
  { code: "CM-2001", desc: "Bearing 6205 ZZ", unit: "NOS", category: "Component" },
  { code: "CM-2002", desc: "Seal Kit 45mm", unit: "SET", category: "Component" },
  { code: "CM-2003", desc: "Hydraulic Cylinder 100mm", unit: "NOS", category: "Component" },
  { code: "CM-2004", desc: "Electric Motor 5HP", unit: "NOS", category: "Component" },
  { code: "CM-2005", desc: "Gearbox 1:20 Ratio", unit: "NOS", category: "Component" },
  { code: "FG-3001", desc: "Pump Assembly PA-100", unit: "NOS", category: "Finished Good" },
  { code: "FG-3002", desc: "Valve Block VB-50", unit: "NOS", category: "Finished Good" },
  { code: "FG-3003", desc: "Hydraulic Unit HU-200", unit: "NOS", category: "Finished Good" },
  { code: "FG-3004", desc: "Control Panel CP-10", unit: "NOS", category: "Finished Good" },
  { code: "FG-3005", desc: "Conveyor Drive CD-30", unit: "NOS", category: "Finished Good" },
  { code: "PM-4001", desc: "Welding Wire ER70S-6", unit: "KG", category: "Packing" },
  { code: "PM-4002", desc: "Paint Primer Grey", unit: "LTR", category: "Packing" },
  { code: "PM-4003", desc: "Epoxy Coating", unit: "LTR", category: "Packing" },
  { code: "PM-4004", desc: "Wooden Pallet 1200x1000", unit: "NOS", category: "Packing" },
  { code: "PM-4005", desc: "Stretch Film 500mm", unit: "ROLL", category: "Packing" },
];

const STATUSES = ["Created", "Released", "In-Process", "Partially Confirmed", "Confirmed", "Delayed", "On-Hold"];

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}
function fmtDate(d) {
  return d.toISOString().split("T")[0];
}
function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

const today = new Date();
const past30 = addDays(today, -30);
const future30 = addDays(today, 30);

function generateOrders() {
  return Array.from({ length: 100 }, (_, i) => {
    const mat = MATERIALS[Math.floor(Math.random() * MATERIALS.length)];
    const wc = WORK_CENTERS[Math.floor(Math.random() * WORK_CENTERS.length)];
    const start = randomDate(past30, future30);
    const duration = Math.floor(Math.random() * 14) + 1;
    const end = addDays(start, duration);
    const qty = Math.floor(Math.random() * 200) + 10;
    const confirmedQty = Math.floor(Math.random() * qty);
    const statusIdx = Math.floor(Math.random() * STATUSES.length);
    const isDelayed = end < today && !["Confirmed"].includes(STATUSES[statusIdx]);
    return {
      id: `PO-2025-${String(1000 + i).padStart(4, "0")}`,
      material: mat.code,
      description: mat.desc,
      quantity: qty,
      confirmedQty,
      unit: mat.unit,
      startDate: fmtDate(start),
      endDate: fmtDate(end),
      status: isDelayed ? "Delayed" : STATUSES[statusIdx],
      workCenter: wc.id,
      workCenterName: wc.name,
      plant: "PL01",
      priority: ["High", "Medium", "Low"][Math.floor(Math.random() * 3)],
      plannedHours: Math.floor(Math.random() * 48) + 2,
      actualHours: Math.floor(Math.random() * 40),
      customer: ["Tata Motors", "L&T", "Siemens", "ABB", "Bosch", "BHEL", "Thermax"][Math.floor(Math.random() * 7)],
    };
  });
}

function generateShortages(orders) {
  return MATERIALS.slice(0, 15).map((mat, i) => {
    const required = Math.floor(Math.random() * 500) + 50;
    const available = Math.floor(Math.random() * required * 1.2);
    const short = Math.max(0, required - available);
    return {
      id: mat.code,
      material: mat.code,
      description: mat.desc,
      unit: mat.unit,
      required,
      available,
      short,
      leadTime: Math.floor(Math.random() * 14) + 1,
      supplier: ["ABC Steels", "XYZ Components", "PQR Traders", "DEF Industries"][Math.floor(Math.random() * 4)],
      recommendation: short > 0
        ? (short > required * 0.5 ? "Expedite Purchase" : "Reschedule Production")
        : "OK",
    };
  });
}

function generateCapacity(orders) {
  return WORK_CENTERS.map((wc) => {
    const wcOrders = orders.filter((o) => o.workCenter === wc.id);
    const plannedHrs = wcOrders.reduce((s, o) => s + o.plannedHours, 0);
    const utilization = Math.round((plannedHrs / wc.capacity) * 100);
    return {
      ...wc,
      plannedHours: plannedHrs,
      orderCount: wcOrders.length,
      utilization: Math.min(utilization, 150),
      status: utilization > 100 ? "Overloaded" : utilization > 75 ? "Balanced" : "Underloaded",
    };
  });
}

// ─── ICONS ────────────────────────────────────────────────────────────────────

const Icon = ({ name, size = 16, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {name === "dashboard" && <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>}
    {name === "orders" && <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></>}
    {name === "shortage" && <><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></>}
    {name === "capacity" && <><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></>}
    {name === "schedule" && <><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>}
    {name === "delay" && <><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>}
    {name === "import" && <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>}
    {name === "ai" && <><path d="M12 2a10 10 0 1 0 10 10"/><path d="M12 6v6l4 2"/><circle cx="18" cy="6" r="3"/></>}
    {name === "sun" && <><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></>}
    {name === "moon" && <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>}
    {name === "search" && <><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></>}
    {name === "plus" && <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>}
    {name === "edit" && <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></>}
    {name === "trash" && <><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></>}
    {name === "close" && <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>}
    {name === "check" && <polyline points="20 6 9 17 4 12"/>}
    {name === "filter" && <><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></>}
    {name === "send" && <><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></>}
    {name === "bot" && <><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></>}
    {name === "drag" && <><line x1="8" y1="6" x2="8" y2="6.01"/><line x1="16" y1="6" x2="16" y2="6.01"/><line x1="8" y1="12" x2="8" y2="12.01"/><line x1="16" y1="12" x2="16" y2="12.01"/><line x1="8" y1="18" x2="8" y2="18.01"/><line x1="16" y1="18" x2="16" y2="18.01"/></>}
    {name === "alert" && <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></>}
    {name === "refresh" && <><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></>}
  </svg>
);

// ─── CHART COMPONENTS ─────────────────────────────────────────────────────────

function MiniBarChart({ data, color = "#3b82f6", height = 48 }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", height: "100%", justifyContent: "flex-end" }}>
          <div style={{ width: "100%", height: `${(d.value / max) * 100}%`, background: color, borderRadius: "2px 2px 0 0", opacity: i === data.length - 1 ? 1 : 0.5, minHeight: 2 }} />
        </div>
      ))}
    </div>
  );
}

function DonutChart({ value, max = 100, color, size = 80 }) {
  const pct = Math.min((value / max) * 100, 100);
  const r = 30, cx = 40, cy = 40;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - pct / 100);
  return (
    <svg width={size} height={size} viewBox="0 0 80 80">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e5e7eb" strokeWidth="8" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="8" strokeDasharray={circumference} strokeDashoffset={dashOffset} strokeLinecap="round" transform={`rotate(-90 ${cx} ${cy})`} />
      <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle" fontSize="13" fontWeight="600" fill={color}>{Math.round(pct)}%</text>
    </svg>
  );
}

function HorizontalBar({ value, max, color }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div style={{ flex: 1, background: "#e5e7eb", borderRadius: 4, height: 8, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 4, transition: "width 0.4s ease" }} />
    </div>
  );
}

// ─── SHARED UI ─────────────────────────────────────────────────────────────────

function Badge({ label, color = "blue" }) {
  const colors = {
    blue: { bg: "#dbeafe", text: "#1d4ed8" },
    green: { bg: "#dcfce7", text: "#15803d" },
    red: { bg: "#fee2e2", text: "#b91c1c" },
    yellow: { bg: "#fef9c3", text: "#a16207" },
    orange: { bg: "#ffedd5", text: "#c2410c" },
    gray: { bg: "#f3f4f6", text: "#6b7280" },
    purple: { bg: "#ede9fe", text: "#7c3aed" },
    cyan: { bg: "#cffafe", text: "#0e7490" },
  };
  const c = colors[color] || colors.gray;
  return (
    <span style={{ background: c.bg, color: c.text, fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 4, whiteSpace: "nowrap" }}>
      {label}
    </span>
  );
}

function StatusBadge({ status }) {
  const map = {
    Created: "gray", Released: "blue", "In-Process": "cyan", "Partially Confirmed": "yellow",
    Confirmed: "green", Delayed: "red", "On-Hold": "orange",
  };
  return <Badge label={status} color={map[status] || "gray"} />;
}

function PriorityBadge({ p }) {
  return <Badge label={p} color={p === "High" ? "red" : p === "Medium" ? "yellow" : "green"} />;
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "var(--modal-bg)", border: "1px solid var(--border)", borderRadius: 12, width: wide ? 720 : 500, maxWidth: "100%", maxHeight: "90vh", overflow: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "var(--text)" }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", padding: 4 }}><Icon name="close" /></button>
        </div>
        <div style={{ padding: "20px" }}>{children}</div>
      </div>
    </div>
  );
}

function Input({ label, value, onChange, type = "text", required }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-muted)", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}{required && <span style={{ color: "#ef4444" }}>*</span>}
      </label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)}
        style={{ width: "100%", padding: "8px 12px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--input-bg)", color: "var(--text)", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
    </div>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--text-muted)", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        style={{ width: "100%", padding: "8px 12px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--input-bg)", color: "var(--text)", fontSize: 14, outline: "none" }}>
        {options.map((o) => <option key={o.value || o} value={o.value || o}>{o.label || o}</option>)}
      </select>
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────

function Dashboard({ orders, shortages, capacity }) {
  const total = orders.length;
  const released = orders.filter((o) => o.status === "Released").length;
  const delayed = orders.filter((o) => o.status === "Delayed").length;
  const inProcess = orders.filter((o) => o.status === "In-Process").length;
  const confirmed = orders.filter((o) => o.status === "Confirmed").length;
  const shortItems = shortages.filter((s) => s.short > 0).length;
  const overloaded = capacity.filter((c) => c.utilization > 100).length;
  const avgUtil = Math.round(capacity.reduce((s, c) => s + c.utilization, 0) / capacity.length);
  const todayTarget = orders.filter((o) => o.endDate === fmtDate(today)).reduce((s, o) => s + o.quantity, 0);
  const todayActual = orders.filter((o) => o.endDate === fmtDate(today)).reduce((s, o) => s + o.confirmedQty, 0);

  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6);
    const dayOrders = orders.filter((o) => o.startDate === fmtDate(d));
    return { label: ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()], value: dayOrders.reduce((s, o) => s + o.quantity, 0) };
  });

  const statusCounts = STATUSES.map((s) => ({ label: s, value: orders.filter((o) => o.status === s).length }));

  const kpis = [
    { label: "Total Orders", value: total, sub: `${inProcess} in process`, color: "#3b82f6", icon: "orders" },
    { label: "Released Orders", value: released, sub: "Awaiting production", color: "#8b5cf6", icon: "orders" },
    { label: "Delayed Orders", value: delayed, sub: `${Math.round((delayed/total)*100)}% of total`, color: "#ef4444", icon: "delay" },
    { label: "Material Shortages", value: shortItems, sub: "Materials below requirement", color: "#f59e0b", icon: "shortage" },
    { label: "Avg Capacity Util.", value: `${avgUtil}%`, sub: `${overloaded} overloaded WCs`, color: overloaded > 2 ? "#ef4444" : "#10b981", icon: "capacity" },
    { label: "Confirmed Orders", value: confirmed, sub: `${Math.round((confirmed/total)*100)}% completion rate`, color: "#10b981", icon: "check" },
  ];

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 24 }}>
        {kpis.map((k) => (
          <div key={k.label} style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 10, padding: "16px 18px", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: 0, left: 0, width: 4, height: "100%", background: k.color, borderRadius: "10px 0 0 10px" }} />
            <div style={{ paddingLeft: 8 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 4, fontWeight: 500 }}>{k.label}</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: k.color, lineHeight: 1.1 }}>{k.value}</div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>{k.sub}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 24 }}>
        {/* Today Target */}
        <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 10, padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 14 }}>Today's Production</div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
            <div><div style={{ fontSize: 11, color: "var(--text-muted)" }}>Target</div><div style={{ fontSize: 22, fontWeight: 700, color: "#3b82f6" }}>{todayTarget.toLocaleString()}</div></div>
            <div style={{ textAlign: "right" }}><div style={{ fontSize: 11, color: "var(--text-muted)" }}>Actual</div><div style={{ fontSize: 22, fontWeight: 700, color: "#10b981" }}>{todayActual.toLocaleString()}</div></div>
          </div>
          <HorizontalBar value={todayActual} max={todayTarget || 1} color="#10b981" />
          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>{todayTarget > 0 ? Math.round((todayActual/todayTarget)*100) : 0}% achieved</div>
        </div>

        {/* Weekly trend */}
        <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 10, padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 14 }}>7-Day Order Volume</div>
          <MiniBarChart data={weeklyData} color="#3b82f6" height={60} />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
            {weeklyData.map((d, i) => <div key={i} style={{ fontSize: 10, color: "var(--text-muted)", textAlign: "center" }}>{d.label}</div>)}
          </div>
        </div>

        {/* Capacity donuts */}
        <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 10, padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 10 }}>Capacity Overview</div>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <div style={{ textAlign: "center" }}>
              <DonutChart value={capacity.filter(c=>c.utilization>100).length} max={capacity.length} color="#ef4444" size={64} />
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Overloaded</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <DonutChart value={capacity.filter(c=>c.utilization>=75&&c.utilization<=100).length} max={capacity.length} color="#f59e0b" size={64} />
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Balanced</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <DonutChart value={capacity.filter(c=>c.utilization<75).length} max={capacity.length} color="#10b981" size={64} />
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Underloaded</div>
            </div>
          </div>
        </div>
      </div>

      {/* Status distribution + Top delayed */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 10, padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 14 }}>Order Status Breakdown</div>
          {statusCounts.map((s) => (
            <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <div style={{ width: 90, fontSize: 12, color: "var(--text-muted)", flexShrink: 0 }}>{s.label}</div>
              <HorizontalBar value={s.value} max={total} color={
                s.label === "Delayed" ? "#ef4444" : s.label === "Confirmed" ? "#10b981" : s.label === "In-Process" ? "#3b82f6" : "#6b7280"
              } />
              <div style={{ width: 28, fontSize: 12, fontWeight: 600, color: "var(--text)", textAlign: "right" }}>{s.value}</div>
            </div>
          ))}
        </div>

        <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 10, padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 14 }}>Critical Alerts</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {orders.filter(o=>o.status==="Delayed").slice(0,5).map(o=>(
              <div key={o.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: "#fee2e2", borderRadius: 6, border: "1px solid #fecaca" }}>
                <Icon name="alert" size={14} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#991b1b" }}>{o.id} — {o.description.substring(0,30)}</div>
                  <div style={{ fontSize: 11, color: "#b91c1c" }}>Due: {o.endDate} · {o.workCenterName}</div>
                </div>
              </div>
            ))}
            {shortages.filter(s=>s.short>0).slice(0,2).map(s=>(
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: "#fef9c3", borderRadius: 6, border: "1px solid #fde047" }}>
                <Icon name="shortage" size={14} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#854d0e" }}>{s.material} — Short by {s.short} {s.unit}</div>
                  <div style={{ fontSize: 11, color: "#a16207" }}>{s.recommendation}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── PRODUCTION ORDERS ────────────────────────────────────────────────────────

function ProductionOrders({ orders, setOrders }) {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterPriority, setFilterPriority] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editOrder, setEditOrder] = useState(null);
  const [page, setPage] = useState(1);
  const PER_PAGE = 15;

  const empty = { id: "", material: "", description: "", quantity: "", unit: "NOS", startDate: fmtDate(today), endDate: fmtDate(addDays(today, 7)), status: "Created", workCenter: "WC01", priority: "Medium", customer: "", plant: "PL01", plannedHours: "", actualHours: 0, confirmedQty: 0 };
  const [form, setForm] = useState(empty);

  const filtered = orders.filter((o) => {
    const q = search.toLowerCase();
    const match = !q || o.id.toLowerCase().includes(q) || o.material.toLowerCase().includes(q) || o.description.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q);
    const sMatch = filterStatus === "All" || o.status === filterStatus;
    const pMatch = filterPriority === "All" || o.priority === filterPriority;
    return match && sMatch && pMatch;
  });

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  function openAdd() { setForm({ ...empty, id: `PO-2025-${String(1100 + orders.length).padStart(4,"0")}` }); setEditOrder(null); setShowModal(true); }
  function openEdit(o) { setForm({ ...o }); setEditOrder(o.id); setShowModal(true); }
  function save() {
    if (!form.id || !form.material || !form.quantity) return;
    if (editOrder) setOrders((prev) => prev.map((o) => o.id === editOrder ? { ...form, quantity: Number(form.quantity), plannedHours: Number(form.plannedHours) } : o));
    else setOrders((prev) => [...prev, { ...form, quantity: Number(form.quantity), plannedHours: Number(form.plannedHours) }]);
    setShowModal(false);
  }
  function del(id) { if (window.confirm("Delete this order?")) setOrders((prev) => prev.filter((o) => o.id !== id)); }

  const f = (k) => (v) => setForm((prev) => ({ ...prev, [k]: v }));

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
          <Icon name="search" size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          <input placeholder="Search orders, material, customer..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ width: "100%", padding: "8px 10px 8px 32px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--input-bg)", color: "var(--text)", fontSize: 13, boxSizing: "border-box" }} />
        </div>
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          style={{ padding: "8px 12px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--input-bg)", color: "var(--text)", fontSize: 13 }}>
          <option value="All">All Status</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filterPriority} onChange={(e) => { setFilterPriority(e.target.value); setPage(1); }}
          style={{ padding: "8px 12px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--input-bg)", color: "var(--text)", fontSize: 13 }}>
          <option value="All">All Priority</option>
          {["High","Medium","Low"].map(p=><option key={p}>{p}</option>)}
        </select>
        <button onClick={openAdd} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "#3b82f6", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
          <Icon name="plus" size={14} />Add Order
        </button>
      </div>

      <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>{filtered.length} orders found</div>

      <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "var(--table-head)", borderBottom: "2px solid var(--border)" }}>
                {["Order No","Material","Description","Qty","Start","End","Status","Priority","Work Center","Customer","Actions"].map((h) => (
                  <th key={h} style={{ padding: "10px 12px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paged.map((o, i) => (
                <tr key={o.id} style={{ borderBottom: "1px solid var(--border)", background: i % 2 === 0 ? "transparent" : "var(--row-alt)" }}>
                  <td style={{ padding: "9px 12px", fontWeight: 600, color: "#3b82f6", whiteSpace: "nowrap" }}>{o.id}</td>
                  <td style={{ padding: "9px 12px", color: "var(--text-muted)", whiteSpace: "nowrap" }}>{o.material}</td>
                  <td style={{ padding: "9px 12px", maxWidth: 180 }}><div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={o.description}>{o.description}</div></td>
                  <td style={{ padding: "9px 12px", fontWeight: 600 }}>{o.quantity} {o.unit}</td>
                  <td style={{ padding: "9px 12px", whiteSpace: "nowrap", color: "var(--text-muted)" }}>{o.startDate}</td>
                  <td style={{ padding: "9px 12px", whiteSpace: "nowrap", color: o.endDate < fmtDate(today) && o.status !== "Confirmed" ? "#ef4444" : "var(--text-muted)" }}>{o.endDate}</td>
                  <td style={{ padding: "9px 12px" }}><StatusBadge status={o.status} /></td>
                  <td style={{ padding: "9px 12px" }}><PriorityBadge p={o.priority} /></td>
                  <td style={{ padding: "9px 12px", whiteSpace: "nowrap", color: "var(--text-muted)" }}>{o.workCenterName}</td>
                  <td style={{ padding: "9px 12px", whiteSpace: "nowrap" }}>{o.customer}</td>
                  <td style={{ padding: "9px 12px", whiteSpace: "nowrap" }}>
                    <button onClick={() => openEdit(o)} style={{ background: "none", border: "none", cursor: "pointer", color: "#3b82f6", padding: 4, marginRight: 4 }}><Icon name="edit" size={14} /></button>
                    <button onClick={() => del(o.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#ef4444", padding: 4 }}><Icon name="trash" size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", borderTop: "1px solid var(--border)" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Page {page} of {totalPages}</div>
          <div style={{ display: "flex", gap: 6 }}>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map(p=>(
              <button key={p} onClick={()=>setPage(p)} style={{ padding: "4px 10px", border: "1px solid var(--border)", borderRadius: 4, background: p===page?"#3b82f6":"var(--input-bg)", color: p===page?"#fff":"var(--text)", cursor: "pointer", fontSize: 12 }}>{p}</button>
            ))}
          </div>
        </div>
      </div>

      {showModal && (
        <Modal title={editOrder ? "Edit Production Order" : "New Production Order"} onClose={() => setShowModal(false)} wide>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
            <Input label="Order No" value={form.id} onChange={f("id")} required />
            <Select label="Material Code" value={form.material} onChange={(v)=>{ const m=MATERIALS.find(m=>m.code===v); f("material")(v); f("description")(m?.desc||form.description); f("unit")(m?.unit||form.unit); }} options={MATERIALS.map(m=>({value:m.code,label:`${m.code} - ${m.desc}`}))} />
            <Input label="Description" value={form.description} onChange={f("description")} />
            <Input label="Quantity" value={form.quantity} onChange={f("quantity")} type="number" required />
            <Input label="Unit" value={form.unit} onChange={f("unit")} />
            <Input label="Start Date" value={form.startDate} onChange={f("startDate")} type="date" />
            <Input label="End Date" value={form.endDate} onChange={f("endDate")} type="date" />
            <Select label="Status" value={form.status} onChange={f("status")} options={STATUSES} />
            <Select label="Priority" value={form.priority} onChange={f("priority")} options={["High","Medium","Low"]} />
            <Select label="Work Center" value={form.workCenter} onChange={(v)=>{ const wc=WORK_CENTERS.find(w=>w.id===v); f("workCenter")(v); f("workCenterName")(wc?.name||""); }} options={WORK_CENTERS.map(w=>({value:w.id,label:`${w.id} - ${w.name}`}))} />
            <Input label="Customer" value={form.customer} onChange={f("customer")} />
            <Input label="Planned Hours" value={form.plannedHours} onChange={f("plannedHours")} type="number" />
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
            <button onClick={() => setShowModal(false)} style={{ padding: "8px 20px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--input-bg)", color: "var(--text)", cursor: "pointer" }}>Cancel</button>
            <button onClick={save} style={{ padding: "8px 20px", background: "#3b82f6", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>Save Order</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── MATERIAL SHORTAGE ────────────────────────────────────────────────────────

function MaterialShortage({ shortages, setShortages }) {
  const [search, setSearch] = useState("");
  const filtered = shortages.filter(s => !search || s.material.toLowerCase().includes(search.toLowerCase()) || s.description.toLowerCase().includes(search.toLowerCase()));
  const totalShort = shortages.filter(s=>s.short>0).length;

  function updateRec(id, rec) {
    setShortages(prev => prev.map(s => s.id === id ? { ...s, recommendation: rec } : s));
  }

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 20 }}>
        {[
          { label: "Total Materials", value: shortages.length, color: "#3b82f6" },
          { label: "Short Materials", value: totalShort, color: "#ef4444" },
          { label: "Critical (>50%)", value: shortages.filter(s=>(s.short/s.required)>0.5).length, color: "#f59e0b" },
          { label: "OK Status", value: shortages.filter(s=>s.short===0).length, color: "#10b981" },
        ].map(k=>(
          <div key={k.label} style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "14px 16px" }}>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{k.label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <input placeholder="Search material..." value={search} onChange={e=>setSearch(e.target.value)}
            style={{ width: "100%", padding: "8px 10px 8px 32px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--input-bg)", color: "var(--text)", fontSize: 13, boxSizing: "border-box" }} />
        </div>
      </div>

      <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "var(--table-head)", borderBottom: "2px solid var(--border)" }}>
              {["Material","Description","Unit","Required","Available","Short Qty","Short %","Lead Time","Supplier","Recommendation","Action"].map(h=>(
                <th key={h} style={{ padding: "10px 12px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", whiteSpace: "nowrap" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((s,i)=>{
              const pct = s.required > 0 ? Math.round((s.short/s.required)*100) : 0;
              const isShort = s.short > 0;
              const isCritical = pct > 50;
              return (
                <tr key={s.id} style={{ borderBottom: "1px solid var(--border)", background: isCritical ? "rgba(239,68,68,0.05)" : isShort ? "rgba(245,158,11,0.05)" : "transparent" }}>
                  <td style={{ padding: "9px 12px", fontWeight: 600, color: "#3b82f6", whiteSpace: "nowrap" }}>{s.material}</td>
                  <td style={{ padding: "9px 12px", maxWidth: 160 }}><div style={{ overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }} title={s.description}>{s.description}</div></td>
                  <td style={{ padding: "9px 12px", color: "var(--text-muted)" }}>{s.unit}</td>
                  <td style={{ padding: "9px 12px", fontWeight: 600 }}>{s.required}</td>
                  <td style={{ padding: "9px 12px", color: isShort?"#ef4444":"#10b981", fontWeight: 600 }}>{s.available}</td>
                  <td style={{ padding: "9px 12px", fontWeight: 700, color: isCritical?"#ef4444":isShort?"#f59e0b":"#10b981" }}>{s.short > 0 ? s.short : "—"}</td>
                  <td style={{ padding: "9px 12px" }}>
                    {isShort && <div style={{ display:"flex",alignItems:"center",gap:6 }}>
                      <div style={{ width:50,height:6,background:"#e5e7eb",borderRadius:3,overflow:"hidden" }}>
                        <div style={{ height:"100%",width:`${Math.min(pct,100)}%`,background:isCritical?"#ef4444":"#f59e0b",borderRadius:3 }}/>
                      </div>
                      <span style={{ fontSize:11,color:isCritical?"#ef4444":"#f59e0b",fontWeight:600 }}>{pct}%</span>
                    </div>}
                  </td>
                  <td style={{ padding: "9px 12px", color: "var(--text-muted)" }}>{s.leadTime}d</td>
                  <td style={{ padding: "9px 12px", maxWidth: 120 }}><div style={{ overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{s.supplier}</div></td>
                  <td style={{ padding: "9px 12px" }}>
                    {isShort ? (
                      <Badge label={s.recommendation} color={s.recommendation==="Expedite Purchase"?"red":s.recommendation==="Reschedule Production"?"yellow":"blue"} />
                    ) : <Badge label="OK" color="green" />}
                  </td>
                  <td style={{ padding: "9px 12px" }}>
                    {isShort && (
                      <select value={s.recommendation} onChange={e=>updateRec(s.id,e.target.value)}
                        style={{ fontSize:11,padding:"3px 6px",border:"1px solid var(--border)",borderRadius:4,background:"var(--input-bg)",color:"var(--text)" }}>
                        {["Expedite Purchase","Alternate Material","Reschedule Production","Raise PR"].map(r=><option key={r}>{r}</option>)}
                      </select>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── CAPACITY PLANNING ─────────────────────────────────────────────────────────

function CapacityPlanning({ capacity }) {
  const statusColor = { Overloaded: "#ef4444", Balanced: "#f59e0b", Underloaded: "#10b981" };

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 24 }}>
        {["Overloaded","Balanced","Underloaded"].map(s=>(
          <div key={s} style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "14px 16px", borderLeft: `4px solid ${statusColor[s]}` }}>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{s} Work Centers</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: statusColor[s] }}>{capacity.filter(c=>c.status===s).length}</div>
          </div>
        ))}
        <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "14px 16px", borderLeft: "4px solid #3b82f6" }}>
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Avg Utilization</div>
          <div style={{ fontSize: 26, fontWeight: 700, color: "#3b82f6" }}>{Math.round(capacity.reduce((s,c)=>s+c.utilization,0)/capacity.length)}%</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
        {capacity.map(wc=>{
          const color = statusColor[wc.status];
          const barWidth = Math.min(wc.utilization, 150);
          return (
            <div key={wc.id} style={{ background: "var(--card-bg)", border: `1px solid ${wc.utilization>100?"#fca5a5":wc.utilization>75?"#fde68a":"var(--border)"}`, borderRadius: 10, padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{wc.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{wc.id} · {wc.shift}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color }}>{wc.utilization}%</div>
                  <Badge label={wc.status} color={wc.status==="Overloaded"?"red":wc.status==="Balanced"?"yellow":"green"} />
                </div>
              </div>
              <div style={{ marginBottom: 10 }}>
                <div style={{ display:"flex",justifyContent:"space-between",marginBottom:4 }}>
                  <span style={{fontSize:11,color:"var(--text-muted)"}}>Planned: {wc.plannedHours}h</span>
                  <span style={{fontSize:11,color:"var(--text-muted)"}}>Available: {wc.capacity}h</span>
                </div>
                <div style={{ background:"#e5e7eb",borderRadius:6,height:12,overflow:"hidden",position:"relative" }}>
                  <div style={{ height:"100%",width:`${Math.min(barWidth/150*100,100)}%`,background:color,borderRadius:6,transition:"width 0.4s ease" }}/>
                  {wc.utilization>100 && <div style={{ position:"absolute",left:`${100/150*100}%`,top:0,width:2,height:"100%",background:"#991b1b" }}/>}
                </div>
              </div>
              <div style={{ display:"flex",gap:12,fontSize:12,color:"var(--text-muted)" }}>
                <span>Orders: <strong style={{color:"var(--text)"}}>{wc.orderCount}</strong></span>
                <span>Overload: <strong style={{color:wc.utilization>100?"#ef4444":"var(--text)"}}>{Math.max(0,wc.plannedHours-wc.capacity)}h</strong></span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── SCHEDULING BOARD ─────────────────────────────────────────────────────────

function SchedulingBoard({ orders, setOrders }) {
  const [dragOrder, setDragOrder] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [selectedWC, setSelectedWC] = useState("All");

  const filteredWC = selectedWC === "All" ? WORK_CENTERS : WORK_CENTERS.filter(w=>w.id===selectedWC);
  const activeOrders = orders.filter(o=>["Released","In-Process","Created"].includes(o.status));

  function handleDrop(wcId) {
    if (!dragOrder) return;
    const wc = WORK_CENTERS.find(w=>w.id===wcId);
    setOrders(prev=>prev.map(o=>o.id===dragOrder.id?{...o,workCenter:wcId,workCenterName:wc.name}:o));
    setDragOrder(null);
    setDragOver(null);
  }

  const priorityColor = { High:"#ef4444", Medium:"#f59e0b", Low:"#10b981" };

  return (
    <div>
      <div style={{ display:"flex",gap:10,marginBottom:16,alignItems:"center" }}>
        <span style={{ fontSize:13,color:"var(--text-muted)",fontWeight:600 }}>Filter Work Center:</span>
        <select value={selectedWC} onChange={e=>setSelectedWC(e.target.value)}
          style={{ padding:"6px 12px",border:"1px solid var(--border)",borderRadius:6,background:"var(--input-bg)",color:"var(--text)",fontSize:13 }}>
          <option value="All">All Work Centers</option>
          {WORK_CENTERS.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <span style={{ fontSize:12,color:"var(--text-muted)",marginLeft:"auto" }}>Drag orders between work centers to reschedule</span>
      </div>

      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:14 }}>
        {filteredWC.map(wc=>{
          const wcOrders = activeOrders.filter(o=>o.workCenter===wc.id);
          const isOver = dragOver===wc.id;
          return (
            <div key={wc.id}
              onDragOver={e=>{e.preventDefault();setDragOver(wc.id)}}
              onDragLeave={()=>setDragOver(null)}
              onDrop={()=>handleDrop(wc.id)}
              style={{ background:isOver?"var(--drag-over)":"var(--card-bg)",border:`2px ${isOver?"dashed #3b82f6":"solid var(--border)"}`,borderRadius:10,padding:14,minHeight:200,transition:"all 0.15s" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,paddingBottom:10,borderBottom:"1px solid var(--border)" }}>
                <div>
                  <div style={{ fontSize:13,fontWeight:700,color:"var(--text)" }}>{wc.name}</div>
                  <div style={{ fontSize:11,color:"var(--text-muted)" }}>{wc.id}</div>
                </div>
                <div style={{ background:"#dbeafe",color:"#1d4ed8",borderRadius:12,padding:"2px 10px",fontSize:12,fontWeight:600 }}>{wcOrders.length}</div>
              </div>
              <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
                {wcOrders.length === 0 && <div style={{ textAlign:"center",color:"var(--text-muted)",fontSize:12,padding:20,border:"1px dashed var(--border)",borderRadius:8 }}>Drop orders here</div>}
                {wcOrders.map(o=>(
                  <div key={o.id}
                    draggable
                    onDragStart={()=>setDragOrder(o)}
                    onDragEnd={()=>{setDragOrder(null);setDragOver(null);}}
                    style={{ background:"var(--modal-bg)",border:"1px solid var(--border)",borderLeft:`3px solid ${priorityColor[o.priority]}`,borderRadius:8,padding:"10px 12px",cursor:"grab",userSelect:"none",opacity:dragOrder?.id===o.id?0.4:1 }}>
                    <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start" }}>
                      <div style={{ fontSize:12,fontWeight:700,color:"#3b82f6" }}>{o.id}</div>
                      <StatusBadge status={o.status} />
                    </div>
                    <div style={{ fontSize:11,color:"var(--text)",marginTop:4 }}>{o.description.substring(0,35)}</div>
                    <div style={{ display:"flex",gap:10,marginTop:6,fontSize:11,color:"var(--text-muted)" }}>
                      <span>📦 {o.quantity} {o.unit}</span>
                      <span>📅 {o.endDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── DELAY MONITORING ────────────────────────────────────────────────────────

function DelayMonitoring({ orders, shortages, capacity }) {
  const delayed = orders.filter(o=>o.status==="Delayed"||( o.endDate<fmtDate(today)&&!["Confirmed","On-Hold"].includes(o.status)));
  const matDelays = orders.filter(o=>shortages.find(s=>s.material===o.material&&s.short>0));
  const capDelays = orders.filter(o=>{
    const wc = capacity.find(c=>c.id===o.workCenter);
    return wc && wc.utilization>100;
  });

  const rootCauses = [
    { cause:"Material Shortage", count:matDelays.length, color:"#f59e0b", icon:"shortage" },
    { cause:"Capacity Overload", count:capDelays.length, color:"#ef4444", icon:"capacity" },
    { cause:"Schedule Deviation", count:Math.max(0,delayed.length-matDelays.length-capDelays.length), color:"#8b5cf6", icon:"delay" },
  ];

  return (
    <div>
      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:12,marginBottom:24 }}>
        {rootCauses.map(rc=>(
          <div key={rc.cause} style={{ background:"var(--card-bg)",border:"1px solid var(--border)",borderRadius:10,padding:18,borderLeft:`4px solid ${rc.color}` }}>
            <div style={{ fontSize:12,color:"var(--text-muted)",marginBottom:6 }}>{rc.cause}</div>
            <div style={{ fontSize:28,fontWeight:700,color:rc.color }}>{rc.count}</div>
            <div style={{ fontSize:11,color:"var(--text-muted)" }}>orders affected</div>
          </div>
        ))}
        <div style={{ background:"var(--card-bg)",border:"1px solid var(--border)",borderRadius:10,padding:18,borderLeft:"4px solid #ef4444" }}>
          <div style={{ fontSize:12,color:"var(--text-muted)",marginBottom:6 }}>Total Delayed</div>
          <div style={{ fontSize:28,fontWeight:700,color:"#ef4444" }}>{delayed.length}</div>
          <div style={{ fontSize:11,color:"var(--text-muted)" }}>orders delayed</div>
        </div>
      </div>

      <div style={{ background:"var(--card-bg)",border:"1px solid var(--border)",borderRadius:10,overflow:"hidden" }}>
        <div style={{ padding:"14px 18px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",gap:8 }}>
          <Icon name="delay" size={16} />
          <span style={{ fontSize:14,fontWeight:700,color:"var(--text)" }}>Delayed Orders — Root Cause Analysis</span>
        </div>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%",borderCollapse:"collapse",fontSize:13 }}>
            <thead>
              <tr style={{ background:"var(--table-head)",borderBottom:"2px solid var(--border)" }}>
                {["Order No","Material","Due Date","Days Overdue","Root Cause","Work Center","Customer","Action Required"].map(h=>(
                  <th key={h} style={{ padding:"10px 12px",textAlign:"left",fontSize:11,fontWeight:700,color:"var(--text-muted)",textTransform:"uppercase",whiteSpace:"nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {delayed.map((o,i)=>{
                const daysOverdue = Math.floor((today-new Date(o.endDate))/(1000*60*60*24));
                const hasMatShortage = shortages.find(s=>s.material===o.material&&s.short>0);
                const wc = capacity.find(c=>c.id===o.workCenter);
                const hasCapOverload = wc&&wc.utilization>100;
                const root = hasMatShortage?"Material Shortage":hasCapOverload?"Capacity Overload":"Schedule Deviation";
                const action = hasMatShortage?"Expedite materials/PR":hasCapOverload?"Reschedule to free WC":"Review schedule & update";
                return (
                  <tr key={o.id} style={{ borderBottom:"1px solid var(--border)",background:i%2===0?"transparent":"var(--row-alt)" }}>
                    <td style={{ padding:"9px 12px",fontWeight:600,color:"#ef4444" }}>{o.id}</td>
                    <td style={{ padding:"9px 12px",color:"var(--text-muted)",whiteSpace:"nowrap" }}>{o.material}</td>
                    <td style={{ padding:"9px 12px",color:"#ef4444",whiteSpace:"nowrap" }}>{o.endDate}</td>
                    <td style={{ padding:"9px 12px" }}>
                      <span style={{ background:"#fee2e2",color:"#991b1b",padding:"2px 8px",borderRadius:4,fontWeight:700,fontSize:12 }}>{daysOverdue}d</span>
                    </td>
                    <td style={{ padding:"9px 12px" }}>
                      <Badge label={root} color={root==="Material Shortage"?"yellow":root==="Capacity Overload"?"red":"purple"} />
                    </td>
                    <td style={{ padding:"9px 12px",color:"var(--text-muted)" }}>{o.workCenterName}</td>
                    <td style={{ padding:"9px 12px" }}>{o.customer}</td>
                    <td style={{ padding:"9px 12px",color:"var(--text-muted)",fontSize:12 }}>{action}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── SAP IMPORT ───────────────────────────────────────────────────────────────

function SAPImport({ setOrders }) {
  const [preview, setPreview] = useState(null);
  const [imported, setImported] = useState(false);
  const fileRef = useRef();

  const sapFields = ["Order","Material","Qty","Plant","Work_Center","Basic_Start","Basic_Finish","Status","Description"];

  function parseCSV(text) {
    const lines = text.trim().split("\n");
    const headers = lines[0].split(",").map(h=>h.trim().replace(/"/g,""));
    return lines.slice(1).map(line=>{
      const vals = line.split(",").map(v=>v.trim().replace(/"/g,""));
      const obj = {};
      headers.forEach((h,i)=>obj[h]=vals[i]||"");
      return obj;
    });
  }

  function mapToOrder(row, i) {
    const mat = MATERIALS[Math.floor(Math.random()*MATERIALS.length)];
    const wc = WORK_CENTERS[Math.floor(Math.random()*WORK_CENTERS.length)];
    return {
      id: row.Order||row.order||`PO-IMP-${String(i).padStart(4,"0")}`,
      material: row.Material||row.material||mat.code,
      description: row.Description||row.description||mat.desc,
      quantity: Number(row.Qty||row.qty||row.Quantity||Math.floor(Math.random()*100)+10),
      unit: "NOS",
      startDate: row.Basic_Start||row.start||fmtDate(today),
      endDate: row.Basic_Finish||row.finish||fmtDate(addDays(today,7)),
      status: row.Status||"Released",
      workCenter: row.Work_Center||wc.id,
      workCenterName: wc.name,
      plant: row.Plant||"PL01",
      priority: "Medium",
      plannedHours: Math.floor(Math.random()*16)+2,
      actualHours: 0,
      confirmedQty: 0,
      customer: "Imported",
    };
  }

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const rows = parseCSV(ev.target.result);
      setPreview(rows.slice(0,5));
    };
    reader.readAsText(file);
  }

  function generateDemo() {
    const demo = `Order,Material,Qty,Plant,Work_Center,Basic_Start,Basic_Finish,Status,Description
PO-SAP-0001,FG-3001,50,PL01,WC01,${fmtDate(today)},${fmtDate(addDays(today,5))},Released,Pump Assembly PA-100
PO-SAP-0002,FG-3002,30,PL01,WC03,${fmtDate(today)},${fmtDate(addDays(today,3))},In-Process,Valve Block VB-50
PO-SAP-0003,CM-2001,200,PL01,WC07,${fmtDate(addDays(today,1))},${fmtDate(addDays(today,8))},Created,Bearing 6205 ZZ
PO-SAP-0004,RM-1001,500,PL01,WC02,${fmtDate(addDays(today,-2))},${fmtDate(addDays(today,-1))},Delayed,MS Flat Bar
PO-SAP-0005,FG-3003,10,PL01,WC08,${fmtDate(addDays(today,2))},${fmtDate(addDays(today,10))},Released,Hydraulic Unit HU-200`;
    const rows = parseCSV(demo);
    setPreview(rows);
  }

  function confirmImport() {
    if (!preview) return;
    const newOrders = preview.map((r,i)=>mapToOrder(r,i));
    setOrders(prev=>[...prev,...newOrders]);
    setImported(true);
    setPreview(null);
  }

  return (
    <div>
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,marginBottom:24 }}>
        <div style={{ background:"var(--card-bg)",border:"2px dashed var(--border)",borderRadius:10,padding:32,textAlign:"center" }}>
          <div style={{ fontSize:48,marginBottom:12 }}>📁</div>
          <div style={{ fontSize:15,fontWeight:600,color:"var(--text)",marginBottom:8 }}>Upload SAP Export File</div>
          <div style={{ fontSize:12,color:"var(--text-muted)",marginBottom:16 }}>Supported: CSV, Excel (SAP PP format)</div>
          <input type="file" accept=".csv,.xlsx,.xls" ref={fileRef} onChange={handleFile} style={{ display:"none" }} />
          <button onClick={()=>fileRef.current.click()} style={{ padding:"10px 24px",background:"#3b82f6",color:"#fff",border:"none",borderRadius:6,cursor:"pointer",fontWeight:600,marginRight:8 }}>Choose File</button>
          <button onClick={generateDemo} style={{ padding:"10px 24px",background:"var(--input-bg)",color:"var(--text)",border:"1px solid var(--border)",borderRadius:6,cursor:"pointer" }}>Load Demo Data</button>
        </div>

        <div style={{ background:"var(--card-bg)",border:"1px solid var(--border)",borderRadius:10,padding:20 }}>
          <div style={{ fontSize:14,fontWeight:700,color:"var(--text)",marginBottom:12 }}>SAP PP Field Mapping</div>
          <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
            {[["Order","Production Order Number"],["Material","Material Code (MATNR)"],["Qty","Order Quantity"],["Plant","Plant Code"],["Work_Center","Work Center"],["Basic_Start","Basic Start Date"],["Basic_Finish","Basic Finish Date"],["Status","Order Status"],["Description","Material Description"]].map(([sap,desc])=>(
              <div key={sap} style={{ display:"flex",alignItems:"center",gap:10,fontSize:12 }}>
                <code style={{ background:"#dbeafe",color:"#1d4ed8",padding:"2px 8px",borderRadius:4,fontWeight:700,minWidth:100 }}>{sap}</code>
                <span style={{ color:"var(--text-muted)" }}>→</span>
                <span style={{ color:"var(--text)" }}>{desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {imported && (
        <div style={{ background:"#dcfce7",border:"1px solid #86efac",borderRadius:8,padding:"12px 16px",marginBottom:16,display:"flex",alignItems:"center",gap:10,color:"#15803d" }}>
          <Icon name="check" size={16} />
          <strong>Import successful!</strong> Orders have been added to Production Orders module.
        </div>
      )}

      {preview && (
        <div style={{ background:"var(--card-bg)",border:"1px solid var(--border)",borderRadius:10,overflow:"hidden" }}>
          <div style={{ padding:"14px 18px",borderBottom:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
            <span style={{ fontWeight:700,color:"var(--text)" }}>Preview (first {preview.length} records)</span>
            <button onClick={confirmImport} style={{ padding:"8px 20px",background:"#10b981",color:"#fff",border:"none",borderRadius:6,cursor:"pointer",fontWeight:600 }}>
              Confirm Import ({preview.length} records)
            </button>
          </div>
          <div style={{ overflowX:"auto" }}>
            <table style={{ width:"100%",borderCollapse:"collapse",fontSize:12 }}>
              <thead>
                <tr style={{ background:"var(--table-head)" }}>
                  {Object.keys(preview[0]).map(k=><th key={k} style={{ padding:"8px 12px",textAlign:"left",color:"var(--text-muted)",fontWeight:700,textTransform:"uppercase",fontSize:11 }}>{k}</th>)}
                </tr>
              </thead>
              <tbody>
                {preview.map((r,i)=>(
                  <tr key={i} style={{ borderTop:"1px solid var(--border)" }}>
                    {Object.values(r).map((v,j)=><td key={j} style={{ padding:"8px 12px",color:"var(--text)" }}>{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── AI ASSISTANT ─────────────────────────────────────────────────────────────

function AIAssistant({ orders, shortages, capacity }) {
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hello! I'm your Smart PPC Planning Assistant. I can analyze your production data and answer questions about orders, materials, capacity, and scheduling. Ask me anything!" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef();

  const suggestions = [
    "Which orders are at risk today?",
    "Which materials are critically short?",
    "What should be produced today?",
    "Which work center is overloaded?",
    "Give me a daily planning summary",
    "Which delayed orders need immediate attention?",
  ];

  async function ask(question) {
    if (!question.trim()) return;
    const userMsg = { role: "user", content: question };
    setMessages(prev=>[...prev, userMsg]);
    setInput("");
    setLoading(true);

    const context = `
You are a Smart PPC (Production Planning & Control) AI Assistant for a manufacturing company.
Current data snapshot:
- Total Orders: ${orders.length}
- Delayed Orders: ${orders.filter(o=>o.status==="Delayed").length} 
- Released Orders: ${orders.filter(o=>o.status==="Released").length}
- In-Process: ${orders.filter(o=>o.status==="In-Process").length}
- Confirmed: ${orders.filter(o=>o.status==="Confirmed").length}
- Material Shortages: ${shortages.filter(s=>s.short>0).length} items short
- Overloaded Work Centers: ${capacity.filter(c=>c.utilization>100).length}
- Average Capacity Utilization: ${Math.round(capacity.reduce((s,c)=>s+c.utilization,0)/capacity.length)}%
- Today's date: ${fmtDate(today)}
- Top 5 Delayed Orders: ${orders.filter(o=>o.status==="Delayed").slice(0,5).map(o=>`${o.id}(${o.description.substring(0,20)}, due ${o.endDate})`).join(", ")}
- Critical Shortages: ${shortages.filter(s=>(s.short/s.required)>0.5).map(s=>`${s.material}(short ${s.short}${s.unit})`).slice(0,5).join(", ")}
- Overloaded WCs: ${capacity.filter(c=>c.utilization>100).map(c=>`${c.name}(${c.utilization}%)`).join(", ")}
- Today's Orders Due: ${orders.filter(o=>o.endDate===fmtDate(today)).map(o=>o.id).join(", ")}

Answer the planner's question concisely, with bullet points and specific order/material/WC references from the data. Be actionable and practical. Prioritize critical items.
`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: context,
          messages: [{ role: "user", content: question }],
        }),
      });
      const data = await res.json();
      const text = data.content?.map(c=>c.text||"").join("") || "Sorry, I couldn't process that request.";
      setMessages(prev=>[...prev, { role: "assistant", content: text }]);
    } catch (e) {
      setMessages(prev=>[...prev, { role: "assistant", content: "⚠️ Unable to connect to AI. Check your network or API configuration." }]);
    }
    setLoading(false);
    setTimeout(()=>bottomRef.current?.scrollIntoView({behavior:"smooth"}),100);
  }

  return (
    <div style={{ display:"flex",flexDirection:"column",height:"calc(100vh - 200px)",minHeight:500 }}>
      <div style={{ display:"flex",flexWrap:"wrap",gap:8,marginBottom:14 }}>
        {suggestions.map(s=>(
          <button key={s} onClick={()=>ask(s)} style={{ padding:"6px 12px",background:"var(--input-bg)",border:"1px solid var(--border)",borderRadius:16,fontSize:12,cursor:"pointer",color:"var(--text-muted)",transition:"all 0.15s" }}>
            {s}
          </button>
        ))}
      </div>

      <div style={{ flex:1,overflow:"auto",background:"var(--card-bg)",border:"1px solid var(--border)",borderRadius:10,padding:16,marginBottom:12 }}>
        {messages.map((m,i)=>(
          <div key={i} style={{ display:"flex",gap:12,marginBottom:16,justifyContent:m.role==="user"?"flex-end":"flex-start" }}>
            {m.role==="assistant" && (
              <div style={{ width:32,height:32,borderRadius:8,background:"#dbeafe",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                <Icon name="bot" size={16} />
              </div>
            )}
            <div style={{ maxWidth:"75%",padding:"10px 14px",borderRadius:m.role==="user"?"16px 16px 4px 16px":"16px 16px 16px 4px",background:m.role==="user"?"#3b82f6":"var(--modal-bg)",color:m.role==="user"?"#fff":"var(--text)",fontSize:13,lineHeight:1.6,border:m.role==="assistant"?"1px solid var(--border)":"none",whiteSpace:"pre-wrap" }}>
              {m.content}
            </div>
            {m.role==="user" && (
              <div style={{ width:32,height:32,borderRadius:8,background:"#3b82f6",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,color:"#fff",fontSize:12,fontWeight:700 }}>P</div>
            )}
          </div>
        ))}
        {loading && (
          <div style={{ display:"flex",gap:12,marginBottom:16 }}>
            <div style={{ width:32,height:32,borderRadius:8,background:"#dbeafe",display:"flex",alignItems:"center",justifyContent:"center" }}>
              <Icon name="bot" size={16} />
            </div>
            <div style={{ padding:"10px 14px",borderRadius:"16px 16px 16px 4px",background:"var(--modal-bg)",border:"1px solid var(--border)" }}>
              <div style={{ display:"flex",gap:4 }}>
                {[0,1,2].map(j=><div key={j} style={{ width:6,height:6,borderRadius:"50%",background:"#3b82f6",animation:`bounce 1s ease-in-out ${j*0.15}s infinite` }}/>)}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef}/>
      </div>

      <div style={{ display:"flex",gap:10 }}>
        <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&ask(input)}
          placeholder="Ask about orders, materials, capacity, scheduling..."
          style={{ flex:1,padding:"10px 14px",border:"1px solid var(--border)",borderRadius:8,background:"var(--input-bg)",color:"var(--text)",fontSize:14,outline:"none" }} />
        <button onClick={()=>ask(input)} disabled={!input.trim()||loading}
          style={{ padding:"10px 20px",background:input.trim()&&!loading?"#3b82f6":"#93c5fd",color:"#fff",border:"none",borderRadius:8,cursor:input.trim()&&!loading?"pointer":"default",display:"flex",alignItems:"center",gap:6,fontWeight:600 }}>
          <Icon name="send" size={14} />Send
        </button>
      </div>

      <style>{`
        @keyframes bounce {
          0%,100%{transform:translateY(0)}
          50%{transform:translateY(-4px)}
        }
      `}</style>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────

const MODULES = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "orders", label: "Production Orders", icon: "orders" },
  { id: "shortage", label: "Material Shortage", icon: "shortage" },
  { id: "capacity", label: "Capacity Planning", icon: "capacity" },
  { id: "schedule", label: "Scheduling Board", icon: "schedule" },
  { id: "delay", label: "Delay Monitoring", icon: "delay" },
  { id: "import", label: "SAP Data Import", icon: "import" },
  { id: "ai", label: "AI Planning Assistant", icon: "ai" },
];

export default function App() {
  const [dark, setDark] = useState(false);
  const [active, setActive] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem("ppc_orders");
      return saved ? JSON.parse(saved) : generateOrders();
    } catch { return generateOrders(); }
  });

  const [shortages, setShortages] = useState(() => {
    try {
      const saved = localStorage.getItem("ppc_shortages");
      return saved ? JSON.parse(saved) : generateShortages([]);
    } catch { return generateShortages([]); }
  });

  const capacity = generateCapacity(orders);

  useEffect(() => {
    try { localStorage.setItem("ppc_orders", JSON.stringify(orders)); } catch {}
  }, [orders]);
  useEffect(() => {
    try { localStorage.setItem("ppc_shortages", JSON.stringify(shortages)); } catch {}
  }, [shortages]);

  const theme = {
    "--bg": dark ? "#0f172a" : "#f1f5f9",
    "--sidebar-bg": dark ? "#1e293b" : "#1e3a5f",
    "--card-bg": dark ? "#1e293b" : "#ffffff",
    "--modal-bg": dark ? "#1e293b" : "#ffffff",
    "--input-bg": dark ? "#0f172a" : "#ffffff",
    "--text": dark ? "#f1f5f9" : "#0f172a",
    "--text-muted": dark ? "#94a3b8" : "#64748b",
    "--border": dark ? "#334155" : "#e2e8f0",
    "--table-head": dark ? "#0f172a" : "#f8fafc",
    "--row-alt": dark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.01)",
    "--drag-over": dark ? "#1e3a5f" : "#eff6ff",
    "--header-bg": dark ? "#1e293b" : "#ffffff",
  };

  const module = MODULES.find(m=>m.id===active);

  const delayed = orders.filter(o=>o.status==="Delayed").length;
  const shortCount = shortages.filter(s=>s.short>0).length;

  return (
    <div style={{ display:"flex",height:"100vh",overflow:"hidden",...theme,background:"var(--bg)",color:"var(--text)",fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",fontSize:14 }}>
      {/* Sidebar */}
      <aside style={{ width:sidebarOpen?240:64,background:"var(--sidebar-bg)",display:"flex",flexDirection:"column",transition:"width 0.25s ease",overflow:"hidden",flexShrink:0 }}>
        <div style={{ padding:"20px 16px",borderBottom:"1px solid rgba(255,255,255,0.1)",display:"flex",alignItems:"center",gap:10 }}>
          <div style={{ width:36,height:36,borderRadius:8,background:"#3b82f6",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
            <Icon name="capacity" size={18} />
          </div>
          {sidebarOpen && <div><div style={{ color:"#fff",fontWeight:800,fontSize:14,lineHeight:1.1 }}>Smart PPC</div><div style={{ color:"rgba(255,255,255,0.5)",fontSize:10 }}>Planner v2.0</div></div>}
        </div>

        <nav style={{ flex:1,padding:"12px 8px",overflowY:"auto" }}>
          {MODULES.map(m=>{
            const isActive = active===m.id;
            const badge = m.id==="delay"?delayed:m.id==="shortage"?shortCount:0;
            return (
              <button key={m.id} onClick={()=>setActive(m.id)}
                style={{ width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 12px",borderRadius:8,border:"none",cursor:"pointer",marginBottom:4,background:isActive?"rgba(59,130,246,0.2)":"transparent",color:isActive?"#60a5fa":"rgba(255,255,255,0.65)",textAlign:"left",transition:"all 0.15s",position:"relative" }}>
                <div style={{ flexShrink:0 }}><Icon name={m.icon} size={18} /></div>
                {sidebarOpen && <span style={{ fontSize:13,fontWeight:isActive?600:400,whiteSpace:"nowrap" }}>{m.label}</span>}
                {badge>0&&sidebarOpen&&<span style={{ marginLeft:"auto",background:"#ef4444",color:"#fff",borderRadius:10,padding:"1px 7px",fontSize:11,fontWeight:700 }}>{badge}</span>}
                {badge>0&&!sidebarOpen&&<span style={{ position:"absolute",top:6,right:6,width:8,height:8,background:"#ef4444",borderRadius:"50%" }}/>}
              </button>
            );
          })}
        </nav>

        <div style={{ padding:12,borderTop:"1px solid rgba(255,255,255,0.1)" }}>
          <button onClick={()=>setSidebarOpen(p=>!p)} style={{ width:"100%",padding:"8px 12px",display:"flex",alignItems:"center",gap:8,background:"rgba(255,255,255,0.05)",border:"none",borderRadius:6,cursor:"pointer",color:"rgba(255,255,255,0.5)",fontSize:12 }}>
            <span style={{ fontSize:16 }}>{sidebarOpen?"◀":"▶"}</span>
            {sidebarOpen&&<span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex:1,display:"flex",flexDirection:"column",overflow:"hidden" }}>
        {/* Header */}
        <header style={{ background:"var(--header-bg)",borderBottom:"1px solid var(--border)",padding:"12px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0 }}>
          <div>
            <h1 style={{ margin:0,fontSize:18,fontWeight:700,color:"var(--text)" }}>{module?.label}</h1>
            <div style={{ fontSize:12,color:"var(--text-muted)" }}>
              {fmtDate(today)} · Plant: PL01 · {orders.length} active orders
            </div>
          </div>
          <div style={{ display:"flex",alignItems:"center",gap:12 }}>
            <div style={{ display:"flex",gap:8 }}>
              {delayed>0&&<div style={{ display:"flex",alignItems:"center",gap:4,background:"#fee2e2",color:"#991b1b",padding:"4px 10px",borderRadius:6,fontSize:12,fontWeight:600 }}><Icon name="alert" size=12/>Delayed: {delayed}</div>}
              {shortCount>0&&<div style={{ display:"flex",alignItems:"center",gap:4,background:"#fef9c3",color:"#854d0e",padding:"4px 10px",borderRadius:6,fontSize:12,fontWeight:600 }}><Icon name="shortage" size=12/>Shortage: {shortCount}</div>}
            </div>
            <div style={{ display:"flex",alignItems:"center",gap:6,background:"var(--card-bg)",border:"1px solid var(--border)",borderRadius:8,padding:"4px 12px",fontSize:12 }}>
              <div style={{ width:8,height:8,borderRadius:"50%",background:"#10b981" }}/>
              <span style={{ color:"var(--text-muted)" }}>PPC Head</span>
            </div>
            <button onClick={()=>setDark(p=>!p)} style={{ padding:8,background:"var(--card-bg)",border:"1px solid var(--border)",borderRadius:8,cursor:"pointer",color:"var(--text)",display:"flex",alignItems:"center" }}>
              <Icon name={dark?"sun":"moon"} size={16} />
            </button>
          </div>
        </header>

        {/* Content */}
        <main style={{ flex:1,overflow:"auto",padding:24 }}>
          {active==="dashboard"&&<Dashboard orders={orders} shortages={shortages} capacity={capacity}/>}
          {active==="orders"&&<ProductionOrders orders={orders} setOrders={setOrders}/>}
          {active==="shortage"&&<MaterialShortage shortages={shortages} setShortages={setShortages}/>}
          {active==="capacity"&&<CapacityPlanning capacity={capacity}/>}
          {active==="schedule"&&<SchedulingBoard orders={orders} setOrders={setOrders}/>}
          {active==="delay"&&<DelayMonitoring orders={orders} shortages={shortages} capacity={capacity}/>}
          {active==="import"&&<SAPImport setOrders={setOrders}/>}
          {active==="ai"&&<AIAssistant orders={orders} shortages={shortages} capacity={capacity}/>}
        </main>
      </div>
    </div>
  );
}
