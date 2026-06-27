requireAuth();

document.getElementById('sidebarUser').textContent =
  localStorage.getItem('nad_user') || 'admin';

const formatDateTime = (iso) => {
  const d = new Date(iso);
  return d.toLocaleString([], {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
};

let allAnomalies = [];

const loadAnomalies = async () => {
  const severity = document.getElementById('filterSeverity').value;
  const type = document.getElementById('filterType').value;
  const acknowledged = document.getElementById('filterAck').value;

  let url = `${API}/anomalies?`;
  if (severity) url += `severity=${severity}&`;
  if (type) url += `type=${type}&`;
  if (acknowledged !== '') url += `acknowledged=${acknowledged}&`;

  try {
    const res = await fetch(url, { headers: authHeaders() });
    if (res.status === 401) { logout(); return; }
    allAnomalies = await res.json();

    renderTable(allAnomalies);
    updateSummary(allAnomalies);
  } catch (err) {
    console.error('Error loading anomalies:', err);
  }
};

const renderTable = (data) => {
  const tbody = document.getElementById('anomalyTableBody');
  document.getElementById('tableSubtitle').textContent =
    `${data.length} record${data.length !== 1 ? 's' : ''} found`;

  if (!data.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="empty-row">
          <i data-lucide="shield-check" style="width:16px; height:16px;"></i>
          No anomalies match your filters
        </td>
      </tr>`;
    lucide.createIcons();
    return;
  }

  tbody.innerHTML = data.map(a => `
    <tr id="row-${a._id}" class="${a.acknowledged ? 'row-acked' : ''}">
      <td>${formatDateTime(a.detectionTime)}</td>
      <td><span class="type-badge">${a.type.replace(/_/g, ' ')}</span></td>
      <td><span class="badge badge-${a.severity}">${a.severity}</span></td>
      <td>${a.metricValue?.toLocaleString()}</td>
      <td>${a.baselineValue?.toLocaleString()}</td>
      <td>${a.deviationScore?.toFixed(2)}</td>
      <td class="desc-cell">${a.description}</td>
      <td>
        ${a.acknowledged
          ? '<span class="ack-badge acked">Acknowledged</span>'
          : '<span class="ack-badge unacked">Pending</span>'
        }
      </td>
      <td>
        ${!a.acknowledged
          ? `<button class="btn btn-outline btn-sm" onclick="acknowledge('${a._id}')">
               <i data-lucide="check" style="width:13px; height:13px;"></i>
               Acknowledge
             </button>`
          : '<span style="color: var(--text-muted); font-size: 0.8rem;">Done</span>'
        }
      </td>
    </tr>
  `).join('');

  lucide.createIcons();
};

const updateSummary = (data) => {
  document.getElementById('summaryTotal').textContent = data.length;
  document.getElementById('summaryUnacked').textContent =
    data.filter(a => !a.acknowledged).length;
  document.getElementById('summarySpikes').textContent =
    data.filter(a => a.type === 'traffic_spike').length;
  document.getElementById('summaryFloods').textContent =
    data.filter(a => a.type === 'login_flood').length;
};

const acknowledge = async (id) => {
  try {
    const res = await fetch(`${API}/anomalies/${id}/acknowledge`, {
      method: 'PATCH',
      headers: authHeaders()
    });
    if (res.ok) loadAnomalies();
  } catch (err) {
    console.error('Acknowledge error:', err);
  }
};

const acknowledgeAll = async () => {
  const unacked = allAnomalies.filter(a => !a.acknowledged);
  if (!unacked.length) return;
  await Promise.all(unacked.map(a => acknowledge(a._id)));
};

const resetFilters = () => {
  document.getElementById('filterSeverity').value = '';
  document.getElementById('filterType').value = '';
  document.getElementById('filterAck').value = '';
  loadAnomalies();
};

loadAnomalies();