// fallback demo data
const demo = {
  web: {
    meta:{title:'Intro to Web Basics',subject:'Web',level:'Beginner'},
    flashcards: [
      {front: 'HTML', back: 'HyperText Markup Language — basic structure'},
      {front: 'CSS', back: 'Cascading Style Sheets — presentation'},
      {front: 'JS', back: 'JavaScript — behavior & interactivity'}
    ],
    notes: `Web = Browser + Server\n\nHTML: structure\nCSS: presentation\nJS: behavior`,
    quiz: [
      {q: 'Which language gives structure to a web page?', choices:['CSS','HTML','JS'], a:1, explanation:'HTML provides structure.'},
      {q: 'Which one is used for styling?', choices:['HTML','Node','CSS'], a:2, explanation:'CSS is used for styling.'},
      {q: 'Which adds interactivity?', choices:['JS','CSS','HTML'], a:0, explanation:'JS adds interactivity.'}
    ]
  },
  html: {
    meta:{title:'HTML Basics',subject:'HTML',level:'Beginner'},
    flashcards: [
      {front:'Tag', back:'An HTML element like <div>, <p>, <a>'},
      {front:'Attribute', back:'Extra information inside an opening tag, e.g. class="..."'},
      {front:'Doctype', back:'Declaration that tells browser HTML version'}
    ],
    notes: 'HTML basics:\n- Elements\n- Attributes\n- Semantics',
    quiz: [
      {q:'Which tag is for a paragraph?', choices:['<p>','<div>','<span>'], a:0, explanation:'<p> is the paragraph tag.'},
      {q:'Where do you put classes?', choices:['In CSS file','In attribute','In JS only'], a:1, explanation:'Classes are attributes on elements.'}
    ]
  }
};
window.addEventListener('libraryUpdated', (ev)=>{
  const prev = capsuleSelectEl.value;
  populateCapsuleSelect();
  if(prev && [...capsuleSelectEl.options].some(o=>o.value===prev)){
    capsuleSelectEl.value = prev;
    state.capsuleId = prev;
  } else if(ev.detail && ev.detail.id){
    capsuleSelectEl.value = ev.detail.id;
    state.capsuleId = ev.detail.id;
  }
});

// Keys used by Author
const INDEX_KEY = 'pc_capsules_index';
const CAPSULE_PREFIX = 'pc_capsule_';
const PROG_PREFIX = 'pc_progress_';

// local fallback capsules
const capsules = demo;

// App state
let state = {
  mode: 'flash',           // 'flash' | 'notes' | 'quiz'
  capsuleId: 'web',
  fcIndex: 0,
  flipped: false,
  progress: { bestScore: 0, knownFlashcards: [] },
  quizState: { order: [], qIndex: 0, score: 0 },
  currentCapsule: null
};

// Resolve DOM elements (or create them)
const learnSection = document.getElementById('learn');
if(!learnSection) throw new Error('Missing #learn section in HTML (required)');

// ensure course select exists (user's `courseSelect`)
let capsuleSelect = document.getElementById('courseSelect');
if(!capsuleSelect){
  capsuleSelect = document.createElement('select');
  capsuleSelect.id = 'courseSelect';
  capsuleSelect.className = 'select';
  learnSection.prepend(capsuleSelect);
}

// export button (user provided id exportBtn)
let exportBtn = document.getElementById('exportBtn');
if(!exportBtn){
  exportBtn = document.createElement('button');
  exportBtn.id = 'exportBtn';
  exportBtn.textContent = 'Export';
  learnSection.querySelector('.selector')?.appendChild(exportBtn) || learnSection.appendChild(exportBtn);
}

// Tab buttons: user provided #note #flashcard #quiz
const btnNote = document.getElementById('note') || (() => {
  const b = document.createElement('button'); b.id = 'note'; b.textContent = 'Notes'; learnSection.appendChild(b); return document.getElementById('note');
})();
const btnFlash = document.getElementById('flashcard') || (() => {
  const b = document.createElement('button'); b.id = 'flashcard'; b.textContent = 'Flashcards'; learnSection.appendChild(b); return document.getElementById('flashcard');
})();
const btnQuiz = document.getElementById('quiz') || (() => {
  const b = document.createElement('button'); b.id = 'quiz'; b.textContent = 'Quiz'; learnSection.appendChild(b); return document.getElementById('quiz');
})();

