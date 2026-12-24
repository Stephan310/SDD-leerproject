const form = document.querySelector('#task-form');
const description = document.querySelector('#description');
const error = document.querySelector('#input-error');
const storageError = document.querySelector('#storage-error');
const addButton = form.querySelector('button[type=submit]');
const taskOrder = document.querySelector('#task-order');
const taskOrderError = document.querySelector('#task-order-error');
const list = document.querySelector('#tasks');
const taskPosition = document.querySelector('#task-position');
const toggleTaskOrdering = document.querySelector('#toggle-task-ordering');
const openSearch = document.querySelector('#open-search');
const searchPanel = document.querySelector('#search-panel');
const searchField = document.querySelector('#task-search');
const clearSearch = document.querySelector('#clear-search');
const closeSearch = document.querySelector('#close-search');
const searchStatus = document.querySelector('#search-status');
const searchHint = document.querySelector('#search-hint');
const empty = document.querySelector('#empty');
const dailyView = document.querySelector('#daily-view');
const manageRubrics = document.querySelector('#manage-rubrics');
const addRubric = document.querySelector('#add-rubric');
const management = document.querySelector('#rubric-management');
const managedRubrics = document.querySelector('#managed-rubrics');
const rubricPosition = document.querySelector('#rubric-position');
const rubricForm = document.querySelector('#rubric-form');
const rubricNameField = document.querySelector('#rubric-name-field');
const rubricName = document.querySelector('#rubric-name');
const rubricConfirmation = document.querySelector('#rubric-confirmation');
const rubricFormError = document.querySelector('#rubric-form-error');
const saveRubric = document.querySelector('#save-rubric');
const cancelRubric = document.querySelector('#cancel-rubric');
const legacyStorageKey = 'takenlijst:v1';
const legacyOrderKey = 'takenlijst:volgorde';
const phaseOneStorageKey = 'takenlijst:v2';
const taskOrderKey = 'takenlijst:volgorde:v2';
const databaseName = 'takenlijst';
const stateStore = 'toestand';
const stateKey = 'takenlijst';
const defaultRubricId = 'niet-ingedeeld';
const rubricColors = new Map([
  ['gray', 'Grijs'], ['blue', 'Blauw'], ['green', 'Groen'], ['orange', 'Oranje'],
  ['red', 'Rood'], ['purple', 'Paars'], ['teal', 'Petrol'], ['pink', 'Roze'],
]);
const storageErrorMessage = 'Lokaal bewaren is mislukt. De takenlijst is ongewijzigd.';
const conflictMessage = 'De takenlijst is in een ander tabblad gewijzigd. Je wijziging is niet opgeslagen.';
let tasks = new Map();
let rubrics = [{ id: defaultRubricId, name: 'Niet ingedeeld', color: 'gray', collapsed: false }];
let database;
let storedRevision = null;
let importedState;
let importedValues;
let initialOrder = 'insertion';
let displayOrder = 'insertion';
let query = '';
let orderingTasks = false;
let loadFailed = false;
let saving = false;
let nextTaskId = 1;
let activeEdit = null;
let activeAdd = null;
let rubricEdit = null;
let draggedRubricId = null;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(stateStore);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readState() {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(stateStore);
    const request = transaction.objectStore(stateStore).get(stateKey);
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

function parseState(state) {
  if (state?.version !== 2 || !Number.isSafeInteger(state.revision) || state.revision < 0 ||
      !Array.isArray(state.rubrics) || !Array.isArray(state.tasks) ||
      !['insertion', 'open-first'].includes(state.initialOrder)) {
    throw new Error('Ongeldige opgeslagen toestand');
  }
  const knownRubrics = new Set();
  const knownNames = new Set();
  for (const rubric of state.rubrics) {
    if (!rubric || typeof rubric.id !== 'string' || !rubric.id || knownRubrics.has(rubric.id) ||
        typeof rubric.name !== 'string' || !rubric.name.trim() ||
        knownNames.has(rubric.name.trim().toLowerCase()) ||
        (rubric.id === defaultRubricId && rubric.name !== 'Niet ingedeeld') ||
        !rubricColors.has(rubric.color) ||
        typeof rubric.collapsed !== 'boolean') throw new Error('Ongeldige rubriek');
    knownRubrics.add(rubric.id);
    knownNames.add(rubric.name.trim().toLowerCase());
  }
  if (!knownRubrics.has(defaultRubricId)) throw new Error('Standaardrubriek ontbreekt');
  const parsedTasks = new Map();
  for (const task of state.tasks) {
    if (!task || !Number.isSafeInteger(task.id) || task.id < 1 ||
        parsedTasks.has(task.id) || typeof task.description !== 'string' ||
        !task.description.trim() || typeof task.completed !== 'boolean' ||
        !knownRubrics.has(task.rubricId)) throw new Error('Ongeldige taak');
    parsedTasks.set(task.id, task);
  }
  return { tasks: parsedTasks, rubrics: state.rubrics };
}

function importPreviousState() {
  const phaseOne = localStorage.getItem(phaseOneStorageKey);
  if (phaseOne !== null) {
    importedValues = [[phaseOneStorageKey, phaseOne]];
    return JSON.parse(phaseOne);
  }
  const legacy = localStorage.getItem(legacyStorageKey);
  const oldTasks = legacy === null ? [] : JSON.parse(legacy);
  if (!Array.isArray(oldTasks)) throw new Error('Ongeldige oude takenlijst');
  importedValues = [[phaseOneStorageKey, null], [legacyStorageKey, legacy]];
  return {
    version: 2,
    revision: 0,
    initialOrder: 'insertion',
    rubrics,
    tasks: oldTasks.map((task) => ({ ...task, rubricId: defaultRubricId })),
  };
}

async function loadTasks() {
  try {
    database = await openDatabase();
    const stored = await readState();
    if (stored === undefined) importedState = importPreviousState();
    const current = stored === undefined ? importedState : stored;
    ({ tasks, rubrics } = parseState(current));
    storedRevision = stored === undefined ? null : stored.revision;
    initialOrder = current.initialOrder;
  } catch {
    loadFailed = true;
    description.disabled = true;
    addButton.disabled = true;
    taskOrder.disabled = true;
    storageError.textContent = 'Laden is mislukt. Open de app opnieuw om het nog eens te proberen.';
    storageError.hidden = false;
  }
}

function writeState(change, editCheck) {
  const expectedRevision = editCheck?.revision ?? storedRevision;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(stateStore, 'readwrite');
    const store = transaction.objectStore(stateStore);
    let result;
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => reject(transaction.error ?? new Error('Opslagtransactie afgebroken'));
    const request = store.get(stateKey);
    request.onsuccess = () => {
      try {
        const stored = request.result;
        const current = stored === undefined ? importedState : stored;
        const parsed = parseState(current);
        if (stored === undefined && importedValues.some(([key, raw]) => localStorage.getItem(key) !== raw)) return;
        if ((stored === undefined ? null : stored.revision) !== expectedRevision) {
          if (editCheck && (editCheck.revision !== undefined || !sameTask(parsed.tasks.get(editCheck.task.id), editCheck.task))) {
            result = { conflict: current };
          }
          return;
        }

        const changed = change(parsed);
        if (changed === null) {
          result = { unchanged: true };
          return;
        }
        const next = {
          version: 2,
          revision: current.revision + 1,
          initialOrder: stored === undefined ? displayOrder : current.initialOrder,
          rubrics: changed.rubrics,
          tasks: [...changed.tasks.values()],
        };
        parseState(next);
        store.put(next, stateKey);
        result = { next };
      } catch {
        transaction.abort();
      }
    };
  });
}

