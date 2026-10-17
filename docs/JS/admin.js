const ADMIN_API_BASE = (() => {
  if (window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return `${window.location.protocol === 'file:' ? 'http:' : window.location.protocol}//${window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? window.location.hostname : 'localhost'}:5000/api`;
  }
  return '/api';
})();

const dashboardState = {
  projects: [],
  skills: [],
};

const elements = {
  apiDetail: document.getElementById('api-detail'),
  apiStatus: document.getElementById('api-status'),
  announcement: document.getElementById('dashboard-announcement'),
  categoryBreakdown: document.getElementById('category-breakdown'),
  categoryFilter: document.getElementById('category-filter'),
  connectionLabel: document.getElementById('connection-label'),
  currentDate: document.getElementById('current-date'),
  footerRefreshed: document.getElementById('footer-refreshed'),
  lastSynced: document.getElementById('last-synced'),
  menuToggle: document.getElementById('menu-toggle'),
  projectCount: document.getElementById('project-count'),
  projectRows: document.getElementById('project-rows'),
  projectSearch: document.getElementById('project-search'),
  projectResultCount: document.getElementById('project-result-count'),
  refreshButton: document.getElementById('refresh-button'),
  sidebar: document.getElementById('admin-sidebar'),
  sidebarBackdrop: document.getElementById('sidebar-backdrop'),
  skillCount: document.getElementById('skill-count'),
  skillDetail: document.getElementById('skill-detail'),
  skillsList: document.getElementById('skills-list'),
  adminShell: document.getElementById('admin-shell'),
  adminGate: document.getElementById('admin-gate'),
  gateMessage: document.getElementById('gate-message'),
  loginForm: document.getElementById('admin-login-form'),
  loginError: document.getElementById('login-error'),
  logoutButton: document.getElementById('logout-button'),
  loginSubmit: document.querySelector('#admin-login-form button[type="submit"]'),
  analyticsRange: document.getElementById('analytics-range'),
  analyticsRefresh: document.getElementById('analytics-refresh'),
  analyticsActiveUsers: document.getElementById('analytics-active-users'),
  analyticsSessions: document.getElementById('analytics-sessions'),
  analyticsPageViews: document.getElementById('analytics-page-views'),
  analyticsEngagementRate: document.getElementById('analytics-engagement-rate'),
  analyticsDateRange: document.getElementById('analytics-date-range'),
  analyticsStatus: document.getElementById('analytics-status'),
  trafficChart: document.getElementById('traffic-chart'),
  adminPageTitle: document.getElementById('admin-page-title'),
  adminViews: [...document.querySelectorAll('[data-admin-view]')],
  adminViewLinks: [...document.querySelectorAll('[data-admin-view-link]')],
  managerSearch: document.getElementById('manager-search'),
  managerCategoryFilter: document.getElementById('manager-category-filter'),
  managerCount: document.getElementById('manager-count'),
  projectGrid: document.getElementById('project-grid'),
  addProjectButton: document.getElementById('add-project-button'),
  projectDialog: document.getElementById('project-dialog'),
  projectForm: document.getElementById('project-form'),
  projectFormStatus: document.getElementById('project-form-status'),
  projectDialogTitle: document.getElementById('project-dialog-title'),
  saveProjectButton: document.getElementById('save-project-button'),
  skillsPageGrid: document.getElementById('skills-page-grid'),
};

const adminViewTitles = {
  overview: 'Overview',
  projects: 'Projects',
  analytics: 'Analytics',
  skills: 'Skills',
};

function setText(element, value) {
  element.textContent = value;
}

async function fetchDashboardData(path) {
  const response = await fetch(`${ADMIN_API_BASE}${path}`, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }
  return response.json();
}

