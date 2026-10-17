const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../db');

const jsonPath = path.join(__dirname, '../data/projects.json');

function readLocalProjects() {
  try {
    const raw = fs.readFileSync(jsonPath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('Local project data unavailable:', error.message);
    return [];
  }
}

function mapProject(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    tags: row.tags || [],
    liveUrl: row.live_url || row.liveUrl || '',
    repoUrl: row.repo_url || row.repoUrl || '',
    imageUrl: row.image_url || row.imageUrl || '',
    category: row.category || 'General',
  };
}

function writeLocalProjects(projects) {
  const temporaryPath = `${jsonPath}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryPath, `${JSON.stringify(projects, null, 2)}\n`, 'utf8');
  fs.renameSync(temporaryPath, jsonPath);
}

function normalizeProject(body, id = crypto.randomUUID()) {
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const category = typeof body?.category === 'string' ? body.category.trim() : '';
  const tags = Array.isArray(body?.tags)
    ? body.tags
    : typeof body?.tags === 'string'
      ? body.tags.split(',')
      : [];
  const liveUrl = typeof body?.liveUrl === 'string' ? body.liveUrl.trim() : '';
  const repoUrl = typeof body?.repoUrl === 'string' ? body.repoUrl.trim() : '';
  const imageUrl = typeof body?.imageUrl === 'string' ? body.imageUrl.trim() : '';

  if (!title || title.length > 120) {
    return { error: 'Project title is required and must be 120 characters or fewer.' };
  }
  if (!description || description.length > 1000) {
    return { error: 'Project description is required and must be 1,000 characters or fewer.' };
  }
  if (!category || category.length > 60) {
    return { error: 'Project category is required and must be 60 characters or fewer.' };
  }
  if (tags.length > 12 || tags.some((tag) => typeof tag !== 'string' || !tag.trim() || tag.trim().length > 40)) {
    return { error: 'Add up to 12 non-empty tags, each 40 characters or fewer.' };
  }

  const isWebUrl = (value) => {
    if (!value) return true;
    try {
      return ['http:', 'https:'].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  };
  const isLocalAsset = (value) => !value || /^\/?assets\/[\w%./-]+$/i.test(value) && !value.includes('..');
  const isImagePath = !imageUrl || /^assets\/[\w%./-]+$/i.test(imageUrl) || isWebUrl(imageUrl);
  if ((!isWebUrl(liveUrl) && !isLocalAsset(liveUrl)) || !isWebUrl(repoUrl) || !isImagePath) {
    return { error: 'Project links must use HTTP(S), and image paths must be under assets/.' };
  }

  return {
    project: {
      id,
      title,
      description,
      category,
      tags: [...new Set(tags.map((tag) => tag.trim()))],
      imageUrl,
      liveUrl,
      repoUrl,
    },
  };
}

function upsertLocalProject(project) {
  const projects = readLocalProjects();
  const index = projects.findIndex((existing) => String(existing.id) === String(project.id));
  if (index === -1) projects.push(project);
  else projects[index] = project;
  writeLocalProjects(projects);
}

function toDatabaseProject(project) {
  return [
    project.id,
    project.title,
    project.description,
    project.tags,
    project.category,
    project.imageUrl,
    project.liveUrl,
    project.repoUrl,
  ];
}

exports.getProjects = async (req, res, next) => {
  try {
    const result = await db.query('SELECT id, title, description, tags, live_url, repo_url, image_url, category FROM projects ORDER BY created_at DESC');
    const projects = new Map(readLocalProjects().map((project) => [String(project.id), project]));
    result.rows.map(mapProject).forEach((project) => projects.set(String(project.id), project));
    return res.json([...projects.values()]);
  } catch (err) {
    const fallbackProjects = readLocalProjects();
    if (fallbackProjects.length) {
      return res.json(fallbackProjects);
    }
    next(err);
  }
};

exports.getProjectById = async (req, res, next) => {
  try {
    const result = await db.query('SELECT id, title, description, tags, live_url, repo_url, image_url, category FROM projects WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) {
      const fallbackProjects = readLocalProjects();
      const match = fallbackProjects.find((project) => String(project.id) === String(req.params.id));
      if (!match) {
        return res.status(404).json({ error: 'Project not found' });
      }
      return res.json(match);
    }
    const row = result.rows[0];
    return res.json(mapProject(row));
  } catch (err) {
    const fallbackProjects = readLocalProjects();
    const match = fallbackProjects.find((project) => String(project.id) === String(req.params.id));
    if (match) {
      return res.json(match);
    }
    next(err);
  }
};

exports.createProject = async (req, res) => {
  const normalized = normalizeProject(req.body);
  if (normalized.error) return res.status(400).json({ error: normalized.error });

  const project = normalized.project;
  let databaseSaved = false;
  try {
    await db.query(
      'INSERT INTO projects (id, title, description, tags, category, image_url, live_url, repo_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
      toDatabaseProject(project),
    );
    databaseSaved = true;
  } catch {
    databaseSaved = false;
  }

  try {
    upsertLocalProject(project);
  } catch {
    if (!databaseSaved) return res.status(500).json({ error: 'Project could not be saved.' });
  }

  return res.status(201).json(project);
};

exports.updateProject = async (req, res) => {
  const normalized = normalizeProject(req.body, req.params.id);
  if (normalized.error) return res.status(400).json({ error: normalized.error });

  const project = normalized.project;
  let databaseUpdated = false;
  try {
    const result = await db.query(
      'UPDATE projects SET title = $2, description = $3, tags = $4, category = $5, image_url = $6, live_url = $7, repo_url = $8 WHERE id = $1',
      toDatabaseProject(project),
    );
    databaseUpdated = result.rowCount > 0;
  } catch {
    databaseUpdated = false;
  }

  const localProjectExists = readLocalProjects().some((existing) => String(existing.id) === String(project.id));
  if (!databaseUpdated && !localProjectExists) return res.status(404).json({ error: 'Project not found.' });

  try {
    upsertLocalProject(project);
  } catch {
    if (!databaseUpdated) return res.status(500).json({ error: 'Project could not be saved.' });
  }

  return res.json(project);
};

exports.deleteProject = async (req, res) => {
  const projectId = req.params.id;
  let databaseDeleted = false;
  try {
    const result = await db.query('DELETE FROM projects WHERE id = $1', [projectId]);
    databaseDeleted = result.rowCount > 0;
  } catch {
    databaseDeleted = false;
  }

  try {
    const projects = readLocalProjects();
    const remainingProjects = projects.filter((project) => String(project.id) !== String(projectId));
    const localProjectDeleted = remainingProjects.length !== projects.length;
    if (localProjectDeleted) writeLocalProjects(remainingProjects);
    if (!databaseDeleted && !localProjectDeleted) return res.status(404).json({ error: 'Project not found.' });
  } catch {
    if (!databaseDeleted) return res.status(500).json({ error: 'Project could not be removed.' });
  }

  return res.status(204).end();
};