function sameTask(task, expected) {
  return task?.id === expected.id && task.description === expected.description &&
    task.completed === expected.completed && task.rubricId === expected.rubricId;
}

function adoptState(state) {
  ({ tasks, rubrics } = parseState(state));
  storedRevision = state.revision;
  initialOrder = state.initialOrder;
}

async function saveState(change, failureMessage = storageError, editCheck, revisionMessage = conflictMessage) {
  if (loadFailed || saving) return false;
  saving = true;
  list.setAttribute('aria-busy', 'true');
  try {
    const result = await writeState(change, editCheck);
    if (result?.next) {
      adoptState(result.next);
      storageError.hidden = true;
      return true;
    }
    if (result?.unchanged) return false;
    if (result?.conflict) editCheck.onConflict(result.conflict);
    failureMessage.textContent = revisionMessage;
  } catch {
    failureMessage.textContent = storageErrorMessage;
  } finally {
    saving = false;
    list.removeAttribute('aria-busy');
  }
  failureMessage.hidden = false;
  return false;
}


function loadTaskOrder() {
  if (!loadFailed) {
    try {
      const saved = localStorage.getItem(taskOrderKey);
      const order = saved ?? (storedRevision === null && importedState.revision === 0 ? localStorage.getItem(legacyOrderKey) : initialOrder);
      if (order === 'open-first') displayOrder = 'open-first';
    } catch {
      // De taken blijven beschikbaar in Eigen volgorde.
    }
  }
  taskOrder.value = displayOrder;
}

function updateSearch(value) {
  if (saving || searchField.disabled) {
    searchField.value = query;
    return;
  }
  query = value;
  searchField.value = value;
  if (query.trim()) {
    orderingTasks = false;
    taskPosition.textContent = '';
  }
  renderTasks();
}

openSearch.addEventListener('click', () => {
  searchPanel.hidden = false;
  openSearch.setAttribute('aria-expanded', 'true');
  searchField.focus();
});
searchField.addEventListener('input', () => updateSearch(searchField.value));
clearSearch.addEventListener('click', () => {
  if (saving) return;
  updateSearch('');
  searchField.focus();
});
closeSearch.addEventListener('click', () => {
  if (saving) return;
  updateSearch('');
  searchPanel.hidden = true;
  openSearch.setAttribute('aria-expanded', 'false');
  openSearch.focus();
});
searchField.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !event.isComposing) {
    event.preventDefault();
    closeSearch.click();
  }
});

function tasksInDisplayOrder(members) {
  if (displayOrder !== 'open-first') return members;

  const open = [];
  const completed = [];
  for (const task of members) {
    (task.completed ? completed : open).push(task);
  }
  return open.concat(completed);
}