async function adminRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${ADMIN_API_BASE}/admin${path}`, {
    ...options,
    headers,
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return body;
}

function createCell(className, text) {
  const cell = document.createElement('td');
  if (className) cell.className = className;
  if (text !== undefined) cell.textContent = text;
  return cell;
}

function safeExternalUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';

  try {
    const url = new URL(value, window.location.href);
    if (!['http:', 'https:'].includes(url.protocol)) return '';
    if (/example\.com|username/i.test(url.hostname + url.pathname)) return '';
    return url.href;
  } catch {
    return '';
  }
}

function makeProjectRow(project) {
  const row = document.createElement('tr');
  const projectCell = createCell('project-cell');
  const title = document.createElement('span');
  title.className = 'project-name';
  title.textContent = project.title || 'Untitled project';
  const description = document.createElement('span');
  description.className = 'project-description';
  description.textContent = project.description || 'No description provided';
  projectCell.append(title, description);

  const categoryCell = createCell();
  const category = document.createElement('span');
  category.className = 'category-badge';
  category.textContent = project.category || 'General';
  categoryCell.append(category);

  const tagsCell = createCell();
  const tags = document.createElement('div');
  tags.className = 'project-tags';
  (Array.isArray(project.tags) ? project.tags : []).slice(0, 3).forEach((tag) => {
    const tagElement = document.createElement('span');
    tagElement.className = 'project-tag';
    tagElement.textContent = tag;
    tags.append(tagElement);
  });
  if (!tags.childElementCount) {
    const noTags = document.createElement('span');
    noTags.className = 'project-tag';
    noTags.textContent = 'No tags';
    tags.append(noTags);
  }
  tagsCell.append(tags);

  const linkCell = createCell();
  const projectUrl = safeExternalUrl(project.liveUrl || project.live_url);
  if (projectUrl) {
    const link = document.createElement('a');
    link.className = 'project-outbound';
    link.href = projectUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `Open ${project.title || 'project'} in a new tab`);
    link.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>';
    linkCell.append(link);
  } else {
    linkCell.textContent = '—';
  }

  row.append(projectCell, categoryCell, tagsCell, linkCell);
  return row;
}

function renderProjects() {
  const searchTerm = elements.projectSearch.value.trim().toLowerCase();
  const selectedCategory = elements.categoryFilter.value;
  const filteredProjects = dashboardState.projects.filter((project) => {
    const category = project.category || 'General';
    const searchableText = [project.title, project.description, category, ...(project.tags || [])].join(' ').toLowerCase();
    return (selectedCategory === 'all' || category === selectedCategory) && searchableText.includes(searchTerm);
  });
  const visibleProjects = filteredProjects.slice(0, 5);

  elements.projectRows.replaceChildren();
  if (!visibleProjects.length) {
    const row = document.createElement('tr');
    const message = createCell('table-message', dashboardState.projects.length ? 'No projects match these filters.' : 'No projects are available yet.');
    message.colSpan = 4;
    row.append(message);
    elements.projectRows.append(row);
  } else {
    visibleProjects.forEach((project) => elements.projectRows.append(makeProjectRow(project)));
  }

  setText(elements.projectResultCount, `Showing ${visibleProjects.length} of ${filteredProjects.length} matching projects`);
}

function makeProjectCard(project) {
  const card = document.createElement('article');
  card.className = 'managed-project-card';

  const imageFrame = document.createElement('div');
  imageFrame.className = 'managed-project-image';
  const imageUrl = safeExternalUrl(project.imageUrl);
  if (imageUrl) {
    const image = document.createElement('img');
    image.src = imageUrl;
    image.alt = `${project.title || 'Project'} preview`;
    image.loading = 'lazy';
    image.addEventListener('error', () => {
      image.remove();
      imageFrame.innerHTML = '<i class="fa-regular fa-image" aria-hidden="true"></i>';
    }, { once: true });
    imageFrame.append(image);
  } else {
    const placeholderIcon = document.createElement('i');
    placeholderIcon.className = 'fa-regular fa-image';
    placeholderIcon.setAttribute('aria-hidden', 'true');
    imageFrame.append(placeholderIcon);
  }

  const content = document.createElement('div');
  content.className = 'managed-project-content';
  const heading = document.createElement('div');
  heading.className = 'managed-project-heading';
  const title = document.createElement('h3');
  title.textContent = project.title || 'Untitled project';
  const category = document.createElement('span');
  category.className = 'managed-project-category';
  category.textContent = project.category || 'General';
  heading.append(title, category);

  const description = document.createElement('p');
  description.className = 'managed-project-description';
  description.textContent = project.description || 'No description provided';

  const tags = document.createElement('div');
  tags.className = 'managed-project-tags';
  (Array.isArray(project.tags) ? project.tags : []).slice(0, 4).forEach((tag) => {
    const tagElement = document.createElement('span');
    tagElement.className = 'project-tag';
    tagElement.textContent = tag;
    tags.append(tagElement);
  });

  const actions = document.createElement('div');
  actions.className = 'managed-project-actions';
  const links = document.createElement('div');
  links.className = 'managed-project-links';
  [
    ['Live', project.liveUrl],
    ['Repo', project.repoUrl],
  ].forEach(([label, value]) => {
    const url = safeExternalUrl(value);
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.innerHTML = `${label}<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>`;
    links.append(link);
  });

  const tools = document.createElement('div');
  tools.className = 'managed-project-tools';
  const editButton = document.createElement('button');
  editButton.className = 'icon-button';
  editButton.type = 'button';
  editButton.title = `Edit ${project.title || 'project'}`;
  editButton.setAttribute('aria-label', editButton.title);
  editButton.innerHTML = '<i class="fa-regular fa-pen-to-square" aria-hidden="true"></i>';
  editButton.addEventListener('click', () => openProjectDialog(project));

  const deleteButton = document.createElement('button');
  deleteButton.className = 'icon-button delete-project-button';
  deleteButton.type = 'button';
  deleteButton.title = `Remove ${project.title || 'project'}`;
  deleteButton.setAttribute('aria-label', deleteButton.title);
  deleteButton.innerHTML = '<i class="fa-regular fa-trash-can" aria-hidden="true"></i>';
  deleteButton.addEventListener('click', () => removeProject(project));
  tools.append(editButton, deleteButton);

  actions.append(links, tools);
  content.append(heading, description, tags, actions);
  card.append(imageFrame, content);
  return card;
}

function renderProjectCards() {
  const searchTerm = elements.managerSearch.value.trim().toLowerCase();
  const selectedCategory = elements.managerCategoryFilter.value;
  const projects = dashboardState.projects.filter((project) => {
    const category = project.category || 'General';
    const tags = Array.isArray(project.tags) ? project.tags : [];
    const searchableText = [project.title, project.description, category, ...tags].join(' ').toLowerCase();
    return (selectedCategory === 'all' || category === selectedCategory) && searchableText.includes(searchTerm);
  });

  elements.projectGrid.replaceChildren();
  if (!projects.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-projects';
    const icon = document.createElement('i');
    icon.className = 'fa-regular fa-folder-open';
    icon.setAttribute('aria-hidden', 'true');
    const title = document.createElement('strong');
    title.textContent = dashboardState.projects.length ? 'No matching projects' : 'Your catalog is empty';
    const detail = document.createElement('p');
    detail.textContent = dashboardState.projects.length ? 'Try a different search or category.' : 'Add your first project to publish it to the portfolio.';
    empty.append(icon, title, detail);
    elements.projectGrid.append(empty);
  } else {
    projects.forEach((project) => elements.projectGrid.append(makeProjectCard(project)));
  }

  setText(elements.managerCount, `${projects.length} of ${dashboardState.projects.length} projects`);
}

function renderCategoryFilter() {
  const categories = [...new Set(dashboardState.projects.map((project) => project.category || 'General'))].sort((a, b) => a.localeCompare(b));
  [elements.categoryFilter, elements.managerCategoryFilter].forEach((filter) => {
    const currentValue = filter.value;
    filter.replaceChildren(new Option('All categories', 'all'));
    categories.forEach((category) => filter.add(new Option(category, category)));
    filter.value = categories.includes(currentValue) ? currentValue : 'all';
  });
}

function renderCategoryBreakdown() {
  elements.categoryBreakdown.replaceChildren();
  if (!dashboardState.projects.length) {
    const message = document.createElement('p');
    message.className = 'muted-message';
    message.textContent = 'No project categories to show';
    elements.categoryBreakdown.append(message);
    return;
  }

  const categoryCounts = new Map();
  dashboardState.projects.forEach((project) => {
    const category = project.category || 'General';
    categoryCounts.set(category, (categoryCounts.get(category) || 0) + 1);
  });

  [...categoryCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).forEach(([category, count]) => {
    const row = document.createElement('div');
    row.className = 'category-row';
    const heading = document.createElement('div');
    heading.className = 'category-row__heading';
    const name = document.createElement('span');
    name.textContent = category;
    const total = document.createElement('strong');
    total.textContent = `${count} ${count === 1 ? 'project' : 'projects'}`;
    heading.append(name, total);
    const track = document.createElement('div');
    track.className = 'category-track';
    const fill = document.createElement('div');
    fill.className = 'category-fill';
    fill.style.setProperty('--category-share', `${Math.round((count / dashboardState.projects.length) * 100)}%`);
    track.append(fill);
    row.append(heading, track);
    elements.categoryBreakdown.append(row);
  });
}

function renderSkills() {
  const skillsPageHeading = elements.skillsPageGrid.querySelector('#skills-page-title');
  elements.skillsList.replaceChildren();
  elements.skillsPageGrid.replaceChildren();
  if (skillsPageHeading) elements.skillsPageGrid.append(skillsPageHeading);
  if (!dashboardState.skills.length) {
    const message = document.createElement('p');
    message.className = 'muted-message';
    message.textContent = 'No skill groups are available yet.';
    elements.skillsList.append(message);
    const emptyState = document.createElement('p');
    emptyState.className = 'muted-message';
    emptyState.textContent = 'No published skill groups are available.';
    elements.skillsPageGrid.append(emptyState);
    return;
  }

  dashboardState.skills.forEach((group) => {
    const makeGroup = () => {
      const section = document.createElement('section');
      section.className = 'skill-group';
      const title = document.createElement('h3');
      title.textContent = group.category || 'Other';
      const items = document.createElement('p');
      items.textContent = (Array.isArray(group.items) ? group.items : []).join(' · ') || 'No skills listed';
      section.append(title, items);
      return section;
    };
    elements.skillsList.append(makeGroup());
    elements.skillsPageGrid.append(makeGroup());
  });
}

function updateApiStatus(isOnline, detail) {
  setText(elements.apiStatus, isOnline ? 'Connected' : 'Unavailable');
  setText(elements.apiDetail, detail);
  setText(elements.connectionLabel, isOnline ? 'API connected' : 'API unavailable');
  elements.connectionLabel.parentElement.classList.toggle('is-online', isOnline);
  elements.connectionLabel.parentElement.classList.toggle('is-offline', !isOnline);
  elements.apiStatus.classList.toggle('is-unavailable', !isOnline);
}

function formatRefreshTime(date) {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date);
}

async function refreshDashboard() {
  elements.refreshButton.disabled = true;
  elements.refreshButton.classList.add('is-loading');
  setText(elements.connectionLabel, 'Refreshing');

  const [projectsResult, skillsResult, statusResult] = await Promise.allSettled([
    fetchDashboardData('/projects'),
    fetchDashboardData('/skills'),
    fetchDashboardData('/status'),
  ]);

  const projectsLoaded = projectsResult.status === 'fulfilled' && Array.isArray(projectsResult.value);
  const skillsLoaded = skillsResult.status === 'fulfilled' && Array.isArray(skillsResult.value);
  const statusLoaded = statusResult.status === 'fulfilled';

  if (projectsLoaded) {
    dashboardState.projects = projectsResult.value;
    setText(elements.projectCount, String(dashboardState.projects.length));
    renderCategoryFilter();
    renderProjects();
    renderProjectCards();
    renderCategoryBreakdown();
  } else {
    setText(elements.projectCount, '--');
    setText(elements.projectResultCount, 'Project data unavailable');
    elements.projectRows.replaceChildren();
    const row = document.createElement('tr');
    const message = createCell('table-message is-error', 'Could not load projects. Use refresh to try again.');
    message.colSpan = 4;
    row.append(message);
    elements.projectRows.append(row);
    elements.projectGrid.replaceChildren();
    const gridMessage = document.createElement('p');
    gridMessage.className = 'table-message is-error';
    gridMessage.textContent = 'Could not load projects. Use refresh to try again.';
    elements.projectGrid.append(gridMessage);
    elements.categoryBreakdown.replaceChildren();
    const categoryMessage = document.createElement('p');
    categoryMessage.className = 'muted-message';
    categoryMessage.textContent = 'Project data unavailable';
    elements.categoryBreakdown.append(categoryMessage);
  }

  if (skillsLoaded) {
    dashboardState.skills = skillsResult.value;
    setText(elements.skillCount, String(dashboardState.skills.length));
    const skillTotal = dashboardState.skills.reduce((total, group) => total + (Array.isArray(group.items) ? group.items.length : 0), 0);
    setText(elements.skillDetail, `${skillTotal} listed skills`);
    renderSkills();
  } else {
    setText(elements.skillCount, '--');
    setText(elements.skillDetail, 'Skill data unavailable');
    elements.skillsList.replaceChildren();
    const message = document.createElement('p');
    message.className = 'muted-message';
    message.textContent = 'Could not load skill groups.';
    elements.skillsList.append(message);
  }

  const online = statusLoaded && statusResult.value?.status === 'ok';
  updateApiStatus(online, online ? 'Service responding normally' : 'Could not reach the portfolio service');
  const refreshedAt = new Date();
  const refreshedText = formatRefreshTime(refreshedAt);
  setText(elements.lastSynced, `Updated ${refreshedText}`);
  setText(elements.footerRefreshed, refreshedText);
  setText(elements.announcement, online ? 'Dashboard data refreshed.' : 'Dashboard refreshed with unavailable service data.');

  elements.refreshButton.disabled = false;
  elements.refreshButton.classList.remove('is-loading');
}

function showAdminGate(mode, message = '') {
  elements.adminShell.hidden = true;
  elements.adminGate.hidden = false;
  elements.loginError.hidden = !message;
  setText(elements.loginError, message);
  elements.loginForm.hidden = mode !== 'login';

  if (mode === 'setup') {
    setText(elements.gateMessage, 'Admin access is not configured. Set ADMIN_USERNAME, ADMIN_PASSWORD, and a 32+ character ADMIN_SESSION_SECRET on the server.');
  } else if (mode === 'login') {
    setText(elements.gateMessage, 'Sign in to view private portfolio and traffic reports.');
  } else {
    setText(elements.gateMessage, 'Unable to verify admin access. Check the backend connection and try again.');
  }
}

function setAdminView(viewName, updateHistory = false) {
  const view = adminViewTitles[viewName] ? viewName : 'overview';
  elements.adminViews.forEach((section) => {
    section.hidden = section.dataset.adminView !== view;
  });
  elements.adminViewLinks.forEach((link) => {
    const active = link.dataset.adminViewLink === view;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  setText(elements.adminPageTitle, adminViewTitles[view]);
  if (updateHistory && window.location.hash !== `#${view}`) {
    window.history.replaceState(null, '', `#${view}`);
  }
  setSidebarOpen(false);
}

