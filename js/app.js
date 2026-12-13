/* ============================================================
   Gym Tracker — Aplicação completa de organização de treinos
   ============================================================ */

const API = {
  async get(path) {
    const res = await fetch(`/api${path}`);
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Erro na requisição');
    return res.json();
  },
  async post(path, body) {
    const res = await fetch(`/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Erro na requisição');
    return res.json();
  },
  async put(path, body) {
    const res = await fetch(`/api${path}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Erro na requisição');
    return res.json();
  },
  async delete(path) {
    const res = await fetch(`/api${path}`, { method: 'DELETE' });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Erro na requisição');
    return res.json();
  }
};

const MUSCLE_GROUPS = {
  peito: 'Peito',
  costas: 'Costas',
  ombros: 'Ombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  pernas: 'Pernas',
  gluteos: 'Glúteos',
  abdomen: 'Abdômen',
  panturrilha: 'Panturrilha',
  outros: 'Outros'
};

const OBJECTIVES = {
  hipertrofia: 'Hipertrofia',
  emagrecimento: 'Emagrecimento',
  forca: 'Força',
  resistencia: 'Resistência',
  saude: 'Saúde / Condicionamento',
  outro: 'Outro'
};

// ---------- State ----------
const state = {
  profile: null,
  exercises: [],
  workouts: [],
  currentPage: 'profile',
  charts: {}
};

// ---------- Utilities ----------
function $(sel, ctx = document) { return ctx.querySelector(sel); }
function $$(sel, ctx = document) { return [...ctx.querySelectorAll(sel)]; }

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso + (iso.length === 10 ? 'T12:00:00' : ''));
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateInput(iso) {
  if (!iso) return new Date().toISOString().slice(0, 10);
  return iso.slice(0, 10);
}