// Create panes container if not present
let panesWrapper = document.getElementById('learnPanes');
if(!panesWrapper){
  panesWrapper = document.createElement('div');
  panesWrapper.id = 'learnPanes';
  panesWrapper.style.marginTop = '12px';
  learnSection.appendChild(panesWrapper);
}

// create individual panes if missing
function createPane(id){
  let el = document.getElementById(id);
  if(!el){
    el = document.createElement('div');
    el.id = id;
    el.className = 'pane';
    el.style.display = 'none';
    panesWrapper.appendChild(el);
  }
  return el;
}
const panes = {
  notes: createPane('notesPane'),
  flash: createPane('flashPane'),
  quiz: createPane('quizPane')
};

// Create flashcard UI inside flashPane if missing
function ensureFlashUI(){
  const flashRoot = panes.flash;
  if(!flashRoot.querySelector('.flashcard-root')){
    flashRoot.innerHTML = '';
    const root = document.createElement('div'); root.className = 'flashcard-root';

    // progress & header
    const header = document.createElement('div'); header.className = 'fc-header';
    const title = document.createElement('h4'); title.id = 'capsuleTitle'; title.textContent = '';
    const knownCount = document.createElement('div'); knownCount.id = 'knownCountLabel'; knownCount.textContent = 'Known: 0';
    header.appendChild(title); header.appendChild(knownCount);

    // card
    const cardWrap = document.createElement('div'); cardWrap.className = 'card-wrap';
    cardWrap.style.margin = '12px 0';
    const card = document.createElement('div'); card.id = 'flashcard'; card.className = 'flashcard';
    card.style.minHeight = '100px'; card.style.border = '1px solid #ccc'; card.style.padding = '12px';
    const front = document.createElement('div'); front.id = 'cardFront'; front.className = 'card-front';
    const back = document.createElement('div'); back.id = 'cardBack'; back.className = 'card-back'; back.style.display = 'none';
    card.appendChild(front); card.appendChild(back);
    cardWrap.appendChild(card);

    // controls
    const ctrl = document.createElement('div'); ctrl.className = 'fc-controls';
    ctrl.style.display = 'flex'; ctrl.style.gap = '8px'; ctrl.style.alignItems = 'center';
    const prev = document.createElement('button'); prev.id = 'prevBtn'; prev.textContent = 'Prev';
    const next = document.createElement('button'); next.id = 'nextBtn'; next.textContent = 'Next';
    const markK = document.createElement('button'); markK.id = 'markKnown'; markK.textContent = 'Mark Known';
    const markU = document.createElement('button'); markU.id = 'markUnknown'; markU.textContent = 'Mark Unknown';
    const progressWrap = document.createElement('div'); progressWrap.style.flex = '1';
    const progressLabel = document.createElement('div'); progressLabel.id = 'progressLabel'; progressLabel.textContent = '0 / 0';
    const mainProgress = document.createElement('div'); mainProgress.id = 'mainProgress'; mainProgress.style.height = '6px'; mainProgress.style.background = '#ddd'; mainProgress.style.width = '0%';
    progressWrap.appendChild(progressLabel); progressWrap.appendChild(mainProgress);

    ctrl.appendChild(prev); ctrl.appendChild(next); ctrl.appendChild(markK); ctrl.appendChild(markU); ctrl.appendChild(progressWrap);

    root.appendChild(header);
    root.appendChild(cardWrap);
    root.appendChild(ctrl);

    flashRoot.appendChild(root);
  }
}
ensureFlashUI();

// Ensure quizArea exists in quizPane
if(!panes.quiz.querySelector('#quizArea')){
  panes.quiz.innerHTML = '';
  const qArea = document.createElement('div'); qArea.id = 'quizArea';
  panes.quiz.appendChild(qArea);
}

// Ensure notesPane has space
if(!panes.notes.querySelector('.notes-root')){
  panes.notes.innerHTML = '';
  const nr = document.createElement('div'); nr.className = 'notes-root';
  panes.notes.appendChild(nr);
}

// DOM refs (matching earlier script names)
const capsuleSelectEl = capsuleSelect; // <--- مهم: این را کامل کن
const flashcardEl = document.getElementById('flashcard');
const cardFront = document.getElementById('cardFront');
const cardBack = document.getElementById('cardBack');
const progressLabel = document.getElementById('progressLabel');
const mainProgress = document.getElementById('mainProgress');
const quizArea = document.getElementById('quizArea');
const capsuleTitleEl = document.getElementById('capsuleTitle');

