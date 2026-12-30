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
let recordVersion = 2;
let orderSources;
let orderSource;
let storedRevision = null;
let importedState;
let importedValues;
let initialOrder = 'insertion';
let displayOrder = 'insertion';
let query = '';
let category = '';
const showAll = document.querySelector('#show-all');
const summary = document.querySelector('#deadline-summary');
const filtered = () => Boolean(category || query.trim());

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
  if (![2, 3, 4].includes(state?.version) ||
      (Object.hasOwn(state, 'orderSource') && (state.version !== 4 || !['legacy', 'initial'].includes(state.orderSource))) ||
      !Number.isSafeInteger(state.revision) || state.revision < 0 ||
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
        (Object.hasOwn(task, 'deadline') && (state.version !== 4 || !validDeadline(task.deadline))) ||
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
    recordVersion = current.version;
    orderSource = current.orderSource ?? (recordVersion === 2 ?
      (stored === undefined && current.revision === 0 ? 'legacy' : 'initial') : undefined);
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

function writeState(change, editCheck, restore) {
  const expectedRevision = editCheck?.revision ?? storedRevision;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(stateStore, 'readwrite');
    const store = transaction.objectStore(stateStore);
    let result;
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => reject(transaction.error ?? new Error('Opslagtransactie afgebroken'));
    let request;
    try {
      request = store.get(stateKey);
    } catch (error) {
      if (offer) blockUnreadable();
      throw error;
    }
    request.onerror = () => { if (offer) blockUnreadable(); };
    request.onsuccess = () => {
      try {
        const stored = request.result;
        const current = stored === undefined ? importedState : stored;
        let parsed;
        try {
          if (stored === undefined && expectedRevision !== null) throw new Error('Lijst verdwenen');
          parsed = parseState(current);
        } catch (error) {
          if (offer) blockUnreadable();
          throw error;
        }
        if (stored === undefined && importedValues.some(([key, raw]) => localStorage.getItem(key) !== raw)) return;
        if ((stored === undefined ? null : stored.revision) !== expectedRevision) {
          if (editCheck && (editCheck.revision !== undefined || !sameTask(parsed.tasks.get(editCheck.task.id), editCheck.task))) {
            result = { conflict: current };
          }
          return;
        }

        const preference = resolveOrder(current, Boolean(restore));
        if (!preference) return;
        const changed = restore ?? change(parsed);
        if (changed === null) {
          result = { unchanged: true };
          return;
        }
        const next = {
          version: 4,
          revision: current.revision + 1,
          initialOrder: changed.order ?? preference.value ?? current.initialOrder,
          ...(!changed.order && preference.pending ? { orderSource: preference.pending } : {}),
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
    task.deadline === expected.deadline && task.completed === expected.completed && task.rubricId === expected.rubricId;
}

function adoptState(state) {
  ({ tasks, rubrics } = parseState(state));
  storedRevision = state.revision;
  recordVersion = state.version;
  initialOrder = state.initialOrder;
  orderSource = state.version === 2 ? 'initial' : state.orderSource;
  orderSources = undefined;
  loadTaskOrder();
}

function blockUnreadable() {
  clearOffer('Herstel geweigerd. Lijst niet leesbaar. Herlaad de app.');
  loadFailed = true;
  taskOrder.disabled = true;
  renderTasks();
}

async function saveState(change, failureMessage = storageError, editCheck, revisionMessage = conflictMessage) {
  if (loadFailed || saving) return false;
  saving = true;
  list.setAttribute('aria-busy', 'true');
  updateOffer();
  try {
    const result = await writeState(change, editCheck);
    if (result?.next) {
      try {
        adoptState(result.next);
      } catch {
        // De bevestigde transactie mag bij een weergavefout niet opnieuw worden uitgevoerd.
        loadFailed = true;
        clearOffer();
        location.reload();
        return false;
      }
      if (offer && !rubrics.some(r => r.id === offer.task.rubricId)) {
        clearOffer('Herstel vervallen. De oorspronkelijke rubriek is verwijderd.');
      }
      storageError.hidden = true;
      return true;
    }
    if (result?.unchanged) return false;
    clearOffer('Herstel vervallen door een opslagconflict. Herlaad de lijst.');
    if (result?.conflict) editCheck.onConflict(result.conflict);
    failureMessage.textContent = revisionMessage;
  } catch {
    failureMessage.textContent = storageErrorMessage;
  } finally {
    saving = false;
    updateOffer();
    list.removeAttribute('aria-busy');
  }
  failureMessage.hidden = false;
  return false;
}


// Alleen oude voorkeuren staan buiten de transactie. Bewaar bij leesweigering
// de oorspronkelijke terugvalroute, ook als de lijst intussen revisies opschuift.
function resolveOrder(state, requireReadable = false) {
  const route = state.version === 2 ? orderSource : state.orderSource;
  if (!route) return { value: state.initialOrder };
  let saved, fallback;
  try {
    saved = localStorage.getItem(taskOrderKey);
    fallback = saved === null && route === 'legacy' ? localStorage.getItem(legacyOrderKey) : state.initialOrder;
  } catch {
    return requireReadable ? null : { pending: route };
  }
  if (orderSources && (orderSources.saved !== saved || orderSources.fallback !== fallback)) return null;
  orderSources = { saved, fallback };
  return { value: (saved ?? fallback) === 'open-first' ? 'open-first' : 'insertion' };
}

function loadTaskOrder() {
  if (loadFailed) return;
  const preference = resolveOrder({ version: recordVersion, initialOrder, orderSource });
  displayOrder = preference?.value ?? 'insertion';
  taskOrder.value = displayOrder;
}

function updateSearch(value) {
  if (saving || searchField.disabled) {
    searchField.value = query;
    return;
  }
  query = value;
  searchField.value = value;
  if (filtered()) {
    orderingTasks = false;
    taskPosition.textContent = '';
  }
  renderTasks();
}

showAll.addEventListener('click', () => {
  if (saving || showAll.disabled) return;
  category = '';
  closeSearch.click();
});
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
  if (filtered() || activeAdd || activeEdit || rubricEdit || taskId === targetId ||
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

// Een open formulier blokkeert de filters en kan buiten de treffers staan.
function filterFocus() {
  if (activeEdit) {
    return dailyView.querySelector('.edit-conflict button:enabled') ??
      dailyView.querySelector('.task-editor [aria-invalid="true"]:enabled') ??
      dailyView.querySelector('#edit-task-description');
  }
  if (activeAdd) return form.querySelector('[aria-invalid="true"]:enabled') ?? description;
  if (rubricEdit) return rubricNameField.hidden ? cancelRubric : rubricName;
  return summary.querySelector('[aria-pressed="true"]') ?? searchField;
}

function finishTaskEdit(taskId) {
  activeEdit = null;
  renderTasks();
  const pencil = list.querySelector(`li[data-id="${taskId}"] .task-edit`);
  if (!pencil && filtered()) {
    if (tasks.has(taskId)) searchStatus.textContent += category
      ? ' De taak valt buiten de selectie.' : ' De taak valt buiten de zoekresultaten.';
    filterFocus().focus();
  } else {
    (pencil ?? list.querySelector('.task-add'))?.focus();
  }
}

function validDeadline(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(T([01]\d|2[0-3]):[0-5]\d)?$/.test(value)) return false;
  const day = value.slice(0, 10);
  const date = new Date(day + 'T00:00Z');
  return !day.startsWith('0000') && Number.isFinite(+date) && date.toISOString().startsWith(day);
}

function localDay(date) {
  return [String(date.getFullYear()).padStart(4, '0'), ...[date.getMonth() + 1, date.getDate()]
    .map(n => String(n).padStart(2, '0'))].join('-');
}

// Date kiest bij een dubbele tijd de eerste passage. Bij een gat schuift
// Date door met de lengte van het gat. Zoek dan de sprong zelf terug.
function expiry(value) {
  const local = new Date(value.length === 10 ? value + 'T00:00' : value);
  if (value.length === 10) {
    local.setHours(24, 0, 0, 0);
    return +local;
  }
  if (local.getHours() === Number(value.slice(11, 13)) && local.getMinutes() === Number(value.slice(14))) {
    return +local + 1;
  }
  const offset = local.getTimezoneOffset();
  let high = +local;
  let low = high - 86400000;
  while (high - low > 1) {
    const middle = Math.floor((high + low) / 2);
    if (new Date(middle).getTimezoneOffset() === offset) high = middle;
    else low = middle;
  }
  return high;
}

function deadlineText(value) {
  return value ? value.slice(0, 10).split('-').reverse().join('-') + (value.length > 10 ? ' ' + value.slice(11) : '') : 'geen deadline';
}

function deadlineLabel(status, count) {
  const label = document.createElement(count === undefined ? 'span' : 'button');
  if (count !== undefined) {
    label.type = 'button';
    label.addEventListener('click', () => {
      if (saving || label.disabled) return;
      category = category === status ? '' : status;
      updateSearch(query);
      label.focus();
    });
  }
  label.className = 'deadline-label';
  label.dataset.status = status;
  label.textContent = count === undefined ? status : status + ' ' + count;
  return label;
}

let deadlineTimer;
function classifyDeadlines(now) {
  clearTimeout(deadlineTimer);
  if (loadFailed || !tasks) return;
  const today = localDay(now);
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const tomorrow = localDay(midnight);
  let next = Math.min(+midnight, +now + 60000);
  const counts = { Verlopen: 0, Vandaag: 0, Morgen: 0 };
  const labels = new Map();
  for (const task of tasks.values()) {
    if (!task.deadline || task.completed) continue;
    const end = expiry(task.deadline);
    const day = task.deadline.slice(0, 10);
    const label = end <= now ? 'Verlopen' : day === today ? 'Vandaag' : day === tomorrow ? 'Morgen' : 'Later';
    if (end > now) next = Math.min(next, end);
    if (Object.hasOwn(counts, label)) counts[label]++;
    labels.set(task.id, label);
  }
  if (!summary.children.length) {
    const title = document.createElement('strong');
    title.textContent = 'Deadlines t/m morgen';
    const group = document.createElement('span');
    group.className = 'deadline-counts';
    for (const status of Object.keys(counts)) group.append(' ', deadlineLabel(status, 0));
    summary.append(title, group);
  }
  for (const button of summary.querySelectorAll('button')) {
    const status = button.dataset.status;
    const value = status + ' ' + counts[status];
    if (button.textContent !== value) button.textContent = value;
    button.setAttribute('aria-pressed', String(category === status));
  }
  deadlineTimer = setTimeout(() => refreshDeadlines(), Math.max(1, next - Date.now()));
  return labels;
}

let lastLabels = new Map();
function refreshDeadlines(now = new Date()) {
  if (loadFailed || !tasks) return;
  const labels = classifyDeadlines(now);
  if (category && [...tasks.keys()].some(id => (lastLabels.get(id) === category) !== (labels.get(id) === category))) {
    const focused = document.activeElement;
    const row = focused.closest('#tasks li');
    const selector = row && (focused.matches('input') ? '.task-check input' : focused.matches('.task-edit') ? '.task-edit' : '.task-remove');
    const rubric = focused.closest('.rubric');
    renderTasks({ clockLabels: labels });
    if (!focused.isConnected && rubric) {
      const replacement = row ? list.querySelector(`li[data-id="${row.dataset.id}"] ${selector}`)
        : list.querySelector(`[data-rubric-id="${CSS.escape(rubric.dataset.rubricId)}"] .task-add`);
      (replacement ?? filterFocus()).focus();
    }
  } else {
    updateBadges(labels);
  }
}

function updateBadges(labels) {
  lastLabels = labels;
  for (const element of list.querySelectorAll('.deadline')) {
    const id = Number(element.closest('li').dataset.id);
    const label = labels.get(id) ?? '';
    if (element.dataset.status !== label) {
      element.dataset.status = label;
      const date = document.createElement('time');
      date.dateTime = tasks.get(id).deadline;
      date.textContent = deadlineText(date.dateTime);
      element.replaceChildren();
      if (label) element.append(label === 'Later' ? label : deadlineLabel(label), ' ');
      element.append(date);
    }
  }
}
for (const event of ['focus', 'pageshow', 'visibilitychange']) {
  window.addEventListener(event, () => refreshDeadlines());
}

function deadlineFields(prefix, draft, changed) {
  const group = document.createElement('fieldset');
  group.className = 'deadline-fields';
  group.innerHTML = '<legend>Deadline (optioneel)</legend><label>Datum<input type="date" min="0001-01-01" max="9999-12-31"></label>' +
    '<label>Tijd<input type="time"></label><button type="button">Deadline wissen</button><p role="alert" hidden></p>';
  const [day, time] = group.querySelectorAll('input');
  const message = group.querySelector('p');
  message.id = prefix + '-deadline-error';
  for (const input of [day, time]) {
    input.id = prefix + '-' + input.type;
    input.setAttribute('aria-describedby', message.id);
  }
  day.value = draft.day ?? '';
  time.value = draft.time ?? '';
  function update() {
    draft.day = day.value;
    draft.time = time.value;
    message.hidden = true;
    day.removeAttribute('aria-invalid');
    time.removeAttribute('aria-invalid');
    changed();
  }
  group.addEventListener('input', update);
  group.querySelector('button').onclick = () => {
    day.value = time.value = '';
    update();
    day.focus();
  };
  function invalidField() {
    return !day.validity.valid || (!day.value && (time.value || time.validity.badInput)) ? day :
      !time.validity.valid ? time : null;
  }
  function valid() {
    const invalid = invalidField();
    if (!invalid) return true;
    message.textContent = invalid === day ? 'Kies een geldige, volledige datum voor de deadline.' : 'Vul een geldige tijd in uren en minuten in.';
    message.hidden = false;
    invalid.setAttribute('aria-invalid', 'true');
    invalid.focus();
    return false;
  }
  const value = () => day.value ? day.value + (time.value ? 'T' + time.value.slice(0, 5) : '') : undefined;
  return { group, invalidField, valid, value, update };
}

const addDeadline = deadlineFields('add', {}, () => {});
form.insertBefore(addDeadline.group, error);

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

  editor.noValidate = true;
  const due = deadlineFields('edit', edit, updateDraft);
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
    const unchanged = edit.draft === task.description && edit.rubricId === task.rubricId &&
      due.value() === task.deadline && !due.invalidField();
    save.disabled = Boolean(edit.conflict) || unchanged;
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

    if (!due.valid()) return;
    const deadline = due.value();
    const base = tasks.get(taskId);
    const draft = edit.draft;
    const rubricId = edit.rubricId;
    let refreshedConflict = false;
    if (!await saveState((current) => {
      const task = current.tasks.get(taskId);
      if (!task) throw new Error('De taak bestaat niet meer');
      const moving = (overwrite || rubricId !== base.rubricId) && rubricId !== task.rubricId;
      if (moving) {
        if (!current.rubrics.some((rubric) => rubric.id === rubricId)) throw new Error('De doelrubriek bestaat niet meer');
        current.tasks.delete(taskId);
        if (!filtered()) expandRubric(current, rubricId);
      }
      current.tasks.set(taskId, {
        ...task, description: !overwrite && draft === base.description ? task.description : draft,
        rubricId: moving ? rubricId : task.rubricId,
      });
      if (deadline) current.tasks.get(taskId).deadline = deadline;
      else delete current.tasks.get(taskId).deadline;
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
        renderTasks({ rebuildEditor: true });
        filterFocus().focus();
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
  editor.append(fieldLabel, field, rubricLabel, rubricChoice, due.group, feedback, actions);
  if (edit.conflict) {
    const panel = document.createElement('div');
    const storedText = document.createElement('p');
    const ownText = document.createElement('p');
    const keep = document.createElement('button');
    const currentTask = edit.conflict.tasks.find((task) => task.id === taskId);
    panel.className = 'edit-conflict';
    due.group.disabled = true;
    field.disabled = true;
    rubricChoice.disabled = true;
    storedText.dataset.conflict = 'stored';
    storedText.textContent = currentTask ? `Opgeslagen tekst: ${currentTask.description} · ${edit.conflict.rubrics.find(r => r.id === currentTask.rubricId).name} · ${deadlineText(currentTask.deadline)}` : 'De taak is intussen verwijderd.';
    ownText.dataset.conflict = 'draft';
    ownText.textContent = `Eigen concept: ${edit.draft} · ${rubricChoice.selectedOptions[0].textContent} · ${deadlineText(due.value())}`;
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

// Houd bij klokwisselingen het echte invoerelement verbonden, ook buiten de treffers.
function moveConnected(parent, element, before = null) {
  if (parent.moveBefore && element.isConnected) parent.moveBefore(element, before);
  else parent.insertBefore(element, before);
}

function renderTasks({ clockLabels, rebuildEditor = false } = {}) {
  updateOffer();
  cancelTaskDrag();
  const unavailable = loadFailed || activeEdit !== null || activeAdd !== null || rubricEdit !== null;
  toggleTaskOrdering.textContent = orderingTasks ? 'Klaar' : 'Volgorde wijzigen';
  const searching = filtered();
  const labels = clockLabels ?? classifyDeadlines(new Date());
  document.querySelector('#selection').hidden = !searching;
  document.querySelector('#active-filter').textContent = category ? 'Actief: ' + category : '';
  for (const control of [showAll, ...summary.querySelectorAll('button')]) control.disabled = unavailable;
  for (const control of [openSearch, searchField, clearSearch, closeSearch]) {
    control.disabled = unavailable;
  }
  toggleTaskOrdering.disabled = unavailable || searching;
  toggleTaskOrdering.hidden = !management.hidden;
  list.classList.toggle('ordering-tasks', orderingTasks);
  manageRubrics.disabled = unavailable;
  backupButton.disabled = unavailable;
  addRubric.disabled = unavailable;
  description.disabled = loadFailed || rubricEdit !== null;
  addButton.disabled = description.disabled;
  if (list.contains(undoNotice)) moveConnected(dailyView, undoNotice, list);
  // Behoud invoer, cursor en veldvalidatie. Alleen een nieuw conflict vraagt nieuwe bediening.
  const editor = activeEdit && !rebuildEditor ? dailyView.querySelector('.task-editor') : null;
  if (editor) moveConnected(dailyView, editor, list);
  else dailyView.querySelector(':scope > .task-editor')?.remove();
  if (form.parentElement !== dailyView) moveConnected(dailyView, form, list);
  form.hidden = activeAdd === null;
  list.replaceChildren();
  list.hidden = loadFailed;
  empty.hidden = loadFailed || searching || tasks.size !== 0;
  searchHint.hidden = !searching;
  if (loadFailed) return;

  const grouped = new Map(rubrics.map((rubric) => [rubric.id, []]));
  for (const task of tasks.values()) grouped.get(task.rubricId).push(task);

  const words = query.trim().toLowerCase().match(/\S+/g) ?? [];
  let found = 0;
  for (const rubric of rubrics) {
    let members = grouped.get(rubric.id);
    if (searching) {
      const name = rubric.name.toLowerCase();
      const remaining = words.filter(word => !name.includes(word));
      members = members.filter(task => {
        if (category && labels.get(task.id) !== category) return false;
        const text = task.description.toLowerCase();
        return remaining.every(word => text.includes(word));
      });
      if (!members.length) continue;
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
      form.reset();
      addDeadline.update();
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
    section.append(header, rows);
    list.append(section);
    if (adding) moveConnected(section, form, rows);
  }
  if (activeEdit) {
    const row = list.querySelector(`li[data-id="${activeEdit.taskId}"]`);
    moveConnected(row ?? dailyView, editor || createTaskEditor(activeEdit.taskId), row ? null : list);
  }
  const noHits = category ? '0 taken gevonden. Kies een ander filter.' : '0 taken gevonden. Probeer een andere zoekopdracht.';
  const message = found === 0 ? noHits
    : found === 1 ? '1 taak gevonden.' : `${found} taken gevonden.`;
  updateBadges(labels);
  searchStatus.textContent = searching ? message : '';
}

// Alleen de verwijderde taak en haar directe buren blijven tijdelijk beschikbaar.
const undoNotice = document.querySelector('#undo-notice');
const undoPanel = document.querySelector('#undo-panel');
const undoStatus = document.querySelector('#undo-status');
const undoTime = document.querySelector('#undo-time');
const undoDuration = document.querySelector('#undo-duration');
let offer = null;

function clearOffer(message = '') {
  if (!offer) return;
  const { button, timer, target } = offer;
  offer = null;
  clearTimeout(timer);
  if (document.activeElement === button) {
    (target?.isConnected ? target : openSearch).focus();
  }
  button.remove();
  undoPanel.hidden = true;
  undoTime.textContent = '';
  undoStatus.textContent = message;
}

function updateOffer() {
  if (!offer || offer.pending) return;
  const current = offer;
  clearTimeout(current.timer);
  const now = performance.now();
  const wall = Date.now();
  // Achtergrondtijd blijft meetellen, ook als de monotone klok tijdens slaap stilstaat.
  if (!current.paused) {
    const elapsed = current.hidden ? Math.max(now - current.start, wall - current.wall) : now - current.start;
    current.remaining -= elapsed;
    if (current.remaining <= 0 || current.hidden && wall < current.wall) {
      clearOffer('De hersteltermijn is verstreken.');
      return;
    }
  }
  current.start = now;
  current.wall = wall;
  current.hidden = document.hidden;
  const blocked = saving || loadFailed || activeAdd || activeEdit || rubricEdit || !management.hidden || backupDialog.open;
  current.button.disabled = Boolean(blocked);
  current.paused = !blocked && !document.hidden &&
    (undoNotice.contains(document.activeElement) || current.hover);
  undoTime.textContent = Math.ceil(current.remaining / 1000) + ' s' +
    (current.paused ? ' · gepauzeerd' : blocked ? ' · tijdelijk niet beschikbaar' : '');
  if (!current.paused) {
    current.timer = setTimeout(() => {
      if (current === offer) updateOffer();
    }, Math.min(1000, current.remaining));
  }
}

undoNotice.addEventListener('pointerenter', event => {
  if (offer && event.pointerType !== 'touch') {
    offer.hover = true;
    updateOffer();
  }
});
undoNotice.addEventListener('pointerleave', () => {
  if (offer) offer.hover = false;
  updateOffer();
});
undoNotice.addEventListener('focusin', updateOffer);
undoNotice.addEventListener('focusout', () => queueMicrotask(updateOffer));
document.addEventListener('visibilitychange', updateOffer);
window.addEventListener('pagehide', () => clearOffer());
document.addEventListener('keydown', event => {
  if (event.key === 'Tab' && !event.shiftKey && offer && event.target === offer.target && !offer.button.disabled) {
    event.preventDefault();
    offer.button.focus();
  }
});

function offerRecovery(removed, target) {
  clearOffer();
  const button = document.createElement('button');
  button.id = 'undo';
  button.type = 'button';
  button.textContent = 'Ongedaan maken';
  const seconds = Number(undoDuration.value);
  const current = { ...removed, target, button, remaining: seconds * 1000, start: performance.now(),
    wall: Date.now(), hidden: document.hidden };
  offer = current;
  button.addEventListener('click', () => recoverTask(current));
  // Toon de knop bij het focusdoel zonder andere bediening te bedekken.
  const row = target.closest('li');
  const header = target.closest('.rubric-header');
  if (row) row.append(undoNotice);
  else if (header) header.after(undoNotice);
  else if (target === searchField) searchPanel.after(undoNotice);
  else if (target.closest('#deadline-summary')) summary.after(undoNotice);
  undoPanel.prepend(button);
  undoPanel.hidden = false;
  undoStatus.textContent = `Verwijderd uit ${removed.name}: ${removed.task.description}. Ongedaan maken binnen ${seconds} seconden.`;
  updateOffer();
  undoNotice.scrollIntoView({ block: 'nearest' });
}

function insertRemoved(state, removed) {
  const { task, before, after } = removed;
  if (state.tasks.has(task.id) || !state.rubrics.some(item => item.id === task.rubricId)) {
    clearOffer('Herstel geweigerd. Taaknummer bezet of rubriek verdwenen. Herlaad de lijst.');
    return null;
  }
  const entries = [...state.tasks];
  const index = id => entries.findIndex(([key, item]) => key === id && item.rubricId === task.rubricId);
  const left = index(before);
  const right = index(after);
  let position;
  removed.fallback = false;
  if (right >= 0 && left < right) position = right;
  else if (left >= 0 && right < 0) position = left + 1;
  else {
    position = entries.length;
    removed.fallback = true;
  }
  entries.splice(position, 0, [task.id, task]);
  state.tasks = new Map(entries);
  return state;
}

async function recoverTask(current) {
  updateOffer();
  if (offer !== current || current.pending || current.button.disabled) return;
  const hadFocus = document.activeElement === current.button;
  current.pending = true;
  current.paused = false;
  clearTimeout(current.timer);
  current.button.disabled = true;
  if (!await saveState(state => insertRemoved(state, current), storageError, undefined,
    conflictMessage + ' Herlaad de lijst.')) {
    current.pending = false;
    updateOffer();
    if (hadFocus && document.activeElement === document.body) {
      (current.button.isConnected ? current.button : current.target?.isConnected ? current.target : openSearch).focus();
    }
    return;
  }
  const { task, fallback } = current;
  clearOffer();
  try {
    renderTasks();
    const row = list.querySelector(`li[data-id="${task.id}"]`);
    const visible = row && !row.closest('ul').hidden;
    const heading = list.querySelector(`[data-rubric-id="${CSS.escape(task.rubricId)}"] .rubric-toggle`);
    undoStatus.textContent = 'Taak hersteld.' + (fallback ? ' Achteraan geplaatst.' : '') +
      (visible ? '' : filtered() ? ' Buiten de huidige selectie.' : ' In een ingeklapte rubriek.');
    (visible ? row.querySelector('.task-edit') : filtered() ? filterFocus() : heading).focus();
  } catch {
    // De transactie is al voltooid. Geen tweede invoeging proberen.
    location.reload();
  }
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
    if (hadFocus) (list.querySelector(`li[data-id="${task.id}"] .task-check input`) ?? filterFocus()).focus();
  });
  text.textContent = task.description;
  checkTarget.append(checkbox);
  label.append(checkTarget, text);
  if (task.deadline) {
    const badge = document.createElement('span');
    badge.className = 'deadline';
    label.append(badge);
  }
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
    activeEdit = { taskId: task.id, draft: task.description, rubricId: task.rubricId,
      day: task.deadline?.slice(0, 10), time: task.deadline?.slice(11) };
    renderTasks();
    const field = document.querySelector('#edit-task-description');
    field.focus();
    field.form.scrollIntoView({ block: 'nearest' });
    if (field.getBoundingClientRect().top < 0) field.scrollIntoView({ block: 'start' });
  });
  const remove = document.createElement('button');
  const icon = document.createElement('span');
  remove.type = 'button';
  remove.className = 'task-remove';
  remove.setAttribute('aria-label', 'Taak verwijderen');
  icon.className = 'trash-icon';
  icon.setAttribute('aria-hidden', 'true');
  remove.append(icon);
  remove.disabled = activeEdit?.taskId === task.id;
  remove.addEventListener('click', async () => {
    if (activeEdit?.taskId === task.id || !row.isConnected) return;
    const neighbors = [row.nextElementSibling, row.previousElementSibling].filter(Boolean);
    let removed;
    if (!await saveState(current => {
      const item = current.tasks.get(task.id);
      if (!item) return null;
      const members = [...current.tasks.values()].filter(t => t.rubricId === item.rubricId);
      const index = members.indexOf(item);
      removed = { task: { ...item }, before: members[index - 1]?.id, after: members[index + 1]?.id,
        name: current.rubrics.find(r => r.id === item.rubricId).name };
      current.tasks.delete(task.id);
      return current;
    })) return;
    renderTasks();
    const target = neighbors.map(item => list.querySelector(`li[data-id="${item.dataset.id}"] .task-remove:enabled`)).find(Boolean) ||
      list.querySelector(`[data-rubric-id="${CSS.escape(task.rubricId)}"] .task-add:enabled`) ||
      filterFocus();
    target.focus();
    offerRecovery(removed, target);
  });
  row.dataset.id = task.id;
  row.append(label, edit, remove);
  if (orderingTasks) row.append(createTaskOrderControls(task, previous, next, orderingDisabled));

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
  (list.querySelector(`[data-rubric-id="${CSS.escape(rubricId)}"] .task-add`) ?? filterFocus()).focus();
}

document.querySelector('#cancel-add-task').addEventListener('click', () => {
  if (activeAdd && !saving) finishTaskAdd();
});
taskOrder.addEventListener('change', async () => {
  if (loadFailed || saving) {
    taskOrder.value = displayOrder;
    return;
  }
  const nextOrder = taskOrder.value;
  taskOrder.value = displayOrder;
  if (await saveState(current => ({ ...current, order: nextOrder }), taskOrderError)) {
    taskOrderError.hidden = true;
    renderTasks();
  } else if (taskOrderError.textContent === storageErrorMessage) {
    taskOrderError.textContent = 'De voorkeur voor taakvolgorde is niet opgeslagen.';
  }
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
  if (!addDeadline.valid()) return;
  const deadline = addDeadline.value();
  let id = nextTaskId;
  if (!await saveState((current) => {
    while (current.tasks.has(id) || offer?.task.id === id) id++;
    current.tasks.set(id, { id, description: value, completed: false, rubricId, ...(deadline ? { deadline } : {}) });
    if (!filtered()) expandRubric(current, rubricId);
    return current;
  })) return;
  nextTaskId = id + 1;
  description.value = '';
  finishTaskAdd();
  if (filtered() && !list.querySelector(`li[data-id="${id}"]`)) {
    searchStatus.textContent += category
      ? ' Taak opgeslagen buiten de selectie.' : ' Taak opgeslagen, maar deze valt buiten de zoekresultaten.';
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

// De bestandsversie is onafhankelijk van de interne recordversie.
const backupButton = document.querySelector('#backup');
const backupDialog = document.querySelector('#backup-dialog');
const backupActions = document.querySelector('#backup-actions');
const backupReview = document.querySelector('#backup-review');
const backupMessage = document.querySelector('#backup-message');
const backupStatus = document.querySelector('#backup-status');
const backupFile = document.querySelector('#backup-file');
const cancelBackup = document.querySelector('#cancel-backup');
const confirmRestore = document.querySelector('#confirm-restore');
const backupLimit = 10 * 1024 * 1024;
const invalidBackup = 'Ongeldige of beschadigde back-up. Kies een volledig JSON-bestand.';
const unsupportedBackup = 'Ontbrekende of niet-ondersteunde bestandsversie.';
const oversizedBackup = 'Bestand groter dan 10 MiB. Kies een kleinere back-up.';
const staleBackup = 'De lijst of voorkeur is gewijzigd of niet leesbaar. Herlaad en vergelijk opnieuw.';
let review;
let backupSession = 0;
let restoring = false;

function checkFields(value, fields) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== fields.length || fields.some(key => !Object.hasOwn(value, key))) {
    throw new Error(invalidBackup);
  }
}

// JSON.parse verliest dubbele sleutels en rondt getallen af. Controleer die
// tokens vooraf. Alleen hoofdobject → array → record is nodig voor v1 en v2.
function checkTokens(text) {
  const stack = [];
  let rootKey;
  let invalidVersionNumber = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '{' || char === '[') {
      if (stack.length >= 3) throw new Error(invalidBackup);
      stack.push(char === '{' ? new Set() : null);
    } else if (char === '}' || char === ']') {
      stack.pop();
    } else if (char === '"') {
      const start = i;
      while (++i < text.length && text[i] !== '"') {
        if (text[i] === '\\') i++;
      }
      let next = i + 1;
      while (/\s/.test(text[next] ?? '')) next++;
      if (text[next] === ':') {
        const keys = stack.at(-1);
        const key = JSON.parse(text.slice(start, i + 1));
        if (!keys || keys.size >= 5 || keys.has(key)) throw new Error(invalidBackup);
        keys.add(key);
        if (stack.length === 1) rootKey = key;
      }
    } else if (/[0-9]/.test(char) && /[.eE]/.test(text[i + 1] ?? '')) {
      if (stack.length !== 1 || rootKey !== 'formatVersion') throw new Error(invalidBackup);
      invalidVersionNumber = true;
    }
  }
  return invalidVersionNumber;
}

async function decodeBackup(file) {
  if (file.size > backupLimit) throw new Error(oversizedBackup);
  const bytes = await file.arrayBuffer();
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const invalidVersionNumber = checkTokens(text);
  const data = JSON.parse(text);
  if (invalidVersionNumber || ![1, 2].includes(data?.formatVersion)) throw new Error(unsupportedBackup);
  checkFields(data, ['formatVersion', 'order', 'rubrics', 'tasks']);
  if (!Array.isArray(data.rubrics) || !Array.isArray(data.tasks)) throw new Error(invalidBackup);
  for (const rubric of data.rubrics) checkFields(rubric, ['id', 'name', 'color', 'collapsed']);
  for (const task of data.tasks) {
    const fields = ['id', 'description', 'completed', 'rubricId'];
    if (data.formatVersion === 2 && task && Object.hasOwn(task, 'deadline')) fields.push('deadline');
    checkFields(task, fields);
  }
  const parsed = parseState({
    version: 4, revision: 0, initialOrder: data.order, rubrics: data.rubrics, tasks: data.tasks,
  });
  return { ...parsed, order: data.order };
}

async function backupSnapshot() {
  const stored = await readState();
  if ((stored === undefined ? null : stored.revision) !== storedRevision ||
      (stored === undefined && importedValues.some(([key, raw]) => localStorage.getItem(key) !== raw))) throw new Error(staleBackup);
  const state = stored === undefined ? importedState : stored;
  parseState(state);
  const preference = resolveOrder(state, true);
  if (!preference) throw new Error(staleBackup);
  if (preference.value !== displayOrder) {
    displayOrder = taskOrder.value = preference.value;
    renderTasks();
  }
  return {
    formatVersion: state.tasks.some(task => task.deadline) ? 2 : 1,
    order: preference.value,
    rubrics: state.rubrics.map(({ id, name, color, collapsed }) => ({ id, name, color, collapsed })),
    tasks: state.tasks.map(({ id, description, completed, rubricId, deadline }) =>
      ({ id, description, completed, rubricId, ...(deadline ? { deadline } : {}) })),
  };
}

function backupName(date) {
  const pad = number => String(number).padStart(2, '0');
  return `takenlijst-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}.json`;
}

function downloadBackup(snapshot) {
  const blob = new Blob([JSON.stringify(snapshot)], { type: 'application/json' });
  if (blob.size > backupLimit) {
    backupMessage.textContent = 'Je lijst is te groot voor een volledige back-up (maximaal 10 MiB). Er is niets gedownload.';
    return;
  }
  const link = document.createElement('a');
  link.download = backupName(new Date());
  link.href = URL.createObjectURL(blob);
  try {
    link.click();
    backupMessage.textContent = 'Controleer of het bestand is opgeslagen voordat je verdergaat.';
  } finally {
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
}

backupButton.addEventListener('click', () => {
  if (saving || loadFailed || backupDialog.open) return;
  backupSession++;
  review = null;
  backupStatus.textContent = '';
  backupMessage.textContent = '';
  backupFile.value = '';
  backupReview.hidden = true;
  backupReview.inert = false;
  backupActions.inert = false;
  backupActions.hidden = false;
  backupDialog.showModal();
  updateOffer();
});
backupDialog.addEventListener('cancel', event => {
  if (restoring) event.preventDefault();
});
cancelBackup.addEventListener('click', () => backupDialog.close());
backupDialog.addEventListener('close', () => {
  if (backupDialog.open) return;
  review = null;
  updateOffer();
  backupButton.focus();
});

function counts(taskCount, rubricCount) {
  return `${taskCount} ${taskCount === 1 ? 'taak' : 'taken'}, ${rubricCount} ${rubricCount === 1 ? 'rubriek' : 'rubrieken'}`;
}

async function prepareBackup(file) {
  const session = backupSession;
  backupActions.inert = true;
  let readingFile = Boolean(file);
  backupMessage.textContent = 'Lijst controleren…';
  try {
    const incoming = file && await decodeBackup(file);
    readingFile = false;
    const current = await backupSnapshot();
    if (!backupDialog.open || session !== backupSession) return;
    if (!incoming) {
      downloadBackup(current);
      return;
    }
    review = incoming;
    document.querySelector('#backup-counts').textContent =
      `Nu: ${counts(current.tasks.length, current.rubrics.length)}\n` +
      `Bestand: ${counts(incoming.tasks.size, incoming.rubrics.length)}`;
    backupActions.hidden = true;
    backupReview.hidden = false;
    backupMessage.textContent = '';
    cancelBackup.focus();
  } catch (error) {
    if (session !== backupSession) return;
    if (error.message === staleBackup) clearOffer(staleBackup);
    const known = [staleBackup, unsupportedBackup, oversizedBackup];
    backupMessage.textContent = known.includes(error.message) ? error.message :
      readingFile ? invalidBackup : 'Lijst lezen of downloaden mislukt. Controleer de opslag en probeer opnieuw.';
  } finally {
    if (session === backupSession) backupActions.inert = false;
  }
}

document.querySelector('#export-list').addEventListener('click', () => prepareBackup());
document.querySelector('#import-list').addEventListener('click', () => backupFile.click());
backupFile.addEventListener('change', () => {
  const file = backupFile.files[0];
  backupFile.value = '';
  if (file) prepareBackup(file);
});
function invalidateReview() {
  clearOffer(staleBackup);
  review = null;
  backupReview.hidden = true;
  backupMessage.textContent = staleBackup;
}

document.querySelector('#backup-copy').addEventListener('click', async () => {
  if (!backupDialog.open || !review || saving || backupReview.inert) return;
  const session = backupSession;
  backupReview.inert = true;
  backupMessage.textContent = 'Lijst controleren…';
  let current;
  try {
    current = await backupSnapshot();
  } catch {
    if (backupDialog.open && session === backupSession) invalidateReview();
    return;
  } finally {
    if (session === backupSession) backupReview.inert = false;
  }
  if (!backupDialog.open || session !== backupSession) return;
  try {
    downloadBackup(current);
  } catch {
    backupMessage.textContent = 'Download mislukt. Controleer de opslag en probeer opnieuw.';
  }
});

confirmRestore.addEventListener('click', async () => {
  if (!backupDialog.open || !review || saving || backupReview.inert) return;
  restoring = saving = true;
  list.setAttribute('aria-busy', 'true');
  cancelBackup.disabled = true;
  backupReview.inert = true;
  backupMessage.textContent = 'Terugzetten…';
  let result;
  try {
    result = await writeState(null, null, review);
    if (!result?.next) {
      invalidateReview();
      return;
    }
    clearOffer();
    undoStatus.textContent = '';
    adoptState(result.next);
    orderingTasks = false;
    category = '';
    nextTaskId = 1;
    query = searchField.value = taskPosition.textContent = '';
    searchPanel.hidden = true;
    openSearch.setAttribute('aria-expanded', 'false');
    storageError.hidden = taskOrderError.hidden = true;
    management.hidden = true;
    dailyView.hidden = false;
    manageRubrics.textContent = 'Rubrieken beheren';
    renderTasks();
    backupDialog.close();
    backupStatus.textContent = 'Back-up teruggezet.';
  } catch {
    if (result?.next) {
      // De transactie is al voltooid. Laat de opstartcode opnieuw lezen.
      loadFailed = true;
      location.reload();
      return;
    }
    backupMessage.textContent = 'Terugzetten mislukt. Controleer vrije ruimte en opslagrechten. De lijst is ongewijzigd.';
  } finally {
    restoring = saving = false;
    list.removeAttribute('aria-busy');
    cancelBackup.disabled = false;
    backupReview.inert = false;
  }
});
