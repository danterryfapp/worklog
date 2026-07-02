// WorkLog PWA — React global via Babel standalone
const { useState, useEffect, useMemo, useCallback } = React;

// ─── Helpers ────────────────────────────────────────────────────
const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const DIAS = ["L","M","X","J","V","S","D"];

function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
function weekdayIdx(y, m, d) { return (new Date(y, m, d).getDay() + 6) % 7; }
function monthKey(y, m) { return `${y}-${String(m+1).padStart(2,"0")}`; }

function buildWeeks(y, m) {
  const total = daysInMonth(y, m);
  const weeks = [];
  let cur = [];
  for (let d = 1; d <= total; d++) {
    cur.push(d);
    if (weekdayIdx(y, m, d) === 6 || d === total) { weeks.push(cur); cur = []; }
  }
  return weeks;
}

function calcEuros(totalMins) {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return h * 6 + Math.floor(m / 30) * 3;
}

// ─── Storage ────────────────────────────────────────────────────
const LS = "worklog:v1";
function load(key, fb) {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fb; } catch(e) { return fb; }
}
function save(key, v) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch(e) {}
}

// ─── App ────────────────────────────────────────────────────────
function App() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [days, setDays] = useState(() => load(`${LS}:days`, {}));
  const [loans, setLoans] = useState(() => load(`${LS}:loans`, {}));
  const [loanInput, setLoanInput] = useState("");

  const mKey = monthKey(year, month);
  const weeks = useMemo(() => buildWeeks(year, month), [year, month]);

  useEffect(() => { save(`${LS}:days`, days); }, [days]);
  useEffect(() => { save(`${LS}:loans`, loans); }, [loans]);

  const getDay = useCallback((d) => (days[mKey] || {})[d] || { worked: false, h: 0, m: 0 }, [days, mKey]);

  const toggleDay = (d) => {
    setDays(prev => {
      const mo = { ...(prev[mKey] || {}) };
      const cur = mo[d] || { worked: false, h: 0, m: 0 };
      mo[d] = { ...cur, worked: !cur.worked };
      return { ...prev, [mKey]: mo };
    });
  };

  const setTime = (d, field, val) => {
    setDays(prev => {
      const mo = { ...(prev[mKey] || {}) };
      const cur = mo[d] || { worked: false, h: 0, m: 0 };
      mo[d] = { ...cur, [field]: Number(val) || 0 };
      return { ...prev, [mKey]: mo };
    });
  };

  const workedDays = useMemo(() => {
    const mo = days[mKey] || {};
    return Object.values(mo).filter(d => d.worked).length;
  }, [days, mKey]);

  const totalMinutes = useMemo(() => {
    const mo = days[mKey] || {};
    return Object.values(mo).filter(d => d.worked).reduce((acc, d) => acc + (d.h||0)*60 + (d.m||0), 0);
  }, [days, mKey]);

  const totalEuros = useMemo(() => calcEuros(totalMinutes), [totalMinutes]);
  const loanAmount = loans[mKey] || 0;
  const habitacion = 100;
  const totalCobrar = totalEuros - loanAmount - habitacion;

  const saveLoan = () => {
    const val = parseFloat(loanInput);
    if (!isNaN(val) && val >= 0) setLoans(prev => ({ ...prev, [mKey]: val }));
    setLoanInput("");
  };

  const changeMonth = (delta) => {
    let m = month + delta, y = year;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    setMonth(m); setYear(y);
  };

  const isToday = (d) => year === today.getFullYear() && month === today.getMonth() && d === today.getDate();

  return (
    <div style={S.app}>
      {/* Header */}
      <header style={S.header} className="safe-top">
        <div style={S.brand}>
          <span style={S.brandIcon}>⚡</span>
          <span style={S.brandName}>WorkLog</span>
        </div>
        <div style={S.monthNav}>
          <button style={S.navBtn} onClick={() => changeMonth(-1)}>‹</button>
          <span style={S.monthLabel}>{MESES[month]} {year}</span>
          <button style={S.navBtn} onClick={() => changeMonth(1)}>›</button>
        </div>
      </header>

      {/* Tabla */}
      <div style={S.tableWrap}>
        <table style={S.table}>
          <thead>
            <tr>
              <th style={S.th}>Sem</th>
              <th style={S.th}>Día</th>
              <th style={S.th}>✓</th>
              <th style={S.th}>H</th>
              <th style={S.th}>Min</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, wi) =>
              week.map((day, di) => {
                const dd = getDay(day);
                const wdIdx = weekdayIdx(year, month, day);
                const isTod = isToday(day);
                const isDom = DIAS[wdIdx] === "D";
                return (
                  <tr key={day} style={dd.worked ? S.rowWorked : S.rowIdle}>
                    {di === 0 && (
                      <td rowSpan={week.length} style={S.tdWeek}>
                        <span style={S.weekBadge}>S{wi+1}</span>
                      </td>
                    )}
                    <td style={S.tdDay}>
                      <span style={{ ...S.dayNum, color: isTod ? "#00E5FF" : isDom ? "#FF2D78" : "#8A9BB0" }}>{day}</span>
                      <span style={{ ...S.dayName, color: isDom ? "#FF2D78" : "#3D5066" }}>{DIAS[wdIdx]}</span>
                    </td>
                    <td style={S.tdCheck}>
                      <button
                        style={{ ...S.checkBtn, ...(dd.worked ? S.checkOn : {}) }}
                        onClick={() => toggleDay(day)}
                        aria-pressed={dd.worked}
                      >
                        {dd.worked ? "✓" : ""}
                      </button>
                    </td>
                    <td style={S.tdTime}>
                      {dd.worked ? (
                        <input
                          type="number" min="0" max="24"
                          value={dd.h || ""}
                          onChange={e => setTime(day, "h", e.target.value)}
                          placeholder="0"
                          style={S.timeInput}
                        />
                      ) : <span style={S.dash}>—</span>}
                    </td>
                    <td style={S.tdTime}>
                      {dd.worked ? (
                        <input
                          type="number" min="0" max="59"
                          value={dd.m || ""}
                          onChange={e => setTime(day, "m", e.target.value)}
                          placeholder="0"
                          style={S.timeInput}
                        />
                      ) : <span style={S.dash}>—</span>}
                    </td>
                  </tr>
                );
              })
            )}
            <tr style={S.totalRow}>
              <td colSpan={2} style={S.tdTotalLabel}>DÍAS TRABAJADOS</td>
              <td style={S.tdTotalVal}>{workedDays}</td>
              <td colSpan={2} style={S.tdTotalTime}>{Math.floor(totalMinutes/60)}h {totalMinutes%60}m</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 4 cuadros */}
      <div style={S.grid}>
        <div style={{ ...S.card, borderColor: "rgba(0,229,255,0.3)" }} className="card-glow-cyan">
          <div style={S.cardLabel}>Total Euros</div>
          <div style={{ ...S.cardVal, color: "#00E5FF" }}>€{totalEuros}</div>
          <div style={S.cardSub}>{Math.floor(totalMinutes/60)}h {totalMinutes%60}m · €6/h</div>
        </div>

        <div style={{ ...S.card, borderColor: "rgba(255,45,120,0.3)" }} className="card-glow-mag">
          <div style={S.cardLabel}>Préstamos</div>
          <div style={{ ...S.cardVal, color: "#FF2D78" }}>€{loanAmount}</div>
          <div style={S.loanRow}>
            <input
              type="number" min="0"
              value={loanInput}
              onChange={e => setLoanInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && saveLoan()}
              placeholder="€ editar"
              style={S.loanInput}
            />
            <button style={S.loanBtn} onClick={saveLoan}>OK</button>
          </div>
        </div>

        <div style={{ ...S.card, borderColor: "rgba(255,165,0,0.3)" }} className="card-glow-org">
          <div style={S.cardLabel}>Habitación</div>
          <div style={{ ...S.cardVal, color: "#FFA500" }}>€{habitacion}</div>
          <div style={S.cardSub}>Fijo mensual</div>
        </div>

        <div style={{ ...S.card, borderColor: totalCobrar >= 0 ? "rgba(0,229,255,0.4)" : "rgba(255,45,120,0.4)" }}
          className={totalCobrar >= 0 ? "card-glow-cyan" : "card-glow-mag"}>
          <div style={S.cardLabel}>Por Cobrar</div>
          <div style={{ ...S.cardVal, color: totalCobrar >= 0 ? "#00E5FF" : "#FF2D78" }}>€{totalCobrar}</div>
          <div style={S.cardSub}>{totalEuros}−{loanAmount}−{habitacion}</div>
        </div>
      </div>

      <div style={S.footer} className="safe-bottom">WorkLog · {MESES[month]} {year}</div>
    </div>
  );
}