// Wire up tab buttons to modes
function activateTabUI(mode){
  Object.keys(panes).forEach(k => {
    panes[k].style.display = (k === mode) ? 'block' : 'none';
  });
  [btnNote, btnFlash, btnQuiz].forEach(b => b.classList.remove('active'));
  if(mode === 'notes') btnNote.classList.add('active');
  if(mode === 'flash') btnFlash.classList.add('active');
  if(mode === 'quiz') btnQuiz.classList.add('active');
}
btnNote.addEventListener('click', ()=> { switchMode('notes'); });
btnFlash.addEventListener('click', ()=> { switchMode('flash'); });
btnQuiz.addEventListener('click', ()=> { switchMode('quiz'); });

// keyboard shortcuts
window.addEventListener('keydown', (e)=>{
  if(state.mode === 'flash'){
    if(e.code === 'Space'){ e.preventDefault(); toggleFlip(); }
    else if(e.code === 'ArrowRight') nextCard();
    else if(e.code === 'ArrowLeft') prevCard();
  } else {
    if(e.key === '[') cycleTab(-1);
    if(e.key === ']') cycleTab(1);
  }
});

// Initialize
function init(){
  populateCapsuleSelect();

  capsuleSelectEl.addEventListener('change', e=>{
    state.capsuleId = e.target.value;
    loadCapsule(state.capsuleId);
    resetStudyState();
    render();
  });

  if(flashcardEl) flashcardEl.addEventListener('click', ()=> toggleFlip());

  document.getElementById('prevBtn').addEventListener('click', prevCard);
  document.getElementById('nextBtn').addEventListener('click', nextCard);
  document.getElementById('markKnown').addEventListener('click', ()=> toggleKnown(true));
  document.getElementById('markUnknown').addEventListener('click', ()=> toggleKnown(false));
  exportBtn.addEventListener('click', exportCapsule);
  window.addEventListener('storage', onStorageEvent);

  if(!capsuleSelectEl.value) populateCapsuleSelect();
  state.capsuleId = capsuleSelectEl.value || state.capsuleId;
  loadCapsule(state.capsuleId);
  resetStudyState();
  render();
}

// Populate dropdown from pc_capsules_index OR fallback to demo
function populateCapsuleSelect(){
  capsuleSelectEl.innerHTML = '';
  try{
    const raw = localStorage.getItem(INDEX_KEY);
    if(raw){
      const idx = JSON.parse(raw);
      if(Array.isArray(idx) && idx.length){
        idx.forEach(entry=>{
          const opt = document.createElement('option');
          opt.value = entry.id;
          opt.text = (entry.title || 'Untitled') + (entry.subject ? (' — ' + entry.subject) : '');
          capsuleSelectEl.add(opt);
        });
        return;
      }
    }
  }catch(e){
    console.warn('Failed to read index', e);
  }
  // fallback: demo keys
  Object.keys(capsules).forEach(k=>{
    const opt = document.createElement('option');
    opt.value = k;
    opt.text = (capsules[k].meta && capsules[k].meta.title) ? capsules[k].meta.title : k;
    capsuleSelectEl.add(opt);
  });
}

// Read full capsule from localStorage pc_capsule_<id> or fallback to demo
function readFullCapsule(id){
  try{
    const raw = localStorage.getItem(CAPSULE_PREFIX + id);
    if(raw){
      const c = JSON.parse(raw);
      c.meta = c.meta || { title: c.title || id, subject:'', level:'' };
      c.notes = c.notes || [];
      c.flashcards = c.flashcards || [];
      c.quiz = c.quiz || [];
      if(!c.id) c.id = id;
      return c;
    }
  }catch(e){
    console.warn('readFullCapsule parse error', e);
  }
  if(capsules[id]){
    const copy = JSON.parse(JSON.stringify(capsules[id]));
    copy.id = id;
    copy.meta = copy.meta || { title: id, subject:'', level:'' };
    return copy;
  }
  return null;
}

// Load capsule into app.currentCapsule
function loadCapsule(id){
  const full = readFullCapsule(id);
  state.currentCapsule = full;
  loadProgressForCurrent();
}

// Reset study state
function resetStudyState(){
  state.fcIndex = 0;
  state.flipped = false;
  state.quizState = { order: [], qIndex: 0, score: 0 };
  state.progress = { bestScore: 0, knownFlashcards: [] };
  loadProgressForCurrent();
}