async function moveTaskWithinRubric(taskId, targetId, placement) {
  if (query.trim() || activeAdd || activeEdit || rubricEdit || taskId === targetId ||
      (placement !== 'before' && placement !== 'after')) return false;

  const order = displayOrder;
  const saved = await saveState((current) => {
    const task = current.tasks.get(taskId);
    const target = current.tasks.get(targetId);
    if (!taskCanPass(task, target, order)) return null;

    const inScope = (member) => taskCanPass(task, member, order);
    const ordered = [...current.tasks.values()];
    const group = ordered.filter(inScope);
    const original = group.indexOf(task);
    group.splice(original, 1);
    const destination = group.indexOf(target) + (placement === 'after' ? 1 : 0);
    if (destination === original) return null;
    group.splice(destination, 0, task);

    const reordered = group.values();
    current.tasks = new Map(ordered.map((member) => {
      const next = inScope(member) ? reordered.next().value : member;
      return [next.id, next];
    }));
    return current;
  }, storageError, undefined, `${conflictMessage} Herlaad de app en probeer opnieuw.`);
  if (saved) renderTasks();
  return saved;
}

function taskCanPass(task, other, order = displayOrder) {
  return Boolean(task && other && task.rubricId === other.rubricId &&
    (order !== 'open-first' || task.completed === other.completed));
}

async function orderTask(taskId, targetId, placement) {
  if (!orderingTasks) return;
  taskPosition.textContent = '';
  if (!await moveTaskWithinRubric(taskId, targetId, placement)) return;
  const task = tasks.get(taskId);
  const row = list.querySelector(`li[data-id="${taskId}"]`);
  const group = [...tasks.values()].filter((member) => taskCanPass(task, member));
  const name = rubrics.find((rubric) => rubric.id === task.rubricId).name;
  const status = displayOrder === 'open-first' ? (task.completed ? ', voltooide taken' : ', open taken') : '';
  const direction = placement === 'before' ? 'up' : 'down';
  const buttons = row.querySelectorAll('.task-step:not(:disabled)');
  ([...buttons].find((button) => button.dataset.direction === direction) ?? buttons[0])?.focus();
  taskPosition.textContent = `${task.description}, positie ${group.indexOf(task) + 1} van ${group.length} in ${name}${status}.`;
}

let taskDrag = null;

function showTaskDrop(drag) {
  drag.target?.classList.remove('task-drop-before', 'task-drop-after');
  const row = document.elementFromPoint(drag.x, drag.y)?.closest('#tasks li[data-id]');
  const other = tasks.get(Number(row?.dataset.id));
  drag.target = null;
  if (other?.id === drag.taskId || !taskCanPass(tasks.get(drag.taskId), other)) return;
  const bounds = row.getBoundingClientRect();
  drag.placement = drag.y < bounds.top + bounds.height / 2 ? 'before' : 'after';
  drag.target = row;
  row.classList.add(`task-drop-${drag.placement}`);
}

function scrollTaskDrag(drag) {
  const edge = 56;
  const height = document.documentElement.clientHeight;
  const amount = Math.max(0, edge - drag.y);
  const below = Math.max(0, drag.y - (height - edge));
  if (drag.y >= 0 && drag.y < height && (amount || below)) {
    window.scrollBy(0, Math.round((below - amount) / 3));
    showTaskDrop(drag);
  }
  drag.frame = requestAnimationFrame(() => scrollTaskDrag(drag));
}

function cancelTaskDrag() {
  if (!taskDrag) return;
  const { grip, pointerId, target, frame } = taskDrag;
  taskDrag = null;
  cancelAnimationFrame(frame);
  grip.classList.remove('task-dragging');
  target?.classList.remove('task-drop-before', 'task-drop-after');
  if (grip.hasPointerCapture(pointerId)) grip.releasePointerCapture(pointerId);
}

list.addEventListener('pointerdown', (event) => {
  const grip = event.target.closest('.task-grip');
  if (!grip || grip.getAttribute('aria-disabled') === 'true' || saving || taskDrag ||
      !event.isPrimary || event.button !== 0) return;
  taskDrag = {
    grip, taskId: Number(grip.closest('li').dataset.id), pointerId: event.pointerId,
    startX: event.clientX, startY: event.clientY, frame: 0,
  };
  grip.setPointerCapture(event.pointerId);
});

list.addEventListener('pointermove', (event) => {
  const drag = taskDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  drag.x = event.clientX;
  drag.y = event.clientY;
  if (!drag.frame) {
    if (Math.hypot(drag.x - drag.startX, drag.y - drag.startY) < 6) return;
    drag.grip.classList.add('task-dragging');
    drag.frame = requestAnimationFrame(() => scrollTaskDrag(drag));
  }
  showTaskDrop(drag);
});

list.addEventListener('pointerup', (event) => {
  const drag = taskDrag;
  if (!drag || drag.pointerId !== event.pointerId) return;
  if (drag.frame) {
    drag.x = event.clientX;
    drag.y = event.clientY;
    showTaskDrop(drag);
  }
  const targetId = Number(drag.target?.dataset.id);
  cancelTaskDrag();
  if (targetId) void orderTask(drag.taskId, targetId, drag.placement);
});

