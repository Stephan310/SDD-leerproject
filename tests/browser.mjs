import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, realpath, rm, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const url = process.env.TAKENLIJST_URL ?? 'http://127.0.0.1:8000/';
const browser = process.env.TAKENLIJST_BROWSER ??
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const tempRoot = await realpath(tmpdir());
const profile = await mkdtemp(join(tempRoot, 'takenlijst-test-'));
const portFile = join(profile, 'DevToolsActivePort');
let edge;
let launchError;
let socket;
const storageKey = 'takenlijst:v1';
const taskOrderKey = 'takenlijst:volgorde';

async function findPage() {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (launchError) throw launchError;
    if (edge.exitCode !== null) throw new Error(`Browser stopped: ${edge.exitCode}`);
    const file = await readFile(portFile, 'utf8')
      .catch((error) => {
        if (!['ENOENT', 'EBUSY'].includes(error.code)) throw error;
        return '';
      });
    if (file) {
      const port = Number(file.split(/\s/)[0]);
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const page = (await response.json()).find((target) => target.url === url);
      if (page) return page;
    }
    await delay(100);
  }
  throw new Error('De app is niet geopend in de testbrowser.');
}

let commandId = 0;
async function browserCommand(method, params) {
  const id = ++commandId;
  const answer = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Geen browserantwoord op opdracht ${id} (socket ${socket.readyState}, browser ${edge.exitCode}).`)), 15000);
    function receive({ data }) {
      const message = JSON.parse(data);
      if (message.id !== id) return;
      clearTimeout(timeout);
      socket.removeEventListener('message', receive);
      if (message.error || message.result?.exceptionDetails) {
        reject(new Error(JSON.stringify(message.error ?? message.result.exceptionDetails)));
      } else {
        resolve(message.result);
      }
    }
    socket.addEventListener('message', receive);
  });
  socket.send(JSON.stringify({ id, method, params }));
  return answer;
}

async function evaluate(expression) {
  const response = await browserCommand('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true,
  });
  return response.result.value;
}

async function openBrowser() {
  launchError = undefined;
  edge = spawn(browser, [
    '--headless', '--disable-extensions', '--no-first-run',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, url,
  ], { stdio: 'ignore', windowsHide: true });
  edge.on('error', (error) => { launchError = error; });
  const page = await findPage();
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await once(socket, 'open');
  for (let attempt = 0; attempt < 30; attempt++) {
    if (await evaluate("document.readyState === 'complete' && !!document.querySelector('#task-form')")) return;
    await delay(100);
  }
  throw new Error('De app is niet geladen.');
}

async function restartBrowser() {
  const closed = once(edge, 'exit', { signal: AbortSignal.timeout(30000) });
  socket.send(JSON.stringify({ id: ++commandId, method: 'Browser.close' }));
  await closed;
  assert.equal(edge.exitCode, 0);
  await unlink(portFile).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  await openBrowser();
}

function browserActions(doc) {
    const add = (value) => {
      doc.querySelector('#description').value = value;
      doc.querySelector('button[type=submit]').click();
    };
    const toggle = (index) => doc.querySelectorAll('#tasks input[type=checkbox]')[index].click();
    const remove = (index) => doc.querySelectorAll('#tasks .task-remove')[index].click();
    const tasks = () => Array.from(doc.querySelectorAll('#tasks li'), (row) => [
      row.querySelector('.task-description').textContent,
      row.querySelector('input').checked,
    ]);
    const order = doc.querySelector('#task-order');
    const chooseOrder = (value) => {
      order.value = value;
      order.dispatchEvent(new doc.defaultView.Event('change'));
    };
    return { doc, add, toggle, remove, tasks, order, chooseOrder };
}

function instrumentStorage(fault, orderKey) {
  const storage = Storage.prototype;
  const getItem = storage.getItem;
  window.storageCalls = [];
  storage.getItem = function (key) {
    if (fault === 'read-denied' || (fault === 'order-read-denied' && key === orderKey)) {
      throw new DOMException('Leestoegang geweigerd', 'SecurityError');
    }
    return getItem.call(this, key);
  };
  for (const method of ['setItem', 'removeItem', 'clear']) {
    const original = storage[method];
    storage[method] = function (...args) {
      window.storageCalls.push(method);
      if (fault === 'quota') throw new DOMException('Opslag vol', 'QuotaExceededError');
      if (fault === 'write-denied' || (fault === 'order-write-denied' && args[0] === orderKey)) {
        throw new DOMException('Schrijftoegang geweigerd', 'SecurityError');
      }
      return original.apply(this, args);
    };
  }
}

async function check(name, run, expected, inputValue = null) {
  const result = await evaluate(`(async () => {
    const key = ${JSON.stringify(storageKey)};
    const orderKey = ${JSON.stringify(taskOrderKey)};
    const actions = ${browserActions};
    document.querySelector('#test-frame')?.remove();
    localStorage.removeItem(key);
    localStorage.removeItem(orderKey);
    let frame;
    async function open(fault) {
      frame?.remove();
      frame = document.createElement('iframe');
      frame.id = 'test-frame';
      if (fault) {
        const html = await (await fetch('/')).text();
        const script = '(' + ${JSON.stringify(instrumentStorage.toString())} + ')(' +
          JSON.stringify(fault) + ',' + JSON.stringify(orderKey) + ');';
        frame.srcdoc = html.replace('</head>', '<script>' + script + '</script></head>');
      } else {
        frame.src = '/';
      }
      const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
      document.body.append(frame);
      await loaded;
      return actions(frame.contentDocument);
    }
    async function reload() {
      const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
      frame.contentWindow.location.reload();
      await loaded;
      return actions(frame.contentDocument);
    }
    return (${run})({
      ...await open(), open, reload, key, orderKey, inputValue: ${JSON.stringify(inputValue)},
    });
  })()`);
  assert.deepEqual(result, expected, name);
  console.log(`OK ${name}`);
}

async function checkInterface(width, touch) {
  await browserCommand('Emulation.setDeviceMetricsOverride', {
    width, height: 850, deviceScaleFactor: 1, mobile: touch,
  });
  await browserCommand('Emulation.setTouchEmulationEnabled', { enabled: touch });
  await evaluate(`(async () => {
    localStorage.removeItem(${JSON.stringify(storageKey)});
    localStorage.removeItem(${JSON.stringify(taskOrderKey)});
    const frame = document.createElement('iframe');
    frame.id = 'interface-frame';
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0';
    frame.src = '/';
    const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    document.body.append(frame);
    await loaded;
  })()`);

  const inFrame = (run, value = null) => evaluate(`(${run})(
    document.querySelector('#interface-frame').contentDocument, ${JSON.stringify(value)}
  )`);
  async function key(key, code, windowsVirtualKeyCode, modifiers = 0) {
    const common = { key, code, windowsVirtualKeyCode, modifiers };
    const text = code === 'Enter' ? '\r' : code === 'Space' ? ' ' : undefined;
    await browserCommand('Input.dispatchKeyEvent', {
      ...common, type: text ? 'keyDown' : 'rawKeyDown', text,
    });
    await browserCommand('Input.dispatchKeyEvent', { ...common, type: 'keyUp' });
  }
  async function tap(selector, edge = false) {
    const point = await inFrame((doc, { selector, edge }) => {
      const rect = doc.querySelector(selector).getBoundingClientRect();
      return { x: rect.left + (edge ? 3 : rect.width / 2), y: rect.top + (edge ? 3 : rect.height / 2) };
    }, { selector, edge });
    await browserCommand('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await browserCommand('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  async function addText(text) {
    await browserCommand('Input.insertText', { text });
    if (touch) await tap('button[type=submit]');
    else await key('Enter', 'Enter', 13);
  }
  const rows = () => inFrame((doc) => [...doc.querySelectorAll('#tasks li')].map((row) => ({
    text: row.querySelector('.task-description').textContent,
    checked: row.querySelector('input').checked,
    struck: doc.defaultView.getComputedStyle(row.querySelector('.task-description'))
      .textDecorationLine.includes('line-through'),
  })));
  const noOverflow = () => inFrame((doc) =>
    doc.documentElement.scrollWidth === doc.documentElement.clientWidth);

  if (touch) await tap('#description');
  else {
    await inFrame((doc) => {
      doc.body.tabIndex = -1;
      doc.body.focus();
    });
    await key('Tab', 'Tab', 9);
  }
  assert.equal(await inFrame((doc) => doc.activeElement.id), 'description');
  assert.deepEqual(await inFrame((doc) => {
    const order = doc.querySelector('#task-order');
    return {
      label: order.labels[0].textContent,
      selected: order.selectedOptions[0].textContent,
      options: [...order.options].map((option) => option.textContent),
      reachable: order.getBoundingClientRect().height >= 44,
    };
  }), {
    label: 'Taakvolgorde',
    selected: 'Invoegvolgorde',
    options: ['Invoegvolgorde', 'Open taken eerst'],
    reachable: true,
  });
  if (touch) {
    await tap('#task-order');
    assert.equal(await inFrame((doc) => doc.activeElement.id), 'task-order');
    await key('Escape', 'Escape', 27);
    await tap('#description');
  }
  const short = 'Lezen';
  const long = 'Een lange taakomschrijving met meerdere woorden en een lang woord: ' + 'Wandelroute'.repeat(20);
  await addText(short);
  await addText(long);

  const geometry = await inFrame((doc) => ({
    width: doc.defaultView.innerWidth,
    rows: [...doc.querySelectorAll('#tasks li')].map((row) => {
      const rect = (selector) => row.querySelector(selector).getBoundingClientRect();
      const hit = (selector) => {
        const { width, height } = rect(selector);
        return [width, height];
      };
      return {
        right: rect('.trash-icon').right,
        descriptionHeight: rect('.task-description').height,
        checkbox: hit('input'), checkTarget: hit('.task-check'), remove: hit('.task-remove'),
        name: row.querySelector('.task-remove').getAttribute('aria-label'),
      };
    }),
  }));
  assert.equal(geometry.width, width);
  assert.equal(geometry.rows.length, 2);
  assert.equal(geometry.rows[0].right, geometry.rows[1].right);
  assert.ok(geometry.rows[1].descriptionHeight > geometry.rows[0].descriptionHeight);
  for (const row of geometry.rows) {
    assert.deepEqual(row.checkbox, [24, 24]);
    assert.ok([...row.checkTarget, ...row.remove].every((size) => size >= 44));
    assert.equal(row.name, 'Taak verwijderen');
  }
  assert.ok(await noOverflow());

  if (touch) await tap('li:first-child .task-check', true);
  else {
    await key('Tab', 'Tab', 9);
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame((doc) => doc.activeElement.id), 'task-order');
    await key('ArrowDown', 'ArrowDown', 40);
    assert.equal(await inFrame((doc) => doc.activeElement.selectedOptions[0].textContent), 'Open taken eerst');
    await key('ArrowUp', 'ArrowUp', 38);
    assert.equal(await inFrame((doc) => doc.activeElement.selectedOptions[0].textContent), 'Invoegvolgorde');
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame((doc) => doc.activeElement.type), 'checkbox');
    await key(' ', 'Space', 32);
  }
  assert.deepEqual(await rows(), [
    { text: short, checked: true, struck: true },
    { text: long, checked: false, struck: false },
  ]);
  if (touch) await tap('li:first-child .task-check', true);
  else await key(' ', 'Space', 32);
  assert.deepEqual((await rows())[0], { text: short, checked: false, struck: false });

  if (touch) await tap('li:first-child .task-remove', true);
  else {
    await key('Tab', 'Tab', 9);
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame((doc) => doc.activeElement.getAttribute('aria-label')), 'Taak verwijderen');
    await key('Enter', 'Enter', 13);
  }
  assert.deepEqual(await rows(), [{ text: long, checked: false, struck: false }]);
  assert.ok(await noOverflow());
  if (touch) await tap('li:first-child .task-remove', true);
  else await key('Enter', 'Enter', 13);
  assert.deepEqual(await rows(), []);
  assert.ok(await noOverflow());
  console.log(`OK Interface ${width} CSS-pixels, ${touch ? 'aanraking' : 'toetsenbord'} en uitlijning`);

  if (touch) await tap('#description');
  else await key('Tab', 'Tab', 9, 8);
  assert.equal(await inFrame((doc) => doc.activeElement.id), 'description');
  const markup = '<b>Taak & tekst</b>';
  await addText(markup);
  assert.deepEqual(await inFrame((doc) => {
    const text = doc.querySelector('.task-description');
    return [text.textContent, text.childElementCount];
  }), [markup, 0]);
  console.log(`OK Markup letterlijk weergegeven bij ${width} CSS-pixels`);

  await addText(long);
  const beforeEdit = await inFrame((doc, key) => {
    doc.querySelector('#tasks li:last-child input[type=checkbox]').click();
    const view = doc.defaultView;
    view.editStorageCalls = [];
    for (const method of ['setItem', 'removeItem', 'clear']) {
      const original = view.Storage.prototype[method];
      view.Storage.prototype[method] = function (...args) {
        view.editStorageCalls.push(method);
        return original.apply(this, args);
      };
    }
    return view.localStorage.getItem(key);
  }, storageKey);
  assert.deepEqual(await inFrame((doc) => [...doc.querySelectorAll('.task-edit')].map((button) => [
    button.getAttribute('aria-label'), button.nextElementSibling.className, button.disabled,
  ])), [['Taak bewerken', 'task-remove', false], ['Taak bewerken', 'task-remove', false]]);
  if (touch) await tap('#tasks li:first-child .task-edit');
  else {
    for (let step = 0; step < 4; step++) await key('Tab', 'Tab', 9);
    assert.equal(await inFrame((doc) => doc.activeElement.className), 'task-edit');
    await key('Enter', 'Enter', 13);
  }
  const draftField = () => inFrame((doc) => doc.querySelector('#edit-task-description').value);
  assert.equal(await inFrame((doc) => doc.activeElement.id), 'edit-task-description');
  assert.equal(await draftField(), markup);
  await key('a', 'KeyA', 65, 2);
  await browserCommand('Input.insertText', { text: 'Concept voor A' });
  assert.equal(await draftField(), 'Concept voor A');
  assert.equal(await inFrame((doc) => doc.querySelector('#tasks li:last-child .task-edit').disabled), true);
  if (touch) await tap('#tasks li:last-child .task-edit');
  else await inFrame((doc) => doc.querySelector('#tasks li:last-child .task-edit').click());
  assert.equal(await draftField(), 'Concept voor A');
  assert.equal(await inFrame((doc) => doc.querySelectorAll('#tasks .task-editor').length), 1);
  if (touch) await tap('.task-editor button[type=button]');
  else {
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame((doc) => doc.activeElement.textContent), 'Opslaan');
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame((doc) => doc.activeElement.textContent), 'Annuleren');
    await key('Enter', 'Enter', 13);
  }
  assert.equal(await inFrame((doc) => doc.activeElement.matches('#tasks li:first-child .task-edit')), true);
  assert.deepEqual((await rows())[0], { text: markup, checked: false, struck: false });
  assert.equal(await inFrame((doc, key) => doc.defaultView.localStorage.getItem(key), storageKey), beforeEdit);
  assert.deepEqual(await inFrame((doc) => doc.defaultView.editStorageCalls), []);

  if (touch) await tap('#tasks li:last-child .task-edit');
  else {
    for (let step = 0; step < 3; step++) await key('Tab', 'Tab', 9);
    assert.equal(await inFrame((doc) => doc.activeElement.matches('#tasks li:last-child .task-edit')), true);
    await key('Enter', 'Enter', 13);
  }
  assert.equal(await draftField(), long);
  assert.equal(await inFrame((doc) => doc.querySelector('#tasks li:last-child .task-editor') !== null), true);
  assert.deepEqual(await inFrame((doc) => [...doc.querySelectorAll('.task-editor-actions button')].map((button) => {
    const rect = button.getBoundingClientRect();
    const hit = doc.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return [button.textContent, rect.height >= 44, rect.left >= 0 && rect.right <= doc.documentElement.clientWidth,
      button.contains(hit)];
  })), [['Opslaan', true, true, true], ['Annuleren', true, true, true]]);
  assert.ok(await noOverflow());
  if (!touch) {
    await key('a', 'KeyA', 65, 2);
    await browserCommand('Input.insertText', { text: 'Bijgewerkt met toetsenbord' });
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame((doc) => doc.activeElement.textContent), 'Opslaan');
    await key('Enter', 'Enter', 13);
    assert.equal(await inFrame((doc) => doc.activeElement.matches('#tasks li:last-child .task-edit')), true);
    assert.deepEqual((await rows())[1], { text: 'Bijgewerkt met toetsenbord', checked: true, struck: true });
  }
  console.log(`OK Bewerken en annuleren bij ${width} CSS-pixels, ${touch ? 'aanraking' : 'toetsenbord'}`);
  await evaluate("document.querySelector('#interface-frame').remove()");
}

try {
  const response = await fetch(url);
  assert.equal(response.status, 200);
  await openBrowser();

  await check('Lege lijst en bereikbaar formulier via HTTP', ({ doc }) => {
    const input = doc.querySelector('#description');
    const button = doc.querySelector('button[type=submit]');
    input.focus();
    return {
      empty: doc.querySelector('#empty').getBoundingClientRect().height > 0,
      rows: doc.querySelectorAll('#tasks li').length,
      input: doc.activeElement === input && !input.disabled,
      add: !button.disabled && button.getBoundingClientRect().height > 0,
    };
  }, { empty: true, rows: 0, input: true, add: true });

  await check('Geldige omschrijving', ({ add, tasks }) => {
    add('Boodschappen doen');
    return tasks();
  }, [['Boodschappen doen', false]]);

  await check('Taakvolgorde, taakhandelingen en focus bij herordenen', ({ doc, add, tasks, toggle, remove, key, chooseOrder }) => {
    for (const name of ['A', 'B', 'C', 'D']) add(name);
    toggle(2);
    toggle(0);
    const insertion = tasks();
    const saved = localStorage.getItem(key);
    chooseOrder('open-first');
    const grouped = tasks();
    const storageUnchanged = localStorage.getItem(key) === saved;
    const checkbox = doc.querySelector('#tasks li:last-child input');
    checkbox.focus();
    const taskId = checkbox.closest('li').dataset.id;
    checkbox.click();
    const afterToggle = tasks();
    const focusKept = doc.activeElement.matches('#tasks input') &&
      doc.activeElement.closest('li').dataset.id === taskId;
    add('E');
    const afterAdd = tasks();
    remove(0);
    const afterRemove = tasks();
    chooseOrder('insertion');
    return { insertion, grouped, storageUnchanged, afterToggle, focusKept, afterAdd, afterRemove, restored: tasks() };
  }, {
    insertion: [['A', true], ['B', false], ['C', true], ['D', false]],
    grouped: [['B', false], ['D', false], ['A', true], ['C', true]],
    storageUnchanged: true,
    afterToggle: [['B', false], ['C', false], ['D', false], ['A', true]],
    focusKept: true,
    afterAdd: [['B', false], ['C', false], ['D', false], ['E', false], ['A', true]],
    afterRemove: [['C', false], ['D', false], ['E', false], ['A', true]],
    restored: [['A', true], ['C', false], ['D', false], ['E', false]],
  });

  const insertion = [['A', false], ['B', true], ['C', false]];
  const grouped = [['A', false], ['C', false], ['B', true]];
  const savedTasks = '  [{"id":8,"description":"A","completed":false},{"id":3,"description":"B","completed":true},{"id":1,"description":"C","completed":false}]  ';

  await check('Bestaande taken en beide voorkeuren na herladen', async ({ open, reload, key, orderKey, inputValue }) => {
    localStorage.setItem(key, inputValue);
    const first = await open();
    const initial = [first.order.value, first.tasks(), localStorage.getItem(orderKey)];
    first.chooseOrder('open-first');
    const second = await reload();
    const afterReload = [second.order.value, second.tasks(), localStorage.getItem(orderKey)];
    second.chooseOrder('insertion');
    const third = await reload();
    return [initial, afterReload, [third.order.value, third.tasks(), localStorage.getItem(orderKey)],
      localStorage.getItem(key) === inputValue];
  }, [['insertion', insertion, null], ['open-first', grouped, 'open-first'],
    ['insertion', insertion, 'insertion'], true], savedTasks);

  for (const fault of ['invalid-order', 'order-read-denied']) {
    await check(`Terugval bij ongeldige of onleesbare voorkeur: ${fault}`, async ({ open, key, orderKey, inputValue }) => {
      const [fault, saved] = inputValue;
      localStorage.setItem(key, saved);
      localStorage.setItem(orderKey, fault === 'invalid-order' ? 'unknown' : 'open-first');
      const { doc, order, tasks, toggle, add, remove } = await open(fault);
      const initial = [order.selectedOptions[0].textContent, tasks(),
        [...doc.querySelectorAll('[role=alert]')].every((alert) => alert.hidden)];
      toggle(1);
      const afterToggle = tasks();
      add('D');
      remove(0);
      return [initial, afterToggle, tasks()];
    }, [['Invoegvolgorde', insertion, true], [['A', false], ['B', false], ['C', false]],
      [['B', false], ['C', false], ['D', false]]], [fault, savedTasks]);
  }

  await check('Schrijffout van alleen de voorkeur behoudt selectie en taken', async ({ open, key, orderKey, inputValue }) => {
    localStorage.setItem(key, inputValue);
    localStorage.setItem(orderKey, 'insertion');
    const { doc, order, chooseOrder, tasks } = await open('order-write-denied');
    chooseOrder('open-first');
    const message = doc.querySelector('#task-order-error');
    return [order.value, tasks(), !message.hidden && message.textContent.includes('niet opgeslagen'),
      doc.querySelector('#storage-error').hidden, localStorage.getItem(key) === inputValue,
      localStorage.getItem(orderKey)];
  }, ['insertion', insertion, true, true, true, 'insertion'], savedTasks);

  await check('Leesbare opslag zonder lijst laat de eerste taak toe', ({ doc, add, tasks, key }) => {
    const initial = [localStorage.getItem(key), !doc.querySelector('#empty').hidden];
    add('Lezen');
    return [initial, tasks()];
  }, [[null, true], [['Lezen', false]]]);

  for (const fault of ['corrupt', 'read-denied']) {
    await check(`Laadfout zonder opslagwijziging: ${fault}`, async ({ open, key, orderKey, inputValue }) => {
      const raw = inputValue === 'corrupt'
        ? '  [{ "id": 1, invalid }]  '
        : '  [{"id":1,"description":"Lezen","completed":true}]  ';
      localStorage.setItem(key, raw);
      localStorage.setItem(orderKey, 'insertion');
      const { doc, add, tasks, order, chooseOrder } = await open(inputValue);
      const message = doc.querySelector('#storage-error');
      const afterLoad = localStorage.getItem(key);
      const disabled = doc.querySelector('#description').disabled &&
        doc.querySelector('button[type=submit]').disabled && order.disabled && tasks().length === 0;
      add('Boodschappen doen');
      doc.querySelector('form').dispatchEvent(new doc.defaultView.Event('submit', { cancelable: true }));
      chooseOrder('open-first');
      const afterAdd = localStorage.getItem(key);
      return {
        message: !message.hidden && message.textContent.includes('Laden is mislukt'),
        disabled, tasks: tasks(), calls: doc.defaultView.storageCalls,
        unchanged: afterLoad === raw && afterAdd === raw && localStorage.getItem(orderKey) === 'insertion',
      };
    }, { message: true, disabled: true, tasks: [], calls: [], unchanged: true }, fault);
  }

  await check('Heropenen na tijdelijke leesfout herstelt taken en bediening', async ({ open, key }) => {
    localStorage.setItem(key, JSON.stringify([
      { id: 1, description: 'Lezen', completed: true },
      { id: 2, description: 'Wandelen', completed: false },
    ]));
    const failed = await open('read-denied');
    const blocked = failed.doc.querySelector('button[type=submit]').disabled;
    const recovered = await open();
    const restored = recovered.tasks();
    recovered.toggle(0);
    recovered.toggle(1);
    const toggled = recovered.tasks();
    recovered.remove(0);
    recovered.add('Boodschappen doen');
    return { blocked, restored, toggled, edited: recovered.tasks() };
  }, {
    blocked: true,
    restored: [['Lezen', true], ['Wandelen', false]],
    toggled: [['Lezen', false], ['Wandelen', true]],
    edited: [['Wandelen', true], ['Boodschappen doen', false]],
  });

  for (const fault of ['quota', 'write-denied']) {
    for (const action of ['toevoegen', 'afvinken', 'terugzetten', 'verwijderen']) {
      const completed = action !== 'afvinken';
      await check(`Schrijffout bij ${action}: ${fault}`, async ({ open, key, inputValue }) => {
        const { fault: failure, action: operation, completed: initialStatus } = inputValue;
        const raw = JSON.stringify([{ id: 1, description: 'Lezen', completed: initialStatus }]);
        localStorage.setItem(key, raw);
        const { doc, add, toggle, remove, tasks } = await open(failure);
        if (operation === 'toevoegen') add('Boodschappen doen');
        else if (operation === 'verwijderen') remove(0);
        else toggle(0);
        const message = doc.querySelector('#storage-error');
        return {
          tasks: tasks(),
          input: doc.querySelector('#description').value,
          message: !message.hidden && message.textContent.includes('Lokaal bewaren is mislukt'),
          unchanged: localStorage.getItem(key) === raw,
          calls: doc.defaultView.storageCalls,
        };
      }, {
        tasks: [['Lezen', completed]],
        input: action === 'toevoegen' ? 'Boodschappen doen' : '',
        message: true, unchanged: true, calls: ['setItem'],
      }, { fault, action, completed });
    }
  }

  await check('Toegevoegde taak na herladen', async ({ add, reload }) => {
    add('Boodschappen doen');
    return (await reload()).tasks();
  }, [['Boodschappen doen', false]]);

  await check('Voltooide taak na herladen', async ({ add, toggle, reload }) => {
    add('Lezen');
    toggle(0);
    return (await reload()).tasks();
  }, [['Lezen', true]]);

  await check('Teruggezette taak na herladen', async ({ add, toggle, reload }) => {
    add('Lezen');
    toggle(0);
    toggle(0);
    return (await reload()).tasks();
  }, [['Lezen', false]]);

  await check('Verwijderde taak blijft verwijderd na herladen', async ({ add, remove, reload }) => {
    add('Lezen');
    add('Wandelen');
    remove(0);
    return (await reload()).tasks();
  }, [['Wandelen', false]]);

  await check('Laatste taak blijft verwijderd na herladen', async ({ add, remove, reload, key }) => {
    add('Lezen');
    remove(0);
    const restored = await reload();
    const beforeAdd = restored.tasks();
    const raw = localStorage.getItem(key);
    restored.add('Wandelen');
    return [beforeAdd, raw, restored.tasks()];
  }, [[], '[]', [['Wandelen', false]]]);

  await check('Ongeldige invoer verandert bewaarde lijst niet', async ({ add, toggle, reload, key }) => {
    add('Lezen');
    toggle(0);
    const original = localStorage.getItem(key);
    add('');
    add('   ');
    const restored = await reload();
    return [original === localStorage.getItem(key), restored.tasks()];
  }, [true, [['Lezen', true]]]);

  await check('Gelijknamige taken afzonderlijk beheren tot en met herladen', async ({
    add, toggle, remove, tasks, reload,
  }) => {
    add('Boodschappen doen');
    add('Boodschappen doen');
    toggle(1);
    const before = tasks();
    remove(1);
    return [before, (await reload()).tasks()];
  }, [
    [['Boodschappen doen', false], ['Boodschappen doen', true]],
    [['Boodschappen doen', false]],
  ]);

  await check('Toevoegen aan bestaande lijst', ({ add, toggle, tasks }) => {
    add('Lezen');
    toggle(0);
    add('Wandelen');
    return tasks();
  }, [['Lezen', true], ['Wandelen', false]]);

  for (const [name, value] of [['Leeg veld', ''], ['Alleen spaties', '   ']]) {
    await check(name, ({ doc, add, toggle, tasks, inputValue }) => {
      add('Lezen');
      toggle(0);
      add(inputValue);
      return { tasks: tasks(), error: !doc.querySelector('#input-error').hidden };
    }, { tasks: [['Lezen', true]], error: true }, value);
  }

  await check('Voltooien', ({ add, toggle, tasks }) => {
    add('Lezen');
    add('Wandelen');
    toggle(0);
    return tasks();
  }, [['Lezen', true], ['Wandelen', false]]);

  await check('Terugzetten', ({ add, toggle, tasks }) => {
    add('Lezen');
    toggle(0);
    toggle(0);
    return tasks();
  }, [['Lezen', false]]);

  await check('Status van gelijknamige taken afzonderlijk wijzigen', ({ add, toggle, tasks }) => {
    add('Boodschappen doen');
    add('Boodschappen doen');
    toggle(1);
    const completed = tasks();
    toggle(1);
    return [completed, tasks()];
  }, [
    [['Boodschappen doen', false], ['Boodschappen doen', true]],
    [['Boodschappen doen', false], ['Boodschappen doen', false]],
  ]);

  await check('Een van meerdere taken verwijderen', ({ add, toggle, remove, tasks }) => {
    add('Lezen');
    add('Wandelen');
    toggle(0);
    remove(0);
    return tasks();
  }, [['Wandelen', false]]);

  await check('Laatste taak verwijderen en opnieuw toevoegen', ({ doc, add, remove, tasks }) => {
    add('Lezen');
    remove(0);
    const empty = !doc.querySelector('#empty').hidden && tasks().length === 0;
    add('Wandelen');
    return { empty, tasks: tasks() };
  }, { empty: true, tasks: [['Wandelen', false]] });

  await check('Het voltooide exemplaar van twee gelijknamige taken verwijderen', ({
    add, toggle, remove, tasks,
  }) => {
    add('Boodschappen doen');
    add('Boodschappen doen');
    toggle(1);
    remove(1);
    return tasks();
  }, [['Boodschappen doen', false]]);

  await check('Taken voorbereiden voor een browserherstart', ({ add, toggle, remove, tasks }) => {
    add('Lezen');
    toggle(0);
    add('Wandelen');
    toggle(1);
    toggle(1);
    add('Boodschappen doen');
    remove(2);
    return tasks();
  }, [['Lezen', true], ['Wandelen', false]]);

  await restartBrowser();
  assert.deepEqual(await evaluate(`(${browserActions})(document).tasks()`), [
    ['Lezen', true], ['Wandelen', false],
  ]);
  console.log('OK Omschrijvingen, statussen en verwijdering na volledige Edge-herstart');

  await check('Voorkeur voorbereiden voor een browserherstart', ({ add, toggle, chooseOrder, tasks }) => {
    add('A');
    add('B');
    add('C');
    toggle(1);
    chooseOrder('open-first');
    return tasks();
  }, grouped);
  await restartBrowser();
  assert.deepEqual(await evaluate(`(() => {
    const { order, tasks } = (${browserActions})(document);
    return [order.value, tasks()];
  })()`), ['open-first', grouped]);
  console.log('OK Volgordevoorkeur en taken na volledige Edge-herstart');

  await check('Alleen de gekozen gelijknamige taak wijzigen, met behoud van beide volgordes', async ({
    doc, add, toggle, chooseOrder, tasks, reload, key,
  }) => {
    add('Lezen');
    add('Lezen');
    add('Wandelen');
    toggle(0);
    const original = JSON.parse(localStorage.getItem(key));
    chooseOrder('open-first');
    const target = doc.querySelector('#tasks li:last-child');
    const targetId = target.dataset.id;
    target.querySelector('.task-edit').click();
    const field = doc.querySelector('#edit-task-description');
    const save = doc.querySelector('.task-editor button[type=submit]');
    const initiallyDisabled = save.disabled;
    field.value = 'Hoofdstuk lezen';
    field.dispatchEvent(new doc.defaultView.Event('input'));
    save.click();
    const grouped = tasks();
    const focusRestored = doc.activeElement.matches('.task-edit') &&
      doc.activeElement.closest('li').dataset.id === targetId;
    const editButtonsAvailable = [...doc.querySelectorAll('.task-edit')].every((button) => !button.disabled);
    const expectedStorage = [{ ...original[0], description: 'Hoofdstuk lezen' }, ...original.slice(1)];
    const storageMatches = localStorage.getItem(key) === JSON.stringify(expectedStorage);
    chooseOrder('insertion');
    const insertion = tasks();
    const reopened = await reload();
    return { initiallyDisabled, grouped, insertion, reloaded: reopened.tasks(), focusRestored,
      editButtonsAvailable, storageMatches };
  }, {
    initiallyDisabled: true,
    grouped: [['Lezen', false], ['Wandelen', false], ['Hoofdstuk lezen', true]],
    insertion: [['Hoofdstuk lezen', true], ['Lezen', false], ['Wandelen', false]],
    reloaded: [['Hoofdstuk lezen', true], ['Lezen', false], ['Wandelen', false]],
    focusRestored: true,
    editButtonsAvailable: true,
    storageMatches: true,
  });
  await restartBrowser();
  assert.deepEqual(await evaluate(`(${browserActions})(document).tasks()`), [
    ['Hoofdstuk lezen', true], ['Lezen', false], ['Wandelen', false],
  ]);
  console.log('OK Gewijzigde omschrijving, statussen en volgorde na volledige Edge-herstart');

  for (const [name, fault, draft, message, writes] of [
    ['Lege bewerkinvoer', 'observe', '', 'Vul een taakomschrijving in.', []],
    ['Bewerkinvoer met alleen witruimte', 'observe', '   ', 'Vul een taakomschrijving in.', []],
    ['Bewerken bij geweigerde schrijftoegang', 'write-denied', 'Nieuwe tekst', 'Lokaal bewaren is mislukt. De takenlijst is ongewijzigd.', ['setItem']],
    ['Bewerken bij volle opslag', 'quota', 'Nieuwe tekst', 'Lokaal bewaren is mislukt. De takenlijst is ongewijzigd.', ['setItem']],
  ]) {
    await check(name, async ({ open, key, inputValue }) => {
      const raw = '  [{"id":1,"description":"Lezen","completed":true},{"id":2,"description":"Wandelen","completed":false}]  ';
      localStorage.setItem(key, raw);
      const { doc, tasks } = await open(inputValue.fault);
      doc.querySelector('#tasks li:first-child .task-edit').click();
      const field = doc.querySelector('#edit-task-description');
      const save = doc.querySelector('.task-editor button[type=submit]');
      field.value = inputValue.draft;
      field.dispatchEvent(new doc.defaultView.Event('input'));
      const canSave = !save.disabled;
      save.click();
      const feedback = doc.querySelector('#edit-task-error');
      const result = {
        canSave,
        open: field.isConnected && doc.activeElement === field,
        draft: field.value,
        blocked: doc.querySelector('#tasks li:last-child .task-edit').disabled,
        message: feedback.hidden ? '' : feedback.textContent,
        linked: field.getAttribute('aria-describedby') === feedback.id,
        beforeCancel: tasks(),
        unchanged: localStorage.getItem(key) === raw,
      };
      doc.querySelector('.task-editor button[type=button]').click();
      return { ...result, afterCancel: tasks(), closed: !doc.querySelector('.task-editor'),
        unblocked: !doc.querySelector('#tasks li:last-child .task-edit').disabled,
        writes: doc.defaultView.storageCalls, unchangedAfterCancel: localStorage.getItem(key) === raw };
    }, {
      canSave: true, open: true, draft, blocked: true, message, linked: true,
      beforeCancel: [['Lezen', true], ['Wandelen', false]],
      afterCancel: [['Lezen', true], ['Wandelen', false]],
      unchanged: true, closed: true, unblocked: true, writes, unchangedAfterCancel: true,
    }, { fault, draft });
  }

  await check('Taakhandelingen rond een actieve bewerking', ({ doc, add, toggle, remove, chooseOrder, tasks }) => {
    add('A');
    add('B');
    doc.querySelector('#tasks li:first-child .task-edit').click();
    const field = doc.querySelector('#edit-task-description');
    field.value = 'A aangepast';
    field.dispatchEvent(new doc.defaultView.Event('input'));
    add('C');
    toggle(0);
    chooseOrder('open-first');
    remove(0);
    const currentField = doc.querySelector('#edit-task-description');
    const state = {
      whileEditing: tasks(),
      draft: currentField.value,
      editedRow: currentField.closest('li').querySelector('.task-description').textContent,
      otherEditDisabled: doc.querySelector('#tasks li:first-child .task-edit').disabled,
    };
    doc.querySelector('.task-editor button[type=submit]').click();
    const grouped = tasks();
    chooseOrder('insertion');
    return { ...state, grouped, insertion: tasks(),
      remainingEditsEnabled: [...doc.querySelectorAll('.task-edit')].every(button => !button.disabled) };
  }, {
    whileEditing: [['C', false], ['A', true]],
    draft: 'A aangepast',
    editedRow: 'A',
    otherEditDisabled: true,
    grouped: [['C', false], ['A aangepast', true]],
    insertion: [['A aangepast', true], ['C', false]],
    remainingEditsEnabled: true,
  });

  await check('Lege lijst voorbereiden voor een browserherstart', ({ add, remove, tasks }) => {
    add('Lezen');
    remove(0);
    return tasks();
  }, []);
  await restartBrowser();
  assert.deepEqual(await evaluate(`(() => {
    const page = (${browserActions})(document);
    const empty = !document.querySelector('#empty').hidden && page.tasks().length === 0;
    const savedEmpty = localStorage.getItem(${JSON.stringify(storageKey)}) === '[]';
    page.add('Wandelen');
    return [empty, savedEmpty, page.tasks()];
  })()`), [true, true, [['Wandelen', false]]]);
  console.log('OK Lege lijst en opnieuw toevoegen na volledige Edge-herstart');
  await checkInterface(1366, false);
  await checkInterface(320, true);
} finally {
  socket?.close();
  if (edge?.pid && edge.exitCode === null) {
    const closed = once(edge, 'exit');
    edge.kill();
    await closed;
  }
  const resolvedProfile = await realpath(profile);
  if (dirname(resolvedProfile) !== tempRoot || !basename(resolvedProfile).startsWith('takenlijst-test-')) {
    throw new Error('Het testprofiel ligt buiten de verwachte tijdelijke map.');
  }
  await rm(resolvedProfile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
