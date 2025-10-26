// script section author
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const librarySection = document.getElementById('library');
    const authorSection = document.getElementById('author');
    const learnSection = document.getElementById('learn');
    const btnNew = document.getElementById('btn-N');
    const btnBack = document.getElementById('btn-B');
    const btnSave = document.getElementById('btn-S');
    const grid = document.getElementById('capsule-grid');

    const flashList = document.getElementById('flashcards-list');
    const flashEmpty = document.getElementById('flashcards-empty');
    const btnAddFlash = document.getElementById('add-flashcard');
    const btnClearFlash = document.getElementById('clear-flashcards');

    const quizList = document.getElementById('quiz-list');
    const quizEmpty = document.getElementById('quiz-empty');
    const btnAddQuiz = document.getElementById('add-quiz');
    const btnClearQuiz = document.getElementById('clear-quiz');

   document.getElementById('nav-library').addEventListener('click', () => {
  authorSection.classList.remove('active');
  learnSection.classList.remove('active');
  librarySection.classList.add('active');
});

document.getElementById('nav-author').addEventListener('click', () => {
  librarySection.classList.remove('active');
  learnSection.classList.remove('active');
  authorSection.classList.add('active');
});

document.getElementById('nav-learn').addEventListener('click', () => {
  librarySection.classList.remove('active');
  authorSection.classList.remove('active');
  learnSection.classList.add('active');
});

    window.state = { flashcards: [], quiz: [] };

    function renderFlashcards() {
      flashList.innerHTML = '';
      if (!state.flashcards.length) { flashEmpty.style.display = 'block'; return; }
      flashEmpty.style.display = 'none';
      state.flashcards.forEach((f, i) => {
        const row = document.createElement('div'); row.className = 'd-flex gap-2 mb-2';
        const front = document.createElement('input'); front.className = 'form-control form-control-sm'; front.placeholder = 'Front'; front.value = f.front || '';
        const back = document.createElement('input'); back.className = 'form-control form-control-sm'; back.placeholder = 'Back'; back.value = f.back || '';
        const del = document.createElement('button'); del.className = 'btn btn-sm btn-danger'; del.type = 'button'; del.textContent = 'Delete';
        row.append(front, back, del); flashList.appendChild(row);
        front.addEventListener('input', () => state.flashcards[i].front = front.value);
        back.addEventListener('input', () => state.flashcards[i].back = back.value);
        del.addEventListener('click', () => { state.flashcards.splice(i, 1); renderFlashcards(); });
      });
    }

    btnAddFlash.addEventListener('click', () => { state.flashcards.push({ front: '', back: '' }); renderFlashcards(); });
    btnClearFlash.addEventListener('click', () => { if (confirm('Clear all flashcards?')) { state.flashcards = []; renderFlashcards(); } });

    function renderQuiz() {
      quizList.innerHTML = '';
      if (!state.quiz.length) { quizEmpty.style.display = 'block'; return; }
      quizEmpty.style.display = 'none';
      state.quiz.forEach((q, i) => {
        const block = document.createElement('div'); block.className = 'mb-3 p-2 border rounded';
        const question = document.createElement('textarea'); question.className = 'form-control mb-1'; question.rows = 2; question.placeholder = 'Question'; question.value = q.question || '';
        const choicesWrapper = document.createElement('div'); choicesWrapper.className = 'd-flex gap-1 mb-1';
        for (let c = 0; c < 4; c++) {
          const ch = document.createElement('input'); ch.className = 'form-control form-control-sm'; ch.placeholder = ['A', 'B', 'C', 'D'][c]; ch.value = (q.choices && q.choices[c]) ? q.choices[c] : '';
          ch.addEventListener('input', () => { if (!state.quiz[i].choices) state.quiz[i].choices = ['', '', '', '']; state.quiz[i].choices[c] = ch.value; });
          choicesWrapper.appendChild(ch);
        }
        const correctInput = document.createElement('input'); correctInput.className = 'form-control form-control-sm mb-1'; correctInput.placeholder = 'Correct Index (0-3)'; correctInput.value = q.correctIndex != null ? q.correctIndex : 0;
        correctInput.addEventListener('input', () => { const v = Number(correctInput.value); state.quiz[i].correctIndex = Number.isNaN(v) ? 0 : v; });
        const explain = document.createElement('input'); explain.className = 'form-control form-control-sm mb-1'; explain.placeholder = 'Explanation'; explain.value = q.explanation || ''; explain.addEventListener('input', () => state.quiz[i].explanation = explain.value);
        const removeBtn = document.createElement('button'); removeBtn.className = 'btn btn-sm btn-danger'; removeBtn.type = 'button'; removeBtn.textContent = 'Remove'; removeBtn.addEventListener('click', () => { state.quiz.splice(i, 1); renderQuiz(); });
        block.append(question, choicesWrapper, correctInput, explain, removeBtn); quizList.appendChild(block);
        question.addEventListener('input', () => state.quiz[i].question = question.value);
      });
    }

    btnAddQuiz.addEventListener('click', () => { state.quiz.push({ question: '', choices: ['', '', '', ''], correctIndex: 0, explanation: '' }); renderQuiz(); });
    btnClearQuiz.addEventListener('click', () => { if (confirm('Clear all quiz questions?')) { state.quiz = []; renderQuiz(); } });

    btnNew.addEventListener('click', () => {
      document.getElementById('title').value = ''; document.getElementById('subject').value = ''; document.getElementById('level').value = 'Beginner';
      document.getElementById('description').value = ''; document.getElementById('notes').value = '';
      state = { flashcards: [], quiz: [] }; renderFlashcards(); renderQuiz();
      librarySection.classList.remove('active'); authorSection.classList.add('active');
    });

    btnBack.addEventListener('click', () => { authorSection.classList.remove('active'); librarySection.classList.add('active'); });

    btnSave.addEventListener('click', () => {
  const title = document.getElementById('title').value.trim();
  const subject = document.getElementById('subject').value.trim();
  const level = document.getElementById('level').value;
  const description = document.getElementById('description').value.trim();
  const notes = document.getElementById('notes').value.split('\n').map(n => n.trim()).filter(Boolean);
  if (!title) { alert('Please enter a title!'); return; }

  // index
  let index = [];
  try {
    const rawIndex = localStorage.getItem(INDEX_KEY);
    if(rawIndex) index = JSON.parse(rawIndex);
  } catch(e){ console.warn(e); }

  
  let capsuleId = crypto.randomUUID();

  const newCapsule = {
    id: capsuleId,
    meta: { title, subject, level },
    description,
    notes,
    flashcards: state.flashcards,
    quiz: state.quiz
  };

  localStorage
  localStorage.setItem(CAPSULE_PREFIX + capsuleId, JSON.stringify(newCapsule));

  // update index
  index.push({ id: capsuleId, title, subject, level });
  localStorage.setItem(INDEX_KEY, JSON.stringify(index));

  alert('✅ Capsule saved successfully!');
  authorSection.classList.remove('active'); librarySection.classList.add('active');

  // randar Library Learn
  if(window.renderLibrary) window.renderLibrary();
  window.dispatchEvent(new CustomEvent('libraryUpdated', { detail: { id: capsuleId } }));
});


    document.getElementById('btn-import').addEventListener('click', () => {
      const input = document.createElement('input'); input.type = 'file'; input.accept = 'application/json';
      input.addEventListener('change', (e) => {
        const f = e.target.files[0]; if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const obj = JSON.parse(reader.result);
            const arr = loadCapsules();
            if (Array.isArray(obj)) arr.push(...obj); else arr.push(obj);
            saveCapsules(arr); window.renderLibrary(); alert('Imported.');
          } catch (err) { alert('Invalid JSON'); }
        };
        reader.readAsText(f);
      });
      input.click();
    });

    renderFlashcards(); renderQuiz(); window.renderLibrary();
  });
})();
