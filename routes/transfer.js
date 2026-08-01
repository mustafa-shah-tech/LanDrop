'use strict';

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const mime = require('mime-types');

const router = express.Router();
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

// Sanitize filename: strip path traversal sequences and directory separators
function sanitizeFilename(filename) {
  return path.basename(filename).replace(/\.\.(\/|\\)/g, '').replace(/[/\\]/g, '');
}

function isSafeFilename(filename) {
  return filename && !filename.includes('..') && !filename.includes('/') && !filename.includes('\\');
}

// Multer disk storage — sanitize on save
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const safe = sanitizeFilename(file.originalname);
    if (!safe || safe.length === 0) {
      return cb(new Error('Invalid filename'));
    }
    cb(null, safe);
  },
});

const upload = multer({ storage });

// POST /upload — accept multiple files
router.post('/upload', (req, res) => {
  upload.array('files')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded. Use field name "files".' });
    }
    const uploaded = req.files.map((f) => f.filename);
    return res.status(200).json({ uploaded });
  });
});

// GET /files — list files in uploads with size
router.get('/files', (req, res) => {
  try {
    const entries = fs.readdirSync(UPLOADS_DIR);
    const files = entries
      .filter((name) => name !== '.gitkeep')
      .map((name) => {
        const fullPath = path.join(UPLOADS_DIR, name);
        let size = 0;
        try {
          size = fs.statSync(fullPath).size;
        } catch (_) {}
        return { name, size };
      });
    return res.json({ files });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to list files', detail: err.message });
  }
});

// GET /download/:filename — stream file to client
router.get('/download/:filename', (req, res) => {
  try {
    const raw = req.params.filename;
    if (!isSafeFilename(raw)) {
      return res.status(400).json({ error: 'Invalid filename' });
    }
    const safe = sanitizeFilename(raw);
    const fullPath = path.join(UPLOADS_DIR, safe);

    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    const stat = fs.statSync(fullPath);
    const contentType = mime.lookup(safe) || 'application/octet-stream';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Content-Disposition', `attachment; filename="${safe}"`);

    const stream = fs.createReadStream(fullPath);
    stream.on('error', (err) => {
      // Headers may already be sent; just destroy
      console.error('Stream error:', err.message);
      res.destroy();
    });
    stream.pipe(res);
  } catch (err) {
    return res.status(500).json({ error: 'Download failed', detail: err.message });
  }
});

// DELETE /files/:filename — remove a file
router.delete('/files/:filename', (req, res) => {
  try {
    const raw = req.params.filename;
    if (!isSafeFilename(raw)) {
      return res.status(400).json({ error: 'Invalid filename' });
    }
    const safe = sanitizeFilename(raw);
    const fullPath = path.join(UPLOADS_DIR, safe);

    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    fs.unlinkSync(fullPath);
    return res.status(200).json({ deleted: safe });
  } catch (err) {
    return res.status(500).json({ error: 'Delete failed', detail: err.message });
  }
});

module.exports = router;