function toast(msg, type = 'info') {
  const container = $('#toastContainer');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.3s';
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

function openModal({ title, body, footer }) {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = body;
  $('#modalFooter').innerHTML = footer || '';
  $('#modalOverlay').hidden = false;
}

function closeModal() {
  $('#modalOverlay').hidden = true;
}

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ---------- Theme ----------
function initTheme() {
  const saved = localStorage.getItem('gym-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('gym-theme', next);
}

// ---------- Navigation ----------
function navigate(page) {
  state.currentPage = page;
  $$('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === page);
  });
  const titles = {
    profile: 'Perfil',
    history: 'Histórico de Treinos',
    exercises: 'Exercícios',
    'new-workout': 'Novo Treino',
    stats: 'Estatísticas'
  };
  $('#pageTitle').textContent = titles[page] || page;
  renderPage(page);
  closeSidebar();
}

function openSidebar() {
  $('#sidebar').classList.add('open');
  $('#sidebarOverlay').classList.add('open');
}

function closeSidebar() {
  $('#sidebar').classList.remove('open');
  $('#sidebarOverlay').classList.remove('open');
}

// ---------- Data Loading ----------
async function loadAllData() {
  try {
    const [profile, exercises, workouts] = await Promise.all([
      API.get('/profile'),
      API.get('/exercises'),
      API.get('/workouts')
    ]);
    state.profile = profile;
    state.exercises = exercises;
    state.workouts = workouts;
  } catch (err) {
    console.error(err);
    toast('Erro ao carregar dados. Verifique se o servidor está rodando.', 'error');
    // Fallback empty state
    state.profile = { name: '', age: null, height: null, weight: null, goalWeight: null, objective: 'hipertrofia', notes: '' };
    state.exercises = [];
    state.workouts = [];
  }
}

// ============================================================
// PAGE: PROFILE
// ============================================================
function renderProfile() {
  const p = state.profile || {};
  const content = $('#content');

  content.innerHTML = `
    <div class="profile-summary">
      <div class="stat-box">
        <div class="value">${p.weight != null ? p.weight + ' kg' : '—'}</div>
        <div class="label">Peso atual</div>
      </div>
      <div class="stat-box">
        <div class="value">${p.goalWeight != null ? p.goalWeight + ' kg' : '—'}</div>
        <div class="label">Meta de peso</div>
      </div>
      <div class="stat-box">
        <div class="value">${p.height != null ? p.height + ' cm' : '—'}</div>
        <div class="label">Altura</div>
      </div>
      <div class="stat-box">
        <div class="value">${p.objective ? (OBJECTIVES[p.objective] || p.objective) : '—'}</div>
        <div class="label">Objetivo</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Dados pessoais</h2>
      </div>
      <form id="profileForm">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="pf-name">Nome</label>
            <input class="form-input" type="text" id="pf-name" value="${escapeHtml(p.name || '')}" placeholder="Seu nome" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pf-age">Idade</label>
            <input class="form-input" type="number" id="pf-age" min="10" max="120" value="${p.age ?? ''}" placeholder="Ex: 28" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pf-height">Altura (cm)</label>
            <input class="form-input" type="number" id="pf-height" min="100" max="250" step="0.1" value="${p.height ?? ''}" placeholder="Ex: 175" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pf-weight">Peso atual (kg)</label>
            <input class="form-input" type="number" id="pf-weight" min="30" max="300" step="0.1" value="${p.weight ?? ''}" placeholder="Ex: 78.5" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pf-goal">Meta de peso (kg)</label>
            <input class="form-input" type="number" id="pf-goal" min="30" max="300" step="0.1" value="${p.goalWeight ?? ''}" placeholder="Ex: 75" />
          </div>
          <div class="form-group">
            <label class="form-label" for="pf-objective">Objetivo principal</label>
            <select class="form-select" id="pf-objective">
              ${Object.entries(OBJECTIVES).map(([k, v]) =>
                `<option value="${k}" ${p.objective === k ? 'selected' : ''}>${v}</option>`
              ).join('')}
            </select>
          </div>
          <div class="form-group full">
            <label class="form-label" for="pf-notes">Observações / Anotações</label>
            <textarea class="form-textarea" id="pf-notes" placeholder="Lesões, restrições, preferências...">${escapeHtml(p.notes || '')}</textarea>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary">Salvar alterações</button>
        </div>
      </form>
    </div>
  `;

  $('#profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
      name: $('#pf-name').value.trim(),
      age: parseNum($('#pf-age').value),
      height: parseNum($('#pf-height').value),
      weight: parseNum($('#pf-weight').value),
      goalWeight: parseNum($('#pf-goal').value),
      objective: $('#pf-objective').value,
      notes: $('#pf-notes').value.trim()
    };
    try {
      state.profile = await API.put('/profile', data);
      toast('Perfil salvo com sucesso!', 'success');
      renderProfile();
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

// ============================================================
// PAGE: HISTORY
// ============================================================
function renderHistory() {
  const content = $('#content');
  content.innerHTML = `
    <div class="filters">
      <input type="date" class="form-input" id="filter-date" />
      <select class="form-select" id="filter-exercise">
        <option value="">Todos os exercícios</option>
        ${state.exercises.map(ex => `<option value="${ex.id}">${escapeHtml(ex.name)}</option>`).join('')}
      </select>
      <select class="form-select" id="filter-muscle">
        <option value="">Todos os grupos</option>
        ${Object.entries(MUSCLE_GROUPS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
      </select>
      <button class="btn btn-secondary btn-sm" id="clear-filters">Limpar filtros</button>
    </div>
    <div class="workout-list" id="workoutList"></div>
  `;

  const applyFilters = () => {
    const date = $('#filter-date').value;
    const exerciseId = $('#filter-exercise').value;
    const muscle = $('#filter-muscle').value;

    let list = [...state.workouts];

    if (date) list = list.filter(w => w.date === date);
    if (exerciseId) {
      list = list.filter(w => w.exercises.some(e => e.exerciseId === exerciseId));
    }
    if (muscle) {
      list = list.filter(w =>
        w.exercises.some(e => {
          const ex = state.exercises.find(x => x.id === e.exerciseId);
          return ex && ex.muscleGroup === muscle;
        })
      );
    }

    renderWorkoutList(list);
  };

  $('#filter-date').addEventListener('change', applyFilters);
  $('#filter-exercise').addEventListener('change', applyFilters);
  $('#filter-muscle').addEventListener('change', applyFilters);
  $('#clear-filters').addEventListener('click', () => {
    $('#filter-date').value = '';
    $('#filter-exercise').value = '';
    $('#filter-muscle').value = '';
    applyFilters();
  });

  applyFilters();
}

function renderWorkoutList(list) {
  const container = $('#workoutList');
  if (!list.length) {
    container.innerHTML = `
      <div class="empty-state">
        <p>Nenhum treino encontrado.</p>
        <button class="btn btn-primary" onclick="navigate('new-workout')">Criar primeiro treino</button>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(w => {
    const exercisesHtml = w.exercises.map(exEntry => {
      const ex = state.exercises.find(e => e.id === exEntry.exerciseId);
      const name = ex ? ex.name : (exEntry.name || 'Exercício removido');
      const muscle = ex ? MUSCLE_GROUPS[ex.muscleGroup] || ex.muscleGroup : '';
      const setsHtml = (exEntry.sets || []).map((s, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${s.reps != null ? s.reps : (s.time ? s.time + 's' : '—')}</td>
          <td>${s.weight != null ? s.weight + ' kg' : '—'}</td>
        </tr>
      `).join('');

      return `
        <div class="exercise-row">
          <div class="exercise-name">
            ${escapeHtml(name)}
            ${muscle ? `<span class="muscle-tag">${muscle}</span>` : ''}
          </div>
          <table class="sets-table">
            <thead><tr><th>Série</th><th>Reps / Tempo</th><th>Carga</th></tr></thead>
            <tbody>${setsHtml}</tbody>
          </table>
        </div>
      `;
    }).join('');

    return `
      <div class="workout-card" data-id="${w.id}">
        <div class="workout-card-header">
          <div>
            <div class="workout-date">${formatDate(w.date)}</div>
            <div class="workout-meta">
              ${w.bodyWeight != null ? `<span>Peso: ${w.bodyWeight} kg</span>` : ''}
              <span>${w.exercises.length} exercício(s)</span>
            </div>
          </div>
          <div style="display:flex;gap:0.35rem">
            <button class="btn btn-secondary btn-sm" data-action="edit" data-id="${w.id}">Editar</button>
            <button class="btn btn-danger btn-sm" data-action="delete" data-id="${w.id}">Excluir</button>
          </div>
        </div>
        <div class="workout-body">${exercisesHtml}</div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('[data-action="delete"]').forEach(btn => {
    btn.addEventListener('click', () => confirmDeleteWorkout(btn.dataset.id));
  });
  container.querySelectorAll('[data-action="edit"]').forEach(btn => {
    btn.addEventListener('click', () => editWorkout(btn.dataset.id));
  });
}

function confirmDeleteWorkout(id) {
  openModal({
    title: 'Excluir treino',
    body: '<p>Tem certeza que deseja excluir este treino? Esta ação não pode ser desfeita.</p>',
    footer: `
      <button class="btn btn-secondary" id="modalCancel">Cancelar</button>
      <button class="btn btn-danger" id="modalConfirm">Excluir</button>
    `
  });
  $('#modalCancel').onclick = closeModal;
  $('#modalConfirm').onclick = async () => {
    try {
      await API.delete(`/workouts/${id}`);
      state.workouts = state.workouts.filter(w => w.id !== id);
      toast('Treino excluído', 'success');
      closeModal();
      renderHistory();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

function editWorkout(id) {
  const workout = state.workouts.find(w => w.id === id);
  if (!workout) return;
  // Reuse new-workout page in edit mode
  state.editingWorkout = workout;
  navigate('new-workout');
}

// ============================================================
// PAGE: EXERCISES
// ============================================================
function renderExercises() {
  const content = $('#content');
  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Cadastrar exercício</h2>
      </div>
      <form id="exerciseForm">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="ex-name">Nome do exercício *</label>
            <input class="form-input" type="text" id="ex-name" required placeholder="Ex: Supino Inclinado" />
          </div>
          <div class="form-group">
            <label class="form-label" for="ex-muscle">Grupo muscular principal *</label>
            <select class="form-select" id="ex-muscle" required>
              ${Object.entries(MUSCLE_GROUPS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary">Adicionar exercício</button>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Exercícios cadastrados (${state.exercises.length})</h2>
      </div>
      <div class="exercise-list" id="exerciseList"></div>
    </div>
  `;

  renderExerciseList();

  $('#exerciseForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#ex-name').value.trim();
    const muscleGroup = $('#ex-muscle').value;
    if (!name) return;
    try {
      const newEx = await API.post('/exercises', { name, muscleGroup });
      state.exercises.push(newEx);
      toast('Exercício adicionado!', 'success');
      $('#ex-name').value = '';
      renderExerciseList();
      // Update count
      $('.card-title', $$('.card')[1]).textContent = `Exercícios cadastrados (${state.exercises.length})`;
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

function renderExerciseList() {
  const list = $('#exerciseList');
  if (!state.exercises.length) {
    list.innerHTML = '<div class="empty-state"><p>Nenhum exercício cadastrado ainda.</p></div>';
    return;
  }

  const sorted = [...state.exercises].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  list.innerHTML = sorted.map(ex => `
    <div class="exercise-item" data-id="${ex.id}">
      <div class="exercise-item-info">
        <div class="exercise-item-name">${escapeHtml(ex.name)}</div>
        <span class="muscle-tag">${MUSCLE_GROUPS[ex.muscleGroup] || ex.muscleGroup}</span>
      </div>
      <div class="exercise-item-actions">
        <button class="btn-icon" data-action="edit" title="Editar" aria-label="Editar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="btn-icon" data-action="delete" title="Excluir" aria-label="Excluir">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    </div>
  `).join('');

  list.querySelectorAll('[data-action="edit"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.exercise-item').dataset.id;
      editExercise(id);
    });
  });
  list.querySelectorAll('[data-action="delete"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.exercise-item').dataset.id;
      confirmDeleteExercise(id);
    });
  });
}