for (const type of ['pointercancel', 'lostpointercapture']) {
  list.addEventListener(type, (event) => {
    if (taskDrag?.pointerId === event.pointerId) cancelTaskDrag();
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && taskDrag) {
    event.preventDefault();
    cancelTaskDrag();
  }
});

toggleTaskOrdering.addEventListener('click', () => {
  if (saving || toggleTaskOrdering.disabled) return;
  orderingTasks = !orderingTasks;
  taskPosition.textContent = '';
  renderTasks();
  toggleTaskOrdering.focus();
});

function finishTaskEdit(taskId) {
  activeEdit = null;
  renderTasks();
  const pencil = list.querySelector(`li[data-id="${taskId}"] .task-edit`);
  if (!pencil && query.trim()) {
    if (tasks.has(taskId)) searchStatus.textContent += ' De taak valt buiten de zoekresultaten.';
    searchField.focus();
  } else {
    (pencil ?? list.querySelector('.task-add'))?.focus();
  }
}

function createTaskEditor(taskId) {
  const edit = activeEdit;
  const editor = document.createElement('form');
  const fieldLabel = document.createElement('label');
  const field = document.createElement('input');
  const rubricLabel = document.createElement('label');
  const rubricChoice = document.createElement('select');
  const feedback = document.createElement('p');
  const actions = document.createElement('div');
  const save = document.createElement('button');
  const cancel = document.createElement('button');

  editor.className = 'task-editor';
  field.id = 'edit-task-description';
  fieldLabel.htmlFor = field.id;
  fieldLabel.textContent = 'Taakomschrijving bewerken';
  field.value = edit.draft;
  rubricChoice.id = 'edit-task-rubric';
  rubricLabel.htmlFor = rubricChoice.id;
  rubricLabel.textContent = 'Rubriek';
  for (const rubric of rubrics) rubricChoice.add(new Option(rubric.name, rubric.id));
  rubricChoice.value = edit.rubricId;
  feedback.id = 'edit-task-error';
  feedback.setAttribute('role', 'alert');
  field.setAttribute('aria-describedby', feedback.id);
  feedback.hidden = !edit.feedback;
  feedback.textContent = edit.feedback ?? '';
  if (edit.invalid) field.setAttribute('aria-invalid', 'true');
  function updateDraft() {
    edit.draft = field.value;
    edit.rubricId = rubricChoice.value;
    edit.feedback = '';
    edit.invalid = false;
    feedback.hidden = true;
    field.removeAttribute('aria-invalid');
    updateSaveButton();
  }
  function updateSaveButton() {
    const task = tasks.get(taskId);
    save.disabled = Boolean(edit.conflict) || (edit.draft === task.description && edit.rubricId === task.rubricId);
  }
  field.addEventListener('input', updateDraft);
  rubricChoice.addEventListener('change', updateDraft);
  actions.className = 'task-editor-actions';
  save.type = 'submit';
  save.textContent = 'Opslaan';
  updateSaveButton();
  const own = document.createElement('button');
  own.type = 'submit';
  own.textContent = 'Eigen concept opslaan';
  editor.addEventListener('submit', async (event) => {
    event.preventDefault();
    const overwrite = event.submitter === own;
    if ((save.disabled && !overwrite) || activeEdit !== edit || saving) return;
    if (!edit.draft.trim()) {
      edit.invalid = true;
      edit.feedback = 'Vul een taakomschrijving in.';
      feedback.textContent = edit.feedback;
      feedback.hidden = false;
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      return;
    }

    const base = tasks.get(taskId);
    const draft = edit.draft;
    const rubricId = edit.rubricId;
    let refreshedConflict = false;
    if (!await saveState((current) => {
      const task = current.tasks.get(taskId);
      if (!task) throw new Error('De taak bestaat niet meer');
      const moving = rubricId !== base.rubricId && rubricId !== task.rubricId;
      if (moving) {
        if (!current.rubrics.some((rubric) => rubric.id === rubricId)) throw new Error('De doelrubriek bestaat niet meer');
        current.tasks.delete(taskId);
        if (!query.trim()) expandRubric(current, rubricId);
      }
      current.tasks.set(taskId, {
        ...task, description: draft === base.description ? task.description : draft,
        rubricId: moving ? rubricId : task.rubricId,
      });
      return current;
    }, feedback, {
      task: base,
      revision: overwrite ? edit.conflict.revision : undefined,
      onConflict: (latest) => {
        edit.conflict = latest;
        refreshedConflict = true;
      },
    })) {
      edit.feedback = feedback.textContent;
      if (refreshedConflict) {
        renderTasks();
        list.querySelector('.edit-conflict button:not(:disabled)')?.focus();
      } else {
        (overwrite ? own : field).focus();
      }
      return;
    }
    finishTaskEdit(taskId);
  });
  cancel.type = 'button';
  cancel.textContent = 'Annuleren';
  cancel.addEventListener('click', () => {
    if (!saving) finishTaskEdit(taskId);
  });
  actions.append(save, cancel);
  editor.append(fieldLabel, field, rubricLabel, rubricChoice, feedback, actions);
  if (edit.conflict) {
    const panel = document.createElement('div');
    const storedText = document.createElement('p');
    const ownText = document.createElement('p');
    const keep = document.createElement('button');
    const currentTask = edit.conflict.tasks.find((task) => task.id === taskId);
    panel.className = 'edit-conflict';
    field.disabled = true;
    rubricChoice.disabled = true;
    storedText.dataset.conflict = 'stored';
    storedText.textContent = currentTask ? `Opgeslagen tekst: ${currentTask.description}` : 'De taak is intussen verwijderd.';
    ownText.dataset.conflict = 'draft';
    ownText.textContent = `Eigen concept: ${edit.draft}`;
    keep.type = 'button';
    keep.textContent = 'Opgeslagen tekst behouden';
    keep.addEventListener('click', () => {
      if (saving) return;
      adoptState(edit.conflict);
      finishTaskEdit(taskId);
    });
    own.disabled = !currentTask;
    panel.append(storedText, ownText, keep, own);
    editor.append(panel);
  }
  return editor;
}