function openProjectDialog(project = null) {
  elements.projectForm.reset();
  elements.projectFormStatus.hidden = true;
  elements.projectFormStatus.textContent = '';
  elements.projectDialogTitle.textContent = project ? 'Edit project' : 'Add project';
  setText(elements.saveProjectButton.querySelector('span'), project ? 'Save changes' : 'Save project');
  elements.projectForm.elements.id.value = project?.id || '';
  elements.projectForm.elements.title.value = project?.title || '';
  elements.projectForm.elements.category.value = project?.category || '';
  elements.projectForm.elements.description.value = project?.description || '';
  elements.projectForm.elements.tags.value = (project?.tags || []).join(', ');
  elements.projectForm.elements.imageUrl.value = project?.imageUrl || '';
  elements.projectForm.elements.liveUrl.value = project?.liveUrl || '';
  elements.projectForm.elements.repoUrl.value = project?.repoUrl || '';
  elements.projectDialog.showModal();
}

async function saveProject(event) {
  event.preventDefault();
  const form = elements.projectForm;
  const projectId = form.elements.id.value;
  const formData = new FormData(form);
  const project = {
    title: formData.get('title').toString().trim(),
    category: formData.get('category').toString().trim(),
    description: formData.get('description').toString().trim(),
    tags: formData.get('tags').toString().split(',').map((tag) => tag.trim()).filter(Boolean),
    imageUrl: formData.get('imageUrl').toString().trim(),
    liveUrl: formData.get('liveUrl').toString().trim(),
    repoUrl: formData.get('repoUrl').toString().trim(),
  };

  elements.saveProjectButton.disabled = true;
  elements.projectFormStatus.hidden = true;
  try {
    await adminRequest(projectId ? `/projects/${encodeURIComponent(projectId)}` : '/projects', {
      method: projectId ? 'PUT' : 'POST',
      body: JSON.stringify(project),
    });
    elements.projectDialog.close();
    setAdminView('projects', true);
    await refreshDashboard();
    setText(elements.announcement, projectId ? 'Project updated.' : 'Project added to the catalog.');
  } catch (error) {
    elements.projectFormStatus.textContent = error.message;
    elements.projectFormStatus.hidden = false;
  } finally {
    elements.saveProjectButton.disabled = false;
  }
}

