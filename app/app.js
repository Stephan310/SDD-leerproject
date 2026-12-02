const form = document.querySelector('#task-form');
const description = document.querySelector('#description');
const error = document.querySelector('#input-error');
const storageError = document.querySelector('#storage-error');
const addButton = form.querySelector('button[type=submit]');
const taskOrder = document.querySelector('#task-order');
const taskOrderError = document.querySelector('#task-order-error');
const list = document.querySelector('#tasks');
const empty = document.querySelector('#empty');
const storageKey = 'takenlijst:v1';
const taskOrderKey = 'takenlijst:volgorde';
const storageErrorMessage = 'Lokaal bewaren is mislukt. De takenlijst is ongewijzigd.';
let tasks = new Map();
let displayOrder = 'insertion';
let loadFailed = false;
let nextTaskId = 1;
let activeEdit = null;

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
    taskOrder.disabled = true;
    storageError.textContent = 'Laden is mislukt. Open de app opnieuw om het nog eens te proberen.';
    storageError.hidden = false;
  }
}

function saveTasks(nextTasks, failureMessage = storageError) {
  if (loadFailed) return false;
  try {
    localStorage.setItem(storageKey, JSON.stringify([...nextTasks.values()]));
  } catch {
    failureMessage.textContent = storageErrorMessage;
    failureMessage.hidden = false;
    return false;
  }
  tasks = nextTasks;
  storageError.hidden = true;
  return true;
}

function loadTaskOrder() {
  if (!loadFailed) {
    try {
      if (localStorage.getItem(taskOrderKey) === 'open-first') displayOrder = 'open-first';
    } catch {
      // De taken blijven beschikbaar in invoegvolgorde.
    }
  }
  taskOrder.value = displayOrder;
}

function tasksInDisplayOrder() {
  if (displayOrder !== 'open-first') return tasks.values();

  const open = [];
  const completed = [];
  for (const task of tasks.values()) {
    (task.completed ? completed : open).push(task);
  }
  return open.concat(completed);
}

function finishTaskEdit(taskId) {
  activeEdit = null;
  renderTasks();
  list.querySelector(`li[data-id="${taskId}"] .task-edit`).focus();
}

function createTaskEditor(taskId) {
  const edit = activeEdit;
  const editor = document.createElement('form');
  const fieldLabel = document.createElement('label');
  const field = document.createElement('input');
  const feedback = document.createElement('p');
  const actions = document.createElement('div');
  const save = document.createElement('button');
  const cancel = document.createElement('button');

  editor.className = 'task-editor';
  field.id = 'edit-task-description';
  fieldLabel.htmlFor = field.id;
  fieldLabel.textContent = 'Taakomschrijving bewerken';
  field.value = edit.draft;
  feedback.id = 'edit-task-error';
  feedback.setAttribute('role', 'alert');
  field.setAttribute('aria-describedby', feedback.id);
  feedback.hidden = !edit.feedback;
  feedback.textContent = edit.feedback ?? '';
  if (edit.invalid) field.setAttribute('aria-invalid', 'true');
  field.addEventListener('input', () => {
    edit.draft = field.value;
    edit.feedback = '';
    edit.invalid = false;
    feedback.hidden = true;
    field.removeAttribute('aria-invalid');
    save.disabled = field.value === tasks.get(taskId).description;
  });
  actions.className = 'task-editor-actions';
  save.type = 'submit';
  save.textContent = 'Opslaan';
  save.disabled = edit.draft === tasks.get(taskId).description;
  editor.addEventListener('submit', (event) => {
    event.preventDefault();
    if (save.disabled || activeEdit !== edit) return;
    if (!edit.draft.trim()) {
      edit.invalid = true;
      edit.feedback = 'Vul een taakomschrijving in.';
      feedback.textContent = edit.feedback;
      feedback.hidden = false;
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      return;
    }

    const nextTasks = new Map(tasks);
    nextTasks.set(taskId, { ...tasks.get(taskId), description: edit.draft });
    if (!saveTasks(nextTasks, feedback)) {
      edit.feedback = feedback.textContent;
      field.focus();
      return;
    }
    finishTaskEdit(taskId);
  });
  cancel.type = 'button';
  cancel.textContent = 'Annuleren';
  cancel.addEventListener('click', () => finishTaskEdit(taskId));
  actions.append(save, cancel);
  editor.append(fieldLabel, field, feedback, actions);
  return editor;
}

function renderTasks() {
  list.replaceChildren();
  list.hidden = tasks.size === 0;
  empty.hidden = loadFailed || tasks.size !== 0;

  for (const task of tasksInDisplayOrder()) {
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
      if (!saveTasks(nextTasks)) {
        checkbox.checked = current.completed;
        return;
      }
      if (displayOrder === 'open-first') {
        const hadFocus = document.activeElement === checkbox;
        renderTasks();
        if (hadFocus) list.querySelector(`li[data-id="${task.id}"] .task-check input`).focus();
      }
    });
    text.textContent = task.description;
    checkTarget.append(checkbox);
    label.append(checkTarget, text);
    const edit = document.createElement('button');
    const pencil = document.createElement('span');
    edit.type = 'button';
    edit.className = 'task-edit';
    edit.setAttribute('aria-label', 'Taak bewerken');
    edit.disabled = activeEdit !== null;
    pencil.className = 'pencil-icon';
    pencil.setAttribute('aria-hidden', 'true');
    edit.append(pencil);
    edit.addEventListener('click', () => {
      if (activeEdit) return;
      activeEdit = { taskId: task.id, draft: task.description };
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
    remove.addEventListener('click', () => {
      const nextRow = row.nextElementSibling ?? row.previousElementSibling;
      const nextTasks = new Map(tasks);
      nextTasks.delete(task.id);
      if (!saveTasks(nextTasks)) return;
      if (activeEdit?.taskId === task.id) activeEdit = null;
      renderTasks();
      if (nextRow) {
        list.querySelector(`li[data-id="${nextRow.dataset.id}"] .task-remove`).focus();
      } else {
        addButton.focus();
      }
    });
    row.dataset.id = task.id;
    row.append(label, edit, remove);
    if (activeEdit?.taskId === task.id) row.append(createTaskEditor(task.id));
    list.append(row);
  }
}

function clearInputError() {
  error.hidden = true;
  description.removeAttribute('aria-invalid');
  description.removeAttribute('aria-describedby');
}

description.addEventListener('input', clearInputError);
taskOrder.addEventListener('change', () => {
  if (loadFailed) {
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
loadTaskOrder();
renderTasks();
