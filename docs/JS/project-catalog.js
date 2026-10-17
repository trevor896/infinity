const PROJECTS_API_BASE = (() => {
  if (window.location.protocol === 'file:') return 'http://localhost:5000/api';
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return `${window.location.protocol}//${window.location.hostname}:5000/api`;
  }
  return '/api';
})();

const CATEGORY_TITLES = {
  Web: 'Website projects',
  Analytics: 'Analytics visuals',
  'UI/UX': 'UI/UX designs',
  Branding: 'Logo concepts',
  Poster: 'Poster designs',
};

function getProjectUrl(value) {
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

function categorySlug(category) {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'other';
}

function createProjectSection(category) {
  const section = document.createElement('section');
  section.className = 'project-showcase reveal';
  section.id = `project-category-${categorySlug(category)}`;
  section.dataset.projectCategory = category;
  section.setAttribute('aria-labelledby', `${section.id}-title`);

  const heading = document.createElement('div');
  heading.className = 'section-heading';
  const pill = document.createElement('p');
  pill.className = 'section-pill';
  pill.textContent = category;
  const title = document.createElement('h2');
  title.id = `${section.id}-title`;
  title.textContent = CATEGORY_TITLES[category] || `${category} projects`;
  heading.append(pill, title);

  const grid = document.createElement('div');
  grid.className = 'compact-grid';
  section.append(heading, grid);
  document.getElementById('project-showcases').append(section);
  return section;
}

function createProjectCard(project) {
  const card = document.createElement('article');
  card.className = 'compact-card';

  const preview = document.createElement('button');
  preview.className = 'project-card-preview';
  preview.type = 'button';
  preview.setAttribute('aria-label', `Preview ${project.title}`);

  const imageUrl = getProjectUrl(project.imageUrl);
  if (imageUrl) {
    const image = document.createElement('img');
    image.src = imageUrl;
    image.alt = `${project.title} project preview`;
    image.loading = 'lazy';
    image.addEventListener('error', () => {
      image.remove();
      preview.classList.add('project-card-preview--empty');
      preview.innerHTML = '<i class="fa-regular fa-image" aria-hidden="true"></i>';
    }, { once: true });
    preview.append(image);
  } else {
    preview.classList.add('project-card-preview--empty');
    preview.innerHTML = '<i class="fa-regular fa-image" aria-hidden="true"></i>';
  }

  const body = document.createElement('div');
  body.className = 'compact-card__body';
  const tools = document.createElement('span');
  tools.className = 'tool-chip';
  tools.textContent = (Array.isArray(project.tags) ? project.tags : []).join(', ') || project.category || 'Project';
  const title = document.createElement('h3');
  title.textContent = project.title || 'Untitled project';
  const description = document.createElement('p');
  description.textContent = project.description || '';
  const links = document.createElement('div');
  links.className = 'public-project-links';

  [
    ['View project', project.liveUrl],
    ['Repository', project.repoUrl],
  ].forEach(([label, value]) => {
    const url = getProjectUrl(value);
    if (!url) return;
    const link = document.createElement('a');
    link.className = 'project-link';
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    link.addEventListener('click', (event) => event.stopPropagation());
    links.append(link);
  });

  body.append(tools, title, description, links);
  card.append(preview, body);
  preview.addEventListener('click', () => openProjectLightbox(project, imageUrl));
  return card;
}

function openProjectLightbox(project, imageUrl) {
  if (!imageUrl) return;
  const lightbox = document.getElementById('project-lightbox');
  const lightboxImage = document.getElementById('project-lightbox-image');
  const lightboxTitle = document.getElementById('project-lightbox-title');
  lightboxImage.src = imageUrl;
  lightboxImage.alt = `${project.title} project preview`;
  lightboxTitle.textContent = project.title || 'Project preview';
  lightbox.classList.add('project-lightbox--open');
  lightbox.setAttribute('aria-hidden', 'false');
  lightbox.querySelector('.project-lightbox__close').focus();
}

function initializeProjectInteractions() {
  const navLinks = [...document.querySelectorAll('.projects-navbar a')];
  const sections = navLinks.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  const setActiveLink = (sectionId) => navLinks.forEach((link) => {
    const active = link.getAttribute('href') === `#${sectionId}`;
    link.classList.toggle('active', active);
    link.setAttribute('aria-current', active ? 'location' : 'false');
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
      if (visible) setActiveLink(visible.target.id);
    }, { threshold: [0.3, 0.5, 0.75], rootMargin: '-10% 0px -20% 0px' });
    sections.forEach((section) => observer.observe(section));
  }

  const lightbox = document.getElementById('project-lightbox');
  const closeLightbox = () => {
    lightbox.classList.remove('project-lightbox--open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.getElementById('project-lightbox-image').src = '';
  };
  lightbox.querySelector('.project-lightbox__close').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (event) => {
    if (event.target.matches('[data-close-lightbox]') || event.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && lightbox.classList.contains('project-lightbox--open')) closeLightbox();
  });

  const backToTop = document.querySelector('.back-to-top');
  const updateBackToTop = () => backToTop?.classList.toggle('is-visible', window.scrollY > 260);
  window.addEventListener('scroll', updateBackToTop, { passive: true });
  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  updateBackToTop();
}

async function populateProjectCatalog() {
  const nav = document.getElementById('project-category-links');
  const sections = document.getElementById('project-showcases');
  sections.querySelectorAll('.project-showcase').forEach((section) => section.querySelector('.compact-grid')?.replaceChildren());

  try {
    const response = await fetch(`${PROJECTS_API_BASE}/projects`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Projects could not be loaded (${response.status}).`);
    const projects = await response.json();
    const categories = [...new Set(projects.map((project) => project.category || 'General'))];

    categories.forEach((category) => {
      let section = sections.querySelector(`[data-project-category="${CSS.escape(category)}"]`);
      if (!section) section = createProjectSection(category);
      const grid = section.querySelector('.compact-grid');
      grid.replaceChildren(...projects.filter((project) => (project.category || 'General') === category).map(createProjectCard));
    });

    sections.querySelectorAll('.project-showcase').forEach((section) => {
      const category = section.dataset.projectCategory;
      if (!categories.includes(category)) section.remove();
    });

    nav.replaceChildren();
    [...sections.querySelectorAll('.project-showcase')].forEach((section) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = `#${section.id}`;
      link.textContent = section.dataset.projectCategory;
      item.append(link);
      nav.append(item);
    });
  } catch (error) {
    sections.replaceChildren();
    const notice = document.createElement('p');
    notice.className = 'catalog-error';
    notice.textContent = error.message;
    sections.append(notice);
    nav.replaceChildren();
  }

  initializeProjectInteractions();
}

document.addEventListener('DOMContentLoaded', populateProjectCatalog);