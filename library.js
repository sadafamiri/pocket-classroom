// =====================
// library.js with progress
// =====================

document.addEventListener('DOMContentLoaded', () => {
  const librarySection = document.getElementById('library');
  const authorSection = document.getElementById('author');
  const learnSection = document.getElementById('learn');

  if (!window.state) window.state = { flashcards: [], quiz: [] };

  function readCapsuleById(id) {
    const raw = localStorage.getItem('pc_capsule_' + id);
    if (!raw) return null;
    try { return JSON.parse(raw); } 
    catch(e){ console.warn('Failed parse capsule', e); return null; }
  }

  function saveCapsules(idx) {
    localStorage.setItem('pc_capsules_index', JSON.stringify(idx));
  }

  function loadCapsules() {
    const raw = localStorage.getItem('pc_capsules_index');
    if (!raw) return [];
    try { return JSON.parse(raw); } catch(e){ return []; }
  }

  function escapeHtml(s='') {
    return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  }

  // =====================
  // Library render
  // =====================
  window.renderLibrary = function() {
    const grid = document.getElementById('capsule-grid');
    grid.innerHTML = '';
    const capsules = loadCapsules();
    if (!capsules.length) {
      grid.innerHTML = '<div class="col-12 text">No capsules yet — create one!</div>';
      return;
    }

    capsules.forEach((c, i) => {
      const col = document.createElement('div');
      col.className = 'col-md-4';
      const fullCapsule = readCapsuleById(c.id) || {};
      const fcCount = Array.isArray(fullCapsule.flashcards) ? fullCapsule.flashcards.length : 0;
      const qCount = Array.isArray(fullCapsule.quiz) ? fullCapsule.quiz.length : 0;

      // load progress
      let progressData = { knownFlashcards: [], quizScore: 0, quizTotal: qCount };
      const rawProgress = localStorage.getItem('pc_progress_' + c.id);
      if (rawProgress) {
        try { progressData = JSON.parse(rawProgress); } catch(e){ }
      }

      const flashDone = Array.isArray(progressData.knownFlashcards) ? progressData.knownFlashcards.length : 0;
      const quizDone = Number(progressData.quizScore || 0);
      const totalItems = fcCount + qCount;
      const doneItems = flashDone + quizDone;
      const percent = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;

      // buttons of capsule

      col.innerHTML = `
        <div class="card p-3 h-100">
          <small class="text-muted">${escapeHtml(c.subject || '')} • ${escapeHtml(c.level || '')}</small>
          <h5 class="mt-1">${escapeHtml(c.title)}</h5>
          <p class="mb-1">${escapeHtml(c.description || '')}</p>
          <p class="mb-2"><small>Flashcards: ${fcCount} • Quiz: ${qCount}</small></p>
          <div class="progress mb-2" style="height:8px; background:#eee; border-radius:4px;">
            <div class="progress-fill" style="width:${percent}%; background:#4caf50; height:100%; border-radius:4px;"></div>
          </div>
          <small>${percent}% completed</small>
          <div class="d-flex gap-2 mt-2">
            <button class="btn btn-sm btn-success view-btn" data-idx="${i}">🖊 Edit</button>
            <button class="btn btn-sm btn-dark export-btn" data-idx="${i}">⇪ Export</button>
            <button class="btn btn-sm btn-danger del-btn" data-idx="${i}">Delete</button>
            <button class="btn btn-sm btn-primary learn-btn" data-idx="${i}">▶ Learn</button>
          </div>
        </div>
      `;
      grid.appendChild(col);
    });
  };

  // =====================
  // Button delegation
  // =====================
  const grid = document.getElementById('capsule-grid');
  grid.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const i = Number(btn.dataset.idx);
    const capsules = loadCapsules();
    if (i < 0 || i >= capsules.length) return;
    const c = capsules[i];
// delet button
    if (btn.classList.contains('del-btn')) {
      if (!confirm('Delete this capsule?')) return;
      const cap = capsules.splice(i,1)[0];
      if (cap?.id) {
        localStorage.removeItem('pc_capsule_' + cap.id);
        localStorage.removeItem('pc_progress_' + cap.id);
      }
      saveCapsules(capsules);
      renderLibrary();
      return;
    }
// export button
    if (btn.classList.contains('export-btn')) {
      const capsule = readCapsuleById(c.id);
      if (!capsule) return alert('Capsule not found');
      const blob = new Blob([JSON.stringify(capsule,null,2)],{type:'application/json'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${(capsule.title || 'capsule').replace(/\s+/g,'_')}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      return;
    }
// learn button
    if (btn.classList.contains('learn-btn')) {
      const capsule = readCapsuleById(c.id);
      if (!capsule) return alert('Capsule not found');

      if (window.loadCapsule) loadCapsule(capsule.id);
      if (window.resetStudyState) resetStudyState();
      if (window.render) render();

      librarySection.classList.remove('active');
      learnSection.classList.add('active');
      return;
    }
    
   if (btn.classList.contains('view-btn')) {
  const capsule = readCapsuleById(c.id);
  if (!capsule) return alert('Capsule not found');

  // پر کردن فرم Author
  document.getElementById('title').value = capsule.title || '';
  document.getElementById('subject').value = capsule.subject || '';
  document.getElementById('level').value = capsule.level || 'Beginner';
  document.getElementById('description').value = capsule.description || '';
  document.getElementById('notes').value = (capsule.notes || []).join('\n');

  window.state.flashcards = Array.isArray(capsule.flashcards) ? [...capsule.flashcards] : [];
  window.state.quiz = Array.isArray(capsule.quiz) ? [...capsule.quiz] : [];

  if (window.renderFlashcards) renderFlashcards();
  if (window.renderQuiz) renderQuiz();

  librarySection.classList.remove('active');
  authorSection.classList.add('active');
  return;
}


  });
  

  // =====================
  // Auto-update library on progress change
  // =====================
  window.addEventListener('storage', (ev) => {
    if(ev.key && ev.key.startsWith('pc_progress_')) {
      renderLibrary();
    }
  });

  renderLibrary();
});