async function removeProject(project) {
  if (!window.confirm(`Remove “${project.title}” from your portfolio?`)) return;

  try {
    await adminRequest(`/projects/${encodeURIComponent(project.id)}`, { method: 'DELETE' });
    await refreshDashboard();
    setText(elements.announcement, `${project.title} was removed from the portfolio.`);
  } catch (error) {
    window.alert(error.message);
  }
}

function formatNumber(value) {
  return new Intl.NumberFormat().format(Number(value) || 0);
}

function formatDay(value) {
  if (!/^\d{8}$/.test(value)) return value;
  const date = new Date(`${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}T12:00:00`);
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
}

function renderTrafficChart(dailySessions) {
  elements.trafficChart.replaceChildren();
  if (!dailySessions.length) {
    const message = document.createElement('p');
    message.className = 'analytics-message';
    message.textContent = 'No sessions were reported for this period.';
    elements.trafficChart.append(message);
    return;
  }

  const maximum = Math.max(1, ...dailySessions.map((day) => day.sessions));
  dailySessions.forEach((day) => {
    const bar = document.createElement('span');
    bar.className = 'traffic-bar';
    bar.style.height = `${Math.max(3, (day.sessions / maximum) * 100)}%`;
    bar.title = `${formatDay(day.date)}: ${formatNumber(day.sessions)} sessions`;
    bar.setAttribute('aria-hidden', 'true');
    elements.trafficChart.append(bar);
  });

  elements.trafficChart.setAttribute(
    'aria-label',
    `Daily sessions over the selected period: ${dailySessions.map((day) => `${formatDay(day.date)}, ${formatNumber(day.sessions)} sessions`).join('; ')}`,
  );
}