function expandRubric(current, rubricId) {
  current.rubrics = current.rubrics.map((rubric) =>
    rubric.id === rubricId ? { ...rubric, collapsed: false } : rubric);
}

function renderTasks() {
  cancelTaskDrag();
  const unavailable = loadFailed || activeEdit !== null || activeAdd !== null || rubricEdit !== null;
  toggleTaskOrdering.textContent = orderingTasks ? 'Klaar' : 'Volgorde wijzigen';
  const searching = Boolean(query.trim());
  for (const control of [openSearch, searchField, clearSearch, closeSearch]) {
    control.disabled = unavailable;
  }
  toggleTaskOrdering.disabled = unavailable || searching;
  toggleTaskOrdering.hidden = !management.hidden;
  list.classList.toggle('ordering-tasks', orderingTasks);
  manageRubrics.disabled = unavailable;
  addRubric.disabled = unavailable;
  description.disabled = loadFailed || rubricEdit !== null;
  addButton.disabled = description.disabled;
  if (form.parentElement !== dailyView) dailyView.append(form);
  form.hidden = activeAdd === null;
  list.replaceChildren();
  list.hidden = loadFailed;
  empty.hidden = loadFailed || searching || tasks.size !== 0;
  searchHint.hidden = !searching;
  if (loadFailed) return;

  const grouped = new Map(rubrics.map((rubric) => [rubric.id, []]));
  for (const task of tasks.values()) grouped.get(task.rubricId).push(task);

  const words = searching ? query.trim().toLowerCase().split(/\s+/) : [];
  let found = 0;
  for (const rubric of rubrics) {
    let members = grouped.get(rubric.id);
    if (searching) {
      const name = rubric.name.toLowerCase();
      const remaining = words.filter(word => !name.includes(word));
      members = members.filter(task => {
        const text = task.description.toLowerCase();
        return remaining.every(word => text.includes(word));
      });
      if (!members.length && activeAdd?.rubricId !== rubric.id) continue;
      found += members.length;
    }
    const section = document.createElement('section');
    const header = document.createElement('div');
    const heading = document.createElement('h2');
    const toggle = document.createElement('button');
    const plus = document.createElement('button');
    const name = document.createElement('span');
    const counts = document.createElement('span');
    const open = document.createElement('span');
    const completed = document.createElement('span');
    const rows = document.createElement('ul');
    const completedCount = members.filter((task) => task.completed).length;
    const openCount = members.length - completedCount;

    section.className = 'rubric';
    section.dataset.rubricId = rubric.id;
    header.className = 'rubric-header';
    heading.className = 'rubric-heading';
    heading.dataset.color = rubric.color;
    toggle.type = 'button';
    toggle.className = 'rubric-toggle';
    const adding = activeAdd?.rubricId === rubric.id;
    const editing = activeEdit && tasks.get(activeEdit.taskId)?.rubricId === rubric.id;
    const collapsed = rubric.collapsed && !adding && !searching;
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.disabled = searching || adding || Boolean(editing);
    rows.id = `rubric-tasks-${rubric.id}`;
    rows.className = 'rubric-tasks';
    rows.setAttribute('aria-label', rubric.name);
    rows.hidden = collapsed;
    toggle.setAttribute('aria-controls', rows.id);
    name.className = 'rubric-name';
    name.textContent = rubric.name;
    counts.className = 'rubric-counts';
    open.className = 'rubric-open';
    open.textContent = `○ ${openCount}`;
    open.setAttribute('aria-label', `${openCount} openstaande taken`);
    completed.className = 'rubric-completed';
    completed.textContent = `✓ ${completedCount}`;
    completed.setAttribute('aria-label', `${completedCount} voltooide taken`);
    toggle.setAttribute('aria-label', `${rubric.name}, ${openCount} openstaande taken, ${completedCount} voltooide taken`);
    toggle.addEventListener('click', async () => {
      if (saving || searching || adding || editing) return;
      if (!await saveState((current) => ({
        ...current,
        rubrics: current.rubrics.map((item) =>
          item.id === rubric.id ? { ...item, collapsed: !item.collapsed } : item),
      }))) return;
      renderTasks();
      list.querySelector(`[data-rubric-id="${CSS.escape(rubric.id)}"] .rubric-toggle`).focus();
    });
    counts.append(open, completed);
    toggle.append(name, counts);
    heading.append(toggle);
    plus.type = 'button';
    plus.className = 'task-add';
    plus.textContent = '+';
    plus.setAttribute('aria-label', `Taak toevoegen aan ${rubric.name}`);
    plus.disabled = unavailable;
    plus.addEventListener('click', () => {
      if (saving || activeAdd || activeEdit || rubricEdit) return;
      activeAdd = { rubricId: rubric.id };
      description.value = '';
      clearInputError();
      storageError.hidden = true;
      renderTasks();
      description.focus();
    });
    header.append(heading, plus);
    const displayed = tasksInDisplayOrder(members);
    for (const [index, task] of displayed.entries()) {
      rows.append(createTaskRow(task, displayed[index - 1], displayed[index + 1], unavailable));
    }
    section.append(header);
    if (adding) section.append(form);
    section.append(rows);
    list.append(section);
  }
  const message = found === 0 ? '0 taken gevonden. Probeer een andere zoekopdracht.'
    : found === 1 ? '1 taak gevonden.' : `${found} taken gevonden.`;
  searchStatus.textContent = searching ? message : '';
}

