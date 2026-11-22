const form = document.querySelector('#task-form');
const description = document.querySelector('#description');
const error = document.querySelector('#input-error');
const storageError = document.querySelector('#storage-error');
const addButton = form.querySelector('button[type=submit]');
const list = document.querySelector('#tasks');
const empty = document.querySelector('#empty');
const storageKey = 'takenlijst:v1';
let tasks = new Map();
let loadFailed = false;
let nextTaskId = 1;

function loadTasks() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) return;

    const saved = JSON.parse(raw);
    const restored = new Map();
    if (!Array.isArray(saved)) throw new Error('Ongeldige takenlijst');
    for (const task of saved) {
      if (!task || !Number.isSafeInteger(task.id) || task.id < 1 ||
          restored.has(task.id) || typeof task.description !== 'string' ||
          !task.description.trim() || typeof task.completed !== 'boolean') {
        throw new Error('Ongeldige taak');
      }
      restored.set(task.id, task);
    }
    tasks = restored;
  } catch {
    loadFailed = true;
    description.disabled = true;
    addButton.disabled = true;
    storageError.textContent = 'Laden is mislukt. Open de app opnieuw om het nog eens te proberen.';
    storageError.hidden = false;
  }
}

function saveTasks(nextTasks) {
  if (loadFailed) return false;
  try {
    localStorage.setItem(storageKey, JSON.stringify([...nextTasks.values()]));
  } catch {
    storageError.textContent = 'Lokaal bewaren is mislukt. De takenlijst is ongewijzigd.';
    storageError.hidden = false;
    return false;
  }
  tasks = nextTasks;
  storageError.hidden = true;
  return true;
}

function renderTasks() {
  list.replaceChildren();
  list.hidden = tasks.size === 0;
  empty.hidden = loadFailed || tasks.size !== 0;

  for (const task of tasks.values()) {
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
    checkbox.addEventListener('change', () => {
      const current = tasks.get(task.id);
      const nextTasks = new Map(tasks);
      nextTasks.set(task.id, { ...current, completed: checkbox.checked });
      if (!saveTasks(nextTasks)) checkbox.checked = current.completed;
    });
    text.textContent = task.description;
    checkTarget.append(checkbox);
    label.append(checkTarget, text);
    const remove = document.createElement('button');
    const icon = document.createElement('span');
    remove.type = 'button';
    remove.className = 'task-remove';
    remove.setAttribute('aria-label', 'Taak verwijderen');
    icon.className = 'trash-icon';
    icon.setAttribute('aria-hidden', 'true');
    remove.append(icon);
    remove.addEventListener('click', () => {
      const nextRow = row.nextElementSibling ?? row.previousElementSibling;
      const nextTasks = new Map(tasks);
      nextTasks.delete(task.id);
      if (!saveTasks(nextTasks)) return;
      renderTasks();
      if (nextRow) {
        list.querySelector(`li[data-id="${nextRow.dataset.id}"] button`).focus();
      } else {
        addButton.focus();
      }
    });
    row.dataset.id = task.id;
    row.append(label, remove);
    list.append(row);
  }
}

function clearInputError() {
  error.hidden = true;
  description.removeAttribute('aria-invalid');
  description.removeAttribute('aria-describedby');
}

description.addEventListener('input', clearInputError);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (loadFailed) return;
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
  while (tasks.has(nextTaskId)) nextTaskId++;
  const id = nextTaskId;
  const nextTasks = new Map(tasks);
  nextTasks.set(id, { id, description: value, completed: false });
  if (!saveTasks(nextTasks)) return;
  nextTaskId++;
  renderTasks();
  description.value = '';
  description.focus();
});

loadTasks();
renderTasks();