async function refreshAnalytics() {
  elements.analyticsRefresh.disabled = true;
  elements.analyticsRefresh.classList.add('is-loading');
  elements.analyticsStatus.classList.remove('is-error');
  setText(elements.analyticsStatus, 'Loading Google Analytics report...');

  try {
    const report = await adminRequest(`/analytics?range=${encodeURIComponent(elements.analyticsRange.value)}`);
    setText(elements.analyticsActiveUsers, formatNumber(report.activeUsers));
    setText(elements.analyticsSessions, formatNumber(report.sessions));
    setText(elements.analyticsPageViews, formatNumber(report.pageViews));
    setText(elements.analyticsEngagementRate, `${(Number(report.engagementRate || 0) * 100).toFixed(1)}%`);
    renderTrafficChart(Array.isArray(report.dailySessions) ? report.dailySessions : []);

    const firstDate = report.dailySessions?.[0]?.date;
    const lastDate = report.dailySessions?.at(-1)?.date;
    const dateRange = firstDate && lastDate ? `${formatDay(firstDate)} – ${formatDay(lastDate)}` : 'No date data';
    setText(elements.analyticsDateRange, `${dateRange} · updated ${formatRefreshTime(new Date(report.updatedAt))}`);
    setText(elements.analyticsStatus, 'Report loaded from Google Analytics 4.');
  } catch (error) {
    [elements.analyticsActiveUsers, elements.analyticsSessions, elements.analyticsPageViews, elements.analyticsEngagementRate]
      .forEach((element) => setText(element, '--'));
    elements.trafficChart.replaceChildren();
    const message = document.createElement('p');
    message.className = 'analytics-message';
    message.textContent = error.message;
    elements.trafficChart.append(message);
    setText(elements.analyticsDateRange, 'Report unavailable');
    setText(elements.analyticsStatus, error.status === 503
      ? 'Configure GA4_PROPERTY_ID and Google service-account access in the backend environment.'
      : error.message);
    elements.analyticsStatus.classList.add('is-error');

    if (error.status === 401) showAdminGate('login', 'Your admin session expired. Sign in again.');
  } finally {
    elements.analyticsRefresh.disabled = false;
    elements.analyticsRefresh.classList.remove('is-loading');
  }
}