function createTaskRow(task, previous, next, orderingDisabled) {
  const row = document.createElement('li');
  const label = document.createElement('label');
  const checkTarget = document.createElement('span');
  const checkbox = document.createElement('input');
  const text = document.createElement('span');
  label.className = 'task-label';
  checkTarget.className = 'task-check';
  text.className = 'task-description';
  checkbox.type = 'checkbox';
  checkbox.checked = task.completed;
  checkbox.addEventListener('change', async () => {
    const current = tasks.get(task.id);
    const completed = checkbox.checked;
    if (!await saveState((state) => {
      state.tasks.set(task.id, { ...state.tasks.get(task.id), completed });
      return state;
    })) {
      checkbox.checked = current.completed;
      return;
    }
    const hadFocus = document.activeElement === checkbox;
    renderTasks();
    if (hadFocus) list.querySelector(`li[data-id="${task.id}"] .task-check input`).focus();
  });
  text.textContent = task.description;
  checkTarget.append(checkbox);
  label.append(checkTarget, text);
  const edit = document.createElement('button');
  const pencil = document.createElement('span');
  edit.type = 'button';
  edit.className = 'task-edit';
  edit.setAttribute('aria-label', 'Taak bewerken');
  edit.disabled = activeEdit !== null || activeAdd !== null || rubricEdit !== null;
  pencil.className = 'pencil-icon';
  pencil.setAttribute('aria-hidden', 'true');
  edit.append(pencil);
  edit.addEventListener('click', () => {
    if (activeEdit || activeAdd || rubricEdit || saving) return;
    activeEdit = { taskId: task.id, draft: task.description, rubricId: task.rubricId };
    renderTasks();
    document.querySelector('#edit-task-description').focus();
  });
  const remove = document.createElement('button');
  const icon = document.createElement('span');
  remove.type = 'button';
  remove.className = 'task-remove';
  remove.setAttribute('aria-label', 'Taak verwijderen');
  icon.className = 'trash-icon';
  icon.setAttribute('aria-hidden', 'true');
  remove.append(icon);
  remove.addEventListener('click', async () => {
    const nextRow = row.nextElementSibling ?? row.previousElementSibling;
    if (!await saveState((current) => {
      current.tasks.delete(task.id);
      return current;
    })) return;
    if (activeEdit?.taskId === task.id) activeEdit = null;
    renderTasks();
    if (nextRow) {
      list.querySelector(`li[data-id="${nextRow.dataset.id}"] .task-remove`).focus();
    } else {
      const plus = list.querySelector(`[data-rubric-id="${CSS.escape(task.rubricId)}"] .task-add:not(:disabled)`);
      (plus ?? (query.trim() ? searchField : null))?.focus();
    }
  });
  row.dataset.id = task.id;
  row.append(label, edit, remove);
  if (orderingTasks) row.append(createTaskOrderControls(task, previous, next, orderingDisabled));
  if (activeEdit?.taskId === task.id) row.append(createTaskEditor(task.id));
  return row;
}

function createTaskOrderControls(task, previous, next, orderingDisabled) {
  const ordering = document.createElement('div');
  const grip = document.createElement('span');
  ordering.className = 'task-order-controls';
  grip.className = 'task-grip';
  grip.textContent = '↕';
  grip.title = 'Taak verslepen';
  grip.setAttribute('aria-hidden', 'true');
  grip.setAttribute('aria-disabled', String(orderingDisabled ||
    (!taskCanPass(task, previous) && !taskCanPass(task, next))));
  ordering.append(grip);
  for (const [symbol, label, direction, placement, neighbor] of [
    ['↑', 'omhoog', 'up', 'before', previous], ['↓', 'omlaag', 'down', 'after', next],
  ]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'task-step';
    button.dataset.direction = direction;
    button.textContent = symbol;
    button.setAttribute('aria-label', `${task.description} ${label} verplaatsen`);
    button.disabled = orderingDisabled || !taskCanPass(task, neighbor);
    button.addEventListener('click', () => void orderTask(task.id, neighbor.id, placement));
    ordering.append(button);
  }
  return ordering;
}

