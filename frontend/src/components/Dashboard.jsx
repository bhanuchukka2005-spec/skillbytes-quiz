import { useState, useEffect, useRef } from "react";
import { api } from "../api";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, AreaChart, Area,
  FunnelChart, Funnel, LabelList, Cell
} from "recharts";

// Convert analytics data to CSV and trigger download
function downloadCSV(data, filename) {
  if (!data || data.length === 0) return;
  const headers = Object.keys(data[0]).join(",");
  const rows = data.map(row => Object.values(row).join(",")).join("\n");
  const blob = new Blob([headers + "\n" + rows], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Dashboard() {
  const [summary, setSummary]           = useState(null);
  const [dau, setDau]                   = useState([]);
  const [responseTime, setResponseTime] = useState([]);
  const [peakHours, setPeakHours]       = useState([]);
  const [dropoff, setDropoff]           = useState([]);
  const [completion, setCompletion]     = useState(null);
  const [lastRefresh, setLastRefresh]   = useState(new Date());
  const [refreshing, setRefreshing]     = useState(false);
  const intervalRef = useRef(null);

  const fetchAll = async () => {
    setRefreshing(true);
    const [s, d, r, p, dr, c] = await Promise.all([
      api.getAnalyticsSummary(),
      api.getDailyActiveUsers(),
      api.getAvgResponseTime(),
      api.getPeakHours(),
      api.getDropoffAnalysis(),
      api.getCompletionRate(),
    ]);
    setSummary(s);
    setDau(d);
    setResponseTime(r.daily || []);
    setPeakHours(p);
    // Format dropoff for funnel chart
    setDropoff(dr.map(d => ({
      name: d.dropoff_question === null ? "Completed" : `Quit at Q${d.dropoff_question}`,
      value: d.count,
    })));
    setCompletion(c);
    setLastRefresh(new Date());
    setRefreshing(false);
  };

  useEffect(() => {
    fetchAll();
    // Auto-refresh every 30 seconds
    intervalRef.current = setInterval(fetchAll, 30000);
    return () => clearInterval(intervalRef.current);
  }, []);

  if (!summary) return (
    <div className="loader">
      <div className="loader-spinner">📊</div>
      <p>Loading analytics...</p>
    </div>
  );

  const cards = [
    { label: "Daily Active Users",  value: summary.daily_active_users,          icon: "👤", color: "#25d366" },
    { label: "Weekly Active Users", value: summary.weekly_active_users,          icon: "👥", color: "#128c7e" },
    { label: "Questions Served",    value: summary.questions_served,             icon: "📤", color: "#075e54" },
    { label: "Questions Answered",  value: summary.questions_answered,           icon: "✅", color: "#27ae60" },
    { label: "Completion Rate",     value: `${summary.completion_rate}%`,        icon: "🏁", color: "#2980b9" },
    { label: "Avg Response Time",   value: `${summary.avg_response_time_seconds}s`, icon: "⏱️", color: "#8e44ad" },
  ];

  // Format hour labels: 14 → "2 PM"
  const formatHour = (h) => {
    if (h === 0) return "12 AM";
    if (h < 12) return `${h} AM`;
    if (h === 12) return "12 PM";
    return `${h - 12} PM`;
  };

  const peakHoursFormatted = peakHours.map(p => ({
    ...p,
    label: formatHour(p.hour)
  }));

  // Completion pie data
  const pieData = completion ? [
    { name: "Completed", value: completion.completed,                              color: "#25d366" },
    { name: "Dropped",   value: completion.total_sessions - completion.completed,  color: "#e74c3c" },
  ] : [];

  return (
    <div className="dashboard">

      {/* Refresh bar */}
      <div className="refresh-bar">
        <span className="refresh-time">
          Last updated: {lastRefresh.toLocaleTimeString()}
        </span>
        <button className="refresh-btn" onClick={fetchAll} disabled={refreshing}>
          {refreshing ? "⏳ Refreshing..." : "🔄 Refresh"}
        </button>
      </div>

      {/* Metric cards */}
      <div className="cards-grid">
        {cards.map(card => (
          <div key={card.label} className="metric-card" style={{ borderTop: `4px solid ${card.color}` }}>
            <div className="metric-icon">{card.icon}</div>
            <div className="metric-value" style={{ color: card.color }}>{card.value}</div>
            <div className="metric-label">{card.label}</div>
          </div>
        ))}
      </div>

      {/* DAU Chart */}
      <div className="chart-card">
        <div className="chart-header">
          <h3 className="chart-title">📅 Daily Active Users</h3>
          <button className="csv-btn" onClick={() => downloadCSV(dau, "daily_active_users.csv")}>
            ⬇ CSV
          </button>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={dau}>
            <defs>
              {/* Gradient fill under the area chart */}
              <linearGradient id="dauGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#25d366" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#25d366" stopOpacity={0}   />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 9 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip
              contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 2px 8px rgba(0,0,0,0.1)" }}
            />
            <Area type="monotone" dataKey="count" stroke="#25d366" fill="url(#dauGrad)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Response Time Chart */}
      <div className="chart-card">
        <div className="chart-header">
          <h3 className="chart-title">⏱️ Avg Response Time (ms)</h3>
          <button className="csv-btn" onClick={() => downloadCSV(responseTime, "response_time.csv")}>
            ⬇ CSV
          </button>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={responseTime}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 9 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip
              formatter={(val) => [`${(val / 1000).toFixed(1)}s`, "Avg Time"]}
              contentStyle={{ borderRadius: "8px", border: "none" }}
            />
            <Line type="monotone" dataKey="avg_ms" stroke="#8e44ad" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Peak Hours Chart */}
      <div className="chart-card">
        <div className="chart-header">
          <h3 className="chart-title">🕐 Peak Activity Hours</h3>
          <button className="csv-btn" onClick={() => downloadCSV(peakHoursFormatted, "peak_hours.csv")}>
            ⬇ CSV
          </button>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={peakHoursFormatted}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="label" tick={{ fontSize: 9 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={{ borderRadius: "8px", border: "none" }} />
            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
              {/* Color each bar by intensity */}
              {peakHoursFormatted.map((entry, index) => (
                <Cell
                  key={index}
                  fill={entry.count > 20 ? "#075e54" : entry.count > 10 ? "#128c7e" : "#25d366"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Drop-off Analysis */}
      <div className="chart-card">
        <div className="chart-header">
          <h3 className="chart-title">📉 Drop-off Analysis</h3>
          <button className="csv-btn" onClick={() => downloadCSV(dropoff, "dropoff.csv")}>
            ⬇ CSV
          </button>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={dropoff} layout="vertical">
            {/* layout="vertical" flips axes — good for named categories */}
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis type="number" tick={{ fontSize: 10 }} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
            <Tooltip contentStyle={{ borderRadius: "8px", border: "none" }} />
            <Bar dataKey="value" radius={[0, 6, 6, 0]}>
              {dropoff.map((entry, index) => (
                <Cell
                  key={index}
                  fill={entry.name === "Completed" ? "#25d366" : "#e74c3c"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Completion Rate visual */}
      {completion && (
        <div className="chart-card">
          <h3 className="chart-title">🏁 Completion Rate</h3>
          <div className="completion-wrap">
            {/* Big circular ring showing completion % */}
            <svg viewBox="0 0 120 120" width="140" height="140">
              <circle cx="60" cy="60" r="50" fill="none" stroke="#f0f0f0" strokeWidth="12" />
              <circle
                cx="60" cy="60" r="50"
                fill="none"
                stroke="#25d366"
                strokeWidth="12"
                strokeDasharray={`${2 * Math.PI * 50}`}
                strokeDashoffset={`${2 * Math.PI * 50 * (1 - completion.rate / 100)}`}
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
                style={{ transition: "stroke-dashoffset 1s ease" }}
              />
              <text x="60" y="55" textAnchor="middle" fontSize="20" fontWeight="bold" fill="#075e54">
                {completion.rate}%
              </text>
              <text x="60" y="72" textAnchor="middle" fontSize="9" fill="#667781">
                completed
              </text>
            </svg>
            <div className="completion-stats">
              <div className="comp-stat">
                <span className="comp-dot" style={{ background: "#25d366" }} />
                Completed: {completion.completed}
              </div>
              <div className="comp-stat">
                <span className="comp-dot" style={{ background: "#e74c3c" }} />
                Dropped: {completion.total_sessions - completion.completed}
              </div>
              <div className="comp-stat">
                <span className="comp-dot" style={{ background: "#075e54" }} />
                Total: {completion.total_sessions}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}