async function initializeAdmin() {
  try {
    const session = await adminRequest('/session');
    if (!session.configured) {
      showAdminGate('setup');
      return;
    }
    if (!session.authenticated) {
      showAdminGate('login');
      return;
    }

    elements.adminGate.hidden = true;
    elements.adminShell.hidden = false;
    setAdminView(window.location.hash.slice(1));
    await Promise.allSettled([refreshDashboard(), refreshAnalytics()]);
  } catch (error) {
    showAdminGate('unavailable', error.message);
  }
}

async function signIn(event) {
  event.preventDefault();
  elements.loginError.hidden = true;
  elements.loginSubmit.disabled = true;
  setText(elements.loginSubmit.querySelector('span'), 'Signing in...');

  const formData = new FormData(elements.loginForm);
  try {
    await adminRequest('/login', {
      method: 'POST',
      body: JSON.stringify({
        username: formData.get('username'),
        password: formData.get('password'),
      }),
    });
    elements.loginForm.reset();
    await initializeAdmin();
  } catch (error) {
    showAdminGate('login', error.message);
  } finally {
    elements.loginSubmit.disabled = false;
    setText(elements.loginSubmit.querySelector('span'), 'Sign in');
  }
}

async function signOut() {
  try {
    await adminRequest('/logout', { method: 'POST' });
  } finally {
    showAdminGate('login');
  }
}

