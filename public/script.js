'use strict';

// ─── DOM refs ──────────────────────────────────────────────────
const dropZone        = document.getElementById('drop-zone');
const fileInput       = document.getElementById('file-input');
const uploadList      = document.getElementById('upload-progress-list');
const fileList        = document.getElementById('file-list');
const errorBanner     = document.getElementById('error-banner');
const errorText       = document.getElementById('error-text');
const errorClose      = document.getElementById('error-close');
const refreshBtn      = document.getElementById('refresh-btn');

// ─── Error banner ───────────────────────────────────────────────
function showError(msg) {
  errorText.textContent = msg;
  errorBanner.classList.remove('hidden');
}

function hideError() {
  errorBanner.classList.add('hidden');
}

errorClose.addEventListener('click', hideError);

// ─── Helpers ────────────────────────────────────────────────────
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const val = bytes / Math.pow(k, i);
  return (i === 0 ? val : val.toFixed(1)) + ' ' + sizes[i];
}

function fileIcon(name) {
  const ext = name.split('.').pop().toLowerCase();
  const map = {
    pdf: '📄', jpg: '🖼', jpeg: '🖼', png: '🖼', gif: '🖼', webp: '🖼', svg: '🖼',
    mp4: '🎬', mov: '🎬', avi: '🎬', mkv: '🎬', webm: '🎬',
    mp3: '🎵', wav: '🎵', ogg: '🎵', flac: '🎵',
    zip: '🗜', rar: '🗜', gz: '🗜', tar: '🗜', '7z': '🗜',
    js: '📝', ts: '📝', py: '📝', html: '📝', css: '📝', json: '📝',
    txt: '📃', md: '📃', csv: '📃',
    exe: '⚙', msi: '⚙', dmg: '⚙', apk: '⚙',
  };
  return map[ext] || '📁';
}

// ─── File list ──────────────────────────────────────────────────
async function fetchFiles() {
  try {
    const res = await fetch('/files');
    if (!res.ok) throw new Error(`Server returned ${res.status}`);
    const data = await res.json();
    renderFiles(data.files || []);
  } catch (err) {
    showError('Could not load file list: ' + err.message);
  }
}

function renderFiles(files) {
  fileList.innerHTML = '';

  if (!files.length) {
    const li = document.createElement('li');
    li.className = 'empty-state';
    li.id = 'empty-state';
    li.textContent = 'No files yet. Upload something to get started.';
    fileList.appendChild(li);
    return;
  }

  files.forEach(({ name, size }) => {
    const li = document.createElement('li');
    li.className = 'file-item';
    li.dataset.filename = name;

    const encodedName = encodeURIComponent(name);

    li.innerHTML = `
      <div class="file-icon">${fileIcon(name)}</div>
      <div class="file-info">
        <span class="file-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
        <span class="file-size">${formatBytes(size)}</span>
      </div>
      <div class="file-actions">
        <a class="btn-download"
           href="/download/${encodedName}"
           download="${escapeHtml(name)}"
           aria-label="Download ${escapeHtml(name)}">↓ Download</a>
        <button class="btn-delete"
                data-filename="${escapeHtml(name)}"
                aria-label="Delete ${escapeHtml(name)}">✕ Delete</button>
      </div>
    `;

    li.querySelector('.btn-delete').addEventListener('click', () => deleteFile(name, li));
    fileList.appendChild(li);
  });
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
}

async function deleteFile(filename, rowEl) {
  const btn = rowEl.querySelector('.btn-delete');
  btn.disabled = true;
  btn.textContent = '…';

  try {
    const res = await fetch('/files/' + encodeURIComponent(filename), { method: 'DELETE' });
    if (res.status === 404) {
      rowEl.remove();
      return;
    }
    if (!res.ok) throw new Error(`Server returned ${res.status}`);
    rowEl.style.transition = 'opacity 0.2s, transform 0.2s';
    rowEl.style.opacity = '0';
    rowEl.style.transform = 'translateX(10px)';
    setTimeout(() => {
      rowEl.remove();
      if (!fileList.querySelector('.file-item')) {
        const li = document.createElement('li');
        li.className = 'empty-state';
        li.textContent = 'No files yet. Upload something to get started.';
        fileList.appendChild(li);
      }
    }, 200);
  } catch (err) {
    showError('Delete failed: ' + err.message);
    btn.disabled = false;
    btn.textContent = '✕ Delete';
  }
}

// ─── Refresh button ─────────────────────────────────────────────
refreshBtn.addEventListener('click', () => {
  refreshBtn.classList.add('spinning');
  fetchFiles().finally(() => {
    setTimeout(() => refreshBtn.classList.remove('spinning'), 500);
  });
});

// ─── Upload via XHR (progress events) ───────────────────────────
function uploadFiles(files) {
  if (!files || files.length === 0) return;

  Array.from(files).forEach(file => {
    const li = document.createElement('li');
    li.className = 'progress-item';

    li.innerHTML = `
      <div class="progress-item-header">
        <span class="progress-filename">${escapeHtml(file.name)}</span>
        <span class="progress-pct">0%</span>
      </div>
      <div class="progress-track">
        <div class="progress-bar"></div>
      </div>
    `;

    uploadList.prepend(li);

    const bar  = li.querySelector('.progress-bar');
    const pct  = li.querySelector('.progress-pct');

    const fd = new FormData();
    fd.append('files', file);

    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (e) => {
      if (!e.lengthComputable) return;
      const p = Math.round((e.loaded / e.total) * 100);
      bar.style.width = p + '%';
      pct.textContent = p + '%';
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        bar.style.width = '100%';
        pct.textContent = '✓';
        li.classList.add('done');
        // Remove progress item after a short delay, then refresh list
        setTimeout(() => {
          li.style.transition = 'opacity 0.3s';
          li.style.opacity = '0';
          setTimeout(() => li.remove(), 300);
        }, 1200);
        fetchFiles();
      } else {
        pct.textContent = '✗';
        li.classList.add('error');
        let msg = 'Upload failed';
        try { msg = JSON.parse(xhr.responseText).error || msg; } catch (_) {}
        showError(msg + ' (' + escapeHtml(file.name) + ')');
      }
    });

    xhr.addEventListener('error', () => {
      pct.textContent = '✗';
      li.classList.add('error');
      showError('Network error uploading ' + escapeHtml(file.name));
    });

    xhr.open('POST', '/upload');
    xhr.send(fd);
  });
}

// ─── Drop zone interactions ─────────────────────────────────────
dropZone.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fileInput.click();
  }
});

fileInput.addEventListener('change', () => {
  uploadFiles(fileInput.files);
  fileInput.value = ''; // reset so same file can be re-selected
});

// Drag events
dropZone.addEventListener('dragenter', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragging');
});

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragging');
});

dropZone.addEventListener('dragleave', (e) => {
  // Only remove if leaving the drop zone itself (not a child element)
  if (!dropZone.contains(e.relatedTarget)) {
    dropZone.classList.remove('dragging');
  }
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragging');
  const files = e.dataTransfer.files;
  if (files.length) uploadFiles(files);
});

// Prevent accidental browser-level drop elsewhere on the page
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop',     (e) => e.preventDefault());

// ─── Auto-refresh every 5 s ─────────────────────────────────────
setInterval(fetchFiles, 5000);

// ─── Init ───────────────────────────────────────────────────────
fetchFiles();