function managementButton(label, rubric, action, handleClick, disabled = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.dataset.action = action;
  button.setAttribute('aria-label', `${label}: ${rubric.name}`);
  button.disabled = disabled || rubricEdit !== null;
  button.addEventListener('click', handleClick);
  return button;
}

function focusManagementControl(rubricId, action) {
  const row = managedRubrics.querySelector(`[data-rubric-id="${CSS.escape(rubricId)}"]`);
  const control = row?.querySelector(`[data-action="${action}"]:not(:disabled)`) ??
    row?.querySelector('select');
  (control ?? addRubric).focus();
}

async function moveRubric(rubricId, targetIndex, focusAction) {
  if (rubricEdit || saving) return;
  const from = rubrics.findIndex((rubric) => rubric.id === rubricId);
  if (from < 0 || targetIndex < 0 || targetIndex >= rubrics.length || from === targetIndex) return;
  if (!await saveState((current) => {
    const reordered = [...current.rubrics];
    const [rubric] = reordered.splice(from, 1);
    reordered.splice(targetIndex, 0, rubric);
    return { ...current, rubrics: reordered };
  })) return;
  renderTasks();
  renderManagement();
  rubricPosition.textContent = `${rubrics[targetIndex].name}, positie ${targetIndex + 1} van ${rubrics.length}.`;
  focusManagementControl(rubricId, focusAction);
}

function renderManagement() {
  managedRubrics.replaceChildren();
  if (management.hidden) return;
  for (const [index, rubric] of rubrics.entries()) {
    const row = document.createElement('li');
    row.dataset.rubricId = rubric.id;
    const name = document.createElement('strong');
    name.className = 'managed-rubric-name';
    name.textContent = rubric.name;
    const drag = document.createElement('span');
    drag.className = 'rubric-drag';
    drag.textContent = '↕ Verslepen';
    drag.draggable = rubricEdit === null;
    drag.setAttribute('aria-hidden', 'true');
    drag.addEventListener('dragstart', (event) => {
      if (rubricEdit || saving) {
        event.preventDefault();
        return;
      }
      draggedRubricId = rubric.id;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', rubric.id);
    });
    drag.addEventListener('dragend', () => { draggedRubricId = null; });
    row.addEventListener('dragover', (event) => {
      if (draggedRubricId === null) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    });
    row.addEventListener('drop', (event) => {
      if (draggedRubricId === null) return;
      event.preventDefault();
      const source = draggedRubricId;
      draggedRubricId = null;
      void moveRubric(source, index, 'color');
    });
    const controls = document.createElement('div');
    controls.className = 'rubric-actions';
    const label = document.createElement('label');
    label.className = 'rubric-color-control';
    label.textContent = 'Kleur';
    const color = document.createElement('select');
    color.dataset.action = 'color';
    color.setAttribute('aria-label', `Kleur: ${rubric.name}`);
    color.disabled = rubricEdit !== null;
    for (const [value, text] of rubricColors) color.add(new Option(text, value));
    color.value = rubric.color;
    color.addEventListener('change', async () => {
      const selected = color.value;
      if (!await saveState((current) => ({
        ...current,
        rubrics: current.rubrics.map((item) => item.id === rubric.id ? { ...item, color: selected } : item),
      }))) {
        color.value = rubrics.find(item => item.id === rubric.id).color;
        return;
      }
      color.value = selected;
      renderTasks();
    });
    label.append(color);
    controls.append(label,
      managementButton('Omhoog', rubric, 'up', () => moveRubric(rubric.id, index - 1, 'up'), index === 0),
      managementButton('Omlaag', rubric, 'down', () => moveRubric(rubric.id, index + 1, 'down'), index === rubrics.length - 1));
    if (rubric.id !== defaultRubricId) {
      controls.append(
        managementButton('Hernoemen', rubric, 'rename', () => openRubricForm('rename', rubric)),
        managementButton('Verwijderen', rubric, 'delete', () => openRubricForm('delete', rubric)),
      );
    }
    row.append(name, drag, controls);
    managedRubrics.append(row);
  }
}

function openRubricForm(action, rubric) {
  if (loadFailed || saving || activeEdit || activeAdd || rubricEdit) return;
  rubricEdit = { action, rubricId: rubric?.id };
  const removing = action === 'delete';
  rubricNameField.hidden = removing;
  rubricConfirmation.hidden = !removing;
  if (removing) {
    rubricConfirmation.textContent = `Rubriek ‘${rubric.name}’ verwijderen? De taken gaan naar Niet ingedeeld.`;
    saveRubric.setAttribute('aria-describedby', rubricConfirmation.id);
  } else {
    saveRubric.removeAttribute('aria-describedby');
  }
  rubricName.value = action === 'rename' ? rubric.name : '';
  rubricFormError.hidden = true;
  rubricName.removeAttribute('aria-invalid');
  saveRubric.textContent = removing ? 'Rubriek verwijderen' : action === 'rename' ? 'Naam opslaan' : 'Rubriek aanmaken';
  rubricForm.setAttribute('aria-label', saveRubric.textContent);
  rubricForm.hidden = false;
  renderTasks();
  renderManagement();
  (removing ? cancelRubric : rubricName).focus();
}