// ─── Estilos ─────────────────────────────────────────────────────
const S = {
  app: { fontFamily:"'Inter',sans-serif", background:"#0A0E1A", minHeight:"100vh", color:"#E8EEF6", paddingBottom:80 },
  header: { padding:"20px 16px 14px", background:"linear-gradient(180deg,#0D1526 0%,#0A0E1A 100%)", borderBottom:"1px solid rgba(0,229,255,0.12)", position:"sticky", top:0, zIndex:5 },
  brand: { display:"flex", alignItems:"center", gap:8, marginBottom:14 },
  brandIcon: { fontSize:20 },
  brandName: { fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:22, letterSpacing:"0.06em", color:"#00E5FF", textTransform:"uppercase" },
  monthNav: { display:"flex", alignItems:"center", justifyContent:"space-between" },
  navBtn: { background:"rgba(0,229,255,0.08)", border:"1px solid rgba(0,229,255,0.2)", borderRadius:10, width:38, height:38, color:"#00E5FF", fontSize:22, cursor:"pointer", fontFamily:"'Rajdhani',sans-serif" },
  monthLabel: { fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:18, letterSpacing:"0.04em", color:"#E8EEF6", textTransform:"uppercase" },
  tableWrap: { overflowX:"auto", padding:"16px 12px 8px" },
  table: { width:"100%", borderCollapse:"collapse" },
  th: { fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:11, letterSpacing:"0.1em", color:"#3D5066", textTransform:"uppercase", padding:"0 6px 8px", textAlign:"center" },
  rowWorked: { background:"rgba(0,229,255,0.04)" },
  rowIdle: { background:"transparent" },
  tdWeek: { textAlign:"center", verticalAlign:"middle", borderRight:"1px solid rgba(0,229,255,0.08)", padding:"4px 8px" },
  weekBadge: { fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:12, color:"#3D5066", letterSpacing:"0.06em" },
  tdDay: { padding:"6px 6px", textAlign:"center", borderBottom:"1px solid rgba(255,255,255,0.04)" },
  dayNum: { display:"block", fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:16 },
  dayName: { display:"block", fontSize:10 },
  tdCheck: { padding:"6px 6px", textAlign:"center", borderBottom:"1px solid rgba(255,255,255,0.04)" },
  checkBtn: { width:32, height:32, borderRadius:8, border:"1.5px solid rgba(0,229,255,0.2)", background:"rgba(0,229,255,0.04)", color:"#00E5FF", fontWeight:700, fontSize:14, cursor:"pointer", display:"inline-flex", alignItems:"center", justifyContent:"center" },
  checkOn: { background:"rgba(0,229,255,0.18)", border:"1.5px solid #00E5FF", boxShadow:"0 0 10px rgba(0,229,255,0.3)" },
  tdTime: { padding:"6px 4px", textAlign:"center", borderBottom:"1px solid rgba(255,255,255,0.04)" },
  timeInput: { width:48, textAlign:"center", background:"rgba(0,229,255,0.06)", border:"1px solid rgba(0,229,255,0.2)", borderRadius:8, color:"#00E5FF", fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:16, padding:"4px 0", outline:"none" },
  dash: { color:"#2A3A50", fontSize:18 },
  totalRow: { background:"rgba(0,229,255,0.07)", borderTop:"1px solid rgba(0,229,255,0.2)" },
  tdTotalLabel: { fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:11, letterSpacing:"0.1em", color:"#00E5FF", textTransform:"uppercase", padding:"10px 8px", textAlign:"center" },
  tdTotalVal: { fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:22, color:"#00E5FF", textAlign:"center", padding:"10px 6px" },
  tdTotalTime: { fontFamily:"'Rajdhani',sans-serif", fontWeight:600, fontSize:13, color:"#8A9BB0", textAlign:"center", padding:"10px 6px" },
  grid: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, padding:"16px 12px" },
  card: { borderRadius:16, padding:"16px 14px", background:"rgba(255,255,255,0.03)", border:"1px solid" },
  cardLabel: { fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:11, letterSpacing:"0.12em", color:"#3D5066", textTransform:"uppercase", marginBottom:6 },
  cardVal: { fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:30, lineHeight:1, marginBottom:8 },
  cardSub: { fontSize:10, color:"#3D5066" },
  loanRow: { display:"flex", gap:6, marginTop:6 },
  loanInput: { flex:1, background:"rgba(255,45,120,0.08)", border:"1px solid rgba(255,45,120,0.25)", borderRadius:8, color:"#FF2D78", fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:14, padding:"4px 8px", outline:"none" },
  loanBtn: { background:"rgba(255,45,120,0.15)", border:"1px solid rgba(255,45,120,0.35)", borderRadius:8, color:"#FF2D78", fontFamily:"'Rajdhani',sans-serif", fontWeight:700, fontSize:13, padding:"4px 10px", cursor:"pointer" },
  footer: { textAlign:"center", fontSize:11, color:"#2A3A50", padding:"8px 0 16px", fontFamily:"'Rajdhani',sans-serif", letterSpacing:"0.08em", textTransform:"uppercase" },
};