// Progress helpers (pc_progress_<id>)
function loadProgressForCurrent(){
  if(!state.currentCapsule || !state.currentCapsule.id) return;
  try{
    const raw = localStorage.getItem(PROG_PREFIX + state.currentCapsule.id);
    if(raw){
      const p = JSON.parse(raw);
      state.progress.bestScore = Number(p.bestScore || 0);
      state.progress.knownFlashcards = Array.isArray(p.knownFlashcards) ? p.knownFlashcards.slice() : [];
    } else {
      state.progress = { bestScore: 0, knownFlashcards: [] };
    }
  }catch(e){
    state.progress = { bestScore: 0, knownFlashcards: [] };
  }
}

function saveProgressForCurrent(){
  if(!state.currentCapsule || !state.currentCapsule.id) return;
  try{
    const key = PROG_PREFIX + state.currentCapsule.id;
    localStorage.setItem(key, JSON.stringify({
      bestScore: Number(state.progress.bestScore || 0),
      knownFlashcards: Array.isArray(state.progress.knownFlashcards) ? state.progress.knownFlashcards.slice() : []
    }));
    window.dispatchEvent(new StorageEvent('storage', { key: key, newValue: localStorage.getItem(key) }));
  }catch(e){
    console.warn('saveProgress failed', e);
  }
}

// Toggle flip
function toggleFlip(){
  state.flipped = !state.flipped;
  if(state.flipped){
    if(cardFront) cardFront.style.display = 'none';
    if(cardBack) cardBack.style.display = 'block';
  } else {
    if(cardFront) cardFront.style.display = 'block';
    if(cardBack) cardBack.style.display = 'none';
  }
}

// Render UI based on current state
function render(){
  if(!state.currentCapsule){
    if(cardFront) cardFront.textContent = 'No capsule';
    if(cardBack) cardBack.textContent = '';
    if(progressLabel) progressLabel.textContent = '0 / 0';
    if(mainProgress) mainProgress.style.width = '0%';
    if(capsuleTitleEl) capsuleTitleEl.textContent = '';
    return;
  }
  if(capsuleTitleEl) capsuleTitleEl.textContent = state.currentCapsule.meta?.title || state.currentCapsule.id;

  if(state.mode === 'flash') renderFlash();
  if(state.mode === 'notes') renderNotes();
  if(state.mode === 'quiz') startQuiz();

  const knownCountEl = document.getElementById('knownCountLabel');
  if(knownCountEl){
    knownCountEl.textContent = 'Known: ' + (state.progress.knownFlashcards ? state.progress.knownFlashcards.length : 0);
  }
}

// Flashcards rendering & navigation

function renderFlash(){
  const list = (state.currentCapsule && state.currentCapsule.flashcards) || [];
  if(list.length === 0){
    if(cardFront) cardFront.textContent = '(no flashcards)';
    if(cardBack) cardBack.textContent = '';
    if(progressLabel) progressLabel.textContent = '0 / 0';
    if(mainProgress) mainProgress.style.width = '0%';
    return;
  }

  state.fcIndex = Math.min(state.fcIndex, list.length - 1);
  const current = list[state.fcIndex];
  if(cardFront) cardFront.textContent = current.front || '(front)';
  if(cardBack) cardBack.textContent = current.back || '(back)';
  if(progressLabel) progressLabel.textContent = `${state.fcIndex+1} / ${list.length}`;
  if(mainProgress) mainProgress.style.width = `${Math.round(((state.fcIndex+1)/list.length)*100)}%`;

  // Reset flip
  state.flipped = false;

  const wrapper = cardFront.parentElement; 
  wrapper.style.position = 'relative'; wrapper.style.width = '400px';   wrapper.style.height = '250px';  wrapper.style.margin = '50px auto';  
  wrapper.style.perspective = '1000px'; wrapper.style.cursor = 'pointer';wrapper.style.transformStyle = 'preserve-3d';wrapper.style.transition = 'transform 0.6s';

  // سبک کارت‌ها
  [cardFront, cardBack].forEach(el => {
    el.style.width = '100%';
    el.style.height = '100%';
    el.style.position = 'absolute';
    el.style.top = '0';
    el.style.left = '0';
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.style.border = '2px solid #ccc';
    el.style.borderRadius = '12px';
    el.style.fontSize = '2em';
    el.style.backfaceVisibility = 'hidden';
    el.style.transition = 'transform 0.6s';
    el.style.color = '#fff'; 
    el.style.textAlign = 'center';
  });

  // front card color
  cardFront.style.background = '#4caf50'; 
  cardFront.style.transform = 'rotateY(0deg)';

  // back card color
  cardBack.style.background = '#f55794ff';; 
  cardBack.style.transform = 'rotateY(180deg)';

//  rotat card
  wrapper.onclick = () => {
    state.flipped = !state.flipped;
    if(state.flipped){
      wrapper.style.transform = 'rotateY(180deg)';
    } else {
      wrapper.style.transform = 'rotateY(0deg)';
    }
  };

  const knownCountEl = document.getElementById('knownCountLabel');
  if(knownCountEl) knownCountEl.textContent = 'Known: ' + (state.progress.knownFlashcards ? state.progress.knownFlashcards.length : 0);
}