function editExercise(id) {
  const ex = state.exercises.find(e => e.id === id);
  if (!ex) return;
  openModal({
    title: 'Editar exercício',
    body: `
      <div class="form-group mb-2">
        <label class="form-label">Nome</label>
        <input class="form-input" id="edit-ex-name" value="${escapeHtml(ex.name)}" />
      </div>
      <div class="form-group">
        <label class="form-label">Grupo muscular</label>
        <select class="form-select" id="edit-ex-muscle">
          ${Object.entries(MUSCLE_GROUPS).map(([k, v]) =>
            `<option value="${k}" ${ex.muscleGroup === k ? 'selected' : ''}>${v}</option>`
          ).join('')}
        </select>
      </div>
    `,
    footer: `
      <button class="btn btn-secondary" id="modalCancel">Cancelar</button>
      <button class="btn btn-primary" id="modalConfirm">Salvar</button>
    `
  });
  $('#modalCancel').onclick = closeModal;
  $('#modalConfirm').onclick = async () => {
    const name = $('#edit-ex-name').value.trim();
    const muscleGroup = $('#edit-ex-muscle').value;
    if (!name) return toast('Nome obrigatório', 'error');
    try {
      const updated = await API.put(`/exercises/${id}`, { name, muscleGroup });
      const idx = state.exercises.findIndex(e => e.id === id);
      state.exercises[idx] = updated;
      toast('Exercício atualizado', 'success');
      closeModal();
      renderExercises();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

function confirmDeleteExercise(id) {
  openModal({
    title: 'Excluir exercício',
    body: '<p>Tem certeza? Treinos que usam este exercício manterão o registro histórico, mas o nome pode aparecer como "removido".</p>',
    footer: `
      <button class="btn btn-secondary" id="modalCancel">Cancelar</button>
      <button class="btn btn-danger" id="modalConfirm">Excluir</button>
    `
  });
  $('#modalCancel').onclick = closeModal;
  $('#modalConfirm').onclick = async () => {
    try {
      await API.delete(`/exercises/${id}`);
      state.exercises = state.exercises.filter(e => e.id !== id);
      toast('Exercício excluído', 'success');
      closeModal();
      renderExercises();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// ============================================================
// PAGE: NEW WORKOUT
// ============================================================
function renderNewWorkout() {
  const content = $('#content');
  const editing = state.editingWorkout;
  const isEdit = !!editing;

  // Temporary state for the form
  const formState = {
    date: isEdit ? editing.date : new Date().toISOString().slice(0, 10),
    bodyWeight: isEdit ? editing.bodyWeight : (state.profile?.weight ?? null),
    notes: isEdit ? (editing.notes || '') : '',
    exercises: isEdit
      ? editing.exercises.map(e => ({
          exerciseId: e.exerciseId,
          name: e.name,
          sets: (e.sets || []).map(s => ({ ...s }))
        }))
      : []
  };

  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">${isEdit ? 'Editar treino' : 'Criar novo treino'}</h2>
      </div>
      <div class="form-grid mb-2">
        <div class="form-group">
          <label class="form-label" for="wo-date">Data do treino</label>
          <input class="form-input" type="date" id="wo-date" value="${formState.date}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="wo-weight">Peso corporal (kg)</label>
          <input class="form-input" type="number" id="wo-weight" min="30" max="300" step="0.1"
            value="${formState.bodyWeight ?? ''}" placeholder="Opcional" />
        </div>
        <div class="form-group full">
          <label class="form-label" for="wo-notes">Observações do treino</label>
          <textarea class="form-textarea" id="wo-notes" rows="2" placeholder="Como se sentiu, etc.">${escapeHtml(formState.notes)}</textarea>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Exercícios do treino</h2>
      </div>
      <div class="exercise-picker mb-2">
        <div class="form-group">
          <label class="form-label">Selecionar exercício</label>
          <select class="form-select" id="picker-exercise">
            <option value="">Escolha um exercício...</option>
            ${state.exercises
              .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
              .map(ex => `<option value="${ex.id}">${escapeHtml(ex.name)} (${MUSCLE_GROUPS[ex.muscleGroup] || ''})</option>`)
              .join('')}
          </select>
        </div>
        <button class="btn btn-secondary" id="btn-add-exercise">Adicionar</button>
        <button class="btn btn-secondary" id="btn-quick-create">+ Novo exercício</button>
      </div>
      <div id="workoutExercises" class="workout-builder"></div>
    </div>

    <div class="form-actions" style="margin-top:1.5rem">
      <button class="btn btn-primary" id="btn-save-workout">${isEdit ? 'Salvar alterações' : 'Salvar treino'}</button>
      ${isEdit ? '<button class="btn btn-secondary" id="btn-cancel-edit">Cancelar</button>' : ''}
    </div>
  `;

  const renderExercisesInWorkout = () => {
    const container = $('#workoutExercises');
    if (!formState.exercises.length) {
      container.innerHTML = '<div class="empty-state"><p>Adicione exercícios ao treino.</p></div>';
      return;
    }

    container.innerHTML = formState.exercises.map((exEntry, idx) => {
      const ex = state.exercises.find(e => e.id === exEntry.exerciseId);
      const name = ex ? ex.name : (exEntry.name || 'Exercício');
      const setsHtml = (exEntry.sets || []).map((s, si) => `
        <div class="set-row" data-set="${si}">
          <span class="set-num">${si + 1}</span>
          <input type="number" class="form-input" placeholder="Reps" min="0" value="${s.reps ?? ''}" data-field="reps" />
          <input type="number" class="form-input" placeholder="Tempo (s)" min="0" value="${s.time ?? ''}" data-field="time" />
          <input type="number" class="form-input" placeholder="Carga (kg)" min="0" step="0.5" value="${s.weight ?? ''}" data-field="weight" />
          <button class="btn-icon" data-action="remove-set" title="Remover série">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
      `).join('');

      return `
        <div class="added-exercise" data-idx="${idx}">
          <div class="added-exercise-header">
            <strong>${escapeHtml(name)}</strong>
            <button class="btn btn-danger btn-sm" data-action="remove-exercise">Remover</button>
          </div>
          <div class="sets-editor">
            <div class="set-row" style="font-size:0.75rem;color:var(--text-muted);font-weight:500">
              <span></span><span>Reps</span><span>Tempo (s)</span><span>Carga (kg)</span><span></span>
            </div>
            ${setsHtml}
          </div>
          <button class="btn btn-secondary btn-sm add-set-btn" data-action="add-set">+ Série</button>
        </div>
      `;
    }).join('');

    // Event listeners for sets
    container.querySelectorAll('.added-exercise').forEach(block => {
      const idx = +block.dataset.idx;

      block.querySelector('[data-action="remove-exercise"]')?.addEventListener('click', () => {
        formState.exercises.splice(idx, 1);
        renderExercisesInWorkout();
      });

      block.querySelector('[data-action="add-set"]')?.addEventListener('click', () => {
        if (!formState.exercises[idx].sets) formState.exercises[idx].sets = [];
        formState.exercises[idx].sets.push({ reps: null, time: null, weight: null });
        renderExercisesInWorkout();
      });

      block.querySelectorAll('[data-action="remove-set"]').forEach(btn => {
        btn.addEventListener('click', () => {
          const setIdx = +btn.closest('.set-row').dataset.set;
          formState.exercises[idx].sets.splice(setIdx, 1);
          renderExercisesInWorkout();
        });
      });

      block.querySelectorAll('input[data-field]').forEach(input => {
        input.addEventListener('change', () => {
          const setIdx = +input.closest('.set-row').dataset.set;
          const field = input.dataset.field;
          const val = input.value === '' ? null : parseFloat(input.value);
          formState.exercises[idx].sets[setIdx][field] = val;
        });
      });
    });
  };

  renderExercisesInWorkout();

  $('#btn-add-exercise').addEventListener('click', () => {
    const id = $('#picker-exercise').value;
    if (!id) return toast('Selecione um exercício', 'error');
    if (formState.exercises.some(e => e.exerciseId === id)) {
      return toast('Exercício já adicionado', 'error');
    }
    const ex = state.exercises.find(e => e.id === id);
    formState.exercises.push({
      exerciseId: id,
      name: ex?.name,
      sets: [
        { reps: null, time: null, weight: null },
        { reps: null, time: null, weight: null },
        { reps: null, time: null, weight: null }
      ]
    });
    $('#picker-exercise').value = '';
    renderExercisesInWorkout();
  });

  $('#btn-quick-create').addEventListener('click', () => {
    openModal({
      title: 'Criar exercício rápido',
      body: `
        <div class="form-group mb-2">
          <label class="form-label">Nome *</label>
          <input class="form-input" id="quick-ex-name" placeholder="Nome do exercício" />
        </div>
        <div class="form-group">
          <label class="form-label">Grupo muscular</label>
          <select class="form-select" id="quick-ex-muscle">
            ${Object.entries(MUSCLE_GROUPS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
          </select>
        </div>
      `,
      footer: `
        <button class="btn btn-secondary" id="modalCancel">Cancelar</button>
        <button class="btn btn-primary" id="modalConfirm">Criar e adicionar</button>
      `
    });
    $('#modalCancel').onclick = closeModal;
    $('#modalConfirm').onclick = async () => {
      const name = $('#quick-ex-name').value.trim();
      const muscleGroup = $('#quick-ex-muscle').value;
      if (!name) return toast('Nome obrigatório', 'error');
      try {
        const newEx = await API.post('/exercises', { name, muscleGroup });
        state.exercises.push(newEx);
        formState.exercises.push({
          exerciseId: newEx.id,
          name: newEx.name,
          sets: [
            { reps: null, time: null, weight: null },
            { reps: null, time: null, weight: null },
            { reps: null, time: null, weight: null }
          ]
        });
        toast('Exercício criado e adicionado!', 'success');
        closeModal();
        // Refresh picker
        const picker = $('#picker-exercise');
        const opt = document.createElement('option');
        opt.value = newEx.id;
        opt.textContent = `${newEx.name} (${MUSCLE_GROUPS[newEx.muscleGroup]})`;
        picker.appendChild(opt);
        renderExercisesInWorkout();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  });

  $('#btn-save-workout').addEventListener('click', async () => {
    if (!formState.exercises.length) {
      return toast('Adicione pelo menos um exercício', 'error');
    }
    // Collect latest set values from DOM (in case change events missed)
    $$('.added-exercise').forEach(block => {
      const idx = +block.dataset.idx;
      block.querySelectorAll('.set-row[data-set]').forEach(row => {
        const si = +row.dataset.set;
        row.querySelectorAll('input[data-field]').forEach(input => {
          const val = input.value === '' ? null : parseFloat(input.value);
          formState.exercises[idx].sets[si][input.dataset.field] = val;
        });
      });
    });

    const payload = {
      date: $('#wo-date').value,
      bodyWeight: parseNum($('#wo-weight').value),
      notes: $('#wo-notes').value.trim(),
      exercises: formState.exercises.map(e => ({
        exerciseId: e.exerciseId,
        name: e.name,
        sets: e.sets
      }))
    };

    try {
      if (isEdit) {
        const updated = await API.put(`/workouts/${editing.id}`, payload);
        const idx = state.workouts.findIndex(w => w.id === editing.id);
        state.workouts[idx] = updated;
        state.workouts.sort((a, b) => new Date(b.date) - new Date(a.date));
        toast('Treino atualizado!', 'success');
      } else {
        const created = await API.post('/workouts', payload);
        state.workouts.unshift(created);
        toast('Treino salvo com sucesso!', 'success');
      }
      // Update profile weight if provided
      if (payload.bodyWeight != null && state.profile) {
        state.profile.weight = payload.bodyWeight;
      }
      state.editingWorkout = null;
      navigate('history');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  if (isEdit) {
    $('#btn-cancel-edit')?.addEventListener('click', () => {
      state.editingWorkout = null;
      navigate('history');
    });
  }
}

// ============================================================
// PAGE: STATS
// ============================================================
function renderStats() {
  // Destroy previous charts
  Object.values(state.charts).forEach(c => c.destroy());
  state.charts = {};

  const content = $('#content');
  content.innerHTML = `
    <div class="stats-filters">
      <select class="form-select" id="stats-period">
        <option value="7">Última semana</option>
        <option value="30" selected>Último mês</option>
        <option value="90">Últimos 3 meses</option>
        <option value="365">Último ano</option>
        <option value="all">Todo o período</option>
      </select>
      <select class="form-select" id="stats-exercise">
        <option value="">Todos os exercícios (carga)</option>
        ${state.exercises
          .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
          .map(ex => `<option value="${ex.id}">${escapeHtml(ex.name)}</option>`)
          .join('')}
      </select>
    </div>

    <div class="stats-summary" id="statsSummary"></div>
    <div class="chart-grid" id="chartGrid"></div>
  `;

  const update = () => {
    const period = $('#stats-period').value;
    const exerciseId = $('#stats-exercise').value;
    const filtered = filterWorkoutsByPeriod(state.workouts, period);
    renderStatsSummary(filtered);
    renderCharts(filtered, exerciseId);
  };

  $('#stats-period').addEventListener('change', update);
  $('#stats-exercise').addEventListener('change', update);
  update();
}

function filterWorkoutsByPeriod(workouts, period) {
  if (period === 'all') return [...workouts];
  const days = parseInt(period, 10);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return workouts.filter(w => new Date(w.date) >= cutoff);
}

function renderStatsSummary(workouts) {
  const totalWorkouts = workouts.length;
  let totalVolume = 0;
  let totalSets = 0;
  const muscleCount = {};

  workouts.forEach(w => {
    w.exercises.forEach(ex => {
      const muscle = state.exercises.find(e => e.id === ex.exerciseId)?.muscleGroup || 'outros';
      muscleCount[muscle] = (muscleCount[muscle] || 0) + 1;
      (ex.sets || []).forEach(s => {
        totalSets++;
        if (s.reps != null && s.weight != null) {
          totalVolume += s.reps * s.weight;
        }
      });
    });
  });

  const topMuscle = Object.entries(muscleCount).sort((a, b) => b[1] - a[1])[0];

  $('#statsSummary').innerHTML = `
    <div class="stat-box">
      <div class="value">${totalWorkouts}</div>
      <div class="label">Treinos</div>
    </div>
    <div class="stat-box">
      <div class="value">${totalSets}</div>
      <div class="label">Séries totais</div>
    </div>
    <div class="stat-box">
      <div class="value">${Math.round(totalVolume).toLocaleString('pt-BR')} kg</div>
      <div class="label">Volume total</div>
    </div>
    <div class="stat-box">
      <div class="value">${topMuscle ? (MUSCLE_GROUPS[topMuscle[0]] || topMuscle[0]) : '—'}</div>
      <div class="label">Grupo mais treinado</div>
    </div>
  `;
}

function renderCharts(workouts, exerciseId) {
  const grid = $('#chartGrid');
  grid.innerHTML = `
    <div class="chart-card">
      <h3>Evolução do peso corporal</h3>
      <div class="chart-container"><canvas id="chartWeight"></canvas></div>
    </div>
    <div class="chart-card">
      <h3>Progressão de carga ${exerciseId ? '' : '(máx. por treino)'}</h3>
      <div class="chart-container"><canvas id="chartLoad"></canvas></div>
    </div>
    <div class="chart-card">
      <h3>Volume total por treino</h3>
      <div class="chart-container"><canvas id="chartVolume"></canvas></div>
    </div>
    <div class="chart-card">
      <h3>Frequência por grupo muscular</h3>
      <div class="chart-container"><canvas id="chartMuscle"></canvas></div>
    </div>
  `;

  const sorted = [...workouts].sort((a, b) => new Date(a.date) - new Date(b.date));

  // Weight chart
  const weightData = sorted
    .filter(w => w.bodyWeight != null)
    .map(w => ({ x: w.date, y: w.bodyWeight }));

  state.charts.weight = new Chart($('#chartWeight'), {
    type: 'line',
    data: {
      labels: weightData.map(d => formatDate(d.x)),
      datasets: [{
        label: 'Peso (kg)',
        data: weightData.map(d => d.y),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99,102,241,0.1)',
        fill: true,
        tension: 0.3,
        pointRadius: 4
      }]
    },
    options: chartOptions('kg')
  });

  // Load progression
  let loadLabels = [];
  let loadValues = [];

  if (exerciseId) {
    sorted.forEach(w => {
      const entry = w.exercises.find(e => e.exerciseId === exerciseId);
      if (!entry) return;
      const maxLoad = Math.max(...(entry.sets || []).map(s => s.weight || 0), 0);
      if (maxLoad > 0) {
        loadLabels.push(formatDate(w.date));
        loadValues.push(maxLoad);
      }
    });
  } else {
    // Max load across any exercise per workout (just for overview)
    sorted.forEach(w => {
      let max = 0;
      w.exercises.forEach(ex => {
        (ex.sets || []).forEach(s => {
          if (s.weight > max) max = s.weight;
        });
      });
      if (max > 0) {
        loadLabels.push(formatDate(w.date));
        loadValues.push(max);
      }
    });
  }

  state.charts.load = new Chart($('#chartLoad'), {
    type: 'line',
    data: {
      labels: loadLabels,
      datasets: [{
        label: 'Carga máx. (kg)',
        data: loadValues,
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34,197,94,0.1)',
        fill: true,
        tension: 0.3,
        pointRadius: 4
      }]
    },
    options: chartOptions('kg')
  });

  // Volume per workout
  const volumeLabels = [];
  const volumeValues = [];
  sorted.forEach(w => {
    let vol = 0;
    w.exercises.forEach(ex => {
      (ex.sets || []).forEach(s => {
        if (s.reps != null && s.weight != null) vol += s.reps * s.weight;
      });
    });
    volumeLabels.push(formatDate(w.date));
    volumeValues.push(Math.round(vol));
  });

  state.charts.volume = new Chart($('#chartVolume'), {
    type: 'bar',
    data: {
      labels: volumeLabels,
      datasets: [{
        label: 'Volume (kg)',
        data: volumeValues,
        backgroundColor: 'rgba(99,102,241,0.7)',
        borderRadius: 6
      }]
    },
    options: chartOptions('kg')
  });

  // Muscle frequency
  const muscleCount = {};
  sorted.forEach(w => {
    w.exercises.forEach(ex => {
      const m = state.exercises.find(e => e.id === ex.exerciseId)?.muscleGroup || 'outros';
      muscleCount[m] = (muscleCount[m] || 0) + 1;
    });
  });

  const muscleLabels = Object.keys(muscleCount).map(k => MUSCLE_GROUPS[k] || k);
  const muscleValues = Object.values(muscleCount);
  const colors = [
    '#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4',
    '#ec4899', '#8b5cf6', '#14b8a6', '#f97316', '#64748b'
  ];

  state.charts.muscle = new Chart($('#chartMuscle'), {
    type: 'doughnut',
    data: {
      labels: muscleLabels,
      datasets: [{
        data: muscleValues,
        backgroundColor: colors.slice(0, muscleLabels.length),
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim() || '#9ca3af',
            boxWidth: 12,
            padding: 10,
            font: { size: 11 }
          }
        }
      }
    }
  });
}

function chartOptions(unit) {
  const textColor = getComputedStyle(document.documentElement).getPropertyValue('--text-muted').trim() || '#6b7280';
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.parsed.y} ${unit}`
        }
      }
    },
    scales: {
      x: {
        ticks: { color: textColor, maxRotation: 45, font: { size: 10 } },
        grid: { display: false }
      },
      y: {
        ticks: { color: textColor, font: { size: 10 } },
        grid: { color: 'rgba(128,128,128,0.1)' },
        beginAtZero: true
      }
    }
  };
}

// ---------- Helpers ----------
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseNum(val) {
  if (val === '' || val == null) return null;
  const n = parseFloat(val);
  return isNaN(n) ? null : n;
}

function renderPage(page) {
  switch (page) {
    case 'profile': renderProfile(); break;
    case 'history': renderHistory(); break;
    case 'exercises': renderExercises(); break;
    case 'new-workout': renderNewWorkout(); break;
    case 'stats': renderStats(); break;
    default: renderProfile();
  }
}

// ---------- Init ----------
async function init() {
  initTheme();

  // Event listeners
  $$('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.page));
  });

  $('#themeToggle').addEventListener('click', toggleTheme);
  $('#menuToggle').addEventListener('click', openSidebar);
  $('#sidebarClose').addEventListener('click', closeSidebar);
  $('#sidebarOverlay').addEventListener('click', closeSidebar);
  $('#modalClose').addEventListener('click', closeModal);
  $('#modalOverlay').addEventListener('click', (e) => {
    if (e.target === $('#modalOverlay')) closeModal();
  });

  await loadAllData();
  navigate('profile');
}

document.addEventListener('DOMContentLoaded', init);

// Expose navigate for empty-state buttons
window.navigate = navigate;