function setSidebarOpen(isOpen) {
  elements.sidebar.classList.toggle('is-open', isOpen);
  elements.sidebarBackdrop.classList.toggle('is-visible', isOpen);
  elements.menuToggle.setAttribute('aria-expanded', String(isOpen));
  elements.menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  document.body.classList.toggle('sidebar-open', isOpen);
}

elements.currentDate.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
}).format(new Date());

elements.projectSearch.addEventListener('input', renderProjects);
elements.categoryFilter.addEventListener('change', renderProjects);
elements.managerSearch.addEventListener('input', renderProjectCards);
elements.managerCategoryFilter.addEventListener('change', renderProjectCards);
elements.addProjectButton.addEventListener('click', () => openProjectDialog());
elements.projectForm.addEventListener('submit', saveProject);
elements.projectDialog.querySelector('#close-project-dialog').addEventListener('click', () => elements.projectDialog.close());
elements.projectDialog.querySelector('#cancel-project-dialog').addEventListener('click', () => elements.projectDialog.close());
elements.adminViewLinks.forEach((link) => link.addEventListener('click', () => setAdminView(link.dataset.adminViewLink, true)));
window.addEventListener('hashchange', () => setAdminView(window.location.hash.slice(1)));
elements.refreshButton.addEventListener('click', () => {
  refreshDashboard();
  refreshAnalytics();
});
elements.analyticsRefresh.addEventListener('click', refreshAnalytics);
elements.analyticsRange.addEventListener('change', refreshAnalytics);
elements.loginForm.addEventListener('submit', signIn);
elements.logoutButton.addEventListener('click', signOut);
elements.menuToggle.addEventListener('click', () => setSidebarOpen(!elements.sidebar.classList.contains('is-open')));
elements.sidebarBackdrop.addEventListener('click', () => setSidebarOpen(false));
elements.sidebar.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setSidebarOpen(false)));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setSidebarOpen(false);
});

initializeAdmin();