function nextCard(){
  const list = (state.currentCapsule && state.currentCapsule.flashcards) || [];
  if(list.length === 0) return;
  state.fcIndex = Math.min(state.fcIndex + 1, list.length - 1);
  state.flipped = false;
  renderFlash();
}
function prevCard(){
  const list = (state.currentCapsule && state.currentCapsule.flashcards) || [];
  if(list.length === 0) return;
  state.fcIndex = Math.max(state.fcIndex - 1, 0);
  state.flipped = false;
  renderFlash();
}

// Mark known/unknown (and persist immediately)
function toggleKnown(markTrue){
  if(!state.currentCapsule || !state.currentCapsule.id) return;
  const idx = state.fcIndex;
  let arr = state.progress.knownFlashcards || [];
  if(markTrue){
    if(arr.indexOf(idx) === -1) arr.push(idx);
  } else {
    const i = arr.indexOf(idx);
    if(i !== -1) arr.splice(i,1);
  }
  state.progress.knownFlashcards = arr;
  saveProgressForCurrent();
  renderFlash();
}

// Export capsule
function exportCapsule(){
  if(!state.currentCapsule) return alert('No capsule selected');
  try{
    const stored = localStorage.getItem(CAPSULE_PREFIX + state.currentCapsule.id);
    const data = stored ? stored : JSON.stringify(state.currentCapsule, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const name = (state.currentCapsule.meta && state.currentCapsule.meta.title) ? state.currentCapsule.meta.title.replace(/\s+/g,'_').slice(0,40) : state.currentCapsule.id;
    a.download = name + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(a.href);
  }catch(e){
    console.warn('export failed', e);
    alert('Export failed');
  }
}

/* QUIZ logic */
function startQuiz(){
  state.mode = 'quiz';
  activateTabUI('quiz');
  const qlist = (state.currentCapsule && state.currentCapsule.quiz) || [];
  state.quizState.order = [...Array(qlist.length).keys()];
  for(let i=state.quizState.order.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [state.quizState.order[i], state.quizState.order[j]] = [state.quizState.order[j], state.quizState.order[i]];
  }
  state.quizState.qIndex = 0;
  state.quizState.score = 0;
  renderQuizQuestion();
}

function renderQuizQuestion(){
  const qlist = (state.currentCapsule && state.currentCapsule.quiz) || [];
  if(state.quizState.qIndex >= qlist.length){
    finishQuiz();
    return;
  }
  const qidx = state.quizState.order[state.quizState.qIndex];
  const q = qlist[qidx];
  quizArea.innerHTML = '';
  const container = document.createElement('div');
  const h = document.createElement('h6'); h.textContent = `Q${state.quizState.qIndex+1}. ${q.q}`; container.appendChild(h);
  q.choices.forEach((choice, i)=>{
    const opt = document.createElement('div');
    opt.className = 'quiz-option';
    opt.style.cursor = 'pointer';
    opt.style.padding = '6px';
    opt.style.border = '1px solid #eee';
    opt.style.marginTop = '6px';
    opt.textContent = choice || `(choice ${i+1})`;
    opt.addEventListener('click', ()=>{
      Array.from(container.querySelectorAll('.quiz-option')).forEach(o=> o.style.pointerEvents='none');
      i

if (i === q.a) {
  // option correct
  opt.style.background = '#99ffa0ff'; 
  state.quizState.score++;
} else {
  // option false
  opt.style.background = '#f5b2abff'; 
  
  const all = container.querySelectorAll('.quiz-option');
  if (all[q.a]) all[q.a].style.background = '#99ffa0ff'; 
}
      if(q.explanation){
        const ex = document.createElement('div'); ex.className = 'muted-small'; ex.style.marginTop = '6px'; ex.textContent = q.explanation;
        container.appendChild(ex);
      }
      setTimeout(()=>{
        state.quizState.qIndex++;
        renderQuizQuestion();
      }, 600);
    });
    container.appendChild(opt);
  });
  quizArea.appendChild(container);
}

function finishQuiz(){
  const total = (state.currentCapsule && state.currentCapsule.quiz ? state.currentCapsule.quiz.length : 0);
  const score = state.quizState.score;
  const percent = total ? Math.round((score / total) * 100) : 0;
  if(!state.progress) state.progress = { bestScore:0, knownFlashcards:[] };
  if(percent > (state.progress.bestScore || 0)){
    state.progress.bestScore = percent;
    saveProgressForCurrent();
  }
  quizArea.innerHTML = `<div><h5>Quiz complete</h5><p>Your score: ${score} / ${total} (${percent}%)</p>
    <p class="muted-small">Best score: ${state.progress.bestScore}%</p>
    <div style="margin-top:10px"><button id="retakeBtn">Retake</button>
    <button id="toFlashBtn">Back to Flashcards</button></div></div>`;
  document.getElementById('retakeBtn').addEventListener('click', ()=> startQuiz());
  document.getElementById('toFlashBtn').addEventListener('click', ()=> { switchMode('flash'); });
}

/* helpers */
function switchMode(mode){
  state.mode = mode;
  activateTabUI(mode);
  if(mode === 'flash') renderFlash();
  if(mode === 'notes') renderNotes();
  if(mode === 'quiz') startQuiz();
}

function cycleTab(dir){
  const order = ['notes','flash','quiz'];
  const currentIdx = order.indexOf(state.mode);
  const nextIdx = (currentIdx + dir + order.length) % order.length;
  switchMode(order[nextIdx]);
}

/* notes rendering */
function renderNotes(){
  state.mode = 'notes';
  activateTabUI('notes');
  panes.notes.innerHTML = '';
  const notes = state.currentCapsule ? (Array.isArray(state.currentCapsule.notes) ? state.currentCapsule.notes.join('\n') : (state.currentCapsule.notes || '')) : '';
  const card = document.createElement('div'); card.className = 'card p-3 mb-3';
  const h = document.createElement('h6'); h.textContent = 'Notes — ' + (state.currentCapsule?.meta?.title || state.capsuleId);
  const p = document.createElement('pre'); p.style.whiteSpace = 'pre-wrap'; p.textContent = notes;
  card.appendChild(h); card.appendChild(p);
  panes.notes.appendChild(card);
  const actions = document.createElement('div'); actions.style.display='flex'; actions.style.gap='8px';  actions.style.backgroundColor='dark';actions.style.marginTop='8px';
  const qBtn = document.createElement('button'); qBtn.textContent='Start Quiz';qBtn.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
  qBtn.style.color = 'white';qBtn.style.border = 'none';qBtn.style.padding = '10px 20px';qBtn.style.borderRadius = '6px';
  qBtn.addEventListener('click', ()=> { startQuiz(); });
  const fBtn = document.createElement('button'); fBtn.textContent='Go to Flashcards';fBtn.style.background = 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)';
  fBtn.style.color = 'white';fBtn.style.border = 'none';fBtn.style.padding = '10px 20px';fBtn.style.borderRadius = '6px'; fBtn.style.cursor = 'pointer'; fBtn.style.fontWeight = '600'; fBtn.style.transition = 'all 0.3s ease';fBtn.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
  fBtn.addEventListener('click', ()=> { switchMode('flash'); });
  actions.appendChild(qBtn); actions.appendChild(fBtn);
  panes.notes.appendChild(actions);
}

/* storage event handler — refresh if Author saved */
function onStorageEvent(ev){
  if(!ev.key) return;
  if(ev.key === INDEX_KEY){
    const prev = capsuleSelectEl.value;
    populateCapsuleSelect();
    if(prev && [...capsuleSelectEl.options].some(o=>o.value === prev)){
      capsuleSelectEl.value = prev;
      state.capsuleId = prev;
    } else {
      if(capsuleSelectEl.options.length){
        capsuleSelectEl.selectedIndex = 0;
        state.capsuleId = capsuleSelectEl.value;
      }
    }
  }
  if(ev.key && ev.key.startsWith(CAPSULE_PREFIX)){
    const id = ev.key.slice(CAPSULE_PREFIX.length);
    if(id === state.capsuleId){
      loadCapsule(id);
      resetStudyState();
      render();
    }
  }
  if(ev.key === PROG_PREFIX + state.capsuleId){
    loadProgressForCurrent();
    renderFlash();
  }
}

// Start
init();