function closeRubricForm() {
  const { action, rubricId } = rubricEdit;
  rubricEdit = null;
  rubricForm.hidden = true;
  renderTasks();
  renderManagement();
  if (rubricId) focusManagementControl(rubricId, action);
  else addRubric.focus();
}

function showRubricNameError(message) {
  rubricFormError.textContent = message;
  rubricFormError.hidden = false;
  rubricName.setAttribute('aria-invalid', 'true');
  rubricName.focus();
}

manageRubrics.addEventListener('click', () => {
  if (loadFailed || activeEdit || activeAdd || rubricEdit || saving) return;
  const opening = management.hidden;
  management.hidden = !opening;
  dailyView.hidden = opening;
  if (opening) orderingTasks = false;
  manageRubrics.textContent = opening ? 'Terug naar taken' : 'Rubrieken beheren';
  renderTasks();
  renderManagement();
});
addRubric.addEventListener('click', () => openRubricForm('add'));
cancelRubric.addEventListener('click', () => { if (!saving) closeRubricForm(); });
rubricName.addEventListener('input', () => {
  rubricFormError.hidden = true;
  rubricName.removeAttribute('aria-invalid');
});
rubricForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!rubricEdit || saving) return;
  const { action, rubricId } = rubricEdit;
  const name = rubricName.value.trim();
  if (action !== 'delete') {
    if (!name) return showRubricNameError('Vul een rubrieknaam in.');
    if (rubrics.some((rubric) => rubric.id !== rubricId && rubric.name.trim().toLowerCase() === name.toLowerCase())) {
      return showRubricNameError('Deze rubrieknaam bestaat al.');
    }
  }
  if (!await saveState((current) => {
    if (action === 'add') {
      const id = `rubriek-${crypto.getRandomValues(new Uint32Array(2)).join('-')}`;
      current.rubrics.push({ id, name, color: 'gray', collapsed: false });
    } else if (action === 'rename') {
      current.rubrics = current.rubrics.map((rubric) => rubric.id === rubricId ? { ...rubric, name } : rubric);
    } else {
      const moved = [...current.tasks.values()].filter((task) => task.rubricId === rubricId);
      for (const task of moved) current.tasks.delete(task.id);
      for (const task of moved) current.tasks.set(task.id, { ...task, rubricId: defaultRubricId });
      current.rubrics = current.rubrics.filter((rubric) => rubric.id !== rubricId);
    }
    return current;
  }, rubricFormError)) return;
  closeRubricForm();
});

function clearInputError() {
  error.hidden = true;
  description.removeAttribute('aria-invalid');
  description.removeAttribute('aria-describedby');
}

description.addEventListener('input', clearInputError);
function finishTaskAdd() {
  const { rubricId } = activeAdd;
  activeAdd = null;
  clearInputError();
  storageError.hidden = true;
  renderTasks();
  list.querySelector(`[data-rubric-id="${CSS.escape(rubricId)}"] .task-add`)?.focus();
}

document.querySelector('#cancel-add-task').addEventListener('click', () => {
  if (activeAdd && !saving) finishTaskAdd();
});
taskOrder.addEventListener('change', () => {
  if (loadFailed || saving) {
    taskOrder.value = displayOrder;
    return;
  }
  const nextOrder = taskOrder.value;
  try {
    localStorage.setItem(taskOrderKey, nextOrder);
  } catch {
    taskOrder.value = displayOrder;
    taskOrderError.textContent = 'De voorkeur voor taakvolgorde is niet opgeslagen.';
    taskOrderError.hidden = false;
    return;
  }
  displayOrder = nextOrder;
  taskOrderError.hidden = true;
  renderTasks();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (loadFailed || saving || !activeAdd) return;
  const value = description.value;
  if (!value.trim()) {
    error.textContent = 'Vul een taakomschrijving in.';
    error.hidden = false;
    description.setAttribute('aria-invalid', 'true');
    description.setAttribute('aria-describedby', 'input-error');
    description.focus();
    return;
  }

  clearInputError();
  const { rubricId } = activeAdd;
  let id = nextTaskId;
  if (!await saveState((current) => {
    while (current.tasks.has(id)) id++;
    current.tasks.set(id, { id, description: value, completed: false, rubricId });
    if (!query.trim()) expandRubric(current, rubricId);
    return current;
  })) return;
  nextTaskId = id + 1;
  description.value = '';
  finishTaskAdd();
  if (query.trim() && !list.querySelector(`li[data-id="${id}"]`)) {
    searchStatus.textContent += ' Taak opgeslagen, maar deze valt buiten de zoekresultaten.';
  }
});

saving = true;
list.setAttribute('aria-busy', 'true');
loadTasks().then(() => {
  searchField.value = '';
  loadTaskOrder();
  renderTasks();
  saving = false;
  list.removeAttribute('aria-busy');
});
