requireAuth();

const socket = io('http://localhost:5000');

let trafficChart, loginChart;
let trafficLabels = [], trafficData = [], baselineData = [];
let loginLabels = [], failedData = [], successData = [];

// ── FORMAT HELPERS ──
const formatBytes = (bytes) => {
  if (bytes >= 1e9) return (bytes / 1e9).toFixed(1) + ' GB';
  if (bytes >= 1e6) return (bytes / 1e6).toFixed(1) + ' MB';
  if (bytes >= 1e3) return (bytes / 1e3).toFixed(1) + ' KB';
  return bytes + ' B';
};

const formatTime = (iso) => {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDateTime = (iso) => {
  const d = new Date(iso);
  return d.toLocaleString([], {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
};

// ── INIT CHARTS ──
const initCharts = () => {
  const chartDefaults = {
    responsive: true,
    plugins: { legend: { display: true, labels: { color: '#94a3b8', font: { size: 11 } } } },
    scales: {
      x: { ticks: { color: '#475569', font: { size: 10 } }, grid: { color: '#1e293b' } },
      y: { ticks: { color: '#475569', font: { size: 10 } }, grid: { color: '#1e293b' } }
    }
  };

  trafficChart = new Chart(document.getElementById('trafficChart'), {
    type: 'line',
    data: {
      labels: trafficLabels,
      datasets: [
        {
          label: 'Packets',
          data: trafficData,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59,130,246,0.08)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointBackgroundColor: '#3b82f6'
        },
        {
          label: 'Baseline',
          data: baselineData,
          borderColor: '#10b981',
          backgroundColor: 'transparent',
          borderWidth: 2,
          borderDash: [5, 5],
          pointRadius: 0,
          tension: 0.4
        }
      ]
    },
    options: chartDefaults
  });

  loginChart = new Chart(document.getElementById('loginChart'), {
    type: 'bar',
    data: {
      labels: loginLabels,
      datasets: [
        {
          label: 'Failed',
          data: failedData,
          backgroundColor: 'rgba(239,68,68,0.7)',
          borderRadius: 4
        },
        {
          label: 'Success',
          data: successData,
          backgroundColor: 'rgba(16,185,129,0.7)',
          borderRadius: 4
        }
      ]
    },
    options: { ...chartDefaults, scales: { ...chartDefaults.scales, x: { ...chartDefaults.scales.x, stacked: false } } }
  });
};

// ── LOAD STATS ──
const loadStats = async () => {
  try {
    const res = await fetch(`${API}/dashboard/stats`, { headers: authHeaders() });
    if (res.status === 401) { logout(); return; }
    const data = await res.json();

    document.getElementById('statPackets').textContent = data.totalPackets?.toLocaleString() || '0';
    document.getElementById('statBytes').textContent = formatBytes(data.totalBytes || 0);
    document.getElementById('statIps').textContent = data.uniqueSrcIps || '0';
    document.getElementById('statAnomalies').textContent = data.totalAnomaliesToday || '0';
    document.getElementById('statFailedLogins').textContent = data.failedLogins || '0';
    document.getElementById('statTotalLogins').textContent = data.totalLoginAttempts || '0';
    document.getElementById('lastUpdated').textContent = new Date().toLocaleTimeString();
  } catch (err) {
    console.error('Stats error:', err);
  }
};

// ── LOAD TRAFFIC CHART ──
const loadTrafficChart = async () => {
  try {
    const res = await fetch(`${API}/dashboard/traffic?limit=20`, { headers: authHeaders() });
    const data = await res.json();

    trafficLabels.length = 0;
    trafficData.length = 0;
    baselineData.length = 0;

    const avg = data.reduce((a, b) => a + b.totalPackets, 0) / data.length;

    data.forEach(d => {
      trafficLabels.push(formatTime(d.timestamp));
      trafficData.push(d.totalPackets);
      baselineData.push(Math.round(avg));
    });

    trafficChart.update();
  } catch (err) {
    console.error('Traffic chart error:', err);
  }
};

// ── LOAD LOGIN CHART ──
const loadLoginChart = async () => {
  try {
    const res = await fetch(`${API}/dashboard/logins?limit=20`, { headers: authHeaders() });
    const data = await res.json();

    // Group by minute
    const grouped = {};
    data.forEach(d => {
      const key = formatTime(d.timestamp);
      if (!grouped[key]) grouped[key] = { failed: 0, success: 0 };
      if (d.success) grouped[key].success++;
      else grouped[key].failed++;
    });

    loginLabels.length = 0;
    failedData.length = 0;
    successData.length = 0;

    Object.entries(grouped).forEach(([time, val]) => {
      loginLabels.push(time);
      failedData.push(val.failed);
      successData.push(val.success);
    });

    loginChart.update();
  } catch (err) {
    console.error('Login chart error:', err);
  }
};

// ── LOAD RECENT ANOMALIES ──
const loadAnomalies = async () => {
  try {
    const res = await fetch(`${API}/anomalies?acknowledged=false`, { headers: authHeaders() });
    const data = await res.json();
    const tbody = document.getElementById('anomalyTableBody');

    if (!data.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-row">
            <i data-lucide="shield-check" style="width:16px; height:16px;"></i>
            No unacknowledged anomalies
          </td>
        </tr>`;
      lucide.createIcons();
      return;
    }

    tbody.innerHTML = data.slice(0, 8).map(a => `
      <tr>
        <td>${formatDateTime(a.detectionTime)}</td>
        <td><span class="type-badge">${a.type.replace('_', ' ')}</span></td>
        <td><span class="badge badge-${a.severity}">${a.severity}</span></td>
        <td>${a.metricValue?.toLocaleString()}</td>
        <td>${a.baselineValue?.toLocaleString()}</td>
        <td>${a.deviationScore?.toFixed(2)}</td>
        <td class="desc-cell">${a.description}</td>
      </tr>
    `).join('');

    lucide.createIcons();
  } catch (err) {
    console.error('Anomalies error:', err);
  }
};

// ── TOAST POPUP ──
const showToast = (anomaly) => {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${anomaly.severity}`;
  toast.innerHTML = `
    <div class="toast-title">
      ${anomaly.severity.toUpperCase()} — ${anomaly.type.replace('_', ' ').toUpperCase()}
    </div>
    <div class="toast-message">${anomaly.message}</div>
    <div class="toast-time">${new Date(anomaly.time).toLocaleTimeString()}</div>
  `;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 6000);
};

// ── SOCKET.IO LIVE UPDATES ──
socket.on('anomaly', (data) => {
  showToast(data);
  loadStats();
  loadAnomalies();

  // Flash traffic status
  const badge = document.getElementById('trafficStatus');
  badge.textContent = 'Anomaly!';
  badge.style.background = 'rgba(239,68,68,0.15)';
  badge.style.color = '#ef4444';
  setTimeout(() => {
    badge.textContent = 'Normal';
    badge.style.background = '';
    badge.style.color = '';
  }, 10000);
});

socket.on('trafficUpdate', (data) => {
  const time = formatTime(data.timestamp);
  if (trafficLabels.length > 20) {
    trafficLabels.shift();
    trafficData.shift();
    baselineData.shift();
  }
  trafficLabels.push(time);
  trafficData.push(data.totalPackets);
  baselineData.push(data.baseline);
  trafficChart.update();
  document.getElementById('lastUpdated').textContent = new Date().toLocaleTimeString();
});

socket.on('connect', () => {
  document.getElementById('statusDot').classList.add('active');
  document.getElementById('statusText').textContent = 'Engine Active';
});

socket.on('disconnect', () => {
  document.getElementById('statusDot').classList.remove('active');
  document.getElementById('statusText').textContent = 'Disconnected';
});

// ── SIDEBAR USER ──
document.getElementById('sidebarUser').textContent =
  localStorage.getItem('nad_user') || 'admin';

// ── INIT ──
initCharts();
loadStats();
loadTrafficChart();
loadLoginChart();
loadAnomalies();

// Refresh stats every 30s
setInterval(() => {
  loadStats();
  loadAnomalies();
}, 30000);