// ─── CSS global ──────────────────────────────────────────────────
const style = document.createElement("style");
style.textContent = `
  @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@600;700&family=Inter:wght@400;500;600&display=swap');
  * { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
  input[type=number]::-webkit-inner-spin-button,
  input[type=number]::-webkit-outer-spin-button { -webkit-appearance:none; margin:0; }
  input[type=number] { -moz-appearance:textfield; }
  @keyframes glowC { 0%,100%{box-shadow:0 0 0 0 rgba(0,229,255,0)} 50%{box-shadow:0 0 18px 2px rgba(0,229,255,0.2)} }
  @keyframes glowM { 0%,100%{box-shadow:0 0 0 0 rgba(255,45,120,0)} 50%{box-shadow:0 0 18px 2px rgba(255,45,120,0.22)} }
  @keyframes glowO { 0%,100%{box-shadow:0 0 0 0 rgba(255,165,0,0)} 50%{box-shadow:0 0 18px 2px rgba(255,165,0,0.18)} }
  .card-glow-cyan { animation:glowC 2.8s ease-in-out infinite; }
  .card-glow-mag { animation:glowM 2.8s ease-in-out infinite; }
  .card-glow-org { animation:glowO 2.8s ease-in-out infinite; }
  @media(prefers-reduced-motion:reduce){ .card-glow-cyan,.card-glow-mag,.card-glow-org{animation:none!important} }
`;
document.head.appendChild(style);

// ─── Mount ───────────────────────────────────────────────────────
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
window.__wlMounted = true;
