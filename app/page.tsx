"use client";

import { ChangeEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileSpreadsheet,
  LogOut,
  Megaphone,
  Radio,
  Search,
  Upload,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";

type Spot = {
  id: string;
  airDate: string;
  airTime: string;
  duration: string;
  durationSec: number;
  channel: string;
  brand: string;
  product: string;
  category: string;
  city: string;
};
type Batch = { id: string; rowCount: number; periodStart: string; periodEnd: string; createdAt: string };
type View = "dashboard" | "campaigns" | "calendar" | "analytics";
type CampaignStat = {
  brand: string;
  product: string;
  count: number;
  channels: Set<string>;
  seconds: number;
  firstDate: string;
  lastDate: string;
};

const fmtNum = new Intl.NumberFormat("es-PE");
const fmtDate = (value: string) => new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(value));
const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
const colors = ["#e95535", "#dc8b42", "#795f9d", "#438779", "#617cbd", "#c95c72"];
const weekDays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const viewLabels: Record<View, string> = {
  dashboard: "Dashboard",
  campaigns: "Reporte de Campañas",
  calendar: "Calendario",
  analytics: "Analítica",
};

function aggregateCounts(spots: Spot[], select: (spot: Spot) => string, limit = 8): [string, number][] {
  const counts = new Map<string, number>();
  spots.forEach((spot) => {
    const key = select(spot)?.trim() || "Sin clasificar";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

function BreakdownPanel({ title, subtitle, items }: { title: string; subtitle: string; items: [string, number][] }) {
  const maximum = Math.max(1, ...items.map(([, count]) => count));
  return (
    <article className="panel breakdown-panel">
      <div className="panel-heading"><div><h2>{title}</h2><p>{subtitle}</p></div></div>
      <div className="breakdown-list">
        {items.map(([name, count], index) => (
          <div className="breakdown-item" key={name}>
            <div className="breakdown-label"><span>{name}</span><strong>{fmtNum.format(count)}</strong></div>
            <div className="breakdown-track"><span style={{ width: `${count / maximum * 100}%`, background: colors[index % colors.length] }} /></div>
          </div>
        ))}
        {!items.length && <div className="no-results">No hay datos para los filtros elegidos.</div>}
      </div>
    </article>
  );
}

function EmissionRows({ spots }: { spots: Spot[] }) {
  return <tbody>{spots.map((spot) => (
    <tr key={spot.id}>
      <td><strong>{fmtDate(spot.airDate)}</strong><small>{spot.airTime}</small></td>
      <td><span className="station-pill"><Radio size={12} />{spot.channel}</span></td>
      <td><span className="table-brand"><span>{initials(spot.brand)}</span>{spot.brand}</span></td>
      <td className="product-cell">{spot.product || "—"}</td>
      <td><span className="duration-cell"><Clock3 size={13} />{spot.duration}</span></td>
      <td><span className="category-pill">{spot.category || "ANUNCIO"}</span></td>
    </tr>
  ))}</tbody>;
}

export default function Dashboard() {
  const router = useRouter();
  const [auth, setAuth] = useState<boolean | null>(null);
  const [user, setUser] = useState<{ email: string; role: "admin" | "viewer" } | null>(null);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [batch, setBatch] = useState<Batch | null>(null);
  const [view, setView] = useState<View>("dashboard");
  const [search, setSearch] = useState("");
  const [station, setStation] = useState("Todas las emisoras");
  const [brand, setBrand] = useState("Todas las marcas");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [calendarMonth, setCalendarMonth] = useState("");
  const [selectedDay, setSelectedDay] = useState("");
  const [page, setPage] = useState(1);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const session = await fetch("/api/auth/me");
    if (!session.ok) { setAuth(false); router.replace("/login"); return; }
    setUser(await session.json());
    const response = await fetch("/api/spots");
    if (response.status === 401) { setAuth(false); router.replace("/login"); return; }
    const data = await response.json();
    if (!response.ok) { setError(data.error || "No se pudieron cargar los datos."); return; }
    setAuth(true);
    setSpots(data.spots);
    setBatch(data.batch);
    const start = data.batch?.periodStart?.slice(0, 10) || "";
    setDateFrom(start);
    setDateTo(data.batch?.periodEnd?.slice(0, 10) || "");
    setCalendarMonth(start.slice(0, 7));
    setSelectedDay(start);
    setBrand("Todas las marcas");
    setPage(1);
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  const stations = useMemo(() => [...new Set(spots.map((spot) => spot.channel).filter(Boolean))].sort(), [spots]);
  const brands = useMemo(() => [...new Set(spots.map((spot) => spot.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")), [spots]);
  const scopedSpots = useMemo(() => spots.filter((spot) => {
    const day = spot.airDate.slice(0, 10);
    return (!dateFrom || day >= dateFrom) && (!dateTo || day <= dateTo) && (brand === "Todas las marcas" || spot.brand === brand);
  }), [spots, dateFrom, dateTo, brand]);
  const filtered = useMemo(() => scopedSpots.filter((spot) =>
    (station === "Todas las emisoras" || spot.channel === station) &&
    (!search || `${spot.brand} ${spot.product} ${spot.channel} ${spot.city}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())),
  ), [scopedSpots, station, search]);
  const totalSeconds = scopedSpots.reduce((sum, spot) => sum + (spot.durationSec || 0), 0);
  const brandStats = useMemo(() => aggregateCounts(scopedSpots, (spot) => spot.brand, 6), [scopedSpots]);
  const channelStats = useMemo(() => aggregateCounts(scopedSpots, (spot) => spot.channel), [scopedSpots]);
  const categoryStats = useMemo(() => aggregateCounts(scopedSpots, (spot) => spot.category), [scopedSpots]);
  const daily = useMemo(() => aggregateCounts(scopedSpots, (spot) => spot.airDate.slice(0, 10), 10000).sort((a, b) => a[0].localeCompare(b[0])), [scopedSpots]);
  const dailyCounts = useMemo(() => new Map(daily), [daily]);
  const maxDaily = Math.max(1, ...daily.map(([, count]) => count));
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const pageRows = filtered.slice((page - 1) * 10, page * 10);
  const monthStart = calendarMonth ? new Date(`${calendarMonth}-01T00:00:00Z`) : null;
  const calendarTitle = monthStart ? new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" }).format(monthStart) : "Calendario";
  const calendarCells = useMemo(() => {
    if (!calendarMonth) return [] as (string | null)[];
    const [year, month] = calendarMonth.split("-").map(Number);
    const offset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
    const dayCount = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return [...Array.from({ length: offset }, () => null), ...Array.from({ length: dayCount }, (_, index) => `${year}-${String(month).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`)];
  }, [calendarMonth]);
  const firstMonth = batch?.periodStart.slice(0, 7) || "";
  const lastMonth = batch?.periodEnd.slice(0, 7) || "";
  const selectedDaySpots = useMemo(() => scopedSpots.filter((spot) => spot.airDate.slice(0, 10) === selectedDay), [scopedSpots, selectedDay]);
  const campaignStats = useMemo(() => {
    const campaigns = new Map<string, CampaignStat>();
    scopedSpots.forEach((spot) => {
      const product = spot.product.trim() || "Sin producto";
      const brandName = spot.brand.trim() || "Sin marca";
      const key = `${brandName}\u0000${product}`;
      const day = spot.airDate.slice(0, 10);
      const current = campaigns.get(key);
      if (current) {
        current.count += 1;
        current.channels.add(spot.channel);
        current.seconds += spot.durationSec || 0;
        current.firstDate = day < current.firstDate ? day : current.firstDate;
        current.lastDate = day > current.lastDate ? day : current.lastDate;
      } else campaigns.set(key, { brand: brandName, product, count: 1, channels: new Set([spot.channel]), seconds: spot.durationSec || 0, firstDate: day, lastDate: day });
    });
    return [...campaigns.values()].sort((a, b) => b.count - a.count);
  }, [scopedSpots]);

  function setCalendarDate(day: string) {
    setSelectedDay(day);
    setDateFrom(day);
    setDateTo(day);
    setPage(1);
  }

  function shiftMonth(offset: number) {
    if (!monthStart) return;
    const next = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + offset, 1));
    setCalendarMonth(`${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`);
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true); setError(""); setNotice("");
    const form = new FormData(); form.append("file", file);
    try {
      const response = await fetch("/api/import", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "No se pudo importar el archivo."); return; }
      setUploadOpen(false);
      setView("dashboard");
      setNotice(`Importación lista: ${fmtNum.format(result.batch.rowCount)} registros guardados.`);
      await load();
    } catch {
      setError("No se pudo completar la importación. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (auth === null) return <div className="loading-screen"><span className="loading-dot" /> Preparando tu espacio…</div>;

  const navItems: { id: View; title: string; Icon: typeof Activity }[] = [
    { id: "dashboard", title: "Dashboard", Icon: Activity },
    { id: "campaigns", title: "Reporte de Campañas", Icon: Megaphone },
    { id: "calendar", title: "Calendario", Icon: CalendarDays },
    { id: "analytics", title: "Analítica", Icon: BarChart3 },
  ];

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand-mark" href="/"><span className="brand-symbol"><Radio size={18} /></span> BRANDIA</a>
        <div className="sidebar-product"><span className="eyebrow">PLATAFORMA</span><div>PROYECTO MARTE <span className="version-pill">v0.2</span></div></div>
        <span className="nav-label">VISTAS</span>
        <nav className="sidebar-nav" aria-label="Vistas de PROYECTO MARTE">
          {navItems.map(({ id, title, Icon }) => (
            <button key={id} type="button" className={`nav-item ${view === id ? "active" : ""}`} aria-label={title} title={title} aria-current={view === id ? "page" : undefined} onClick={() => { setView(id); setPage(1); }}>
              <Icon size={17} /><span>{title}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user"><div className="avatar">B</div><div><strong>{user?.email || "Brandia"}</strong><small>{user?.role === "admin" ? "Administrador" : "Consulta"}</small></div><button className="icon-button logout-icon" onClick={logout} title="Cerrar sesión"><LogOut size={16} /></button></div>
          <div className="sidebar-foot">© 2026 Brandia</div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar"><div className="crumb"><strong>{viewLabels[view]}</strong></div><div className="top-actions"><span className="live-label"><i /> SISTEMA ACTIVO</span><button className="top-logout" onClick={logout}><LogOut size={15} /> Salir</button></div></header>
        <div className="content">
          {notice && <div className="notice"><Check size={16} />{notice}<button onClick={() => setNotice("")}><X size={15} /></button></div>}
          {error && <div className="form-error page-error">{error}<button onClick={() => setError("")}><X size={15} /></button></div>}

          <div className="filter-bar">
            <label className="calendar-input"><CalendarDays size={15} /><span>Desde</span><input aria-label="Fecha inicial" type="date" min={batch?.periodStart.slice(0, 10)} max={dateTo || batch?.periodEnd.slice(0, 10)} value={dateFrom} onChange={(event) => { setDateFrom(event.target.value); setPage(1); }} /></label>
            <span className="filter-separator">—</span>
            <label className="calendar-input"><span>Hasta</span><input aria-label="Fecha final" type="date" min={dateFrom || batch?.periodStart.slice(0, 10)} max={batch?.periodEnd.slice(0, 10)} value={dateTo} onChange={(event) => { setDateTo(event.target.value); setPage(1); }} /></label>
            <label className="brand-filter"><Activity size={15} /><select aria-label="Filtrar por marca" value={brand} onChange={(event) => { setBrand(event.target.value); setPage(1); }}><option>Todas las marcas</option>{brands.map((name) => <option key={name}>{name}</option>)}</select><ChevronDown size={13} /></label>
            {user?.role === "admin" && spots.length > 0 && <button className="primary-button import-button" onClick={() => { setError(""); setUploadOpen(true); }}><Upload size={16} /> Importar monitoreo</button>}
          </div>

          {!spots.length ? (
            <section className="empty-state"><div className="empty-icon"><FileSpreadsheet size={25} /></div><h2>{user?.role === "admin" ? "Tu monitoreo empieza aquí" : "Aún no hay datos publicados"}</h2><p>{user?.role === "admin" ? "Importa el reporte XLSX de monitoreo para visualizar emisiones, marcas y productos." : "Cuando Brandia publique el primer monitoreo, podrás consultarlo aquí."}</p>{user?.role === "admin" && <button className="primary-button" onClick={() => setUploadOpen(true)}><Upload size={16} /> Importar primer archivo</button>}</section>
          ) : <>
            {view !== "dashboard" && <div className="view-heading"><span className="eyebrow">INTELIGENCIA DE MEDIOS <span className="dot-sep">·</span> PERÚ</span><h1>{viewLabels[view]}</h1><p>{view === "campaigns" ? "Resumen de presencia por marca y producto." : view === "calendar" ? "Explora las emisiones por fecha." : "Distribución de spots en el periodo seleccionado."}</p></div>}

            {view === "dashboard" && <>
              <div className="stats-grid">
                <article className="stat-card"><div className="stat-top"><span>Spots detectados</span><span className="stat-icon orange"><Radio size={17} /></span></div><strong>{fmtNum.format(scopedSpots.length)}</strong><small>emisiones en el periodo</small></article>
                <article className="stat-card"><div className="stat-top"><span>Marcas activas</span><span className="stat-icon violet"><Activity size={17} /></span></div><strong>{fmtNum.format(new Set(scopedSpots.map((spot) => spot.brand)).size)}</strong><small>marcas con presencia radial</small></article>
                <article className="stat-card"><div className="stat-top"><span>Emisoras</span><span className="stat-icon green"><Radio size={17} /></span></div><strong>{fmtNum.format(new Set(scopedSpots.map((spot) => spot.channel)).size)}</strong><small>{[...new Set(scopedSpots.map((spot) => spot.channel))].sort().join(", ") || "sin emisoras"}</small></article>
                <article className="stat-card"><div className="stat-top"><span>Tiempo al aire</span><span className="stat-icon blue"><Clock3 size={17} /></span></div><strong>{Math.floor(totalSeconds / 60)}<em> min</em></strong><small>{fmtNum.format(scopedSpots.length)} anuncios monitoreados</small></article>
              </div>

              <div className="analysis-grid">
                <article className="panel trend-panel"><div className="panel-heading"><div><h2>Actividad diaria</h2><p>Spots detectados por día</p></div><span className="panel-badge"><span /> {daily.length} días</span></div><div className="chart-area"><div className="chart-y"><span>{fmtNum.format(maxDaily)}</span><span>{fmtNum.format(Math.round(maxDaily / 2))}</span><span>0</span></div><div className="bars">{daily.map(([day, value]) => <div className="bar-column" key={day}><div className="bar-value">{value}</div><div className="bar-track"><div className="bar" style={{ height: `${Math.max(4, value / maxDaily * 100)}%` }} /></div><span>{new Intl.DateTimeFormat("es-PE", { weekday: "short", day: "2-digit", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))}</span></div>)}</div></div><div className="chart-legend"><span /><span>Spots emitidos</span></div></article>
                <article className="panel brands-panel"><div className="panel-heading"><div><h2>Marcas con más presencia</h2><p>Participación por número de spots</p></div><button className="quiet-button" onClick={() => document.getElementById("emissions")?.scrollIntoView({ behavior: "smooth" })}>Ver detalle <ArrowUpRight size={14} /></button></div><div className="brand-list">{brandStats.map(([name, count], index) => <div className="brand-row" key={name}><span className="brand-initials" style={{ background: `${colors[index]}15`, color: colors[index] }}>{initials(name)}</span><div className="brand-info"><div><strong>{name}</strong><span>{fmtNum.format(count)}</span></div><div className="brand-bar"><span style={{ width: `${count / Math.max(1, brandStats[0]?.[1] || 1) * 100}%`, background: colors[index] }} /></div></div></div>)}</div></article>
              </div>

              <section className="panel table-panel" id="emissions"><div className="table-heading"><div><h2>Registro de emisiones</h2><p>Detalle de anuncios detectados en radio</p></div><div className="table-filters"><label className="search-box"><Search size={15} /><input placeholder="Buscar marca, producto…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label><label className="station-select"><Radio size={15} /><select value={station} onChange={(event) => { setStation(event.target.value); setPage(1); }}><option>Todas las emisoras</option>{stations.map((name) => <option key={name}>{name}</option>)}</select><ChevronDown size={13} /></label></div></div><div className="table-wrap"><table><thead><tr><th>FECHA Y HORA</th><th>EMISORA</th><th>MARCA</th><th>PRODUCTO / CAMPAÑA</th><th>DURACIÓN</th><th>CATEGORÍA</th></tr></thead><EmissionRows spots={pageRows} /></table>{!pageRows.length && <div className="no-results">No hay emisiones para esta búsqueda.</div>}</div><div className="table-footer"><span>Mostrando <strong>{filtered.length ? (page - 1) * 10 + 1 : 0}–{Math.min(page * 10, filtered.length)}</strong> de <strong>{fmtNum.format(filtered.length)}</strong> spots</span><div className="pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Página anterior"><ChevronLeft size={16} /></button><span>{page} / {pages}</span><button disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Página siguiente"><ChevronRight size={16} /></button></div></div></section>
            </>}

            {view === "campaigns" && <>
              <div className="stats-grid campaign-summary">
                <article className="stat-card"><div className="stat-top"><span>Campañas</span><span className="stat-icon orange"><Megaphone size={17} /></span></div><strong>{fmtNum.format(campaignStats.length)}</strong><small>marca y producto</small></article>
                <article className="stat-card"><div className="stat-top"><span>Spots</span><span className="stat-icon violet"><Radio size={17} /></span></div><strong>{fmtNum.format(scopedSpots.length)}</strong><small>en el periodo</small></article>
                <article className="stat-card"><div className="stat-top"><span>Marcas</span><span className="stat-icon green"><Activity size={17} /></span></div><strong>{fmtNum.format(new Set(scopedSpots.map((spot) => spot.brand)).size)}</strong><small>con presencia</small></article>
                <article className="stat-card"><div className="stat-top"><span>Tiempo al aire</span><span className="stat-icon blue"><Clock3 size={17} /></span></div><strong>{Math.floor(totalSeconds / 60)}<em> min</em></strong><small>duración acumulada</small></article>
              </div>
              <section className="panel table-panel"><div className="table-heading"><div><h2>Campañas por presencia</h2><p>Agrupadas por marca y producto en las fechas seleccionadas</p></div><span className="panel-badge">{campaignStats.length} campañas</span></div><div className="table-wrap"><table className="campaign-table"><thead><tr><th>MARCA</th><th>PRODUCTO / CAMPAÑA</th><th>SPOTS</th><th>EMISORAS</th><th>TIEMPO AL AIRE</th><th>PRIMERA EMISIÓN</th><th>ÚLTIMA EMISIÓN</th></tr></thead><tbody>{campaignStats.map((campaign) => <tr key={`${campaign.brand}-${campaign.product}`}><td><span className="table-brand"><span>{initials(campaign.brand)}</span>{campaign.brand}</span></td><td className="product-cell">{campaign.product}</td><td><strong>{fmtNum.format(campaign.count)}</strong></td><td>{fmtNum.format(campaign.channels.size)}</td><td><span className="duration-cell"><Clock3 size={13} />{Math.floor(campaign.seconds / 60)} min</span></td><td>{fmtDate(`${campaign.firstDate}T00:00:00Z`)}</td><td>{fmtDate(`${campaign.lastDate}T00:00:00Z`)}</td></tr>)}</tbody></table>{!campaignStats.length && <div className="no-results">No hay campañas para los filtros elegidos.</div>}</div></section>
            </>}

            {view === "calendar" && <>
              <section className="panel calendar-panel"><div className="calendar-heading"><div><h2>{calendarTitle}</h2><p>Selecciona un día para ver sus emisiones</p></div><div className="calendar-nav"><button disabled={!calendarMonth || calendarMonth <= firstMonth} onClick={() => shiftMonth(-1)} aria-label="Mes anterior"><ChevronLeft size={17} /></button><button disabled={!calendarMonth || calendarMonth >= lastMonth} onClick={() => shiftMonth(1)} aria-label="Mes siguiente"><ChevronRight size={17} /></button></div></div><div className="calendar-grid">{weekDays.map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}{calendarCells.map((day, index) => {
                if (!day) return <div className="calendar-day calendar-spacer" key={`spacer-${index}`} />;
                const count = dailyCounts.get(day) || 0;
                const available = (!batch || (day >= batch.periodStart.slice(0, 10) && day <= batch.periodEnd.slice(0, 10)));
                return <button key={day} type="button" className={`calendar-day ${day === selectedDay ? "is-selected" : ""} ${count ? "has-spots" : ""}`} disabled={!available} aria-label={`${fmtDate(`${day}T00:00:00Z`)}: ${count} spots`} onClick={() => setCalendarDate(day)}><span className="calendar-day-number">{Number(day.slice(-2))}</span>{count > 0 && <span className="calendar-day-count">{fmtNum.format(count)} spots</span>}</button>;
              })}</div></section>
              <section className="panel table-panel calendar-emissions"><div className="table-heading"><div><h2>Emisiones del {selectedDay ? fmtDate(`${selectedDay}T00:00:00Z`) : "día seleccionado"}</h2><p>{fmtNum.format(selectedDaySpots.length)} spots detectados</p></div></div><div className="table-wrap"><table><thead><tr><th>FECHA Y HORA</th><th>EMISORA</th><th>MARCA</th><th>PRODUCTO / CAMPAÑA</th><th>DURACIÓN</th><th>CATEGORÍA</th></tr></thead><EmissionRows spots={selectedDaySpots.slice(0, 100)} /></table>{!selectedDaySpots.length && <div className="no-results">No hay emisiones para este día.</div>}</div></section>
            </>}

            {view === "analytics" && <div className="analytics-grid">
              <BreakdownPanel title="Spots por emisora" subtitle="Distribución de las emisoras con mayor actividad" items={channelStats} />
              <BreakdownPanel title="Spots por categoría" subtitle="Clasificación reportada en el monitoreo" items={categoryStats} />
              <BreakdownPanel title="Marcas con mayor presencia" subtitle="Ordenadas por cantidad de emisiones" items={aggregateCounts(scopedSpots, (spot) => spot.brand, 10)} />
              <article className="panel analytics-summary"><div className="panel-heading"><div><h2>Resumen del periodo</h2><p>Indicadores según los filtros actuales</p></div></div><div className="analytics-metric"><span>Total de spots</span><strong>{fmtNum.format(scopedSpots.length)}</strong></div><div className="analytics-metric"><span>Marcas activas</span><strong>{fmtNum.format(new Set(scopedSpots.map((spot) => spot.brand)).size)}</strong></div><div className="analytics-metric"><span>Emisoras activas</span><strong>{fmtNum.format(new Set(scopedSpots.map((spot) => spot.channel)).size)}</strong></div><div className="analytics-metric"><span>Tiempo al aire</span><strong>{Math.floor(totalSeconds / 60)} min</strong></div></article>
            </div>}
          </>}

          <footer className="page-footer"><span>PROYECTO MARTE <span className="dot-sep">·</span> INTELIGENCIA DE MEDIOS <span className="version-pill">v0.2</span></span><span>Datos actualizados al importar cada reporte <ArrowUpRight size={12} /></span></footer>
        </div>
      </section>

      {uploadOpen && user?.role === "admin" && <div className="modal-backdrop" onClick={() => !busy && setUploadOpen(false)}><section className="upload-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setUploadOpen(false)} disabled={busy}><X size={18} /></button><span className="eyebrow">NUEVA IMPORTACIÓN</span><h2>Subir monitoreo</h2><p>Selecciona el reporte de spots en formato XLSX. Se guardarán los datos procesados en la base y el archivo original se descartará.</p><label className={`dropzone ${busy ? "is-busy" : ""}`}><input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={upload} disabled={busy} /><span className="drop-icon">{busy ? <span className="spinner" /> : <Upload size={21} />}</span><strong>{busy ? "Procesando archivo…" : "Seleccionar archivo XLSX"}</strong><small>Máximo 15 MB · Hasta 50,000 registros</small></label><div className="upload-foot"><FileSpreadsheet size={15} /> Debe incluir fecha, hora, duración, emisora, marca y producto.</div></section></div>}
    </main>
  );
}

