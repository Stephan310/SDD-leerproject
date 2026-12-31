import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readdir, readFile, realpath, rm, unlink } from 'node:fs/promises';
import { createServer } from 'node:http';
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
let browserSocket;
let restartNumber = 0;
const storageKey = 'takenlijst:v1';
const legacyOrderKey = 'takenlijst:volgorde';
const stateKey = 'takenlijst:v2';
const taskOrderKey = 'takenlijst:volgorde:v2';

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
      const [port, browserPath] = file.trim().split(/\s+/);
      if (browserPath) {
        const address = `127.0.0.1:${port}`;
        const targets = await fetch(`http://${address}/json/list`, { signal: AbortSignal.timeout(1000) })
          .then((response) => response.json())
          .catch(() => []);
        const page = targets.find((target) => target.url === url);
        if (page) return { page, browserUrl: `ws://${address}${browserPath}` };
      }
    }
    await delay(100);
  }
  throw new Error('De app is niet geopend in de testbrowser.');
}

let commandId = 0;
async function browserCommand(method, params, connection = socket) {
  const id = ++commandId;
  const answer = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      connection.removeEventListener('message', receive);
      reject(new Error(`Geen browserantwoord op opdracht ${id} (socket ${connection.readyState}, browser ${edge.exitCode}).`));
    }, 15000);
    function receive({ data }) {
      const message = JSON.parse(data);
      if (message.id !== id) return;
      clearTimeout(timeout);
      connection.removeEventListener('message', receive);
      if (message.error || message.result?.exceptionDetails) {
        reject(new Error(JSON.stringify(message.error ?? message.result.exceptionDetails)));
      } else {
        resolve(message.result);
      }
    }
    connection.addEventListener('message', receive);
  });
  connection.send(JSON.stringify({ id, method, params }));
  return answer;
}

async function evaluate(expression, connection = socket) {
  const response = await browserCommand('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true,
  }, connection);
  return response.result.value;
}

async function connectToEdge(address) {
  const connection = new WebSocket(address);
  try {
    await once(connection, 'open', { signal: AbortSignal.timeout(10000) });
    return connection;
  } catch (error) {
    connection.close();
    throw error;
  }
}

async function openBrowser(report = () => {}) {
  launchError = undefined;
  edge = spawn(browser, [
    '--headless', '--disable-extensions', '--no-first-run',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, url,
  ], { stdio: 'ignore', windowsHide: true });
  edge.on('error', (error) => { launchError = error; });
  report('nieuw Edge-proces gestart, wachten op DevTools');
  const { page, browserUrl } = await findPage();
  report('DevTools gevonden, WebSockets openen');
  browserSocket = await connectToEdge(browserUrl);
  socket = await connectToEdge(page.webSocketDebuggerUrl);
  report('WebSockets verbonden, wachten op de app');
  for (let attempt = 0; attempt < 30; attempt++) {
    if (await evaluate("document.readyState === 'complete' && !!document.querySelector('#task-form') && !document.querySelector('[aria-busy=true]')")) return;
    await delay(100);
  }
  throw new Error('De app is niet geladen.');
}

async function closeBrowser(report) {
  report('Browser.close versturen naar het browserproces');
  assert.equal(browserSocket.readyState, WebSocket.OPEN, 'De browserverbinding moet open zijn');
  const closed = once(edge, 'exit', { signal: AbortSignal.timeout(30000) });
  browserSocket.send(JSON.stringify({ id: ++commandId, method: 'Browser.close' }));
  const [code, signal] = await closed.catch((error) => {
    throw new Error('Edge is niet volledig afgesloten na Browser.close', { cause: error });
  });
  assert.deepEqual([code, signal], [0, null], 'Edge moet normaal zijn afgesloten');
  report('oud Edge-proces is volledig afgesloten');
  socket?.close();
  browserSocket.close();
}

async function restartBrowser() {
  const number = ++restartNumber;
  const report = (step) => console.log(`Herstart ${number}: ${step}`);
  try {
    await closeBrowser(report);
  } catch (error) {
    throw new Error(`Herstart ${number} is mislukt: ${error.message}`, { cause: error });
  }
  await unlink(portFile).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  report('oude DevTools-poort verwijderd');
  await openBrowser(report);
  report('app heropend in hetzelfde tijdelijke profiel');
}

async function waitForStorage(view = window) {
  for (let attempt = 0; attempt < 250; attempt++) {
    if (!view.document.querySelector('[aria-busy="true"]')) return;
    await new Promise(resolve => view.setTimeout(resolve, 20));
  }
  throw new Error('De opslagbewerking werd niet voltooid.');
}

async function fixtureState(operation = 'read', value) {
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open('takenlijst', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('toestand');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('toestand', operation === 'read' ? 'readonly' : 'readwrite');
      const store = transaction.objectStore('toestand');
      const request = operation === 'read' ? store.get('takenlijst')
        : operation === 'write' ? store.put(value, 'takenlijst') : store.delete('takenlijst');
      transaction.oncomplete = () => resolve(request.result ?? null);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

function browserActions(doc, wait = waitForStorage) {
    const settled = () => wait(doc.defaultView);
    const add = async (value, rubricId = 'niet-ingedeeld') => {
      const form = doc.querySelector('#task-form');
      if (form.hidden) doc.querySelector(`[data-rubric-id="${rubricId}"] .task-add`)?.click();
      if (!form.hidden) {
        doc.querySelector('#description').value = value;
        form.querySelector('button[type=submit]').click();
      }
      await settled();
    };
    const toggle = async (index) => {
      doc.querySelectorAll('#tasks input[type=checkbox]')[index].click();
      await settled();
    };
    const remove = async (index) => {
      doc.querySelectorAll('#tasks .task-remove')[index].click();
      await settled();
    };
    const tasks = () => Array.from(doc.querySelectorAll('#tasks li'), (row) => [
      row.querySelector('.task-description').textContent,
      row.querySelector('input').checked,
    ]);
    const order = doc.querySelector('#task-order');
    const chooseOrder = async (value) => {
      order.value = value;
      order.dispatchEvent(new doc.defaultView.Event('change'));
      await settled();
    };
    const search = (text) => {
      doc.querySelector('#open-search').click();
      const input = doc.querySelector('#task-search');
      input.value = text;
      input.dispatchEvent(new doc.defaultView.Event('input'));
    };
    const clock = moment => {
      const win = doc.defaultView;
      const RealDate = Date;
      win.Date = class extends RealDate {
        constructor(...args) { super(...(args.length ? args : [moment])); }
        static now() { return RealDate.parse(moment); }
      };
      win.dispatchEvent(new win.Event('pageshow'));
    };
    return { doc, add, toggle, remove, tasks, order, chooseOrder, settled, search, clock };
}

function rubricSummary(doc) {
  return [...doc.querySelectorAll('.rubric')].map((section) => [
    section.querySelector('.rubric-name').textContent,
    section.querySelector('.rubric-heading').dataset.color,
    section.querySelector('.rubric-toggle').getAttribute('aria-expanded'),
    section.querySelector('.rubric-open').textContent,
    section.querySelector('.rubric-completed').textContent,
    [...section.querySelectorAll('li .task-description')].map((row) => row.textContent),
    section.querySelector('.rubric-tasks').hidden,
  ]);
}

function traceTaskStorage(name) {
  const entries = [];
  const record = (step, details = {}) => {
    entries.push({ tab: name, time: performance.timeOrigin + performance.now(), step, ...details });
  };
  function summarize(state) {
    return state === undefined ? null : {
      revision: state.revision,
      tasks: state.tasks.map(({ id, description }) => [id, description]),
    };
  }
  const { get, put } = IDBObjectStore.prototype;
  const transaction = IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction = function (...args) {
    const active = transaction.apply(this, args);
    if (args[1] === 'readwrite') {
      active.addEventListener('complete', () => record('transactie voltooid'));
      active.addEventListener('abort', () => record('transactie afgebroken'));
    }
    return active;
  };
  IDBObjectStore.prototype.get = function (key) {
    const request = get.call(this, key);
    if (this.name === 'toestand' && this.transaction.mode === 'readwrite') {
      request.addEventListener('success', () => record('gelezen in schrijftransactie', { state: summarize(request.result) }));
    }
    return request;
  };
  IDBObjectStore.prototype.put = function (value, key) {
    if (this.name === 'toestand') record('kandidaat schrijven', { state: summarize(value) });
    return put.call(this, value, key);
  };
  window.taskStorageProbe = {
    entries,
    add: (value) => {
      document.querySelector('[data-rubric-id="niet-ingedeeld"] .task-add').click();
      const field = document.querySelector('#description');
      const message = document.querySelector('#storage-error');
      field.value = value;
      record('toevoegen', { value });
      return new Promise((resolve) => {
        const observer = new MutationObserver(() => {
          if (field.value && message.hidden) return;
          observer.disconnect();
          const result = { success: field.value === '', draft: field.value,
            message: message.hidden ? '' : message.textContent,
            visible: [...document.querySelectorAll('#tasks .task-description')].map(row => row.textContent) };
          record('uitkomst in formulier', result);
          resolve(result);
        });
        observer.observe(document.querySelector('main'), { attributes: true, childList: true, subtree: true });
        document.querySelector('#task-form button[type=submit]').click();
      });
    },
  };
}


async function withSecondTab(run) {
  const { targetId } = await browserCommand('Target.createTarget', { url }, browserSocket);
  let second;
  try {
    const port = Number((await readFile(portFile, 'utf8')).split(/\s/)[0]);
    const address = `http://127.0.0.1:${port}/json/list`;
    let target;
    for (let retry = 0; retry < 30 && !target; retry++) {
      const response = await fetch(address, { signal: AbortSignal.timeout(2000) });
      target = (await response.json()).find((entry) => entry.id === targetId);
      if (!target) await delay(100);
    }
    assert.ok(target, 'Tweede Edge-tabblad is beschikbaar');
    second = await connectToEdge(target.webSocketDebuggerUrl);
    return await run([socket, second]);
  } finally {
    second?.close();
    await browserCommand('Target.closeTarget', { targetId }, browserSocket);
  }
}

async function reloadTab(connection) {
  const previousLoad = await evaluate('performance.timeOrigin', connection);
  await browserCommand('Page.reload', { ignoreCache: true }, connection);
  for (let retry = 0; retry < 50; retry++) {
    const ready = await evaluate(`performance.timeOrigin !== ${previousLoad} &&
      document.readyState === 'complete' && typeof storedRevision !== 'undefined' &&
      !document.querySelector('[aria-busy=true]')`, connection);
    if (ready) return;
    await delay(100);
  }
  throw new Error('Het tabblad is niet herladen.');
}

async function checkTabWrites({ concurrent, attempt = 1 }) {
  await withSecondTab(async (tabs) => {
    const labels = ['Testtaak A', 'Testtaak B'];
    const seed = {
      version: 2, revision: 1, initialOrder: 'insertion',
      rubrics: [{ id: 'niet-ingedeeld', name: 'Niet ingedeeld', color: 'gray', collapsed: false }],
      tasks: [],
    };
    await evaluate(`(${fixtureState})('write', ${JSON.stringify(seed)})`);
    async function reloadWithProbe(connection, index) {
      await reloadTab(connection);
      await evaluate(`(${traceTaskStorage})(${JSON.stringify(index === 0 ? 'A' : 'B')})`, connection);
    }
    for (const [index, connection] of tabs.entries()) {
      await reloadWithProbe(connection, index);
    }
    assert.deepEqual(await Promise.all(tabs.map(connection => evaluate('storedRevision', connection))), [1, 1]);
    const add = (index) => evaluate(`taskStorageProbe.add(${JSON.stringify(labels[index])})`, tabs[index]);
    let outcomes;
    if (concurrent) {
      outcomes = await Promise.all([add(0), add(1)]);
    } else {
      const first = await add(0);
      await reloadWithProbe(tabs[1], 1);
      assert.equal(await evaluate('storedRevision', tabs[1]), 2);
      outcomes = [first, await add(1)];
    }
    const observed = (await Promise.all(tabs.map(connection => evaluate('taskStorageProbe.entries', connection)))).flat();
    console.log(`Opslagproef ${attempt} (${concurrent ? 'gelijktijdig' : 'na herladen'})`);
    for (const entry of observed.sort((a, b) => a.time - b.time)) {
      const { time, ...details } = entry;
      console.log(JSON.stringify({ ms: Math.round(time - observed[0].time), ...details }));
    }
    for (const [index, connection] of tabs.entries()) await reloadWithProbe(connection, index);
    const reloaded = await Promise.all(tabs.map(connection => evaluate(`(${browserActions})(document, ${waitForStorage}).tasks()`, connection)));
    console.log(`Na herladen: ${JSON.stringify(reloaded)}`);
    assert.deepEqual(reloaded[0], reloaded[1]);
    for (const [index, tab] of ['A', 'B'].entries()) {
      const events = observed.filter(entry => entry.tab === tab);
      const read = events.findIndex(entry => entry.step === 'gelezen in schrijftransactie');
      const write = events.findIndex(entry => entry.step === 'kandidaat schrijven');
      const complete = events.findIndex(entry => entry.step === 'transactie voltooid');
      assert.ok(read >= 0);
      if (outcomes[index].success) {
        assert.ok(read < write && write < complete && complete < events.findIndex(entry => entry.step === 'uitkomst in formulier'));
      } else {
        assert.equal(write, -1, 'Een geweigerde bewerking schrijft niets');
      }
    }
    const saved = reloaded[0].map(([description]) => description).sort();
    const acknowledged = outcomes.flatMap((outcome, index) => outcome.success ? [labels[index]] : []);
    assert.equal(acknowledged.length, concurrent ? 1 : 2);
    assert.deepEqual(saved, acknowledged, 'Alle als geslaagd gemelde toevoegingen blijven opgeslagen');
    for (const [index, outcome] of outcomes.entries()) {
      if (outcome.success) continue;
      assert.equal(outcome.draft, labels[index]);
      assert.match(outcome.message, /ander tabblad.*niet opgeslagen/);
    }
    if (!concurrent) assert.deepEqual(saved, labels, 'Twee geslaagde toevoegingen blijven allebei bewaard');
    console.log('OK Opgeslagen taken komen overeen met beide formulieruitkomsten');
  });
}

async function checkEditConflict(choice, filtered = false) {
  await withSecondTab(async ([tabA, tabB]) => {
    const seed = {
      version: 2, revision: 1, initialOrder: 'insertion',
      rubrics: [{ id: 'niet-ingedeeld', name: 'Niet ingedeeld', color: 'gray', collapsed: false }],
      tasks: [{ id: 1, description: 'Melk kopen', completed: false, rubricId: 'niet-ingedeeld' }],
    };
    const stored = () => evaluate(`(${fixtureState})()`);
    const act = (tab, action) => evaluate(`(async () => {
      ${action}
      await (${waitForStorage})();
    })()`, tab);
    const enter = (tab, value) => act(tab, `
      document.querySelector('.task-edit').click();
      const field = document.querySelector('.task-editor input');
      field.value = ${JSON.stringify(value)};
      field.dispatchEvent(new Event('input'));
    `);
    const submit = (tab) => act(tab, "document.querySelector('.task-editor button[type=submit]').click();");
    const readConflict = () => evaluate(`[
      document.querySelector('#edit-task-error')?.textContent,
      document.querySelector('[data-conflict=stored]')?.textContent,
      document.querySelector('[data-conflict=draft]')?.textContent
    ]`, tabB);
    const choose = (label) => act(tabB, `
      Array.from(document.querySelectorAll('.edit-conflict button'))
        .find(button => button.textContent === ${JSON.stringify(label)}).click();
    `);
    await evaluate(`(${fixtureState})('write', ${JSON.stringify(seed)})`);
    await reloadTab(tabA);
    await reloadTab(tabB);
    if (filtered) await act(tabB, `(${browserActions})(document, ${waitForStorage}).search('melk');`);
    await enter(tabA, 'Havermelk kopen');
    await enter(tabB, 'Melk en brood kopen');
    assert.deepEqual(await Promise.all([tabA, tabB].map((tab) => evaluate('storedRevision', tab))), [1, 1]);
    await submit(tabA);
    const afterA = await stored();
    assert.equal(afterA.tasks[0].description, 'Havermelk kopen');
    await submit(tabB);
    const [message, latest, draft] = await readConflict();
    assert.match(message, /ander tabblad.*niet opgeslagen/);
    assert.match(latest, /Havermelk kopen/);
    assert.match(draft, /Melk en brood kopen/);
    assert.deepEqual(await stored(), afterA);
    if (choice === 'nieuw conflict') {
      await enter(tabA, 'Yoghurt kopen');
      await submit(tabA);
      const afterLatest = await stored();
      await choose('Eigen concept opslaan');
      const repeated = await readConflict();
      assert.match(repeated[0], /ander tabblad.*niet opgeslagen/);
      assert.match(repeated[1], /Yoghurt kopen/);
      assert.match(repeated[2], /Melk en brood kopen/);
      assert.deepEqual(await stored(), afterLatest);
    }
    if (filtered) {
      assert.equal(await evaluate("document.querySelector('#clear-search').disabled", tabB), true);
    }
    const keep = choice === 'behouden';
    await choose(keep ? 'Opgeslagen tekst behouden' : 'Eigen concept opslaan');
    assert.equal(await evaluate("Boolean(document.querySelector('.task-editor'))", tabB), false);
    const expected = keep ? 'Havermelk kopen' : 'Melk en brood kopen';
    assert.equal(await evaluate("document.querySelector('[data-id=\"1\"] .task-description').textContent", tabB), expected);
    if (filtered) {
      assert.deepEqual(await evaluate("[document.querySelector('#task-search').value, document.querySelector('#search-status').textContent, document.querySelector('#clear-search').disabled]", tabB),
        ['melk', '1 taak gevonden.', false]);
    }
    if (keep) assert.deepEqual(await stored(), afterA);
    for (const tab of [tabA, tabB]) {
      await reloadTab(tab);
      const tasks = await evaluate(`(${browserActions})(document, ${waitForStorage}).tasks()`, tab);
      assert.deepEqual(tasks, [[expected, false]]);
    }
    console.log(`OK Taakconflict in twee tabbladen${filtered ? ' met zoekfilter' : ''}: ${choice}`);
  });
}

function instrumentStorage(fault, orderKey) {
  const storage = Storage.prototype;
  const getItem = storage.getItem;
  window.storageCalls = [];
  storage.getItem = function (key) {
    if (fault === 'legacy-read-denied' && key === 'takenlijst:volgorde' || fault === 'read-denied' || fault === 'phase-one-read-denied' && key === 'takenlijst:v2' ||
        (fault === 'order-read-denied' && key === orderKey)) {
      throw new DOMException('Leestoegang geweigerd', 'SecurityError');
    }
    return getItem.call(this, key);
  };
  for (const method of ['setItem', 'removeItem', 'clear']) {
    const original = storage[method];
    storage[method] = function (...args) {
      window.storageCalls.push(method);
      if (fault === 'order-write-denied' && args[0] === orderKey) {
        throw new DOMException('Schrijftoegang geweigerd', 'SecurityError');
      }
      return original.apply(this, args);
    };
  }
  const { get, put } = IDBObjectStore.prototype;
  IDBObjectStore.prototype.get = function (...args) {
    if (fault === 'state-read-denied') throw new DOMException('Leestoegang geweigerd', 'SecurityError');
    return get.apply(this, args);
  };
  IDBObjectStore.prototype.put = function (...args) {
    window.storageCalls.push('put');
    if (fault === 'order-write-denied' && args[0].initialOrder !== window.expectedOrder) throw new DOMException('Schrijftoegang geweigerd', 'SecurityError');
    if (fault === 'quota') throw new DOMException('Opslag vol', 'QuotaExceededError');
    if (fault === 'write-denied') throw new DOMException('Schrijftoegang geweigerd', 'SecurityError');
    const request = put.apply(this, args);
    if (fault === 'abort-after-put') {
      const transaction = this.transaction;
      request.addEventListener('success', () => transaction.abort());
    }
    return request;
  };
}

async function check(name, run, expected, inputValue = null) {
  const result = await evaluate(`(async () => {
    const key = ${JSON.stringify(storageKey)};
    const stateKey = ${JSON.stringify(stateKey)};
    const orderKey = ${JSON.stringify(taskOrderKey)};
    const legacyOrderKey = ${JSON.stringify(legacyOrderKey)};
    const wait = ${waitForStorage};
    const fixture = ${fixtureState};
    const summarizeRubrics = ${rubricSummary};
    document.querySelector('#test-frame')?.remove();
    localStorage.removeItem(key);
    localStorage.removeItem(orderKey);
    localStorage.removeItem(legacyOrderKey);
    localStorage.removeItem(stateKey);
    await fixture('clear');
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
      await wait(frame.contentWindow);
      return (${browserActions})(frame.contentDocument, wait);
    }
    async function reload() {
      const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
      frame.contentWindow.location.reload();
      await loaded;
      await wait(frame.contentWindow);
      return (${browserActions})(frame.contentDocument, wait);
    }
    return (${run})({
      ...await open(), open, reload, key, stateKey, orderKey, legacyOrderKey, summarizeRubrics, fixture,
      inputValue: ${JSON.stringify(inputValue)},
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
    localStorage.removeItem(${JSON.stringify(legacyOrderKey)});
    localStorage.removeItem(${JSON.stringify(stateKey)});
    await (${fixtureState})('clear');
    const frame = document.createElement('iframe');
    frame.id = 'interface-frame';
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0';
    frame.src = '/';
    const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    document.body.append(frame);
    await loaded;
    await (${waitForStorage})(frame.contentWindow);
  })()`);

  const inFrame = (run, value = null) => evaluate(`(${run})(
    document.querySelector('#interface-frame').contentDocument, ${JSON.stringify(value)}
  )`);
  const settle = () => evaluate(`(${waitForStorage})(document.querySelector('#interface-frame').contentWindow)`);
  async function key(key, code, windowsVirtualKeyCode, modifiers = 0) {
    const common = { key, code, windowsVirtualKeyCode, modifiers };
    const text = code === 'Enter' ? '\r' : code === 'Space' ? ' ' : undefined;
    await browserCommand('Input.dispatchKeyEvent', {
      ...common, type: text ? 'keyDown' : 'rawKeyDown', text,
    });
    await browserCommand('Input.dispatchKeyEvent', { ...common, type: 'keyUp' });
    await settle();
  }
  async function tabThroughDeadline() {
    const controls = new Set();
    for (let i = 0; i < 15; i++) {
      const current = await inFrame(doc => {
        const field = doc.activeElement;
        return field.closest('.deadline-fields') ? field.id || field.textContent : null;
      });
      if (!current) break;
      controls.add(current);
      await key('Tab', 'Tab', 9);
    }
    assert.deepEqual([...controls], ['edit-date', 'edit-time', 'Deadline wissen']);
  }
  async function tap(selector, edge = false) {
    const point = await inFrame((doc, { selector, edge }) => {
      const target = doc.querySelector(selector);
      target.scrollIntoView({ block: 'nearest' });
      const rect = target.getBoundingClientRect();
      return { x: rect.left + (edge ? 3 : rect.width / 2), y: rect.top + (edge ? 3 : rect.height / 2) };
    }, { selector, edge });
    await browserCommand('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await browserCommand('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await settle();
  }
  async function addText(text) {
    if (touch) await tap('#tasks .task-add');
    else {
      await inFrame(doc => doc.querySelector('#tasks .task-add').focus());
      await key('Enter', 'Enter', 13);
    }
    assert.equal(await inFrame(doc => doc.activeElement.id), 'description');
    await browserCommand('Input.insertText', { text });
    if (touch) await tap('#task-form button[type=submit]');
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

  if (!touch) {
    await inFrame(doc => { doc.body.tabIndex = -1; doc.body.focus(); });
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame(doc => doc.activeElement.id), 'toggle-task-ordering');
    for (const category of ['Verlopen', 'Vandaag', 'Morgen']) {
      await key('Tab', 'Tab', 9);
      assert.equal(await inFrame(doc => doc.activeElement.dataset.status), category);
      await key('Enter', 'Enter', 13);
      assert.equal(await inFrame(doc => doc.activeElement.getAttribute('aria-pressed')), 'true');
      await key(' ', 'Space', 32);
      assert.equal(await inFrame(doc => doc.activeElement.getAttribute('aria-pressed')), 'false');
    }
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame(doc => doc.activeElement.id), 'task-order');
  }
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
    selected: 'Eigen volgorde',
    options: ['Eigen volgorde', 'Open taken eerst'],
    reachable: true,
  });
  if (touch) {
    await tap('#task-order');
    assert.equal(await inFrame((doc) => doc.activeElement.id), 'task-order');
    await key('Escape', 'Escape', 27);
  }
  const short = 'Lezen';
  const long = 'Een lange taakomschrijving met meerdere woorden en een lang woord: ' + 'Wandelroute'.repeat(20);
  await addText(short);
  await addText(long);

  assert.deepEqual(await inFrame(doc => [doc.querySelector('#search-panel').hidden,
    doc.querySelector('#open-search').getAttribute('aria-label')]), [true, 'Taken zoeken']);
  if (touch) await tap('#open-search');
  else {
    await inFrame(doc => doc.querySelector('#open-search').focus());
    await key('Enter', 'Enter', 13);
  }
  assert.equal(await inFrame(doc => doc.activeElement.id), 'task-search');
  await browserCommand('Input.insertText', { text: 'wandelroute'.repeat(8) });
  assert.equal((await rows()).length, 1);
  assert.ok(await noOverflow());
  assert.deepEqual(await inFrame(doc => [doc.activeElement.selectionStart, doc.querySelector('#search-status').textContent]),
    [88, '1 taak gevonden.']);
  if (touch) {
    assert.equal(await inFrame(doc => {
      const [clear, close] = [...doc.querySelectorAll('#search-panel button')].map(button => button.getBoundingClientRect());
      return clear.top === close.top && [clear, close].every(rect => rect.height >= 44 && rect.width >= 44);
    }), true);
    await tap('#clear-search');
  } else {
    await key('Tab', 'Tab', 9);
    await key('Enter', 'Enter', 13);
  }
  assert.equal(await inFrame(doc => doc.activeElement.id), 'task-search');
  assert.equal((await rows()).length, 2);
  await browserCommand('Input.insertText', { text: 'xyz' });
  assert.equal((await rows()).length, 0);
  if (touch) await tap('#close-search');
  else await key('Escape', 'Escape', 27);
  assert.deepEqual(await inFrame(doc => [doc.activeElement.id, doc.querySelector('#search-panel').hidden]),
    ['open-search', true]);
  assert.equal((await rows()).length, 2);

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
    await inFrame(doc => doc.querySelector('#task-order').focus());
    assert.equal(await inFrame((doc) => doc.activeElement.id), 'task-order');
    await key('ArrowDown', 'ArrowDown', 40);
    assert.equal(await inFrame((doc) => doc.activeElement.selectedOptions[0].textContent), 'Open taken eerst');
    await key('ArrowUp', 'ArrowUp', 38);
    assert.equal(await inFrame((doc) => doc.activeElement.selectedOptions[0].textContent), 'Eigen volgorde');
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame(doc => doc.activeElement.id), 'open-search');
    await key('Tab', 'Tab', 9);
    await key('Tab', 'Tab', 9);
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
  if (touch) await tap('#undo');
  else {
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame(doc => doc.activeElement.id), 'undo');
    await key('Enter', 'Enter', 13);
  }
  assert.deepEqual(await rows(), [{ text: long, checked: false, struck: false }]);
  assert.equal(await inFrame(doc => doc.activeElement.className), 'task-edit');
  await inFrame(doc => doc.querySelector('.task-remove').click());
  await settle();
  console.log(`OK Interface ${width} CSS-pixels, ${touch ? 'aanraking' : 'toetsenbord'} en uitlijning`);

  const markup = '<b>Taak & tekst</b>';
  await addText(markup);
  assert.deepEqual(await inFrame((doc) => {
    const text = doc.querySelector('.task-description');
    return [text.textContent, text.childElementCount];
  }), [markup, 0]);
  console.log(`OK Markup letterlijk weergegeven bij ${width} CSS-pixels`);

  await addText(long);
  await inFrame((doc) => doc.querySelector('#tasks li:last-child input[type=checkbox]').click());
  await settle();
  const beforeEdit = await evaluate(`(${fixtureState})()`);
  await inFrame((doc) => {
    const view = doc.defaultView;
    view.editStorageCalls = [];
    const put = view.IDBObjectStore.prototype.put;
    view.IDBObjectStore.prototype.put = function (...args) {
      view.editStorageCalls.push('put');
      return put.apply(this, args);
    };
  });
  assert.deepEqual(await inFrame((doc) => [...doc.querySelectorAll('.task-edit')].map((button) => [
    button.getAttribute('aria-label'), button.nextElementSibling.className, button.disabled,
  ])), [['Taak bewerken', 'task-remove', false], ['Taak bewerken', 'task-remove', false]]);
  if (touch) await tap('#tasks li:first-child .task-edit');
  else {
    await inFrame(doc => doc.querySelector('#tasks .task-add').focus());
    for (let step = 0; step < 2; step++) await key('Tab', 'Tab', 9);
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
  if (touch) await tap('.task-editor-actions button[type=button]');
  else {
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame(doc => doc.activeElement.id), 'edit-task-rubric');
    await key('Tab', 'Tab', 9);
    await tabThroughDeadline();
    assert.equal(await inFrame((doc) => doc.activeElement.textContent), 'Opslaan');
    await key('Tab', 'Tab', 9);
    assert.equal(await inFrame((doc) => doc.activeElement.textContent), 'Annuleren');
    await key('Enter', 'Enter', 13);
  }
  assert.equal(await inFrame((doc) => doc.activeElement.matches('#tasks li:first-child .task-edit')), true);
  assert.deepEqual((await rows())[0], { text: markup, checked: false, struck: false });
  assert.deepEqual(await evaluate(`(${fixtureState})()`), beforeEdit);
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
    await key('Tab', 'Tab', 9);
    await tabThroughDeadline();
    assert.equal(await inFrame((doc) => doc.activeElement.textContent), 'Opslaan');
    await key('Enter', 'Enter', 13);
    assert.equal(await inFrame((doc) => doc.activeElement.matches('#tasks li:last-child .task-edit')), true);
    assert.deepEqual((await rows())[1], { text: 'Bijgewerkt met toetsenbord', checked: true, struck: true });
  }
  console.log(`OK Bewerken en annuleren bij ${width} CSS-pixels, ${touch ? 'aanraking' : 'toetsenbord'}`);
  const longRubric = 'Rubrieknaam'.repeat(22);
  if (touch) {
    await tap('.task-editor-actions button[type=button]');
    await tap('#add-rubric');
  } else {
    await inFrame(doc => doc.querySelector('#add-rubric').focus());
    await key('Enter', 'Enter', 13);
  }
  assert.equal(await inFrame(doc => doc.activeElement.id), 'rubric-name');
  await browserCommand('Input.insertText', { text: longRubric });
  if (touch) {
    await tap('#save-rubric');
    await tap('#manage-rubrics');
  } else {
    await key('Enter', 'Enter', 13);
    await inFrame(doc => doc.querySelector('#manage-rubrics').focus());
    await key('Enter', 'Enter', 13);
  }
  assert.equal(await inFrame(doc => doc.querySelector('#managed-rubrics li:last-child strong').textContent), longRubric);
  assert.ok(await noOverflow());
  if (!touch) {
    await inFrame(doc => doc.querySelector('#managed-rubrics li:first-child [data-action=down]').focus());
    await key('Enter', 'Enter', 13);
    assert.deepEqual(await inFrame(doc => [
      doc.querySelector('#managed-rubrics li:first-child strong').textContent,
      doc.activeElement.closest('li')?.dataset.rubricId,
    ]), [longRubric, 'niet-ingedeeld']);
  } else {
    assert.equal(await inFrame(doc => [...doc.querySelectorAll('#managed-rubrics li:last-child button, #managed-rubrics li:last-child select')]
      .every(control => {
        const bounds = control.getBoundingClientRect();
        return bounds.height >= 44 && bounds.left >= 0 && bounds.right <= doc.documentElement.clientWidth;
      })), true);
  }
  console.log(`OK Rubriekbeheer bij ${width} CSS-pixels, ${touch ? 'aanraking en lange naam' : 'toetsenbord en focus na herschikken'}`);
  await evaluate("document.querySelector('#interface-frame').remove()");
}

async function checkSearch() {
  const state = {
    version: 2, revision: 1, initialOrder: 'insertion',
    rubrics: [
      { id: 'niet-ingedeeld', name: 'Niet ingedeeld', color: 'gray', collapsed: false },
      { id: 'werk', name: 'Werk', color: 'green', collapsed: true },
      { id: 'thuis', name: 'Thuis', color: 'blue', collapsed: true },
      { id: 'leeg', name: 'Melk', color: 'gray', collapsed: false },
    ],
    tasks: [
      { id: 1, description: 'Melk kopen', completed: true, rubricId: 'werk' },
      { id: 2, description: 'Werkplan.', completed: false, rubricId: 'werk' },
      { id: 3, description: 'Melk kopen', completed: false, rubricId: 'werk' },
      { id: 4, description: 'Melk halen', completed: false, rubricId: 'thuis' },
    ],
  };
  await check('Woorddelen, beide velden, dubbelen, lege rubrieken en herstel', async ({
    open, fixture, inputValue, summarizeRubrics, orderKey,
  }) => {
    await fixture('write', inputValue);
    const { doc, search } = await open('observe');
    const ids = text => {
      search(text);
      return [...doc.querySelectorAll('#tasks li')].map(row => Number(row.dataset.id));
    };
    const filtered = ids('  KOP   wEr MEL mel  ');
    const counts = summarizeRubrics(doc);
    const cases = ['werk', 'melk', 'THU hal', '.', 'melk plan', '   '].map(ids);
    return [filtered, counts, cases, summarizeRubrics(doc).map(r => r.slice(2, 5)),
      doc.defaultView.storageCalls, localStorage.getItem(orderKey), await fixture()];
  }, [[1, 3], [['Werk', 'green', 'true', '○ 1', '✓ 1', ['Melk kopen', 'Melk kopen'], false]],
    [[1, 2, 3], [1, 3, 4], [4], [2], [], [1, 2, 3, 4]],
    [['true', '○ 0', '✓ 0'], ['false', '○ 2', '✓ 1'], ['false', '○ 1', '✓ 0'], ['true', '○ 0', '✓ 0']],
    [], null, state], state);

  await check('Geen resultaten, lege lijst en leesfout', async ({ doc, search, open }) => {
    search('niets');
    const result = [doc.querySelector('#empty').hidden, doc.querySelector('#search-status').textContent];
    doc.querySelector('#clear-search').click();
    const failed = (await open('state-read-denied')).doc;
    return [...result, doc.querySelector('#empty').hidden, doc.querySelector('.task-add').disabled,
      failed.querySelector('#open-search').disabled, failed.querySelector('#storage-error').hidden,
      failed.querySelector('#search-status').textContent, failed.defaultView.storageCalls];
  }, [true, '0 taken gevonden. Probeer een andere zoekopdracht.', false, false, true, false, '', []]);

  await check('Toevoegen en concepten bij actief zoeken', async ({ open, fixture, inputValue }) => {
    await fixture('write', inputValue);
    const { doc, search, add, tasks } = await open();
    const get = selector => doc.querySelector(selector);
    search('werk melk');
    get('.task-add').click();
    get('#description').value = 'Concept';
    const locked = () => ['#open-search', '#task-search', '#clear-search', '#close-search'].every(s => get(s).disabled);
    const result = [locked()];
    get('#clear-search').click();
    get('#close-search').click();
    result.push(get('#description').value, get('#task-search').value);
    get('#cancel-add-task').click();
    await add('Brood', 'werk');
    result.push(get('#search-status').textContent);
    await add('Melk halen', 'werk');
    result.push(tasks().length, get('#search-status').textContent);
    get('#add-rubric').click();
    get('#rubric-name').value = 'Naam';
    result.push(locked());
    get('#cancel-rubric').click();
    get('#clear-search').click();
    return [...result, tasks().map(t => t[0]), get('[data-rubric-id="werk"] ul').hidden, locked()];
  }, [true, 'Concept', 'werk melk', '2 taken gevonden. Taak opgeslagen, maar deze valt buiten de zoekresultaten.',
    3, '3 taken gevonden.', true, ['Melk kopen', 'Werkplan.', 'Melk kopen', 'Brood', 'Melk halen', 'Melk halen'], true, false], state);

  await check('Beheer houdt filter vast bij hernoemen en verwijderen', async ({ open, fixture, inputValue }) => {
    await fixture('write', inputValue);
    const { doc, search, settled, tasks } = await open();
    const click = selector => doc.querySelector(selector).click();
    search('werk');
    click('#manage-rubrics');
    const count = doc.querySelectorAll('#managed-rubrics li').length;
    click('[data-action=rename]');
    doc.querySelector('#rubric-name').value = 'Kantoor';
    click('#save-rubric');
    await settled();
    click('#manage-rubrics');
    const renamed = tasks();
    click('#manage-rubrics');
    click('[data-action=delete]');
    click('#save-rubric');
    await settled();
    click('#manage-rubrics');
    return [count, renamed, tasks(), doc.querySelector('.rubric-name').textContent, doc.querySelector('#task-search').value];
  }, [4, [['Werkplan.', false]], [['Werkplan.', false]], 'Niet ingedeeld', 'werk'], state);

  await check('Bewerken, verplaatsen en laatste treffer verwijderen', async ({ open, fixture, inputValue, reload }) => {
    await fixture('write', inputValue);
    const { doc, search, settled, remove } = await open();
    const get = selector => doc.querySelector(selector);
    const edit = async (field, value) => {
      get('.task-edit').click();
      const input = get(field);
      input.value = value;
      input.dispatchEvent(new Event(field === '#edit-task-rubric' ? 'change' : 'input'));
      get('.task-editor [type=submit]').click();
      await settled();
    };
    search('kop');
    get('.task-edit').click();
    const draft = get('#edit-task-description');
    draft.value = 'Annuleren';
    draft.dispatchEvent(new Event('input'));
    get('#close-search').click();
    const protectedDraft = [get('#close-search').disabled, draft.value, get('#task-search').value];
    get('.task-editor-actions button[type=button]').click();
    const afterCancel = get('.task-description').textContent;
    await edit('#edit-task-rubric', 'thuis');
    const result = [protectedDraft, afterCancel, doc.activeElement.closest('li').dataset.id, get('[data-rubric-id="thuis"] ul').hidden,
      (await fixture()).tasks.map(t => [t.id, t.completed])];
    await edit('#edit-task-description', 'Mail');
    result.push(get('#search-status').textContent, doc.activeElement.id);
    await remove(0);
    result.push(doc.activeElement.id, get('#tasks').childElementCount, get('#empty').hidden);
    search('werk mail');
    await edit('#edit-task-rubric', 'thuis');
    result.push(get('#tasks li'), doc.activeElement.id);
    const restored = (await reload()).doc;
    return [...result, restored.querySelector('#search-panel').hidden, restored.querySelector('#task-search').value,
      restored.querySelector('[data-rubric-id="thuis"] ul').hidden, (await fixture()).tasks.map(t => t.id)];
  }, [[true, 'Annuleren', 'kop'], 'Melk kopen', '1', false, [[2, false], [3, false], [4, false], [1, true]], '1 taak gevonden. De taak valt buiten de zoekresultaten.', 'task-search',
    'task-search', 0, true, null, 'task-search', true, '', true, [2, 4, 3]], state);

  await check('Geweigerde opslag houdt filter en concept intact', async ({ open, fixture, inputValue }) => {
    await fixture('write', inputValue);
    const { doc, search, settled, remove, toggle } = await open('write-denied');
    const get = selector => doc.querySelector(selector);
    search('kop');
    await toggle(0);
    const checked = get('.task-check input').checked;
    await remove(0);
    const error = !get('#storage-error').hidden;
    get('.task-edit').click();
    get('#edit-task-description').value = 'Anders';
    get('#edit-task-rubric').value = 'thuis';
    get('#edit-task-rubric').dispatchEvent(new Event('change'));
    get('.task-editor [type=submit]').click();
    await settled();
    get('#clear-search').click();
    const result = [checked, error, get('#edit-task-error').hidden, get('#edit-task-description').value,
      get('#edit-task-rubric').value, get('#task-search').disabled, get('#search-status').textContent];
    get('.task-editor-actions button[type=button]').click();
    return [...result, get('#task-search').value, get('#task-search').disabled, await fixture()];
  }, [true, true, false, 'Anders', 'thuis', true, '2 taken gevonden.', 'kop', false, state], state);
}

async function runBrowserSuite() {
  const response = await fetch(url);
  assert.equal(response.status, 200);
  await openBrowser();
  await checkSearch();
  await checkTaskOrderingInterface();
  await checkTaskOrdering();

  await check('Lege lijst en bereikbaar formulier via HTTP', async ({ doc }) => {
    const plus = doc.querySelector('.task-add');
    const initiallyHidden = doc.querySelector('#task-form').hidden;
    plus.click();
    const input = doc.querySelector('#description');
    const button = doc.querySelector('button[type=submit]');
    input.focus();
    return {
      empty: doc.querySelector('#empty').getBoundingClientRect().height > 0,
      rows: doc.querySelectorAll('#tasks li').length,
      input: doc.activeElement === input && !input.disabled,
      add: !button.disabled && button.getBoundingClientRect().height > 0,
      initiallyHidden,
    };
  }, { empty: true, rows: 0, input: true, add: true, initiallyHidden: true });

  await check('Geldige omschrijving', async ({ add, tasks }) => {
    await add('Boodschappen doen');
    return tasks();
  }, [['Boodschappen doen', false]]);

  await check('Taakvolgorde, taakhandelingen en focus bij herordenen', async ({
    doc, add, tasks, toggle, remove, fixture, chooseOrder, settled,
  }) => {
    for (const name of ['A', 'B', 'C', 'D']) await add(name);
    await toggle(2);
    await toggle(0);
    const insertion = tasks();
    const saved = await fixture();
    await chooseOrder('open-first');
    const grouped = tasks();
    const storageUnchanged = JSON.stringify(await fixture()) === JSON.stringify({ ...saved, revision: saved.revision + 1, initialOrder: 'open-first' });
    const checkbox = doc.querySelector('#tasks li:last-child input');
    checkbox.focus();
    const taskId = checkbox.closest('li').dataset.id;
    checkbox.click();
    await settled();
    const afterToggle = tasks();
    const focusKept = doc.activeElement.matches('#tasks input') &&
      doc.activeElement.closest('li').dataset.id === taskId;
    await add('E');
    const afterAdd = tasks();
    await remove(0);
    const afterRemove = tasks();
    await chooseOrder('insertion');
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

  for (const fault of ['quota', 'write-denied', 'abort-after-put']) {
    await check(`Eerste wijziging behoudt oude taken: ${fault}`, async ({ open, key, legacyOrderKey, fixture, inputValue }) => {
      const { fault, raw } = inputValue;
      localStorage.setItem(key, raw);
      localStorage.setItem(legacyOrderKey, 'open-first');
      const page = await open(fault);
      await page.add('Niet te bewaren');
      const attempted = [page.order.value, page.tasks(), !page.doc.querySelector('#storage-error').hidden,
        page.doc.querySelector('#description').value, await fixture(),
        localStorage.getItem(key) === raw, page.doc.defaultView.storageCalls];
      const reopened = await open();
      const afterFailure = reopened.tasks();
      await reopened.add('Nieuwe taak');
      const state = await fixture();
      return [attempted, afterFailure, localStorage.getItem(key) === raw,
        state.tasks.map((task) => [task.id, task.description, task.completed, task.rubricId]), state.initialOrder];
    }, [['open-first', grouped, true, 'Niet te bewaren', null, true, ['put']],
      grouped, true, [[8, 'A', false, 'niet-ingedeeld'], [3, 'B', true, 'niet-ingedeeld'],
        [1, 'C', false, 'niet-ingedeeld'], [2, 'Nieuwe taak', false, 'niet-ingedeeld']], 'open-first'],
    { fault, raw: savedTasks });
  }

  for (const fault of ['state-corrupt', 'state-read-denied', 'phase-one-read-denied']) {
    await check(`Laadfout maakt geen oudere gegevens actief: ${fault}`, async ({ open, key, stateKey, fixture, inputValue }) => {
      const { fault, raw } = inputValue;
      localStorage.setItem(key, raw);
      const current = { version: 2 };
      if (fault !== 'phase-one-read-denied') await fixture('write', current);
      const phaseOne = '{"version":2}';
      localStorage.setItem(stateKey, phaseOne);
      const page = await open(fault);
      await page.add('Mag niet worden geschreven');
      return [page.tasks(), page.doc.querySelector('#description').disabled,
        !page.doc.querySelector('#storage-error').hidden, page.doc.defaultView.storageCalls,
        localStorage.getItem(key) === raw, localStorage.getItem(stateKey) === phaseOne,
        JSON.stringify(await fixture()) === JSON.stringify(fault === 'phase-one-read-denied' ? null : current)];
    }, [[], true, true, [], true, true, true], { fault, raw: savedTasks });
  }

  await check('Fase-1-migratie bewaart indeling, wijzigingen en verwijderingen', async ({
    open, reload, fixture, key, stateKey, inputValue,
  }) => {
    const rubrics = [
      { id: 'niet-ingedeeld', name: 'Niet ingedeeld', color: 'gray', collapsed: false },
      { id: 'werk', name: 'Werk', color: 'blue', collapsed: false },
    ];
    const raw = '  ' + JSON.stringify({
      version: 2, revision: 5, initialOrder: 'insertion', rubrics,
      tasks: [
        { id: 8, description: 'Verwijder mij', completed: false, rubricId: 'niet-ingedeeld' },
        { id: 3, description: 'Oude tekst', completed: true, rubricId: 'werk' },
      ],
    }) + '  ';
    localStorage.setItem(key, inputValue);
    localStorage.setItem(stateKey, raw);
    const failed = await open('abort-after-put');
    await failed.add('Geweigerde taak');
    const failedFirst = [
      failed.doc.querySelector('#description').value,
      !failed.doc.querySelector('#storage-error').hidden,
      await fixture(),
      localStorage.getItem(stateKey) === raw,
    ];
    const page = await open();
    const before = page.tasks();
    page.doc.querySelector('[data-id="3"] .task-edit').click();
    const field = page.doc.querySelector('#edit-task-description');
    field.value = 'Nieuwe tekst';
    field.dispatchEvent(new page.doc.defaultView.Event('input'));
    page.doc.querySelector('.task-editor button[type=submit]').click();
    await page.settled();
    await page.remove(0);
    const reopen = (await reload()).tasks();
    const reloaded = (await reload()).tasks();
    const stored = await fixture();
    return {
      failedFirst, before, reopen, reloaded,
      tasks: stored.tasks, rubrics: stored.rubrics.map(rubric => rubric.name),
      originalsUntouched: localStorage.getItem(key) === inputValue && localStorage.getItem(stateKey) === raw,
    };
  }, {
    failedFirst: ['Geweigerde taak', true, null, true],
    before: [['Verwijder mij', false], ['Oude tekst', true]],
    reopen: [['Nieuwe tekst', true]], reloaded: [['Nieuwe tekst', true]],
    tasks: [{ id: 3, description: 'Nieuwe tekst', completed: true, rubricId: 'werk' }],
    rubrics: ['Niet ingedeeld', 'Werk'], originalsUntouched: true,
  }, savedTasks);
  await restartBrowser();
  assert.deepEqual(await evaluate(`(${browserActions})(document, ${waitForStorage}).tasks()`), [['Nieuwe tekst', true]]);
  console.log('OK Fase-1-migratie herstelt alleen de actuele lijst na volledig heropenen');

  await check('Bestaande taken en beide voorkeuren na herladen', async ({ open, reload, key, orderKey, inputValue }) => {
    localStorage.setItem(key, inputValue);
    const first = await open();
    const initial = [first.order.value, first.tasks(), localStorage.getItem(orderKey)];
    await first.chooseOrder('open-first');
    const second = await reload();
    const afterReload = [second.order.value, second.tasks(), localStorage.getItem(orderKey)];
    await second.chooseOrder('insertion');
    const third = await reload();
    return [initial, afterReload, [third.order.value, third.tasks(), localStorage.getItem(orderKey)],
      localStorage.getItem(key) === inputValue];
  }, [['insertion', insertion, null], ['open-first', grouped, null],
    ['insertion', insertion, null], true], savedTasks);

  for (const fault of ['invalid-order', 'order-read-denied']) {
    await check(`Terugval bij ongeldige of onleesbare voorkeur: ${fault}`, async ({ open, key, orderKey, inputValue }) => {
      const [fault, saved] = inputValue;
      localStorage.setItem(key, saved);
      localStorage.setItem(orderKey, fault === 'invalid-order' ? 'unknown' : 'open-first');
      const { doc, order, tasks, toggle, add, remove } = await open(fault);
      const initial = [order.selectedOptions[0].textContent, tasks(),
        [...doc.querySelectorAll('[role=alert]')].every((alert) => alert.hidden)];
      await toggle(1);
      const afterToggle = tasks();
      await add('D');
      await remove(0);
      return [initial, afterToggle, tasks()];
    }, [['Eigen volgorde', insertion, true], [['A', false], ['B', false], ['C', false]],
      [['B', false], ['C', false], ['D', false]]], [fault, savedTasks]);
  }

  await check('Schrijffout van alleen de voorkeur behoudt selectie en taken', async ({ open, key, orderKey, inputValue }) => {
    localStorage.setItem(key, inputValue);
    localStorage.setItem(orderKey, 'insertion');
    const { doc, order, chooseOrder, tasks } = await open('order-write-denied');
    doc.defaultView.expectedOrder = 'insertion';
    await chooseOrder('open-first');
    const message = doc.querySelector('#task-order-error');
    return [order.value, tasks(), !message.hidden && message.textContent.includes('niet opgeslagen'),
      doc.querySelector('#storage-error').hidden, localStorage.getItem(key) === inputValue,
      localStorage.getItem(orderKey)];
  }, ['insertion', insertion, true, true, true, 'insertion'], savedTasks);

  await check('Leesbare opslag zonder lijst laat de eerste taak toe', async ({ doc, add, tasks, key }) => {
    const initial = [localStorage.getItem(key), !doc.querySelector('#empty').hidden];
    await add('Lezen');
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
      await add('Boodschappen doen');
      doc.querySelector('form').dispatchEvent(new doc.defaultView.Event('submit', { cancelable: true }));
      await chooseOrder('open-first');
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
    await recovered.toggle(0);
    await recovered.toggle(1);
    const toggled = recovered.tasks();
    await recovered.remove(0);
    await recovered.add('Boodschappen doen');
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
        if (operation === 'toevoegen') await add('Boodschappen doen');
        else if (operation === 'verwijderen') await remove(0);
        else await toggle(0);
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
        message: true, unchanged: true, calls: ['put'],
      }, { fault, action, completed });
    }
  }

  await check('Toegevoegde taak na herladen', async ({ add, reload }) => {
    await add('Boodschappen doen');
    return (await reload()).tasks();
  }, [['Boodschappen doen', false]]);

  await check('Voltooide taak na herladen', async ({ add, toggle, reload }) => {
    await add('Lezen');
    await toggle(0);
    return (await reload()).tasks();
  }, [['Lezen', true]]);

  await check('Teruggezette taak na herladen', async ({ add, toggle, reload }) => {
    await add('Lezen');
    await toggle(0);
    await toggle(0);
    return (await reload()).tasks();
  }, [['Lezen', false]]);

  await check('Verwijderde taak blijft verwijderd na herladen', async ({ add, remove, reload }) => {
    await add('Lezen');
    await add('Wandelen');
    await remove(0);
    return (await reload()).tasks();
  }, [['Wandelen', false]]);

  await check('Laatste taak blijft verwijderd na herladen', async ({ add, remove, reload, fixture }) => {
    await add('Lezen');
    await remove(0);
    const restored = await reload();
    const beforeAdd = restored.tasks();
    const raw = (await fixture()).tasks;
    await restored.add('Wandelen');
    return [beforeAdd, raw, restored.tasks()];
  }, [[], [], [['Wandelen', false]]]);

  await check('Ongeldige invoer verandert bewaarde lijst niet', async ({ add, toggle, reload, fixture }) => {
    await add('Lezen');
    await toggle(0);
    const original = JSON.stringify(await fixture());
    await add('');
    await add('   ');
    const restored = await reload();
    return [original === JSON.stringify(await fixture()), restored.tasks()];
  }, [true, [['Lezen', true]]]);

  await check('Gelijknamige taken afzonderlijk beheren tot en met herladen', async ({
    add, toggle, remove, tasks, reload,
  }) => {
    await add('Boodschappen doen');
    await add('Boodschappen doen');
    await toggle(1);
    const before = tasks();
    await remove(1);
    return [before, (await reload()).tasks()];
  }, [
    [['Boodschappen doen', false], ['Boodschappen doen', true]],
    [['Boodschappen doen', false]],
  ]);

  await check('Toevoegen aan bestaande lijst', async ({ add, toggle, tasks }) => {
    await add('Lezen');
    await toggle(0);
    await add('Wandelen');
    return tasks();
  }, [['Lezen', true], ['Wandelen', false]]);

  for (const [name, value] of [['Leeg veld', ''], ['Alleen spaties', '   ']]) {
    await check(name, async ({ doc, add, toggle, tasks, inputValue }) => {
      await add('Lezen');
      await toggle(0);
      await add(inputValue);
      return { tasks: tasks(), error: !doc.querySelector('#input-error').hidden };
    }, { tasks: [['Lezen', true]], error: true }, value);
  }

  await check('Voltooien', async ({ add, toggle, tasks }) => {
    await add('Lezen');
    await add('Wandelen');
    await toggle(0);
    return tasks();
  }, [['Lezen', true], ['Wandelen', false]]);

  await check('Terugzetten', async ({ add, toggle, tasks }) => {
    await add('Lezen');
    await toggle(0);
    await toggle(0);
    return tasks();
  }, [['Lezen', false]]);

  await check('Status van gelijknamige taken afzonderlijk wijzigen', async ({ add, toggle, tasks }) => {
    await add('Boodschappen doen');
    await add('Boodschappen doen');
    await toggle(1);
    const completed = tasks();
    await toggle(1);
    return [completed, tasks()];
  }, [
    [['Boodschappen doen', false], ['Boodschappen doen', true]],
    [['Boodschappen doen', false], ['Boodschappen doen', false]],
  ]);

  await check('Een van meerdere taken verwijderen', async ({ add, toggle, remove, tasks }) => {
    await add('Lezen');
    await add('Wandelen');
    await toggle(0);
    await remove(0);
    return tasks();
  }, [['Wandelen', false]]);

  await check('Laatste taak verwijderen en opnieuw toevoegen', async ({ doc, add, remove, tasks }) => {
    await add('Lezen');
    await remove(0);
    const empty = !doc.querySelector('#empty').hidden && tasks().length === 0;
    await add('Wandelen');
    return { empty, tasks: tasks() };
  }, { empty: true, tasks: [['Wandelen', false]] });

  await check('Het voltooide exemplaar van twee gelijknamige taken verwijderen', async ({
    add, toggle, remove, tasks,
  }) => {
    await add('Boodschappen doen');
    await add('Boodschappen doen');
    await toggle(1);
    await remove(1);
    return tasks();
  }, [['Boodschappen doen', false]]);

  await check('Taken voorbereiden voor een browserherstart', async ({ add, toggle, remove, tasks }) => {
    await add('Lezen');
    await toggle(0);
    await add('Wandelen');
    await toggle(1);
    await toggle(1);
    await add('Boodschappen doen');
    await remove(2);
    return tasks();
  }, [['Lezen', true], ['Wandelen', false]]);

  await restartBrowser();
  assert.deepEqual(await evaluate(`(${browserActions})(document, ${waitForStorage}).tasks()`), [
    ['Lezen', true], ['Wandelen', false],
  ]);
  console.log('OK Omschrijvingen, statussen en verwijdering na volledige Edge-herstart');

  await check('Voorkeur voorbereiden voor een browserherstart', async ({ add, toggle, chooseOrder, tasks }) => {
    await add('A');
    await add('B');
    await add('C');
    await toggle(1);
    await chooseOrder('open-first');
    return tasks();
  }, grouped);
  await restartBrowser();
  assert.deepEqual(await evaluate(`(async () => {
    const { order, tasks } = (${browserActions})(document, ${waitForStorage});
    return [order.value, tasks()];
  })()`), ['open-first', grouped]);
  console.log('OK Volgordevoorkeur en taken na volledige Edge-herstart');

  await check('Alleen de gekozen gelijknamige taak wijzigen, met behoud van beide volgordes', async ({
    doc, add, toggle, chooseOrder, tasks, reload, fixture, settled,
  }) => {
    await add('Lezen');
    await add('Lezen');
    await add('Wandelen');
    await toggle(0);
    const original = (await fixture()).tasks;
    await chooseOrder('open-first');
    const target = doc.querySelector('#tasks li:last-child');
    const targetId = target.dataset.id;
    target.querySelector('.task-edit').click();
    const field = doc.querySelector('#edit-task-description');
    const save = doc.querySelector('.task-editor button[type=submit]');
    const initiallyDisabled = save.disabled;
    field.value = 'Hoofdstuk lezen';
    field.dispatchEvent(new doc.defaultView.Event('input'));
    save.click();
    await settled();
    const grouped = tasks();
    const focusRestored = doc.activeElement.matches('.task-edit') &&
      doc.activeElement.closest('li').dataset.id === targetId;
    const editButtonsAvailable = [...doc.querySelectorAll('.task-edit')].every((button) => !button.disabled);
    const expectedStorage = [{ ...original[0], description: 'Hoofdstuk lezen' }, ...original.slice(1)];
    const storageMatches = JSON.stringify((await fixture()).tasks) === JSON.stringify(expectedStorage);
    await chooseOrder('insertion');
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
  assert.deepEqual(await evaluate(`(${browserActions})(document, ${waitForStorage}).tasks()`), [
    ['Hoofdstuk lezen', true], ['Lezen', false], ['Wandelen', false],
  ]);
  console.log('OK Gewijzigde omschrijving, statussen en volgorde na volledige Edge-herstart');

  for (const [name, fault, draft, message, writes] of [
    ['Lege bewerkinvoer', 'observe', '', 'Vul een taakomschrijving in.', []],
    ['Bewerkinvoer met alleen witruimte', 'observe', '   ', 'Vul een taakomschrijving in.', []],
    ['Bewerken bij geweigerde schrijftoegang', 'write-denied', 'Nieuwe tekst', 'Lokaal bewaren is mislukt. De takenlijst is ongewijzigd.', ['put']],
    ['Bewerken bij volle opslag', 'quota', 'Nieuwe tekst', 'Lokaal bewaren is mislukt. De takenlijst is ongewijzigd.', ['put']],
  ]) {
    await check(name, async ({ open, key, inputValue }) => {
      const raw = '  [{"id":1,"description":"Lezen","completed":true},{"id":2,"description":"Wandelen","completed":false}]  ';
      localStorage.setItem(key, raw);
      const { doc, tasks, settled } = await open(inputValue.fault);
      doc.querySelector('#tasks li:first-child .task-edit').click();
      const field = doc.querySelector('#edit-task-description');
      const save = doc.querySelector('.task-editor button[type=submit]');
      field.value = inputValue.draft;
      field.dispatchEvent(new doc.defaultView.Event('input'));
      const canSave = !save.disabled;
      save.click();
      await settled();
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
      doc.querySelector('.task-editor-actions button[type=button]').click();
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

  await check('Taakhandelingen rond een actieve bewerking', async ({ doc, add, toggle, remove, chooseOrder, tasks, settled }) => {
    await add('A');
    await add('B');
    await add('C');
    doc.querySelector('#tasks li:first-child .task-edit').click();
    const field = doc.querySelector('#edit-task-description');
    field.value = 'A aangepast';
    field.dispatchEvent(new doc.defaultView.Event('input'));
    await add('Niet toevoegen');
    const addBlocked = doc.querySelector('.task-add').disabled && doc.querySelector('#task-form').hidden;
    await toggle(0);
    await chooseOrder('open-first');
    await remove(0);
    const currentField = doc.querySelector('#edit-task-description');
    const state = {
      whileEditing: tasks(),
      draft: currentField.value,
      editedRow: currentField.closest('li').querySelector('.task-description').textContent,
      otherEditDisabled: doc.querySelector('#tasks li:first-child .task-edit').disabled,
      addBlocked,
    };
    doc.querySelector('.task-editor button[type=submit]').click();
    await settled();
    const grouped = tasks();
    await chooseOrder('insertion');
    return { ...state, grouped, insertion: tasks(),
      remainingEditsEnabled: [...doc.querySelectorAll('.task-edit')].every(button => !button.disabled) };
  }, {
    whileEditing: [['C', false], ['A', true]],
    draft: 'A aangepast',
    editedRow: 'A',
    otherEditDisabled: true,
    addBlocked: true,
    grouped: [['C', false], ['A aangepast', true]],
    insertion: [['A aangepast', true], ['C', false]],
    remainingEditsEnabled: true,
  });

  await check('Lege lijst voorbereiden voor een browserherstart', async ({ add, remove, tasks }) => {
    await add('Lezen');
    await remove(0);
    return tasks();
  }, []);
  await restartBrowser();
  assert.deepEqual(await evaluate(`(async () => {
    const page = (${browserActions})(document, ${waitForStorage});
    const empty = !document.querySelector('#empty').hidden && page.tasks().length === 0;
    const savedEmpty = (await (${fixtureState})()).tasks.length === 0;
    await page.add('Wandelen');
    return [empty, savedEmpty, page.tasks()];
  })()`), [true, true, [['Wandelen', false]]]);
  console.log('OK Lege lijst en opnieuw toevoegen na volledige Edge-herstart');

  const rubrics = [
    { id: 'niet-ingedeeld', name: 'Niet ingedeeld', color: 'gray', collapsed: false },
    { id: 'werk', name: 'Werk', color: 'blue', collapsed: false },
    { id: 'leeg', name: 'Leeg', color: 'green', collapsed: false },
  ];
  const rubricTasks = [
    { id: 1, description: 'A', completed: true, rubricId: 'niet-ingedeeld' },
    { id: 2, description: 'B', completed: false, rubricId: 'werk' },
    { id: 3, description: 'C', completed: false, rubricId: 'niet-ingedeeld' },
    { id: 4, description: 'D', completed: true, rubricId: 'werk' },
    { id: 5, description: 'E', completed: false, rubricId: 'werk' },
  ];
  const emptyRubric = ['Leeg', 'green', 'true', '○ 0', '✓ 0', [], false];
  const afterCollapse = [
    ['Niet ingedeeld', 'gray', 'true', '○ 1', '✓ 1', ['C', 'A'], false],
    ['Werk', 'blue', 'false', '○ 1', '✓ 2', ['E', 'B', 'D'], true],
    emptyRubric,
  ];
  await check('Rubrieken tonen, sorteren, tellen en onafhankelijk inklappen', async ({
    open, reload, fixture, inputValue, summarizeRubrics,
  }) => {
    await fixture('write', inputValue);
    const page = await open();
    const insertion = summarizeRubrics(page.doc);
    await page.chooseOrder('open-first');
    const grouped = summarizeRubrics(page.doc);
    await page.toggle(2);
    page.doc.querySelector('[data-rubric-id="werk"] .rubric-toggle').click();
    await page.settled();
    const collapsed = summarizeRubrics(page.doc);
    const reloaded = summarizeRubrics((await reload()).doc);
    return [insertion, grouped, collapsed, reloaded];
  }, [[
    ['Niet ingedeeld', 'gray', 'true', '○ 1', '✓ 1', ['A', 'C'], false],
    ['Werk', 'blue', 'true', '○ 2', '✓ 1', ['B', 'D', 'E'], false],
    emptyRubric,
  ], [
    ['Niet ingedeeld', 'gray', 'true', '○ 1', '✓ 1', ['C', 'A'], false],
    ['Werk', 'blue', 'true', '○ 2', '✓ 1', ['B', 'E', 'D'], false],
    emptyRubric,
  ], afterCollapse, afterCollapse], { version: 2, revision: 1, initialOrder: 'insertion', rubrics, tasks: rubricTasks });
  await restartBrowser();
  assert.deepEqual(await evaluate(`(${rubricSummary})(document)`), afterCollapse);
  console.log('OK Inklapstand, kleuren, aantallen en taakvolgorde na volledige Edge-herstart');

  const managementState = { version: 2, revision: 1, initialOrder: 'insertion', rubrics, tasks: rubricTasks };
  await check('Rubrieken dagelijks en in beheer aanmaken, hernoemen en valideren', async ({
    open, fixture, inputValue,
  }) => {
    await fixture('write', inputValue);
    const { doc, settled } = await open();
    const find = (selector) => doc.querySelector(selector);
    const field = find('#rubric-name');
    const names = () => [...doc.querySelectorAll('.rubric-name')].map((node) => node.textContent);
    async function submit(name) {
      field.value = name;
      field.dispatchEvent(new doc.defaultView.Event('input'));
      find('#save-rubric').click();
      await settled();
    }
    const invalidNames = [
      ['', 'Vul een rubrieknaam in.'],
      ['   ', 'Vul een rubrieknaam in.'],
      [' wErK ', 'Deze rubrieknaam bestaat al.'],
      [' NIET INGEDEELD ', 'Deze rubrieknaam bestaat al.'],
    ];
    async function verifyRejection() {
      const before = JSON.stringify(await fixture());
      const messages = [];
      for (const [invalid] of invalidNames) {
        await submit(invalid);
        messages.push(find('#rubric-form-error').hidden ? '' : find('#rubric-form-error').textContent);
      }
      return [messages, JSON.stringify(await fixture()) === before, !find('#rubric-form').hidden];
    }
    find('#add-rubric').click();
    const invalidCreate = await verifyRejection();
    await submit(' Dagelijks ');
    const daily = [names(), find('.rubric:last-child .rubric-toggle').getAttribute('aria-expanded')];
    find('#manage-rubrics').click();
    const managerOpen = !find('#rubric-management').hidden && find('#daily-view').hidden;
    const standard = '[data-rubric-id="niet-ingedeeld"]';
    const protectedDefault = !find(`#managed-rubrics ${standard} [data-action=rename]`) &&
      !find(`#managed-rubrics ${standard} [data-action=delete]`);
    find('#add-rubric').click();
    await submit('Beheer');
    const created = (await fixture()).rubrics.at(-1);
    find('#managed-rubrics [data-rubric-id="leeg"] [data-action=rename]').click();
    const invalidRename = await verifyRejection();
    find('#cancel-rubric').click();
    find('#managed-rubrics [data-rubric-id="werk"] [data-action=rename]').click();
    field.value = 'Concept Kantoor';
    field.dispatchEvent(new doc.defaultView.Event('input'));
    const other = find('#managed-rubrics [data-rubric-id="leeg"] [data-action=rename]');
    other.click();
    find('#add-rubric').click();
    const draftKept = [other.disabled, find('#add-rubric').disabled, field.value, field === doc.activeElement];
    await submit('Kantoor');
    const stored = await fixture();
    find('#manage-rubrics').click();
    const positionKept = names();
    return {
      invalidCreate, invalidRename, daily, managerOpen, protectedDefault,
      newInManagement: [created.name, created.collapsed], draftKept, positionKept,
      taskLinks: stored.tasks.map(task => [task.id, task.rubricId]),
    };
  }, {
    invalidCreate: [['Vul een rubrieknaam in.', 'Vul een rubrieknaam in.', 'Deze rubrieknaam bestaat al.', 'Deze rubrieknaam bestaat al.'], true, true],
    invalidRename: [['Vul een rubrieknaam in.', 'Vul een rubrieknaam in.', 'Deze rubrieknaam bestaat al.', 'Deze rubrieknaam bestaat al.'], true, true],
    daily: [['Niet ingedeeld', 'Werk', 'Leeg', 'Dagelijks'], 'true'], managerOpen: true, protectedDefault: true,
    newInManagement: ['Beheer', false], draftKept: [true, true, 'Concept Kantoor', true],
    positionKept: ['Niet ingedeeld', 'Kantoor', 'Leeg', 'Dagelijks', 'Beheer'],
    taskLinks: [[1, 'niet-ingedeeld'], [2, 'werk'], [3, 'niet-ingedeeld'], [4, 'werk'], [5, 'werk']],
  }, managementState);

  await check('Palet, verslepen, alternatieve volgorde, focus en herstel bij rubriekbeheer', async ({
    open, reload, fixture, inputValue, summarizeRubrics,
  }) => {
    await fixture('write', inputValue);
    const { doc, settled } = await open();
    const find = (selector) => doc.querySelector(selector);
    const managedOrder = () => [...doc.querySelectorAll('#managed-rubrics li')].map(row => row.dataset.rubricId);
    const row = (id) => find(`#managed-rubrics [data-rubric-id="${id}"]`);
    const initialGray = find('#tasks [data-rubric-id="niet-ingedeeld"] .rubric-heading').dataset.color;
    find('#manage-rubrics').click();
    const palette = [...row('niet-ingedeeld').querySelector('select').options].map(option => option.textContent);
    for (const [id, value] of [['niet-ingedeeld', 'orange'], ['werk', 'purple']]) {
      const select = row(id).querySelector('select');
      select.value = value;
      select.dispatchEvent(new doc.defaultView.Event('change'));
      await settled();
    }
    const paletteSelect = row('werk').querySelector('select');
    const prototype = doc.defaultView.IDBObjectStore.prototype;
    const put = prototype.put;
    prototype.put = () => { throw new doc.defaultView.DOMException('Opslag vol', 'QuotaExceededError'); };
    paletteSelect.value = 'red';
    paletteSelect.dispatchEvent(new doc.defaultView.Event('change'));
    await settled();
    prototype.put = put;
    const previousColorKept = [paletteSelect.value, !find('#storage-error').hidden];
    row('werk').querySelector('[data-action=up]').click();
    await settled();
    const viaButtons = managedOrder();
    const focusedAfterMove = doc.activeElement.closest('li').dataset.rubricId;
    const announced = find('#rubric-position').textContent;
    row('werk').querySelector('[data-action=down]').click();
    await settled();
    const transfer = new doc.defaultView.DataTransfer();
    row('werk').querySelector('.rubric-drag').dispatchEvent(new doc.defaultView.DragEvent('dragstart', {
      bubbles: true, cancelable: true, dataTransfer: transfer,
    }));
    row('niet-ingedeeld').dispatchEvent(new doc.defaultView.DragEvent('drop', {
      bubbles: true, cancelable: true, dataTransfer: transfer,
    }));
    await settled();
    const viaDrag = managedOrder();
    const focusedAfterDrop = doc.activeElement.closest('li').dataset.rubricId;
    const stored = (await fixture()).rubrics.map(rubric => [rubric.id, rubric.color]);
    find('#manage-rubrics').click();
    const daily = summarizeRubrics(doc).map(([name, color]) => [name, color]);
    const reopened = summarizeRubrics((await reload()).doc).map(([name, color]) => [name, color]);
    return { initialGray, palette, previousColorKept, viaButtons, focusedAfterMove, announced, viaDrag, focusedAfterDrop, stored, daily, reopened };
  }, {
    initialGray: 'gray', palette: ['Grijs', 'Blauw', 'Groen', 'Oranje', 'Rood', 'Paars', 'Petrol', 'Roze'],
    previousColorKept: ['purple', true],
    viaButtons: ['werk', 'niet-ingedeeld', 'leeg'], focusedAfterMove: 'werk', announced: 'Werk, positie 1 van 3.',
    viaDrag: ['werk', 'niet-ingedeeld', 'leeg'], focusedAfterDrop: 'werk',
    stored: [['werk', 'purple'], ['niet-ingedeeld', 'orange'], ['leeg', 'green']],
    daily: [['Werk', 'purple'], ['Niet ingedeeld', 'orange'], ['Leeg', 'green']],
    reopened: [['Werk', 'purple'], ['Niet ingedeeld', 'orange'], ['Leeg', 'green']],
  }, managementState);
  await restartBrowser();
  assert.deepEqual(await evaluate(`(${rubricSummary})(document).map(([name, color]) => [name, color])`), [
    ['Werk', 'purple'], ['Niet ingedeeld', 'orange'], ['Leeg', 'green'],
  ]);
  console.log('OK Rubriekkleuren en volgorde na volledig sluiten en heropenen');

  const deleteFixture = { ...managementState, tasks: [
    { id: 8, description: 'B', completed: true, rubricId: 'werk' },
    { id: 3, description: 'A', completed: false, rubricId: 'niet-ingedeeld' },
    { id: 2, description: 'C', completed: false, rubricId: 'werk' },
  ] };
  await check('Verwijdering annuleert schoon en bevestiging zet taken geordend terug', async ({
    open, fixture, inputValue, summarizeRubrics,
  }) => {
    await fixture('write', inputValue);
    const page = await open();
    const find = (selector) => page.doc.querySelector(selector);
    const deleteButton = '#managed-rubrics [data-rubric-id="werk"] [data-action=delete]';
    find('#manage-rubrics').click();
    find(deleteButton).click();
    const confirmation = !find('#rubric-confirmation').hidden &&
      find('#rubric-confirmation').textContent.includes('De taken gaan naar Niet ingedeeld.');
    find('#cancel-rubric').click();
    const unchanged = JSON.stringify(await fixture()) === JSON.stringify(inputValue);
    find(deleteButton).click();
    find('#save-rubric').click();
    await page.settled();
    const removed = !find('#managed-rubrics [data-rubric-id="werk"]');
    find('#manage-rubrics').click();
    const insertion = page.tasks();
    const counts = summarizeRubrics(page.doc)[0].slice(3, 5);
    await page.chooseOrder('open-first');
    const grouped = page.tasks();
    const persisted = (await fixture()).tasks.map(task => [task.id, task.rubricId, task.completed]);
    return { confirmation, unchanged, removed, insertion, counts, grouped, persisted };
  }, {
    confirmation: true, unchanged: true, removed: true,
    insertion: [['A', false], ['B', true], ['C', false]], counts: ['○ 2', '✓ 1'],
    grouped: [['A', false], ['C', false], ['B', true]],
    persisted: [[3, 'niet-ingedeeld', false], [8, 'niet-ingedeeld', true], [2, 'niet-ingedeeld', false]],
  }, deleteFixture);

  for (const fault of ['write-denied', 'quota']) {
    await check(`Gevulde rubriek en taken blijven intact bij verwijderfout: ${fault}`, async ({
      open, fixture, inputValue, summarizeRubrics,
    }) => {
      await fixture('write', inputValue.state);
      const page = await open(inputValue.fault);
      const before = summarizeRubrics(page.doc);
      const raw = JSON.stringify(await fixture());
      const find = (selector) => page.doc.querySelector(selector);
      find('#manage-rubrics').click();
      find('#managed-rubrics [data-rubric-id="werk"] [data-action=delete]').click();
      find('#save-rubric').click();
      await page.settled();
      const afterFailure = [!find('#rubric-form').hidden, !find('#rubric-form-error').hidden &&
        find('#rubric-form-error').textContent.includes('Lokaal bewaren is mislukt'),
        !!find('#managed-rubrics [data-rubric-id="werk"]'), JSON.stringify(await fixture()) === raw];
      const reopened = await open();
      return [afterFailure, JSON.stringify(before) === JSON.stringify(summarizeRubrics(reopened.doc)),
        JSON.stringify(await fixture()) === raw];
    }, [[true, true, true, true], true, true], { fault, state: deleteFixture });
  }

  const taskFormState = {
    ...managementState,
    rubrics: rubrics.map((rubric) => rubric.id === 'leeg' ? { ...rubric, collapsed: true } : rubric),
  };
  await check('Toevoegen binnen een rubriek, conceptblokkering, annuleren en invoercontrole', async ({
    open, fixture, inputValue,
  }) => {
    await fixture('write', inputValue);
    const { doc, settled } = await open();
    const part = (id, selector) => doc.querySelector(`[data-rubric-id="${id}"] ${selector}`);
    const plus = (id) => part(id, '.task-add');
    const fold = (id) => part(id, '.rubric-toggle');
    const form = doc.querySelector('#task-form');
    const field = doc.querySelector('#description');
    const submit = form.querySelector('button[type=submit]');
    const cancel = doc.querySelector('#cancel-add-task');
    const setName = (value) => {
      field.value = value;
      field.dispatchEvent(new doc.defaultView.Event('input'));
    };
    const before = [form.hidden, fold('leeg').getAttribute('aria-expanded')];
    plus('leeg').click();
    setName('Concept');
    const blockedButtons = [plus('werk'), fold('leeg'), doc.querySelector('.task-edit'),
      doc.querySelector('#manage-rubrics'), doc.querySelector('#add-rubric')];
    for (const button of blockedButtons) button.click();
    const during = [form.closest('.rubric').dataset.rubricId, fold('leeg').getAttribute('aria-expanded'),
      field.value, plus('werk').disabled, fold('leeg').disabled, doc.querySelector('.task-edit').disabled];
    cancel.click();
    const collapsed = [form.hidden, fold('leeg').getAttribute('aria-expanded'), plus('werk').disabled,
      doc.activeElement === plus('leeg'), (await fixture()).revision];
    plus('werk').click();
    cancel.click();
    const expanded = fold('werk').getAttribute('aria-expanded');
    plus('leeg').click();
    const invalid = [];
    for (const value of ['', '   ']) {
      setName(value);
      submit.click();
      invalid.push(!form.hidden && doc.querySelector('#input-error').textContent === 'Vul een taakomschrijving in.');
    }
    setName('Nieuw in Leeg');
    submit.click();
    await settled();
    const saved = await fixture();
    return [before, during, collapsed, expanded, invalid, form.hidden, fold('leeg').getAttribute('aria-expanded'),
      part('leeg', '.task-description').textContent, part('leeg', '.rubric-open').textContent,
      saved.tasks.at(-1).rubricId, plus('werk').disabled];
  }, [[true, 'false'], ['leeg', 'true', 'Concept', true, true, true], [true, 'false', false, true, 1],
    'true', [true, true], true, 'true', 'Nieuw in Leeg', '○ 1', 'leeg', false], taskFormState);

  await check('Geweigerde toevoeging behoudt concept en laat de opgeslagen rubriek intact', async ({
    open, fixture, inputValue,
  }) => {
    await fixture('write', inputValue);
    const page = await open('write-denied');
    await page.add('Concept in Leeg', 'leeg');
    const field = page.doc.querySelector('#description');
    const state = await fixture();
    return [field.value, field.closest('.rubric').dataset.rubricId,
      page.doc.querySelector('#storage-error').textContent.length > 0,
      JSON.stringify(state) === JSON.stringify(inputValue)];
  }, ['Concept in Leeg', 'leeg', true, true], taskFormState);

  const moveState = {
    ...taskFormState,
    tasks: [
      { id: 1, description: 'Offerte', completed: false, rubricId: 'werk' },
      { id: 2, description: 'Offerte', completed: true, rubricId: 'werk' },
      { id: 3, description: 'A', completed: true, rubricId: 'leeg' },
      { id: 4, description: 'B', completed: false, rubricId: 'leeg' },
      { id: 5, description: 'C', completed: true, rubricId: 'leeg' },
    ],
  };
  await check('Alleen rubriek wijzigen behoudt taakidentiteit, tekst en status', async ({ open, fixture, inputValue }) => {
    await fixture('write', inputValue);
    const { doc, settled } = await open();
    const selectRubric = (id) => {
      doc.querySelector('[data-id="2"] .task-edit').click();
      const choice = doc.querySelector('#edit-task-rubric');
      choice.value = id;
      choice.dispatchEvent(new doc.defaultView.Event('change'));
    };
    const save = async () => {
      doc.querySelector('.task-editor button[type=submit]').click();
      await settled();
    };
    selectRubric('leeg');
    await save();
    const { tasks } = await fixture();
    const order = [...doc.querySelectorAll('[data-rubric-id="leeg"] li')].map((row) => row.dataset.id);
    selectRubric('niet-ingedeeld');
    doc.querySelector('.task-editor-actions button[type=button]').click();
    const afterCancel = doc.querySelector('[data-id="2"]').closest('.rubric').dataset.rubricId;
    selectRubric('niet-ingedeeld');
    await save();
    return [tasks[0], tasks.at(-1), order, afterCancel, (await fixture()).tasks.at(-1)];
  }, [moveState.tasks[0], { ...moveState.tasks[1], rubricId: 'leeg' }, ['3', '4', '5', '2'], 'leeg',
    { ...moveState.tasks[1], rubricId: 'niet-ingedeeld' }], moveState);

  await check('Annuleren en een schrijffout verplaatsen de taak niet', async ({ open, fixture, inputValue }) => {
    await fixture('write', inputValue);
    const { doc, settled } = await open('write-denied');
    const edit = () => {
      doc.querySelector('[data-id="2"] .task-edit').click();
      const field = doc.querySelector('#edit-task-description');
      const choice = doc.querySelector('#edit-task-rubric');
      field.value = 'Offerte versturen';
      field.dispatchEvent(new doc.defaultView.Event('input'));
      choice.value = 'leeg';
      choice.dispatchEvent(new doc.defaultView.Event('change'));
      return [field, choice];
    };
    edit();
    doc.querySelector('.task-editor-actions button[type=button]').click();
    const cancelled = [doc.querySelector('[data-id="2"] .task-description').textContent,
      doc.querySelector('[data-rubric-id="leeg"] .rubric-toggle').getAttribute('aria-expanded')];
    const [field, choice] = edit();
    doc.querySelector('.task-editor button[type=submit]').click();
    await settled();
    return [cancelled, field.value, choice.value, field.isConnected,
      doc.querySelector('#edit-task-error').textContent.length > 0,
      doc.querySelector('[data-rubric-id="leeg"] .rubric-toggle').getAttribute('aria-expanded'),
      JSON.stringify(await fixture()) === JSON.stringify(inputValue)];
  }, [['Offerte', 'false'], 'Offerte versturen', 'leeg', true, true, 'false', true], moveState);

  await check('Tekst en rubriek tegelijk wijzigen, volgordes, aantallen en focus', async ({
    open, fixture, inputValue, summarizeRubrics,
  }) => {
    await fixture('write', inputValue);
    const page = await open();
    const { doc } = page;
    await page.chooseOrder('open-first');
    doc.querySelector('[data-id="2"] .task-edit').click();
    const field = doc.querySelector('#edit-task-description');
    const choice = doc.querySelector('#edit-task-rubric');
    field.value = 'Offerte versturen';
    field.dispatchEvent(new doc.defaultView.Event('input'));
    choice.value = 'leeg';
    choice.dispatchEvent(new doc.defaultView.Event('change'));
    const blocked = [...doc.querySelectorAll('.task-add, #manage-rubrics, #add-rubric, [data-rubric-id="werk"] .rubric-toggle')];
    blocked.forEach((button) => button.click());
    const during = [blocked.every((button) => button.disabled), field.value, choice.value];
    doc.querySelector('.task-editor button[type=submit]').click();
    await page.settled();
    const moved = doc.querySelector('[data-rubric-id="leeg"] [data-id="2"]');
    const focus = doc.activeElement === moved.querySelector('.task-edit');
    const grouped = summarizeRubrics(doc);
    return [during, focus, moved.querySelector('input[type=checkbox]').checked, grouped];
  }, [[true, 'Offerte versturen', 'leeg'], true, true, [
    ['Niet ingedeeld', 'gray', 'true', '○ 0', '✓ 0', [], false],
    ['Werk', 'blue', 'true', '○ 1', '✓ 0', ['Offerte'], false],
    ['Leeg', 'green', 'true', '○ 1', '✓ 3', ['B', 'A', 'C', 'Offerte versturen'], false],
  ]], moveState);
  await restartBrowser();
  await reloadTab(socket);
  const movedRows = `Array.from(document.querySelectorAll('[data-rubric-id="leeg"] li'), (row) => [
    row.dataset.id, row.querySelector('.task-description').textContent, row.querySelector('input[type=checkbox]').checked,
    row.closest('.rubric').querySelector('.rubric-toggle').getAttribute('aria-expanded')
  ])`;
  const moved = ['2', 'Offerte versturen', true, 'true'];
  assert.equal(await evaluate("document.querySelector('#task-order').value"), 'open-first');
  assert.deepEqual(await evaluate(movedRows), [['4', 'B', false, 'true'], ['3', 'A', true, 'true'],
    ['5', 'C', true, 'true'], moved]);
  await evaluate(`(${browserActions})(document, ${waitForStorage}).chooseOrder('insertion')`);
  assert.deepEqual(await evaluate(movedRows), [['3', 'A', true, 'true'], ['4', 'B', false, 'true'],
    ['5', 'C', true, 'true'], moved]);
  console.log('OK Verplaatste en hernoemde taak na volledige Edge-herstart');

  for (const choice of ['behouden', 'eigen concept', 'nieuw conflict']) {
    await checkEditConflict(choice);
    await checkEditConflict(choice, true);
  }
  await checkTabWrites({ concurrent: false });
  await checkTabWrites({ concurrent: true });
  await checkInterface(1366, false);
  await checkInterface(320, true);
  await checkMobileMigration();
  await checkDeadlines();
  await browserCommand('Emulation.setTimezoneOverride', { timezoneId: 'Europe/Amsterdam' });
  await checkDeadlineRecovery();
  await checkCombinedRecovery();
  await checkSelections();
  await checkOffer();
  await checkFilteredEditFocus();
  await checkFormFocus();
  await checkRecoveryConflicts();
  await checkRecoveryPosition();
  await checkRecoveryBackup();
  await checkFilterActions();
  await checkRecoveryLayout();
  await browserCommand('Emulation.setTimezoneOverride', { timezoneId: '' });
  await checkBackups();
  await checkVersionRollback();
}

async function checkTaskOrdering() {
  const rubrics = [
    { id: 'niet-ingedeeld', name: 'Niet ingedeeld', color: 'gray', collapsed: false },
    { id: 'werk', name: 'Werk', color: 'green', collapsed: false },
    { id: 'thuis', name: 'Thuis', color: 'blue', collapsed: false },
  ];
  const makeState = (rows) => ({
    version: 2, revision: 1, initialOrder: 'insertion', rubrics,
    tasks: rows.map(([id, description, completed, rubricId]) => ({ id, description, completed, rubricId })),
  });
  const base = makeState([
    [1, 'A', false, 'werk'], [4, 'D', true, 'thuis'], [2, 'B', true, 'werk'],
    [5, 'E', false, 'thuis'], [3, 'C', false, 'werk'],
  ]);
  for (const [preference, fault, expected] of [
    ['insertion', null, 'insertion'], ['open-first', null, 'open-first'], [null, null, 'insertion'],
    ['invalid', null, 'insertion'], ['open-first', 'order-read-denied', 'insertion'],
  ]) {
    const orders = expected === 'open-first' ? [[1, 3, 2], [5, 4]] : [[1, 2, 3], [4, 5]];
    const visible = orders.map(ids => ids.map(id => {
      const { description, completed } = base.tasks.find(task => task.id === id);
      return [id, description, completed];
    }));
    await check(`Bestaande rubrieken en voorkeur: ${fault ?? preference ?? 'geen voorkeur'}`, async ({
      open, fixture, inputValue, orderKey,
    }) => {
      const { base, preference, fault } = inputValue;
      await fixture('write', base);
      if (preference !== null) localStorage.setItem(orderKey, preference);
      const { doc, order } = await open(fault);
      const rows = ['werk', 'thuis'].map(id => [...doc.querySelectorAll(`[data-rubric-id="${id}"] li`)]
        .map(row => [Number(row.dataset.id), row.querySelector('.task-description').textContent, row.querySelector('input').checked]));
      return [order.value, order.selectedOptions[0].textContent, rows, await fixture(), localStorage.getItem(orderKey),
        doc.querySelector('#task-order-error').hidden];
    }, [expected, expected === 'open-first' ? 'Open taken eerst' : 'Eigen volgorde', visible, base, preference, true],
    { base, preference, fault });
  }

  const calls = makeState([[1, 'Bel A', true, 'werk'], [2, 'Lezen', false, 'werk'], [3, 'Bel B', false, 'werk']]);
  await check('Bel A en Bel B behouden hun eigen posities bij filteren en afvinken', async ({
    fixture, inputValue, open, orderKey,
  }) => {
    await fixture('write', inputValue);
    localStorage.setItem(orderKey, 'open-first');
    const { doc, search, tasks, toggle, chooseOrder, order } = await open('order-write-denied');
    doc.defaultView.expectedOrder = 'open-first';
    search('bel');
    const ids = () => tasks().map(t => t[0]);
    const result = [ids()];
    await toggle(0);
    result.push(ids());
    await toggle(1);
    result.push(ids());
    await chooseOrder('insertion');
    result.push(order.value, doc.querySelector('#task-order-error').hidden, ids());
    doc.querySelector('#clear-search').click();
    const normal = await open();
    await normal.chooseOrder('insertion');
    return [...result, normal.tasks(), (await fixture()).tasks];
  }, [['Bel B', 'Bel A'], ['Bel A', 'Bel B'], ['Bel B', 'Bel A'], 'open-first', false,
    ['Bel B', 'Bel A'], [['Bel A', true], ['Lezen', false], ['Bel B', false]], calls.tasks], calls);

  const grouped = makeState([
    [1, 'Melk', false, 'werk'], [4, 'Thee', true, 'thuis'], [2, 'Brood', true, 'werk'],
    [5, 'Melk', false, 'thuis'], [3, 'Appels', false, 'werk'], [6, 'Koffie', true, 'thuis'],
    [7, 'Fruit', false, 'thuis'], [8, 'Brood', true, 'thuis'],
  ]);
  await check('Eigen plaatsen bij ordenen van open en voltooide taken', async ({ fixture, inputValue, open }) => {
    await fixture('write', inputValue);
    const { doc, chooseOrder, settled } = await open();
    const move = doc.defaultView.moveTaskWithinRubric;
    const order = (id) => [...doc.querySelectorAll(`[data-rubric-id="${id}"] li`)].map(row => Number(row.dataset.id));
    await chooseOrder('open-first');
    const rejected = [
      await move(3, 5, 'before'), await move(2, 1, 'before'),
      await move(3, 1, 'after'), await move(3, 3, 'before'), await move(3, 99, 'before'),
    ];
    const revision = (await fixture()).revision;
    await move(3, 1, 'before');
    await move(8, 4, 'before');
    const grouped = [order('werk'), order('thuis')];
    doc.querySelector('[data-id="3"] input[type=checkbox]').click();
    await settled();
    const checked = order('werk');
    doc.querySelector('[data-id="3"] input[type=checkbox]').click();
    await settled();
    const reopened = order('werk');
    await chooseOrder('insertion');
    const ungrouped = [order('werk'), order('thuis')];
    return [rejected, revision, grouped, checked, reopened, ungrouped, (await fixture()).tasks.map(task => task.id)];
  }, [[false, false, false, false, false], 2, [[3, 1, 2], [5, 7, 8, 4, 6]], [1, 3, 2], [3, 1, 2],
    [[3, 2, 1], [8, 5, 4, 7, 6]], [3, 8, 2, 5, 1, 4, 7, 6]], grouped);
  await restartBrowser();
  const inspect = (rubricId) => evaluate(`[...document.querySelectorAll('[data-rubric-id="${rubricId}"] li')].map(row => [
    Number(row.dataset.id), row.querySelector('.task-description').textContent, row.querySelector('input').checked
  ])`);
  assert.deepEqual(await inspect('werk'), [[3, 'Appels', false], [2, 'Brood', true], [1, 'Melk', false]]);
  assert.deepEqual(await inspect('thuis'), [[8, 'Brood', true], [5, 'Melk', false], [4, 'Thee', true], [7, 'Fruit', false], [6, 'Koffie', true]]);
  await evaluate(`(${browserActions})(document, ${waitForStorage}).chooseOrder('open-first')`);
  assert.deepEqual((await inspect('werk')).map(([id]) => id), [3, 1, 2]);
  assert.deepEqual((await inspect('thuis')).map(([id]) => id), [5, 7, 8, 4, 6]);
  console.log('OK Eigen volgorde en beide statusgroepen na volledig heropenen');

  const equalNames = makeState([[11, 'Lezen', false, 'werk'], [12, 'Wandelen', false, 'werk'], [13, 'Lezen', false, 'werk']]);
  await check('Gelijknamige taken en invoegen na een taak', async ({ fixture, inputValue, open, reload }) => {
    await fixture('write', inputValue);
    const { doc, settled } = await open();
    const move = doc.defaultView.moveTaskWithinRubric;
    await move(11, 12, 'after');
    const after = (await fixture()).tasks.map(task => task.id);
    await move(11, 12, 'before');
    await move(13, 11, 'before');
    doc.querySelector('[data-id="13"] input[type=checkbox]').click();
    await settled();
    const reopened = await reload();
    return [after, [...reopened.doc.querySelectorAll('[data-rubric-id="werk"] li')]
      .map(row => [Number(row.dataset.id), row.querySelector('input').checked])];
  }, [[12, 11, 13], [[13, true], [11, false], [12, false]]], equalNames);

  const rename = makeState([[1, 'A', false, 'werk'], [2, 'B', false, 'werk'], [3, 'C', true, 'werk']]);
  await check('Alleen de omschrijving wijzigen na het ordenen', async ({ fixture, inputValue, open }) => {
    await fixture('write', inputValue);
    const { doc, settled } = await open();
    await doc.defaultView.moveTaskWithinRubric(3, 1, 'before');
    doc.querySelector('[data-id="3"] .task-edit').click();
    const field = doc.querySelector('#edit-task-description');
    field.value = 'C bijgewerkt';
    field.dispatchEvent(new doc.defaultView.Event('input'));
    doc.querySelector('.task-editor button[type=submit]').click();
    await settled();
    return (await fixture()).tasks.map(({ id, description, completed }) => [id, description, completed]);
  }, [[3, 'C bijgewerkt', true], [1, 'A', false], [2, 'B', false]], rename);
  await restartBrowser();
  assert.deepEqual(await inspect('werk'), [[3, 'C bijgewerkt', true], [1, 'A', false], [2, 'B', false]]);
  console.log('OK Hernoemde taak blijft na volledige Edge-herstart bovenaan en voltooid');

  for (const fault of ['write-denied', 'quota', 'abort-after-put']) {
    await check(`Volgorde blijft behouden bij opslagfout: ${fault}`, async ({ fixture, inputValue, open }) => {
      await fixture('write', inputValue.base);
      const page = await open(inputValue.fault);
      const moved = await page.doc.defaultView.moveTaskWithinRubric(3, 1, 'before');
      const alert = page.doc.querySelector('#storage-error');
      const failed = [moved, alert.hidden, alert.textContent, page.tasks()];
      return [failed, (await open()).tasks(), await fixture()];
    }, [[false, false, 'Lokaal bewaren is mislukt. De takenlijst is ongewijzigd.',
      [['A', false], ['B', true], ['C', false], ['D', true], ['E', false]]],
    [['A', false], ['B', true], ['C', false], ['D', true], ['E', false]], base], { base, fault });
  }
  await checkTaskOrderingConflicts(base);
}

async function checkTaskOrderingConflicts(seed) {
  for (const change of ['volgorde', 'status', 'rubriek']) {
    await withSecondTab(async ([tabA, tabB]) => {
      const tabs = [tabA, tabB];
      const view = (tab) => evaluate(`[...document.querySelectorAll('[data-rubric-id="werk"] li')].map(row =>
        row.querySelector('.task-description').textContent)`, tab);
      const message = (tab) => evaluate(`document.querySelector('#storage-error').hidden ? '' :
        document.querySelector('#storage-error').textContent`, tab);
      await evaluate(`(${fixtureState})('write', ${JSON.stringify(seed)})`);
      for (const tab of tabs) await reloadTab(tab);
      assert.deepEqual(await Promise.all(tabs.map(tab => evaluate('storedRevision', tab))), [1, 1]);
      if (change === 'volgorde') {
        assert.equal(await evaluate("moveTaskWithinRubric(3, 1, 'before')", tabA), true);
      } else {
        await evaluate(`(async () => {
          if (${JSON.stringify(change)} === 'status') {
            document.querySelector('[data-id="3"] input').click();
          } else {
            document.querySelector('[data-id="3"] .task-edit').click();
            const choice = document.querySelector('#edit-task-rubric');
            choice.value = 'thuis';
            choice.dispatchEvent(new Event('change'));
            document.querySelector('.task-editor button[type=submit]').click();
          }
          await (${waitForStorage})();
        })()`, tabA);
      }
      const committed = await evaluate(`(${fixtureState})()`);
      assert.equal(committed.revision, 2);
      assert.equal(await message(tabA), '');
      const staleMove = change === 'volgorde' ? "moveTaskWithinRubric(2, 1, 'before')" : "moveTaskWithinRubric(3, 1, 'before')";
      assert.equal(await evaluate(staleMove, tabB), false);
      assert.match(await message(tabB), /ander tabblad.*niet opgeslagen.*Herlaad/);
      assert.deepEqual(await view(tabB), ['A', 'B', 'C']);
      assert.deepEqual(await evaluate(`(${fixtureState})()`), committed);
      const rejected = await message(tabB);
      for (const tab of tabs) await reloadTab(tab);
      const expected = change === 'volgorde' ? ['C', 'A', 'B'] : change === 'status' ? ['A', 'B', 'C'] : ['A', 'B'];
      assert.deepEqual(await Promise.all(tabs.map(view)), [expected, expected]);
      const task = committed.tasks.find(task => task.id === 3);
      assert.equal(task.completed, change === 'status');
      assert.equal(task.rubricId, change === 'rubriek' ? 'thuis' : 'werk');
      console.log(`OK Tabbladen bij ${change}: A opgeslagen zonder foutmelding; B: ${rejected} Werk na herladen in beide: ${expected.join(', ')}.`);
      if (change === 'volgorde') {
        assert.equal(await evaluate("moveTaskWithinRubric(2, 3, 'before')", tabB), true);
        assert.equal(await message(tabB), '');
        for (const tab of tabs) await reloadTab(tab);
        assert.deepEqual(await Promise.all(tabs.map(view)), [['B', 'C', 'A'], ['B', 'C', 'A']]);
        console.log('OK Na herladen slaat B zonder foutmelding B, C, A op; beide tabbladen tonen die volgorde.');
      }
    });
  }
}

async function checkTaskOrderingInterface() {
  const rubrics = [
    { id: 'niet-ingedeeld', name: 'Niet ingedeeld', color: 'gray', collapsed: false },
    { id: 'werk', name: 'Werk', color: 'green', collapsed: false },
    { id: 'thuis', name: 'Thuis', color: 'blue', collapsed: false },
  ];
  const task = (id, description, completed = false, rubricId = 'werk') => ({ id, description, completed, rubricId });
  const seed = async (tasks, order = 'insertion') => {
    const state = { version: 2, revision: 1, initialOrder: order, rubrics, tasks };
    await evaluate(`(async () => {
      localStorage.setItem(${JSON.stringify(taskOrderKey)}, ${JSON.stringify(order)});
      await (${fixtureState})('write', ${JSON.stringify(state)});
    })()`);
    await reloadTab(socket);
  };
  const settle = () => evaluate(`(${waitForStorage})()`);
  const rows = (rubricId = 'werk') => evaluate(`[...document.querySelectorAll('[data-rubric-id="${rubricId}"] li')].map(row => ({
    id: Number(row.dataset.id), description: row.querySelector('.task-description').textContent,
    completed: row.querySelector('.task-check input').checked, rubricId: row.closest('.rubric').dataset.rubricId
  }))`);
  const checkRows = async (expected, rubricId, description) => {
    const seen = await rows(rubricId);
    assert.deepEqual(seen, expected, description);
    console.log(`OK ${description}: ${seen.map(row => `${row.description} (${row.id}${row.completed ? ', voltooid' : ''})`).join(', ')}`);
  };
  const checkSaved = async (expected, description) => {
    await checkRows(expected, 'werk', `${description}, direct`);
    await reloadTab(socket);
    await checkRows(expected, 'werk', `${description}, na herladen`);
    await quiet();
    await click('#toggle-task-ordering');
  };
  const selector = (id, control) => `[data-id="${id}"] ${control}`;
  const step = (id, direction) => selector(id, `.task-step[data-direction="${direction}"]`);
  const point = (query, fraction = .5, scroll = true) => evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(query)});
    if (${scroll}) element.scrollIntoView({ block: 'nearest' });
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height * ${fraction} };
  })()`);
  async function mouse(type, { x, y }, pressed = false) {
    await browserCommand('Input.dispatchMouseEvent', {
      type, x, y, button: type === 'mouseMoved' ? 'none' : 'left',
      buttons: pressed ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1,
    });
  }
  const click = async (query) => {
    const position = await point(query);
    await mouse('mousePressed', position, true);
    await mouse('mouseReleased', position);
    await settle();
  };
  const key = async (key, code, windowsVirtualKeyCode) => {
    const input = { key, code, windowsVirtualKeyCode };
    const text = code === 'Enter' ? '\r' : undefined;
    await browserCommand('Input.dispatchKeyEvent', { ...input, type: text ? 'keyDown' : 'rawKeyDown', text });
    await browserCommand('Input.dispatchKeyEvent', { ...input, type: 'keyUp' });
    await settle();
  };
  const quiet = async () => {
    assert.deepEqual(await evaluate(`[
      document.querySelector('#toggle-task-ordering').textContent,
      document.querySelectorAll('.task-step, .task-grip').length
    ]`), ['Volgorde wijzigen', 0]);
  };
  const chooseOrder = (order) => evaluate(`(${browserActions})(document, ${waitForStorage}).chooseOrder(${JSON.stringify(order)})`);
  async function drag(from, to, placement, escape = false) {
    const start = await point(selector(from, '.task-grip'));
    const end = await point(`li[data-id="${to}"]`, placement === 'before' ? .15 : .85, false);
    await evaluate(`window.dropReached = new Promise(resolve => {
      const finish = ok => {
        window.removeEventListener('pointermove', moved);
        clearTimeout(timer);
        resolve(ok);
      };
      const moved = e => {
        if (Math.abs(e.clientX - ${end.x}) < 1 && Math.abs(e.clientY - ${end.y}) < 1) finish(true);
      };
      const timer = setTimeout(() => finish(false), 2000);
      window.addEventListener('pointermove', moved);
    }); true`);
    await mouse('mousePressed', start, true);
    for (const fraction of [.25, .6, 1]) {
      await mouse('mouseMoved', { x: start.x + (end.x - start.x) * fraction, y: start.y + (end.y - start.y) * fraction }, true);
    }
    // Meet pas na de lijsthandler. In de capture-fase kan de markering nog ontbreken.
    assert.equal(await evaluate(`window.dropReached`), true, 'Laatste muispositie ontvangen');
    if (escape) await key('Escape', 'Escape', 27);
    const indicated = await evaluate(`Boolean(document.querySelector('li[data-id="${to}"].task-drop-${placement}'))`);
    await mouse('mouseReleased', end);
    await settle();
    return indicated;
  }

  await browserCommand('Emulation.setDeviceMetricsOverride', { width: 1000, height: 900, deviceScaleFactor: 1, mobile: false });
  const [a, b, c, other] = [task(11, 'Lezen'), task(12, 'Wandelen'), task(13, 'Lezen', true), task(14, 'Reizen', false, 'thuis')];
  const controls = () => evaluate(`[...document.querySelectorAll('[data-rubric-id="werk"] .task-step')].map(button => button.disabled)`);
  await seed([a, b, c, other]);
  await click('#toggle-task-ordering');
  const gripStart = await point(selector(13, '.task-grip'));
  const target = await point(selector(11, '.task-description'));
  await mouse('mousePressed', gripStart, true);
  await mouse('mouseMoved', target, true);
  await evaluate(`(${browserActions})(document, ${waitForStorage}).search('lezen')`);
  await mouse('mouseReleased', target);
  await quiet();
  await key('Tab', 'Tab', 9);
  assert.equal(await evaluate('document.activeElement.id'), 'clear-search');
  assert.equal(await evaluate("document.querySelector('#toggle-task-ordering').disabled"), true);
  await checkRows([a, c], 'werk', 'Zoeken breekt een lopende sleepactie af');
  await click('#clear-search');
  await quiet();
  await checkRows([a, b, c], 'werk', 'Wissen behoudt ook de verborgen positie');
  assert.equal(await evaluate('storedRevision'), 1);
  await click('#close-search');
  await click('#toggle-task-ordering');
  assert.equal(await drag(13, 11, 'before'), true);
  await click(step(13, 'down'));
  await checkRows([a, c, b], 'werk', 'Eerste stap na hervatten van ordenen');
  await click(step(13, 'down'));
  await checkRows([a, b, c], 'werk', 'Beide manieren van ordenen werken weer');

  for (const mechanism of ['stapknoppen', 'slepen met muis']) {
    await seed([a, b, c, other]);
    await quiet();
    await click('#toggle-task-ordering');
    assert.deepEqual(await controls(), [true, false, false, false, false, true]);
    if (mechanism === 'stapknoppen') {
      await click(step(13, 'up'));
      assert.equal(await evaluate("document.activeElement.dataset.direction"), 'up');
      await key('Enter', 'Enter', 13);
      assert.equal(await evaluate("document.activeElement.closest('li').dataset.id"), '13');
      assert.equal(await evaluate("document.activeElement.dataset.direction"), 'down');
      assert.match(await evaluate("document.querySelector('#task-position').textContent"), /positie 1 van 3 in Werk/);
    } else {
      assert.equal(await drag(13, 11, 'before'), true);
      assert.equal(await evaluate("document.activeElement.closest('li').dataset.id"), '13');
    }
    await checkSaved([c, a, b], `${mechanism} in Eigen volgorde naar de eerste plek`);
    assert.deepEqual(await rows('thuis'), [other]);
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(step(13, 'up'))}).disabled`), true);
    if (mechanism === 'stapknoppen') {
      await click(step(13, 'down'));
      await key('Enter', 'Enter', 13);
    } else assert.equal(await drag(13, 12, 'after'), true);
    await checkSaved([a, b, c], `${mechanism} in Eigen volgorde naar de laatste plek`);
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(step(13, 'down'))}).disabled`), true);
  }

  const [milk, bread, apples, tea, coffee] = [
    task(1, 'Melk'), task(2, 'Brood', true), task(3, 'Appels'), task(4, 'Thee', true), task(5, 'Koffie', true),
  ];
  for (const mechanism of ['stapknoppen', 'slepen met muis']) {
    await seed([milk, bread, apples, tea, coffee, other], 'open-first');
    await click('#toggle-task-ordering');
    if (mechanism === 'stapknoppen') {
      await click(step(3, 'up'));
      assert.match(await evaluate("document.querySelector('#task-position').textContent"), /positie 1 van 2 in Werk, open taken/);
    } else assert.equal(await drag(3, 1, 'before'), true);
    await checkSaved([apples, milk, bread, tea, coffee], `${mechanism} in Open taken eerst, open groep`);
    if (mechanism === 'stapknoppen') {
      await click(step(5, 'up'));
      await key('Enter', 'Enter', 13);
    } else assert.equal(await drag(5, 2, 'before'), true);
    await checkSaved([apples, milk, coffee, bread, tea], `${mechanism} in Open taken eerst, voltooide groep`);
    await chooseOrder('insertion');
    await checkSaved([apples, coffee, milk, bread, tea], `${mechanism}, terug naar Eigen volgorde met vaste groepsplaatsen`);
  }

  await seed([milk, bread, apples, other], 'open-first');
  await click('#toggle-task-ordering');
  assert.deepEqual(await controls(), [true, false, false, true, true, true]);
  assert.equal(await drag(1, 2, 'before'), false);
  assert.equal(await drag(1, 14, 'before'), false);
  assert.equal(await drag(3, 1, 'before', true), false);
  assert.equal(await evaluate('storedRevision'), 1);
  assert.deepEqual(await rows(), [milk, apples, bread]);
  await click(selector(1, '.task-edit'));
  await browserCommand('Input.insertText', { text: ' concept' });
  assert.deepEqual(await controls(), [true, true, true, true, true, true]);
  assert.equal(await drag(3, 1, 'before'), false);
  assert.equal(await evaluate("document.querySelector('#edit-task-description').value"), 'Melk concept');
  await click('.task-editor-actions button[type=button]');
  assert.deepEqual(await controls(), [true, false, false, true, true, true]);
  await click('#add-rubric');
  await browserCommand('Input.insertText', { text: 'Concept voor rubriek' });
  assert.deepEqual(await controls(), [true, true, true, true, true, true]);
  assert.equal(await drag(3, 1, 'before'), false);
  assert.equal(await evaluate("document.querySelector('#rubric-name').value"), 'Concept voor rubriek');
  await click('#cancel-rubric');
  await checkSaved([milk, apples, bread], 'Ongeldige doelen, Escape en geopende formulieren behouden de volgorde');

  const first = task(20, 'A', false, 'niet-ingedeeld');
  const completed = task(21, 'B', true);
  const open = task(22, 'C');
  const next = task(23, 'D', false, 'thuis');
  const last = task(24, 'E', true, 'thuis');
  await seed([first, completed, open, next, last]);
  await click('#toggle-task-ordering');
  await click(step(22, 'up'));
  await click(step(24, 'up'));
  await click('[data-rubric-id="werk"] .task-add');
  await browserCommand('Input.insertText', { text: 'Nieuw' });
  await click('#task-form button[type=submit]');
  const added = await rows();
  const newId = added.at(-1).id;
  assert.ok(![first, completed, open, next, last].some(row => row.id === newId));
  assert.deepEqual(added, [open, completed, task(newId, 'Nieuw')]);
  await click(selector(21, '.task-edit'));
  await evaluate(`(() => {
    const select = document.querySelector('#edit-task-rubric');
    select.value = 'thuis';
    select.dispatchEvent(new Event('change'));
  })()`);
  await click('.task-editor-actions button[type=submit]');
  assert.deepEqual(await rows('thuis'), [last, next, { ...completed, rubricId: 'thuis' }]);
  await click('#manage-rubrics');
  await click('#managed-rubrics [data-rubric-id="thuis"] [data-action="delete"]');
  await click('#save-rubric');
  await click('#manage-rubrics');
  const back = [first, ...[last, next, completed].map(row => ({ ...row, rubricId: 'niet-ingedeeld' }))];
  await checkRows(back, 'niet-ingedeeld', 'Toevoegen en potlood achteraan, verwijderen behoudt de handmatige volgorde');
  await reloadTab(socket);
  await checkRows(back, 'niet-ingedeeld', 'Teruggeplaatste taken na herladen');
  assert.deepEqual(await evaluate("[...document.querySelectorAll('.rubric')].map(section => section.dataset.rubricId)"), ['niet-ingedeeld', 'werk']);

  await browserCommand('Emulation.setDeviceMetricsOverride', { width: 320, height: 720, deviceScaleFactor: 1, mobile: true });
  await browserCommand('Emulation.setTouchEmulationEnabled', { enabled: true });
  try {
    const touch = (type, where) => browserCommand('Input.dispatchTouchEvent', { type, touchPoints: where ? [where] : [] });
    const tabPastTask = async (id, nextId) => {
      await evaluate(`document.querySelector(${JSON.stringify(selector(id, '.task-remove'))}).focus()`);
      await key('Tab', 'Tab', 9);
      assert.deepEqual(await evaluate(`[
        document.activeElement.closest('li')?.dataset.id,
        document.activeElement.type
      ]`), [String(nextId), 'checkbox']);
    };
    await seed([milk, bread, apples]);
    await quiet();
    await tabPastTask(1, 2);
    await click('#toggle-task-ordering');
    assert.equal(await evaluate("document.querySelector('#toggle-task-ordering').textContent"), 'Klaar');
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('[data-id="1"] .task-step')].map(button => [
      button.textContent, button.getAttribute('aria-label')
    ])`), [['↑', 'Melk omhoog verplaatsen'], ['↓', 'Melk omlaag verplaatsen']]);
    await evaluate("document.querySelector('[data-id=\"1\"] .task-remove').focus()");
    await key('Tab', 'Tab', 9);
    assert.equal(await evaluate("document.activeElement.getAttribute('aria-label')"), 'Melk omlaag verplaatsen');
    const start = await point(selector(3, '.task-grip'));
    const aboveMilk = await point('li[data-id="1"]', .15, false);
    await touch('touchStart', start);
    await touch('touchMove', { x: start.x, y: start.y - 20 });
    await touch('touchMove', aboveMilk);
    await touch('touchEnd');
    await settle();
    await checkRows([apples, milk, bread], 'werk', '320 pixels: Appels via de greep verplaatst');
    await click(step(2, 'up'));
    await checkRows([apples, bread, milk], 'werk', '320 pixels: Brood daarna met de pijl verplaatst');
    assert.deepEqual((await evaluate(`(${fixtureState})()`)).tasks, [apples, bread, milk]);
    await click('#toggle-task-ordering');
    await quiet();
    assert.equal(await evaluate('document.activeElement.id'), 'toggle-task-ordering');
    await tabPastTask(3, 2);
    assert.equal(await evaluate('storedRevision'), 3, 'Klaar doet geen extra schrijfactie');
    await reloadTab(socket);
    await quiet();
    await checkRows([apples, bread, milk], 'werk', '320 pixels: volgorde na Klaar en herladen');
    await click('#toggle-task-ordering');
    await click(step(1, 'up'));
    await reloadTab(socket);
    await quiet();
    await checkRows([apples, milk, bread], 'werk', '320 pixels: volgorde na herladen zonder Klaar');

    const long = Array.from({ length: 19 }, (_, index) => task(index + 1,
      index === 1 ? 'Vakantievoorbereidingscontrole'.repeat(7) : `Taak ${index + 1}`, index === 3));
    await seed(long);
    await click('#toggle-task-ordering');
    assert.equal(await evaluate(`document.documentElement.scrollWidth === 320 &&
      [...document.querySelectorAll('.task-step, .task-grip')].every(element => {
        const bounds = element.getBoundingClientRect();
        return bounds.left >= 0 && bounds.right <= 320 && bounds.height >= 44 && bounds.width >= 44;
      })`), true);
    const text = await point(selector(2, '.task-description'), .85);
    const before = await evaluate('scrollY');
    await touch('touchStart', text);
    for (const shift of [20, 72, 131]) {
      await touch('touchMove', { x: text.x, y: text.y - shift });
      await delay(22);
    }
    await touch('touchEnd');
    assert.ok(await evaluate('scrollY') > before, 'Vegen op taaktekst scrollt de lange lijst');
    assert.deepEqual(await rows(), long);
    await seed(long);
    await click('#toggle-task-ordering');

    const grip = await point(selector(1, '.task-grip'));
    await touch('touchStart', grip);
    await touch('touchMove', { x: grip.x, y: grip.y + 35 });
    await touch('touchCancel');
    assert.equal(await evaluate('storedRevision'), 1);
    assert.equal(await evaluate("Boolean(document.querySelector('.task-dragging, .task-drop-before, .task-drop-after'))"), false);
    await touch('touchStart', grip);
    await touch('touchMove', { x: grip.x, y: grip.y + 40 });
    await touch('touchMove', { x: grip.x, y: 703 });
    let end;
    for (let attempt = 0; attempt < 160; attempt++) {
      end = await point('li[data-id="17"]', .15, false);
      if (end.y < 660) break;
      await delay(25);
    }
    assert.ok(end.y > 55 && end.y < 660, 'Randscrollen brengt taak 17 buiten het oorspronkelijke schermbereik in beeld');
    await touch('touchMove', { x: grip.x, y: 450 });
    await delay(50);
    end = await point('li[data-id="17"]', .15, false);
    await touch('touchMove', end);
    await delay(50);
    const marker = await evaluate(`(() => {
      const target = document.querySelector('.task-drop-before, .task-drop-after');
      return target ? [target.dataset.id, target.classList.contains('task-drop-before')] : null;
    })()`);
    assert.deepEqual(marker, ['17', true]);
    await touch('touchEnd');
    await settle();
    const resizedOrder = [...long.slice(1, 16), long[0], ...long.slice(16)];
    await checkRows(resizedOrder, 'werk', 'Aanraaksleepbeweging bij 320 pixels naar taak 17, direct');
    await reloadTab(socket);
    await quiet();
    await checkRows(resizedOrder, 'werk', 'Aanraaksleepbeweging bij 320 pixels naar taak 17, na herladen');
  } finally {
    await browserCommand('Emulation.setTouchEmulationEnabled', { enabled: false });
    await browserCommand('Emulation.clearDeviceMetricsOverride');
  }
}

async function checkMobileMigration() {
  const legacy = [
    { id: 11, description: 'Bestaande voltooide taak', completed: true },
    { id: 12, description: 'Bestaande open taak', completed: false },
  ];
  const name = 'Vakantievoorbereidingsrubriek'.repeat(6);
  const description = 'Vakantievoorbereidingscontrole'.repeat(8);
  const mobile = async () => {
    await browserCommand('Emulation.setDeviceMetricsOverride', {
      width: 320, height: 850, deviceScaleFactor: 1, mobile: true,
    });
    await browserCommand('Emulation.setTouchEmulationEnabled', { enabled: true });
  };
  const tap = async (selector) => {
    const point = await evaluate(`(() => {
      const target = document.querySelector(${JSON.stringify(selector)});
      target.scrollIntoView({ block: 'center' });
      const rect = target.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    })()`);
    await browserCommand('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await browserCommand('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await evaluate(`(${waitForStorage})()`);
  };
  await evaluate(`(async () => {
    await (${fixtureState})('clear');
    localStorage.removeItem(${JSON.stringify(stateKey)});
    localStorage.removeItem(${JSON.stringify(taskOrderKey)});
    localStorage.removeItem(${JSON.stringify(legacyOrderKey)});
    localStorage.setItem(${JSON.stringify(storageKey)}, ${JSON.stringify(JSON.stringify(legacy))});
  })()`);
  await mobile();
  await reloadTab(socket);
  const summary = () => evaluate(`(${rubricSummary})(document)`);
  const defaultRubric = ['Niet ingedeeld', 'gray', 'true', '○ 1', '✓ 1', legacy.map(task => task.description), false];
  assert.deepEqual(await summary(), [defaultRubric]);
  await tap('#add-rubric');
  await browserCommand('Input.insertText', { text: name });
  await tap('#save-rubric');
  await tap('.rubric:last-child .task-add');
  await browserCommand('Input.insertText', { text: description });
  await tap('#task-form button[type=submit]');
  await tap('[data-id="11"] .task-edit');
  await evaluate(`(() => {
    const choice = document.querySelector('#edit-task-rubric');
    choice.selectedIndex = 1;
    choice.dispatchEvent(new Event('change'));
  })()`);
  await tap('.task-editor button[type=submit]');
  assert.equal(await evaluate("document.activeElement.matches('[data-id=\"11\"] .task-edit')"), true);
  const narrowControls = ['.rubric-toggle', '.task-add', '.rubric-open', '.rubric-completed']
    .map(selector => `.rubric:last-child ${selector}`).join(', ');
  assert.equal(await evaluate(`document.documentElement.scrollWidth === 320 &&
    [...document.querySelectorAll(${JSON.stringify(narrowControls)})].every(control => {
      const rect = control.getBoundingClientRect();
      return rect.width > 0 && rect.left >= 0 && rect.right <= 320;
    })`), true);
  const moved = [description, legacy[0].description];
  const open = [name, 'gray', 'true', '○ 1', '✓ 1', moved, false];
  const remaining = ['Niet ingedeeld', 'gray', 'true', '○ 1', '✓ 0', [legacy[1].description], false];
  assert.deepEqual(await summary(), [remaining, open]);
  await tap('.rubric:last-child .rubric-toggle');
  await evaluate(`(${traceTaskStorage})('zoekproef')`);
  await tap('#open-search');
  await browserCommand('Input.insertText', { text: 'vakantie voltooide' });
  assert.deepEqual(await summary(), [[name, 'gray', 'true', '○ 0', '✓ 1', [legacy[0].description], false]]);
  assert.deepEqual(await evaluate('taskStorageProbe.entries'), []);
  await tap('[data-id="11"] .task-check');
  assert.deepEqual(await summary(), [[name, 'gray', 'true', '○ 1', '✓ 0', [legacy[0].description], false]]);
  await tap('[data-id="11"] .task-check');
  await restartBrowser();
  assert.deepEqual(await evaluate("[document.querySelector('#search-panel').hidden, document.querySelector('#task-search').value]"), [true, '']);
  await mobile();
  assert.deepEqual(await summary(), [remaining, [name, 'gray', 'false', '○ 1', '✓ 1', moved, true]]);
  await tap('.rubric:last-child .rubric-toggle');
  assert.deepEqual(await summary(), [remaining, open]);
  await tap('#open-search');
  await browserCommand('Input.insertText', { text: 'voltooide' });
  await tap('[data-id="11"] .task-edit');
  await evaluate(`(() => {
    const select = document.querySelector('#edit-task-rubric');
    select.value = 'niet-ingedeeld';
    select.dispatchEvent(new Event('change'));
  })()`);
  await tap('.task-editor button[type=submit]');
  assert.deepEqual(await summary(), [['Niet ingedeeld', 'gray', 'true', '○ 0', '✓ 1', [legacy[0].description], false]]);
  await tap('.task-remove');
  assert.equal(await evaluate("document.querySelector('#search-status').textContent.startsWith('0 taken')"), true);
  await tap('#clear-search');
  assert.deepEqual(await summary(), [remaining, [name, 'gray', 'true', '○ 1', '✓ 0', [description], false]]);
  console.log('OK Volledige aanraakroute op 320 CSS-pixels met oude taken, lange tekst en Edge-herstart');
}

async function checkDeadlineLayout(task, state) {
  const deadlines = ['2028-02-28T14:15', '2028-02-29T14:15', '2028-03-01', '2028-03-03', '2028-02-28'];
  const sample = deadlines.map((deadline, i) => ({ ...task, id: i + 1, deadline, completed: i === 4 }));
  const colors = [
    ['Verlopen', 'rgb(255, 226, 229)', 'rgb(128, 15, 26)'],
    ['Vandaag', 'rgb(255, 232, 203)', 'rgb(113, 53, 0)'],
    ['Morgen', 'rgb(221, 236, 255)', 'rgb(21, 55, 103)'],
  ];
  for (const count of [1, 100, 0]) {
    const extra = Array.from({ length: count === 100 ? 297 : 0 }, (_, i) =>
      ({ ...sample[i % 3], id: i + 6, rubricId: 'dicht' }));
    const data = { ...state, rubrics: [...state.rubrics, {
      ...state.rubrics[0], id: 'dicht', name: 'Dicht', collapsed: true,
    }], tasks: count ? [...sample, ...extra] : sample.map(row => ({ ...row, completed: true })) };
    await evaluate(`(${fixtureState})('write', ${JSON.stringify(data)})`);
    await reloadTab(socket);
    for (const width of [320, 360, 1366]) {
      await browserCommand('Emulation.setDeviceMetricsOverride', { width, height: 900, mobile: false, deviceScaleFactor: 1 });
      for (const scale of [100, 200]) {
        const result = await evaluate(`(() => {
          document.documentElement.style.fontSize = '${scale}%';
          refreshDeadlines(new Date('2028-02-29T11:00'));
          const all = selector => [...document.querySelectorAll(selector)].filter(node => node.getClientRects().length);
          const box = node => node.getBoundingClientRect();
          const title = box(document.querySelector('#deadline-summary strong'));
          const labels = all('.deadline-counts .deadline-label');
          const line = new Range();
          line.selectNodeContents(document.querySelector('.task-description'));
          const palette = selector => all(selector).map(node => {
            const style = getComputedStyle(node);
            return [node.textContent, style.backgroundColor, style.color];
          });
          const content = all('#deadline-summary strong, .deadline-label, .deadline time, .task-check, .task-edit, .task-remove');
          const rects = content.map(box);
          return {
            summary: palette('.deadline-counts .deadline-label'),
            rows: palette('.deadline .deadline-label'),
            dates: all('.deadline').map(node => node.textContent),
            gap: box(document.querySelector('.deadline')).top - line.getBoundingClientRect().bottom,
            below: box(labels[0]).top >= title.bottom,
            fits: document.documentElement.scrollWidth <= innerWidth && content.every(node =>
              node.scrollWidth <= node.clientWidth + 1 && box(node).right <= innerWidth && box(node).left >= 0),
            separate: rects.every((a, i) => rects.slice(i + 1).every(b =>
              a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom)),
            touch: all('.task-check, .task-edit, .task-remove').every(node => box(node).width >= 44 && box(node).height >= 44),
            dateColor: getComputedStyle(document.querySelector('.deadline time')).color,
          };
        })()`);
        const context = width + 'px, ' + scale + '%, aantal ' + count;
        assert.deepEqual(result.summary, colors.map(([name, bg, fg]) => [name + ' ' + count, bg, fg]), context);
        assert.deepEqual(result.rows, count ? colors : [], context);
        assert.deepEqual(result.dates, ['28-02-2028 14:15', '29-02-2028 14:15', '01-03-2028', '03-03-2028', '28-02-2028']
          .map((date, i) => count && i < 4 ? (colors[i]?.[0] ?? 'Later') + ' ' + date : date), context);
        assert.equal(result.dateColor, 'rgb(36, 53, 75)');
        if (scale === 100 && count === 1) assert.equal(result.below, width < 1366, context);
        assert.ok(result.gap >= 0 && result.gap < (scale === 100 ? 19 : 39), context);
        assert.ok(result.fits && result.separate && result.touch, context + JSON.stringify(result));
      }
    }
  }
  console.log('OK Deadlineweergave op 320, 360 en 1366 pixels met 0, 1 en 100 per status op 100% en 200%');
}

// Handmatig vastgelegde referenties uit het goedgekeurde ontwerp, los van de app.
const work = { id: 'werk', name: 'Werk', color: 'green', collapsed: false };
const home = { id: 'thuis', name: 'Thuis', color: 'blue', collapsed: false };
const bel = { id: 7, description: 'Bel', rubricId: 'werk', completed: false, deadline: '2027-04-03' };
const secondBel = { ...bel, id: 8 };
const mail = { ...bel, id: 9, description: 'Mail' };
const reference = {
  version: 4, revision: 20, initialOrder: 'insertion',
  rubrics: [{ id: 'niet-ingedeeld', name: 'Niet ingedeeld', color: 'gray', collapsed: false }, work, home],
  tasks: [bel, secondBel, mail],
};
const deleted = { ...reference, revision: 21, tasks: [bel, mail] };
const restored = { ...reference, revision: 22 };
const post = { ...reference, revision: 23, tasks: [bel, secondBel, { ...mail, description: 'Post' }] };
const competing = { ...reference, revision: 22, tasks: [bel, { ...mail, completed: true }] };

async function checkFormFocus() {
  await check('T28 validatiefout blijft bij afvinken buiten de treffers', async ({ fixture, inputValue, open }) => {
    await fixture('write', inputValue);
    const { doc, clock, toggle } = await open();
    const get = selector => doc.querySelector(selector);
    clock('2027-04-03T09:00');
    get('button[data-status=Vandaag]').click();
    get('.task-edit').click();
    get('#edit-date').value = '';
    get('#edit-time').value = '12:30';
    get('#edit-time').dispatchEvent(new Event('input', { bubbles: true }));
    get('.task-editor').requestSubmit();
    const before = doc.activeElement.id;
    get('.task-check input').focus();
    await toggle(0);
    return [before, doc.activeElement.id, get('#edit-date').getAttribute('aria-invalid'),
      get('#edit-time').value, get('.task-editor .deadline-fields p').hidden, (await fixture()).tasks[0]];
  }, ['edit-date', 'edit-date', 'true', '12:30', false, { ...bel, completed: true }], reference);

  await check('T28 klokgrens met toevoegen en focus op een verdwijnende rij', async ({ fixture, inputValue, open }) => {
    await fixture('write', inputValue);
    const { doc, clock, search } = await open();
    clock('2027-04-03T23:59:58');
    search('bel');
    doc.querySelector('button[data-status=Vandaag]').click();
    doc.querySelector('.task-add').click();
    doc.querySelector('#description').value = 'Concept';
    doc.querySelector('.task-check input').focus();
    clock('2027-04-04T00:00:00');
    return [doc.activeElement.id, doc.activeElement.value, doc.querySelector('#task-search').value, await fixture()];
  }, ['description', 'Concept', 'bel', reference], reference);
}

async function checkFilteredEditFocus() {
  const key = async (key, code, windowsVirtualKeyCode, modifiers = 0) => {
    const input = { key, code, windowsVirtualKeyCode, modifiers };
    const text = code === 'Enter' ? '\r' : code === 'Space' ? ' ' : undefined;
    await browserCommand('Input.dispatchKeyEvent', { ...input, type: text ? 'keyDown' : 'rawKeyDown', text });
    await browserCommand('Input.dispatchKeyEvent', { ...input, type: 'keyUp' });
    await evaluate(`(${waitForStorage})()`);
  };
  const focus = () => evaluate(`document.activeElement.id ||
    (document.activeElement.matches('.edit-conflict button') ? document.activeElement.textContent : document.activeElement.tagName)`);
  const completed = { ...bel, completed: true };
  const saved = { ...completed, description: 'Andere versie' };
  const changed = { ...reference, revision: 22, tasks: [saved, secondBel, mail] };
  const observed = [];
  for (const method of ['muis', 'spatie']) {
    await evaluate(`(${fixtureState})('write', ${JSON.stringify(reference)})`);
    await reloadTab(socket);
    const point = await evaluate(`(() => {
      const page = (${browserActions})(document, ${waitForStorage});
      page.clock('2027-04-03T09:00');
      document.querySelector('button[data-status=Vandaag]').click();
      document.querySelector('.task-edit').click();
      const field = document.activeElement;
      field.value = 'Mijn concept';
      field.dispatchEvent(new Event('input'));
      const check = document.querySelector('.task-check input');
      if ('${method}' === 'spatie') check.focus();
      check.scrollIntoView({ block: 'center' });
      const rect = check.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })()`);
    if (method === 'muis') {
      for (const type of ['mousePressed', 'mouseReleased']) {
        await browserCommand('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
      }
      await evaluate(`(${waitForStorage})()`);
    } else await key(' ', 'Space', 32);
    const afterCheck = await focus();
    assert.deepEqual(await evaluate(`[list.querySelectorAll('li').length, document.querySelector('#edit-task-description').value,
      !!list.querySelector('.task-editor'), document.querySelector('[aria-pressed=true]').disabled, category]`),
      [2, 'Mijn concept', false, true, 'Vandaag']);
    assert.deepEqual(await evaluate(`(${fixtureState})()`), { ...reference, revision: 21, tasks: [completed, secondBel, mail] });
    await withSecondTab(async ([first, second]) => {
      await reloadTab(second);
      await evaluate(`(async () => {
        document.querySelector('[data-id="7"] .task-edit').click();
        const field = document.querySelector('#edit-task-description');
        field.value = 'Andere versie';
        field.dispatchEvent(new Event('input'));
        field.form.requestSubmit();
        await (${waitForStorage})();
      })()`, second);
      await browserCommand('Page.bringToFront', {}, first);
      await evaluate(`document.querySelector('.task-editor-actions [type=submit]').focus()`);
      await key('Enter', 'Enter', 13);
      const afterConflict = await focus();
      observed.push([method, afterCheck, afterConflict]);
      assert.match(await evaluate("document.querySelector('[data-conflict=stored]').textContent"), /Andere versie/);
      assert.match(await evaluate("document.querySelector('[data-conflict=draft]').textContent"), /Mijn concept/);
      assert.deepEqual(await evaluate(`(${fixtureState})()`), changed);
    });
  }
  assert.deepEqual(observed, [
    ['muis', 'edit-task-description', 'Opgeslagen tekst behouden'],
    ['spatie', 'edit-task-description', 'Opgeslagen tekst behouden'],
  ], 'Focus na afvinken en na conflict buiten de treffers');
  await key('Tab', 'Tab', 9);
  assert.equal(await focus(), 'Eigen concept opslaan');
  await key('Tab', 'Tab', 9, 8);
  assert.equal(await focus(), 'Opgeslagen tekst behouden');
  await key('Enter', 'Enter', 13);
  assert.equal(await evaluate('document.activeElement.dataset.status'), 'Vandaag');
  assert.deepEqual(await evaluate(`(${fixtureState})()`), changed);
  console.log('OK T28 focus na afvinken en conflict buiten Vandaag, muis, spatie, Tab, Shift+Tab en Enter');
}

async function checkRecoveryConflicts() {
  await withSecondTab(async ([first, second]) => {
    const act = (tab, action) => evaluate(`(async () => {
      ${action}
      await (${waitForStorage})();
    })()`, tab);
    for (const restoreFirst of [false, true]) {
      await evaluate(`(${fixtureState})('write', ${JSON.stringify(reference)})`);
      await reloadTab(first);
      await act(first, `
        window.Date = class extends Date {
          constructor(...args) { super(...(args.length ? args : ['2027-04-03T09:00'])); }
          static now() { return Date.parse('2027-04-03T09:00'); }
        };
        document.querySelector('[data-status="Vandaag"]').click();
        document.querySelector('[data-id="8"] .task-remove').click();
      `);
      await reloadTab(second);
      assert.equal(await evaluate("document.querySelector('#undo') === null && !category && storedRevision === 21", second), true);
      const recover = () => act(first, "document.querySelector('#undo').click()");
      const complete = () => act(second, "document.querySelector('[data-id=\"9\"] input').click()");
      if (restoreFirst) {
        await recover();
        await complete();
      } else {
        await complete();
        await recover();
        assert.deepEqual(await evaluate("[category, list.querySelectorAll('li').length, !!document.querySelector('#undo')]", first),
          ['Vandaag', 2, false]);
      }
      assert.match(await evaluate("storageError.hidden ? '' : storageError.textContent", restoreFirst ? second : first), /ander tabblad/);
      const expected = restoreFirst ? restored : competing;
      await reloadTab(first);
      assert.deepEqual(await evaluate(`(${fixtureState})()`, first), expected);
      assert.deepEqual(await evaluate("refreshDeadlines(new Date('2027-04-03T09:00')); [category, !!document.querySelector('#undo'), document.querySelector('#deadline-summary').textContent]", first),
        ['', false, 'Deadlines t/m morgen Verlopen 0 Vandaag ' + (restoreFirst ? 3 : 1) + ' Morgen 0']);
    }
  });
  console.log('OK T28 twee tabs, beide schrijfvolgordes en herladen');

  for (const fault of ['quota', 'read', 'missing', 'invalid', 'occupied']) {
    await check('T28 opslagbeveiliging — ' + fault, async ({ open, fixture, inputValue }) => {
      const { fault, reference } = inputValue;
      await fixture('write', reference);
      const { doc, remove, settled } = await open();
      const win = doc.defaultView;
      const store = win.IDBObjectStore.prototype;
      await remove(1);
      const button = doc.querySelector('#undo');
      const original = store.put;
      if (fault === 'quota') store.put = () => { throw new win.DOMException('Vol', 'QuotaExceededError'); };
      if (fault === 'read') store.get = () => { throw new win.DOMException('Geen toegang', 'SecurityError'); };
      if (fault === 'missing') await fixture('clear');
      if (fault === 'invalid') await fixture('write', { version: 4, revision: 21 });
      if (fault === 'occupied') await fixture('write', { ...reference, revision: 21 });
      const before = await fixture();
      button.click();
      await settled();
      const same = JSON.stringify(before) === JSON.stringify(await fixture());
      const message = doc.querySelector('#undo-status').textContent;
      const result = [same, button.isConnected, /geweigerd/.test(message), doc.querySelector('#task-order').disabled];
      if (fault === 'quota') {
        store.put = original;
        button.click();
        await settled();
        result.push(await fixture());
      }
      return result;
    }, fault === 'quota' ? [true, true, false, false, restored] : [true, false, true, fault !== 'occupied'], { fault, reference });
  }
}

async function checkOffer() {
  await check('T28 snelle verwijderingen, mislukte tweede actie en oude knop', async ({ doc, add, remove, fixture, settled }) => {
    const get = selector => doc.querySelector(selector);
    await add('A');
    await add('B');
    await remove(0);
    const old = get('#undo');
    const store = doc.defaultView.IDBObjectStore.prototype;
    const original = store.put;
    store.put = () => { throw new Error('vol'); };
    await remove(0);
    const result = [old === get('#undo'), (await fixture()).revision];
    store.put = original;
    await remove(0);
    old.click();
    result.push((await fixture()).tasks.length, doc.activeElement.className);
    get('#undo').click();
    await settled();
    return [...result, (await fixture()).tasks.map(t => t.description), doc.activeElement.className];
  }, [true, 3, 0, 'task-add', ['B'], 'task-edit']);

  await check('T28 vrije ID blijft gereserveerd', async ({ open, fixture, inputValue }) => {
    await fixture('write', inputValue);
    const { doc, remove, add, settled } = await open();
    await remove(0);
    await add('Nieuw');
    doc.querySelector('#undo').click();
    await settled();
    return (await fixture()).tasks.map(t => [t.id, t.description, t.completed, 'deadline' in t]);
  }, [[2, 'Nieuw', false, false], [1, 'Oud', true, false]], {
    ...reference, tasks: [{ id: 1, description: 'Oud', completed: true, rubricId: 'niet-ingedeeld' }],
  });

  for (const mode of ['tijdig', 'grens', 'focus', 'aanwijzer', 'achtergrond', 'formulier']) {
    await check('T28 herstelklok — ' + mode, async ({ doc, add, remove, settled, inputValue, fixture }) => {
      const win = doc.defaultView;
      const get = selector => doc.querySelector(selector);
      let now = 0;
      win.performance.now = () => now;
      const long = inputValue === 'focus';
      if (long) get('#undo-duration').value = '100';
      await add('A');
      await remove(0);
      const button = get('#undo');
      const result = [];
      if (long || inputValue === 'aanwijzer') {
        now = 8000;
        if (long) button.focus();
        else get('#undo-notice').dispatchEvent(new win.PointerEvent('pointerenter', { pointerType: 'mouse' }));
        now = 38000;
        if (long) get('#task-order').focus();
        else get('#undo-notice').dispatchEvent(new win.PointerEvent('pointerleave'));
        await Promise.resolve();
        result.push(get('#undo-time').textContent);
      } else if (inputValue === 'formulier') {
        get('.task-add').click();
        result.push(button.disabled);
        get('#cancel-add-task').click();
        get('#manage-rubrics').click();
        result.push(button.disabled);
        get('#manage-rubrics').click();
      } else if (inputValue === 'achtergrond') {
        let hidden = true;
        const wall = win.Date.now();
        Object.defineProperty(doc, 'hidden', { get: () => hidden });
        doc.dispatchEvent(new win.Event('visibilitychange'));
        win.Date.now = () => wall + 11000;
        hidden = false;
        doc.dispatchEvent(new win.Event('visibilitychange'));
      } else now = inputValue === 'tijdig' ? 9999 : 10000;
      button.click();
      now = 110000;
      button.click();
      await settled();
      return [...result, (await fixture()).tasks.length, button.isConnected];
    }, ({ focus: ['92 s'], aanwijzer: ['2 s'], formulier: [true, true] }[mode] ?? [])
      .concat(['grens', 'achtergrond'].includes(mode) ? 0 : 1, false), mode);
  }
}

async function checkSelections() {
  await check('T28 zoekdoorsnede, inklapstanden, nul, handmatig ordenen en beide wisroutes', async ({ fixture, open, inputValue, reload }) => {
    await fixture('write', inputValue);
    const { doc, search } = await open();
    const get = selector => doc.querySelector(selector);
    const seen = () => [...doc.querySelectorAll('li')].map(row => row.dataset.id);
    const button = get('button[data-status="Verlopen"]');
    get('#toggle-task-ordering').click();
    button.click();
    search('werk bel');
    const result = [seen(), get('.rubric-tasks').hidden, get('.rubric-completed').textContent,
      get('#toggle-task-ordering').disabled, !!get('.task-grip')];
    get('button[data-status="Morgen"]').click();
    result.push(seen(), !!get('.rubric'), get('#search-status').textContent.startsWith('0 '));
    get('#clear-search').click();
    result.push(seen(), get('[aria-pressed=true]').dataset.status);
    button.click();
    search('bel');
    button.click();
    result.push(seen(), get('#task-search').value);
    button.click();
    get('#show-all').click();
    result.push(get('#task-search').value, get('#search-panel').hidden, get('[data-rubric-id=werk] ul').hidden, get('#toggle-task-ordering').disabled);
    button.click();
    const page = await reload();
    return [...result, !page.doc.querySelector('[aria-pressed=true]'), await fixture()];
  }, [['7'], false, '✓ 0', true, false, [], false, true, [], 'Morgen', ['7', '8'], 'bel', '', true, true, false, true,
    input()], input());

  function input() {
    return { ...reference, rubrics: [reference.rubrics[0], { ...work, collapsed: true }, home],
      tasks: [{ ...bel, deadline: '2000-01-01' }, { ...secondBel, completed: true }, { ...mail, deadline: '2000-01-01' }] };
  }

  await check('T28 dagwisseling tijdens concept, cursor en mislukte opslag', async ({ fixture, open, inputValue }) => {
    await fixture('write', inputValue);
    const { doc, clock, settled } = await open('quota');
    clock('2027-04-03T23:59:58');
    const get = selector => doc.querySelector(selector);
    const today = get('button[data-status=Vandaag]');
    today.click();
    get('.task-edit').click();
    const field = doc.activeElement;
    field.value = 'Concept';
    field.dispatchEvent(new Event('input'));
    field.setSelectionRange(2, 4);
    clock('2027-04-04T00:00:00');
    const result = [field === doc.activeElement, field.selectionStart, field.selectionEnd, !!get('#tasks li'), today.textContent];
    field.form.requestSubmit();
    await settled();
    get('#show-all').click();
    result.push(get('#edit-task-error').hidden, field.value, today.disabled);
    get('.task-editor-actions button[type=button]').click();
    return [...result, today.disabled, doc.activeElement === today, !!get('.task-editor'), await fixture()];
  }, [true, 2, 4, false, 'Vandaag 0', false, 'Concept', true, false, true, false, reference], reference);
}

async function checkRecoveryPosition() {
  const d = { ...bel, id: 10, description: 'D' };
  const b = { ...secondBel, completed: true, deadline: '2027-04-03T08:05' };
  const moved = task => ({ ...task, rubricId: 'thuis' });
  for (const [mode, initial, final, revision, fallback] of [
    ['beide', [bel, b, mail, d], [bel, d, b, mail], 23, false],
    ['rechts', [bel, b, mail, d], [d, b, mail, moved(bel)], 24, false],
    ['links', [bel, b, mail, d], [bel, b, d, moved(mail)], 23, false],
    ['omgekeerd', [bel, b, mail], [mail, bel, b], 23, true],
    ['geen', [bel, b, mail, d], [d, moved(bel), moved(mail), b], 24, true],
  ]) {
    const expected = { ...reference, revision, tasks: final };
    await check('T28 buurpositie — ' + mode, async ({ fixture, open, inputValue, reload }) => {
      const { state, mode } = inputValue;
      await fixture('write', state);
      const { doc, settled, remove } = await open();
      const get = selector => doc.querySelector(selector);
      await remove(1);
      const move = async id => {
        get(`[data-id="${id}"] .task-edit`).click();
        const select = get('#edit-task-rubric');
        select.value = 'thuis';
        select.dispatchEvent(new Event('change'));
        select.form.requestSubmit();
        await settled();
      };
      if (['rechts', 'geen'].includes(mode)) await move(7);
      if (['links', 'geen'].includes(mode)) await move(9);
      if (['beide', 'rechts', 'omgekeerd'].includes(mode)) {
        get('#toggle-task-ordering').click();
        get(`[data-id="${mode === 'omgekeerd' ? 9 : 10}"] [data-direction=up]`).click();
        await settled();
        get('#toggle-task-ordering').click();
      }
      get('#undo').click();
      await settled();
      const result = [await fixture(), get('#undo-status').textContent.includes('Achteraan')];
      const page = await reload();
      return [...result, await fixture(), !!page.doc.querySelector('#undo')];
    }, [expected, fallback, expected, false], { state: { ...reference, tasks: initial }, mode });
  }
  for (const action of ['delete', 'rename']) {
    await check('T28 rubriek na verwijderen — ' + action, async ({ fixture, open, inputValue }) => {
      await fixture('write', inputValue.state);
      const { doc, remove, settled } = await open();
      const get = selector => doc.querySelector(selector);
      await remove(1);
      const button = get('#undo');
      get('#manage-rubrics').click();
      get(`[data-rubric-id="werk"] [data-action="${inputValue.action}"]`).click();
      get('#rubric-name').value = 'Kantoor';
      get('#save-rubric').click();
      await settled();
      get('#manage-rubrics').click();
      button.click();
      await settled();
      return [await fixture(), get('#undo-status').textContent.includes('verwijderd')];
    }, action === 'rename'
      ? [{ ...reference, revision: 23, rubrics: [reference.rubrics[0], { ...work, name: 'Kantoor' }, home] }, false]
      : [{ ...deleted, revision: 22, rubrics: [reference.rubrics[0], home],
        tasks: deleted.tasks.map(task => ({ ...task, rubricId: 'niet-ingedeeld' })) }, true], { action, state: reference });
  }
}

async function checkRecoveryBackup() {
  const plain = { ...mail };
  delete plain.deadline;
  const seed = { ...reference, tasks: [{ ...bel, deadline: '2000-01-01' }, plain] };
  const file = { formatVersion: 2, order: 'insertion', rubrics: seed.rubrics, tasks: seed.tasks };
  await check('T28 volledige export, mislukte en geannuleerde import, herstel en vervanging', async ({ fixture, inputValue, open }) => {
    await fixture('write', inputValue.seed);
    const { doc, remove, settled } = await open();
    const win = doc.defaultView;
    const get = selector => doc.querySelector(selector);
    get('button[data-status=Verlopen]').click();
    await remove(0);
    const result = [await win.backupSnapshot()];
    get('#backup').click();
    result.push(get('#undo').disabled);
    await win.prepareBackup(new win.File(['{}'], 'fout.json'));
    result.push(!!get('#backup-message').textContent);
    const source = new win.File([JSON.stringify(inputValue.file)], 'kopie.json');
    await win.prepareBackup(source);
    get('#cancel-backup').click();
    await new Promise(resolve => get('#backup-dialog').addEventListener('close', resolve, { once: true }));
    get('#undo').click();
    await settled();
    result.push(await win.backupSnapshot());
    await remove(0);
    const stale = get('#undo');
    get('#backup').click();
    await win.prepareBackup(source);
    get('#confirm-restore').click();
    await settled();
    stale.click();
    await settled();
    return [...result, !!get('#undo'), get('#selection').hidden, await fixture()];
  }, [{ ...file, formatVersion: 1, tasks: [plain] }, true, true, file, false, true, { ...seed, revision: 24 }], { seed, file });
}

async function checkFilterActions() {
  const seed = { ...reference, rubrics: [reference.rubrics[0], { ...work, collapsed: true }, { ...home, collapsed: true }],
    tasks: [bel] };
  await check('T28 toevoegen, verplaatsen, afvinken en heropenen onder Vandaag', async ({ fixture, inputValue, open }) => {
    await fixture('write', inputValue);
    const { doc, clock, add, settled, toggle } = await open();
    const get = selector => doc.querySelector(selector);
    clock('2027-04-03T09:00');
    const today = get('button[data-status=Vandaag]');
    today.click();
    await add('B', 'werk');
    const result = [get('#search-status').textContent.includes('buiten')];
    get('.task-add').click();
    get('#add-date').value = '2027-04-03';
    await add('C', 'werk');
    result.push(today.textContent);
    get('.task-edit').click();
    const choice = get('#edit-task-rubric');
    choice.value = 'thuis';
    choice.dispatchEvent(new Event('change'));
    choice.form.requestSubmit();
    await settled();
    result.push(doc.activeElement.closest('.rubric').dataset.rubricId);
    doc.activeElement.click();
    const day = get('#edit-date');
    day.value = '2027-04-04';
    day.dispatchEvent(new Event('input', { bubbles: true }));
    day.form.requestSubmit();
    await settled();
    result.push(doc.activeElement === today);
    await toggle(0);
    result.push(today.textContent, !!get('.rubric'));
    get('#show-all').click();
    result.push(get('[data-rubric-id=werk] ul').hidden, get('[data-rubric-id=thuis] ul').hidden);
    get('[data-rubric-id=werk] .rubric-toggle').click();
    await settled();
    await toggle(1);
    return [...result, today.textContent, (await fixture()).tasks.map(t => [t.description, t.rubricId, t.completed])];
  }, [true, 'Vandaag 2', 'thuis', true, 'Vandaag 0', false, true, true, 'Vandaag 1',
    [['B', 'werk', false], ['C', 'werk', false], ['Bel', 'thuis', false]]], seed);

  await check('T28 gewijzigde categorie, tijdgrens, zoeken en verborgen herstel', async ({ fixture, open, inputValue }) => {
    await fixture('write', inputValue);
    const { doc, clock, search, remove, settled } = await open();
    clock('2027-04-03T09:59:58');
    const get = selector => doc.querySelector(selector);
    const today = get('button[data-status=Vandaag]');
    today.click();
    await remove(0);
    get('button[data-status=Morgen]').click();
    search('mail');
    clock('2027-04-03T10:00:01');
    get('#undo').click();
    await settled();
    const result = [!!get('#tasks li'), doc.activeElement.dataset.status, get('#task-search').value,
      get('#undo-status').textContent.includes('Buiten'), get('button[data-status=Verlopen]').textContent];
    get('button[data-status=Verlopen]').click();
    get('#clear-search').click();
    result.push(get('#tasks li').dataset.id);
    today.click();
    clock('2027-04-03T10:00:00.000');
    result.push(today.textContent);
    get('.task-edit').focus();
    clock('2027-04-03T10:00:00.001');
    return [...result, today.textContent, doc.activeElement === today];
  }, [false, 'Morgen', 'mail', true, 'Verlopen 1', '7', 'Vandaag 1', 'Vandaag 0', true],
  { ...reference, tasks: [{ ...bel, deadline: '2027-04-03T10:00' }] });
}

async function checkRecoveryLayout() {
  const seed = { ...reference, tasks: [{ ...bel, description: 'LangeTekst'.repeat(30), deadline: '2000-01-01' },
    { ...secondBel, deadline: '2000-01-01' }] };
  await evaluate(`(${fixtureState})('write', ${JSON.stringify(seed)})`);
  await reloadTab(socket);
  await evaluate(`(async () => {
    document.querySelector('#undo-duration').value = '100';
    document.querySelector('button[data-status=Verlopen]').click();
    await (${browserActions})(document, ${waitForStorage}).remove(0);
  })()`);
  for (const width of [320, 360, 1366]) {
    await browserCommand('Emulation.setDeviceMetricsOverride', { width, height: 900, mobile: false, deviceScaleFactor: 1 });
    for (const scale of [100, 200]) {
      const result = await evaluate(`(() => {
        document.documentElement.style.fontSize = '${scale}%';
        const buttons = [...document.querySelectorAll('.deadline-counts button, #show-all, #undo, #undo-duration')];
        return [buttons.length, document.documentElement.scrollWidth <= innerWidth,
          buttons.every(button => {
            const rect = button.getBoundingClientRect();
            return rect.width >= 44 && rect.height >= 44 && rect.left >= 0 && rect.right <= innerWidth;
          }), document.querySelector('#undo-status').getAttribute('role'),
          document.querySelector('#undo-status').scrollWidth <= document.querySelector('#undo-status').clientWidth];
      })()`);
      assert.deepEqual(result, [6, true, true, 'status', true], 'T28 ' + width + 'px ' + scale + '%');
    }
  }
  await evaluate("document.documentElement.style.fontSize = ''");
  await browserCommand('Emulation.clearDeviceMetricsOverride', {});
  console.log('OK T28 herstelmelding, lange omschrijving, aanraakvlakken en filters op 320/360/1366 bij 100/200%');
}

async function checkCombinedRecovery() {
  const allBel = { ...reference, tasks: [bel, secondBel, { ...mail, description: 'Bel thuis' }] };
  for (const conflict of [false, true]) {
    const after = { ...deleted, tasks: [bel, allBel.tasks[2]] };
    const external = { ...after, revision: 22, tasks: [bel, { ...mail, description: 'Gewijzigd' }] };
    await check('T28 Vandaag en zoektekst na ' + (conflict ? 'conflict' : 'opslagfout'),
      async ({ fixture, inputValue, open, reload }) => {
        await fixture('write', inputValue.seed);
        const { doc, search, remove, settled, clock } = await open();
        const get = selector => doc.querySelector(selector);
        clock('2027-04-03T09:00');
        get('button[data-status=Vandaag]').click();
        search('bel');
        await remove(1);
        if (inputValue.conflict) await fixture('write', inputValue.external);
        else doc.defaultView.IDBObjectStore.prototype.put = () => { throw new DOMException('Vol', 'QuotaExceededError'); };
        get('#undo').click();
        await settled();
        const result = [get('#storage-error').hidden, get('#task-search').value, get('#search-status').textContent,
          get('[aria-pressed=true]').textContent, !!get('#undo')];
        const page = await reload();
        return [...result, page.doc.querySelector('#selection').hidden, !!page.doc.querySelector('#undo'), await fixture()];
      }, [false, 'bel', '2 taken gevonden.', 'Vandaag 2', !conflict, true, false, conflict ? external : after],
      { conflict, seed: allBel, external });
  }
  await check('T28 ingeklapte rubriek, gelijke namen, Open taken eerst en focus', async ({ fixture, inputValue, open }) => {
    await fixture('write', inputValue);
    const { doc, remove, settled, search } = await open();
    const get = selector => doc.querySelector(selector);
    search('Bel');
    await remove(1);
    get('#close-search').click();
    get('#undo').click();
    await settled();
    return [doc.activeElement.className, get('[data-rubric-id=werk] ul').hidden, get('#undo-status').textContent.includes('ingeklapte'),
      [...doc.querySelectorAll('li')].map(row => row.dataset.id), (await fixture()).tasks.map(t => [t.id, t.completed])];
  }, ['rubric-toggle', true, true, ['7', '8'], [[8, true], [7, false]]],
  { ...reference, initialOrder: 'open-first', rubrics: [reference.rubrics[0], { ...work, collapsed: true }],
    tasks: [{ ...secondBel, completed: true }, bel] });

  await check('T28 morgen na hervatten, beheer, hernoemen en terugkeer', async ({ fixture, inputValue, open }) => {
    await fixture('write', inputValue);
    const { doc, clock, settled } = await open();
    const get = selector => doc.querySelector(selector);
    clock('2027-04-02T23:59:59');
    get('button[data-status=Morgen]').click();
    const result = [get('.rubric-name').textContent];
    clock('2027-04-03T09:00');
    result.push(!!get('.rubric'), get('[aria-pressed=true]').textContent);
    get('button[data-status=Vandaag]').click();
    get('#manage-rubrics').click();
    get('[data-rubric-id=werk] [data-action=rename]').click();
    get('#rubric-name').value = 'Kantoor';
    get('#save-rubric').click();
    await settled();
    get('#manage-rubrics').click();
    return [...result, get('.rubric-name').textContent, get('[aria-pressed=true]').textContent, (await fixture()).rubrics[1].collapsed];
  }, ['Werk', false, 'Morgen 0', 'Kantoor', 'Vandaag 3', true],
  { ...reference, rubrics: [reference.rubrics[0], { ...work, collapsed: true }, home] });
}

async function checkDeadlineRecovery() {
  for (const [mode, before, after, end] of [
    ['vandaag', [7, 8, 9], [7, 9], [[7, 8, 9], [0, 3, 0], restored]],
    ['bel', [7, 8], [7], [[7, 8], [0, 3, 0], restored]],
    ['bewerken', [7, 8, 9], [7, 9], [[7, 8, 9], [0, 3, 0], post]],
    ['afbreken', [7, 8, 9], [7, 9], [[7, 9], [0, 2, 0], deleted]],
    ['middernacht', [7, 8, 9], [7, 9], [[], [3, 0, 0], restored]],
  ]) {
    await check('T28 Vandaag en herstel — ' + mode, async ({ open, fixture, inputValue }) => {
      const { mode, reference } = inputValue;
      await fixture('write', reference);
      const { doc, clock, search, remove, settled } = await open();
      clock(mode === 'middernacht' ? '2027-04-03T23:59:58' : '2027-04-03T09:00');
      const get = selector => doc.querySelector(selector);
      const snapshot = async () => [
        [...doc.querySelectorAll('#tasks li')].map(row => Number(row.dataset.id)),
        [...doc.querySelectorAll('.deadline-counts button')].map(b => Number(b.textContent.split(' ')[1])),
        await fixture(), get('[aria-pressed="true"]').dataset.status, get('#search-status').textContent.split(' ')[0],
      ];
      get('button[data-status="Vandaag"]').click();
      if (mode === 'bel') search('bel');
      const result = [await snapshot()];
      await remove(1);
      result.push(await snapshot());
      if (mode === 'bewerken') {
        get('[data-id="9"] .task-edit').click();
        const field = get('#edit-task-description');
        field.value = 'Post';
        field.dispatchEvent(new Event('input'));
        field.form.requestSubmit();
        await settled();
      }
      if (mode === 'afbreken') {
        const original = doc.defaultView.IDBObjectStore.prototype.put;
        doc.defaultView.IDBObjectStore.prototype.put = function (...args) {
          const request = original.apply(this, args);
          request.addEventListener('success', () => this.transaction.abort());
          return request;
        };
      }
      if (mode === 'middernacht') clock('2027-04-04T00:00:01');
      const button = get('#undo');
      button.click();
      button.click();
      await settled();
      result.push(await snapshot(), !get('#storage-error').hidden);
      return result;
    }, [[before, [0, 3, 0], reference, 'Vandaag', String(before.length)],
      [after, [0, 2, 0], deleted, 'Vandaag', String(after.length)],
      [...end, 'Vandaag', String(end[0].length)], mode === 'afbreken'], { mode, reference });
  }
}

async function checkDeadlines() {
  const base = { id: 'niet-ingedeeld', name: 'Niet ingedeeld', color: 'gray', collapsed: false };
  const a = { id: 1, description: 'A', completed: false, rubricId: base.id };
  const b = { ...a, id: 2, description: 'B', completed: true };
  const seed = { version: 2, revision: 7, initialOrder: 'insertion', rubrics: [base], tasks: [a, b] };
  const due = { ...a, deadline: '2028-02-29T08:05' };
  const migrated = { ...seed, version: 4, revision: 8, initialOrder: 'open-first', tasks: [due, b] };
  const read = () => evaluate(`(${fixtureState})()`);
  const edit = `document.querySelector('[data-id="1"] .task-edit').click();
    document.querySelector('#edit-date').value = '2028-02-29';
    const time = document.querySelector('#edit-time');
    time.value = '08:05';
    time.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('.task-editor').requestSubmit();
    await (${waitForStorage})();`;
  await browserCommand('Emulation.setTimezoneOverride', { timezoneId: 'Europe/Amsterdam' });
  await browserCommand('Emulation.setDeviceMetricsOverride', { width: 360, height: 760, mobile: true, deviceScaleFactor: 1 });
  await check('Losse tijd bij toevoegen en bewerken houdt het concept intact', async ({ doc, fixture, settled }) => {
    const get = selector => doc.querySelector(selector);
    const fill = (selector, value) => {
      const field = get(selector);
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const results = [];
    get('.task-add').click();
    fill('#description', 'Atlas');
    for (const prefix of ['add', 'edit']) {
      if (prefix === 'edit') get('.task-edit').click();
      const save = get((prefix === 'add' ? '#task-form' : '.task-editor') + ' button[type=submit]');
      const day = '#' + prefix + '-date';
      const time = '#' + prefix + '-time';
      const error = '#' + prefix + '-deadline-error';
      const before = await fixture();
      const initiallyDisabled = save.disabled;
      fill(time, '08:05');
      const canSubmit = !save.disabled;
      save.click();
      await settled();
      results.push([initiallyDisabled, canSubmit, !get(error).hidden && /datum/i.test(get(error).textContent),
        doc.activeElement === get(day), get(day).getAttribute('aria-invalid'), get(time).value,
        JSON.stringify(await fixture()) === JSON.stringify(before)]);
      fill(time, '');
      results.push([save.disabled, get(error).hidden, !get(day).hasAttribute('aria-invalid')]);
      if (prefix === 'edit') {
        fill(day, '2028-02-29');
        fill(time, '08:05');
      }
      save.click();
      await settled();
    }
    const saved = await fixture();
    get('.task-edit').click();
    fill('#edit-date', '');
    get('.task-editor-actions button[type=submit]').click();
    await settled();
    results.push([saved.tasks[0].deadline, !get('#edit-deadline-error').hidden,
      JSON.stringify(await fixture()) === JSON.stringify(saved)]);
    return results;
  }, [[false, true, true, true, 'true', '08:05', true], [false, true, true],
    [true, true, true, true, 'true', '08:05', true], [true, true, true],
    ['2028-02-29T08:05', true, true]]);

  await checkDeadlineLayout(a, migrated);
  const fixtures = [
    ['2027-03-28T02:30', '2027-03-28T00:59:59.999Z', 'Vandaag'],
    ['2027-03-28T02:30', '2027-03-28T01:00Z', 'Verlopen'],
    ['2027-10-31T02:30', '2027-10-31T00:30Z', 'Vandaag'],
    ['2027-10-31T02:30', '2027-10-31T00:30:00.001Z', 'Verlopen'],
    ['2027-10-31T02:30', '2027-10-31T00:30:01Z', 'Verlopen'],
    ['2027-10-31T02:30', '2027-10-31T01:00Z', 'Verlopen'],
    ['2027-12-31', '2027-12-31T22:59:59.999Z', 'Vandaag'],
    ['2027-12-31', '2027-12-31T23:00Z', 'Verlopen'],
    ['2028-01-02', '2027-12-31T23:00Z', 'Morgen'],
    ['2028-03-01', '2028-02-28T22:59Z', 'Later'],
    ['2028-03-01', '2028-02-28T23:00Z', 'Morgen'],
  ];
  await evaluate(`(${fixtureState})('write', ${JSON.stringify(migrated)})`);
  await reloadTab(socket);
  assert.deepEqual(await evaluate(`${JSON.stringify(fixtures)}.map(([deadline, now]) => {
    tasks.set(1, { ...tasks.get(1), deadline });
    refreshDeadlines(new Date(now));
    return list.querySelector('.deadline').dataset.status;
  })`), fixtures.map(row => row[2]));
  const calendar = { ...migrated, tasks: [
    { ...a, deadline: '2027-12-31' }, { ...b, deadline: '2027-12-30' },
    { ...a, id: 3, deadline: '2028-01-01' }, { ...a, id: 4, deadline: '2028-01-02' },
  ] };
  await evaluate(`(${fixtureState})('write', ${JSON.stringify(calendar)})`);
  await reloadTab(socket);
  assert.deepEqual(await evaluate(`(() => {
    document.querySelector('.task-edit').click();
    const field = document.activeElement;
    field.value = 'concept';
    const result = [];
    const RealDate = Date;
    try {
      for (const moment of ['2027-12-31T22:59Z', '2027-12-31T23:00Z']) {
        window.Date = class extends RealDate {
          constructor(...args) { super(...(args.length ? args : [moment])); }
          static now() { return RealDate.parse(moment); }
        };
        window.dispatchEvent(new Event('pageshow'));
        result.push(document.querySelector('#deadline-summary').textContent,
          [...list.querySelectorAll('.deadline')].map(node => node.dataset.status));
      }
      return [...result, field === document.activeElement, field.value];
    } finally { window.Date = RealDate; }
  })()`), ['Deadlines t/m morgen Verlopen 0 Vandaag 1 Morgen 1', ['Vandaag', 'Morgen', 'Later', ''],
    'Deadlines t/m morgen Verlopen 1 Vandaag 1 Morgen 1', ['Verlopen', 'Vandaag', 'Morgen', ''], true, 'concept']);
  assert.deepEqual(await read(), calendar);
  await browserCommand('Emulation.setTimezoneOverride', { timezoneId: '' });

  await check('Deadline toevoegen, wissen, annuleren, status en filter', async ({ doc, add, settled, toggle, search, fixture }) => {
    const get = selector => doc.querySelector(selector);
    get('.task-add').click();
    get('#add-time').value = '08:05';
    await add('Atlas');
    const invalid = get('#add-date').getAttribute('aria-invalid');
    get('#add-date').value = '2000-02-29';
    await add('Atlas');
    const result = [invalid, (await fixture()).tasks[0].deadline, get('.deadline').dataset.status];
    await toggle(0);
    result.push(get('.deadline').textContent);
    await toggle(0);
    search('Verlopen');
    result.push(!get('li'), get('#deadline-summary').textContent);
    get('#close-search').click();
    get('.rubric-toggle').click();
    await settled();
    result.push(get('#deadline-summary').textContent);
    get('.rubric-toggle').click();
    await settled();
    for (const action of ['button', 'submit']) {
      get('.task-edit').click();
      result.push(get('#edit-date').labels[0].textContent, get('#edit-time').labels[0].textContent,
        doc.documentElement.scrollWidth <= doc.documentElement.clientWidth);
      get('.task-editor .deadline-fields button').click();
      get('.task-editor-actions button[type=' + action + ']').click();
      await settled();
      result.push((await fixture()).tasks[0].deadline ?? null);
    }
    return result;
  }, ['true', '2000-02-29T08:05', 'Verlopen', '29-02-2000 08:05', true,
    ...Array(2).fill('Deadlines t/m morgen Verlopen 1 Vandaag 0 Morgen 0'),
    'Datum', 'Tijd', true, '2000-02-29T08:05', 'Datum', 'Tijd', true, null]);

  for (const legacy of [true, false]) {
    const route = legacy ? 'legacy' : 'initial';
    await check('Uitgestelde voorkeur en abort ' + route, async ({ open, fixture, key, legacyOrderKey, orderKey, inputValue }) => {
      const [old, useLegacy] = inputValue;
      const source = useLegacy ? legacyOrderKey : orderKey;
      localStorage.setItem(source, 'open-first');
      if (useLegacy) localStorage.setItem(key, '[]');
      else await fixture('write', old);
      const page = await open(useLegacy ? 'legacy-read-denied' : 'order-read-denied');
      await page.add('X');
      const pending = await fixture();
      const blocked = await page.doc.defaultView.backupSnapshot().then(() => false, () => true);
      const fail = await open('abort-after-put');
      await fail.add('Y');
      const intact = JSON.stringify(await fixture()) === JSON.stringify(pending);
      const retry = await open();
      await retry.add('Y');
      const final = await fixture();
      return [blocked, pending.orderSource, pending.revision, intact, final.revision, final.initialOrder,
        Object.hasOwn(final, 'orderSource'), localStorage.getItem(source), final.tasks.slice(-2).map(t => t.description)];
    }, [true, route, legacy ? 1 : 8, true, legacy ? 2 : 9, 'open-first', false, 'open-first', ['X', 'Y']], [seed, legacy]);
  }

  for (const broken of [{ ...migrated, version: 5 }, { ...migrated, tasks: [a, { ...b, deadline: '2027-02-29' }] }]) {
    await check('Onleesbaar record blokkeert taak en herstel', async ({ fixture, inputValue, open }) => {
      await fixture('write', inputValue);
      const { doc, add } = await open();
      await add('Verboden');
      return [doc.querySelector('#storage-error').hidden, doc.querySelector('#backup').disabled, await fixture()];
    }, [false, true, broken], broken);
  }

  const twins = { ...migrated, rubrics: [base, { ...base, id: 'werk', name: 'Werk' }],
    tasks: [due, { ...b, description: 'A', deadline: '2029-01-01' }] };
  await check('Gelijke namen met deadlines na verplaatsen en ordenen', async ({ fixture, inputValue, open }) => {
    await fixture('write', inputValue);
    const page = await open();
    for (const id of [1, 2]) {
      page.doc.querySelector('[data-id="' + id + '"] .task-edit').click();
      const rubric = page.doc.querySelector('#edit-task-rubric');
      rubric.value = 'werk';
      rubric.dispatchEvent(new Event('change'));
      page.doc.querySelector('.task-editor').requestSubmit();
      await page.settled();
    }
    await page.chooseOrder('insertion');
    await page.doc.defaultView.moveTaskWithinRubric(2, 1, 'before');
    await page.chooseOrder('open-first');
    await page.chooseOrder('insertion');
    return (await fixture()).tasks;
  }, twins.tasks.slice().reverse().map(task => ({ ...task, rubricId: 'werk' })), twins);

  await check('Expliciete keuze bij aanhoudende leesweigering', async ({ fixture, inputValue, open, orderKey }) => {
    await fixture('write', inputValue);
    localStorage.setItem(orderKey, 'insertion');
    const page = await open('order-read-denied');
    const store = page.doc.defaultView.IDBObjectStore.prototype;
    const put = store.put;
    store.put = () => { throw new Error('test'); };
    await page.chooseOrder('open-first');
    const result = [await fixture(), page.order.value, page.doc.querySelector('#task-order-error').hidden];
    store.put = put;
    await page.chooseOrder('open-first');
    return [...result, await fixture(), localStorage.getItem(orderKey)];
  }, [seed, 'insertion', false, { ...seed, version: 4, revision: 8, initialOrder: 'open-first' }, 'insertion'], seed);

  for (const version of [2, 3]) {
    const old = { ...seed, version, initialOrder: 'open-first' };
    await evaluate(`localStorage.removeItem('${taskOrderKey}'); (${fixtureState})('write', ${JSON.stringify(old)})`);
    await reloadTab(socket);
    await evaluate(`(async () => { ${edit} })()`);
    assert.deepEqual(await read(), migrated);
  }

  await withSecondTab(async ([, other]) => {
    await reloadTab(other);
    await evaluate("document.querySelector('.task-edit').click(); document.querySelector('.task-editor .deadline-fields button').click()", other);
    const save = time => evaluate(`(async () => { ${edit.replace('08:05', time)} })()`);
    const submit = selector => evaluate(`(async () => { document.querySelector('${selector}').click(); await (${waitForStorage})(); })()`, other);
    await save('10:00');
    await submit('.task-editor-actions button[type=submit]');
    assert.match(await evaluate("document.querySelector('[data-conflict=draft]').textContent", other), /geen deadline/);
    await save('11:00');
    await submit('.edit-conflict button[type=submit]');
    assert.match(await evaluate("document.querySelector('[data-conflict=stored]').textContent", other), /11:00/);
    assert.equal((await read()).tasks[0].deadline, '2028-02-29T11:00');
    await submit('.edit-conflict button[type=submit]');
    assert.deepEqual((await read()).tasks, [a, b]);
  });
  console.log('OK Klokgrenzen, zomer- en wintertijd, v2/v3 en herhaald deadlineconflict');
  await browserCommand('Emulation.clearDeviceMetricsOverride');
}

async function checkBackups() {
  const base = { id: 'niet-ingedeeld', name: 'Niet ingedeeld', color: 'gray', collapsed: false };
  const empty = { formatVersion: 1, order: 'insertion', rubrics: [base], tasks: [] };
  const work = { id: 'werk', name: 'Werk', color: 'blue', collapsed: true };
  const task = { id: 8, description: 'Café 🧭', completed: true, rubricId: 'werk' };
  const source = {
    formatVersion: 1, order: 'open-first',
    rubrics: [work, base, { ...work, id: 'vrij', name: 'Vrij' }],
    tasks: [task, { ...task, id: 2, completed: false },
      { ...task, id: 3, rubricId: base.id, description: '<img src=x onerror="window.unsafe=true">' }],
  };
  const state = { version: 2, revision: 12, initialOrder: 'insertion', tasks: source.tasks, rubrics: source.rubrics };
  const read = () => evaluate(`(${fixtureState})()`);
  const actions = `(${browserActions})(document, ${waitForStorage})`;
  const wait = async (condition) => {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(condition)) return;
      await delay(50);
    }
    throw new Error(condition);
  };
  const open = () => evaluate('backupButton.click()');
  const cancel = async () => {
    await evaluate('cancelBackup.click()');
    await wait('!backupDialog.open && document.activeElement === backupButton');
  };
  const select = async data => {
    await open();
    await evaluate(`(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([${JSON.stringify(JSON.stringify(data))}], 'voorbeeld.json'));
      backupFile.files = transfer.files;
      backupFile.dispatchEvent(new Event('change'));
    })()`);
    await wait('!backupActions.inert');
    assert.equal(await evaluate('!backupReview.hidden && document.activeElement === cancelBackup'), true);
  };
  const confirm = async () => {
    await evaluate('confirmRestore.click(); confirmRestore.click()');
    await wait('!restoring');
  };
  const download = async id => {
    const folder = await mkdtemp(join(profile, 'backup-'));
    await browserCommand('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: folder }, browserSocket);
    await evaluate(`document.getElementById('${id}').click()`);
    for (let i = 0; i < 100; i++) {
      const name = (await readdir(folder)).find(file => /^takenlijst-\d{4}-\d\d-\d\d-\d{4}\.json$/.test(file));
      if (name) return JSON.parse(await readFile(join(folder, name), 'utf8'));
      await delay(50);
    }
    throw new Error('Geen JSON-download gevonden');
  };

  await browserCommand('Emulation.setDeviceMetricsOverride', { width: 320, height: 720, mobile: true, deviceScaleFactor: 1 });
  const local = () => evaluate('({...localStorage})');
  const copyConflict = async expected => {
    const keys = await local();
    await evaluate(`window.downloads = 0;
      HTMLAnchorElement.prototype.click = () => window.downloads++;
      document.querySelector('#backup-copy').click()`);
    await wait('!backupReview.inert');
    assert.equal(await evaluate('window.downloads'), 0);
    assert.match(await evaluate('backupMessage.textContent'), /gewijzigd.*Herlaad/);
    assert.equal(await evaluate('backupReview.hidden && review === null'), true);
    await confirm();
    await cancel();
    assert.deepEqual(await read(), expected);
    assert.deepEqual(await local(), keys);
    await reloadTab(socket);
  };

  await evaluate(`localStorage.setItem('${taskOrderKey}', 'open-first'); (${fixtureState})('write', ${JSON.stringify(state)})`);
  await reloadTab(socket);
  await select(empty);
  await evaluate(`const originalGet = Storage.prototype.getItem;
    Storage.prototype.getItem = function(key) {
      if (key === '${taskOrderKey}') throw new DOMException('test', 'SecurityError');
      return originalGet.call(this, key);
    }`);
  await copyConflict(state);
  await select(empty);
  const keys = await local();
  // Het close-event volgt pas later. Een late klik mag geen herstel meer starten.
  assert.equal(await evaluate('cancelBackup.click(); confirmRestore.click(); restoring'), false);
  assert.deepEqual(await read(), state);
  assert.deepEqual(await local(), keys);
  await select(empty);
  // Pauzeer het lezen om dubbelklikken, bevestigen en annuleren te combineren.
  await evaluate(`window.downloads = 0;
    HTMLAnchorElement.prototype.click = () => window.downloads++;
    window.reads = 0;
    const originalRead = readState;
    readState = () => new Promise(resolve => { window.reads++; window.resumeRead = () => resolve(originalRead()); });
    document.querySelector('#backup-copy').click();
    document.querySelector('#backup-copy').click();
    confirmRestore.click()`);
  assert.equal(await evaluate('window.reads === 1 && backupReview.inert && !restoring && !saving'), true);
  await cancel();
  await open();
  await evaluate('readState = originalRead; resumeRead()');
  await read();
  assert.deepEqual(await evaluate('[window.downloads, backupMessage.textContent, backupReview.inert]'), [0, '', false]);
  await cancel();
  assert.deepEqual(await read(), state);
  assert.deepEqual(await local(), keys);
  await reloadTab(socket);
  await select(empty);
  assert.deepEqual(await download('backup-copy'), source);
  await cancel();
  assert.deepEqual(await read(), state);
  assert.deepEqual(await local(), keys);
  await select(empty);
  await evaluate(`localStorage.setItem('${taskOrderKey}', 'insertion')`);
  await copyConflict(state);
  await select(empty);
  assert.deepEqual(await download('backup-copy'), { ...source, order: 'insertion' });
  await cancel();
  console.log('OK Veiligheidskopie blokkeert onleesbare en gewijzigde voorkeur en herleest na herstart');

  await open();
  const beforeVersions = await local();
  for (const token of ['2.5', '2.0', '1e0', '2.00000000000000001', '3', '"2"', 'null']) {
    const raw = JSON.stringify(empty).replace('"formatVersion":1', `"formatVersion":${token}`);
    await evaluate(`prepareBackup(new File([${JSON.stringify(raw)}], 'versie.json'))`);
    assert.equal(await evaluate('backupMessage.textContent'), 'Ontbrekende of niet-ondersteunde bestandsversie.', token);
    assert.equal(await evaluate('backupReview.hidden && review === null'), true);
  }
  await cancel();
  assert.deepEqual(await read(), state);
  assert.deepEqual(await local(), beforeVersions);
  console.log('OK Niet-ondersteunde versies zonder bevestiging of opslagwijziging');

  // Oude bronnen blijven leesbaar zonder migratie of wijziging bij openen.
  await browserCommand('Emulation.setTimezoneOverride', { timezoneId: 'Europe/Amsterdam' });
  assert.equal(await evaluate("backupName(new Date('2027-04-02T22:05:00Z'))"), 'takenlijst-2027-04-03-0005.json');
  await browserCommand('Emulation.setTimezoneOverride', { timezoneId: '' });
  for (const legacy of ['none', 'v1', 'v2']) {
    await evaluate(`(async () => {
      await (${fixtureState})('clear');
      for (const key of ${JSON.stringify([storageKey, legacyOrderKey, stateKey, taskOrderKey])}) localStorage.removeItem(key);
      if ('${legacy}' === 'v1') {
        localStorage.setItem('${storageKey}', '[{"id":7,"description":"Oud","completed":false}]');
        localStorage.setItem('${legacyOrderKey}', 'open-first');
      }
      if ('${legacy}' === 'v2') localStorage.setItem('${stateKey}', JSON.stringify(${JSON.stringify(state)}));
    })()`);
    await reloadTab(socket);
    const before = await evaluate('backupSnapshot()');
    assert.equal(before.order, legacy === 'v1' ? 'open-first' : 'insertion');
    assert.equal(before.tasks.length, { none: 0, v1: 1, v2: 3 }[legacy]);
    assert.equal(await read(), null);
    const onlyRubrics = { ...empty, rubrics: [base, work] };
    await select(onlyRubrics);
    if (legacy === 'v1') {
      await evaluate(`localStorage.setItem('${storageKey}', '[]')`);
      await confirm();
      assert.match(await evaluate('backupMessage.textContent'), /gewijzigd/);
      assert.equal(await read(), null);
      await reloadTab(socket);
      await select(onlyRubrics);
    }
    await confirm();
    await reloadTab(socket);
    assert.deepEqual(await evaluate('backupSnapshot()'), onlyRubrics);
  }
  // Onderbreek de pagina vanuit de put-callback. Commit of abort kan winnen.
  const prior = await read();
  await select(source);
  const started = await evaluate('performance.timeOrigin');
  await evaluate(`(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      const request = put.apply(this, args);
      request.onsuccess = () => location.reload();
      return request;
    };
    confirmRestore.click();
  })()`);
  await wait(`performance.timeOrigin !== ${started} && document.readyState === 'complete' && typeof saving !== 'undefined' && !saving`);
  const after = await read();
  assert.deepEqual(after, after.revision === prior.revision ? prior : {
    version: 4, revision: prior.revision + 1, initialOrder: source.order, rubrics: source.rubrics, tasks: source.tasks,
  });
  await select(empty);
  await confirm();
  await reloadTab(socket);
  await select(source);
  await evaluate(`(() => {
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = () => { throw new Error('test'); };
    window.restoreClick = () => { HTMLAnchorElement.prototype.click = click; };
    document.querySelector('#backup-copy').click();
  })()`);
  await wait('!backupReview.inert');
  await evaluate('restoreClick()');
  assert.match(await evaluate('backupMessage.textContent'), /mislukt/);
  assert.deepEqual((await read()).tasks, []);
  // Test de herlaadroute bij een renderfout na complete.
  const origin = await evaluate('performance.timeOrigin');
  await evaluate("renderTasks = () => { throw new Error('test'); }; confirmRestore.click()");
  await wait(`performance.timeOrigin !== ${origin} && document.readyState === 'complete' && typeof saving !== 'undefined' && !saving`);
  assert.deepEqual(await evaluate('backupSnapshot()'), source);
  console.log('OK Historische bronnen, lokale datum, downloadfout en herladen na renderfout');
  await evaluate(`localStorage.setItem('${taskOrderKey}', 'open-first'); (${fixtureState})('write', ${JSON.stringify(state)})`);
  await reloadTab(socket);
  assert.deepEqual(await read(), state);
  assert.equal(await evaluate("backupName(new Date(2027,3,3,0,5))"), 'takenlijst-2027-04-03-0005.json');
  await evaluate(`${actions}.search('afwezig'); backupButton.focus()`);
  const key = async (key, windowsVirtualKeyCode) => {
    for (const type of ['keyDown', 'keyUp']) {
      await browserCommand('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode, text: key === 'Enter' && type === 'keyDown' ? '\r' : undefined });
    }
  };
  await key('Enter', 13);
  assert.equal(await evaluate('backupDialog.open && backupDialog.scrollWidth <= backupDialog.clientWidth'), true);
  await key('Escape', 27);
  await wait('!backupDialog.open && document.activeElement === backupButton');
  await open();
  const exported = await download('export-list');
  assert.deepEqual(exported, source);
  assert.equal(await evaluate('searchField.value'), 'afwezig');
  await cancel();
  await select(empty);
  assert.equal(await evaluate("document.querySelector('#backup-counts').textContent"), 'Nu: 3 taken, 3 rubrieken\nBestand: 0 taken, 1 rubriek');
  const safety = await download('backup-copy');
  assert.deepEqual(safety, source);
  await cancel();
  assert.deepEqual(await read(), state);

  await open();
  const timed = { ...source, formatVersion: 2, tasks: [task, { ...task, id: 9, deadline: '2028-02-29T08:05' }] };
  const bad = [
    JSON.stringify(empty).replace('{', '{"format\\u0056ersion":2.5,'),
    JSON.stringify(source).replace('"id":8', '"id":8e0'),
    JSON.stringify(timed).replace('"deadline":', '"deadline":"2028-01-01","deadline":'),
    JSON.stringify({ ...timed, formatVersion: 1 }),
    ...[null, '', '0000-01-01', '2027-02-29', '12:00', '2028-01-01T24:00', '2028-01-01T12:00Z'].map(deadline =>
      JSON.stringify({ ...timed, tasks: [task, { ...task, id: 9, deadline }] })),
    '{', 'null', '{"formatVersion":1,"formatVersion":1}', JSON.stringify(empty).replace('{', '{"__proto__":{},'),
    JSON.stringify(empty).replace('{', '{"ord\\u0065r":"insertion",'), JSON.stringify(source).replace('"id":8', '"id":8.00000000000000001'),
    ...[{}, { ...empty, formatVersion: 3 }, { ...empty, formatVersion: '1' }, { ...empty, rubrics: [] },
      { ...empty, order: 'anders' }, { ...empty, rubrics: [base, work, work] },
      { ...empty, rubrics: [base, { ...work, name: ' niet ingedeeld ' }] },
      { ...empty, rubrics: [{ ...base, color: 'url(x)' }] }, { ...empty, tasks: [task] },
      { ...source, tasks: [task, task] }, { ...source, tasks: [{ ...task, completed: 0 }] },
      { ...source, tasks: [{ ...task, description: '  ' }] }].map(value => JSON.stringify(value))];
  assert.equal(await evaluate(`(async () => {
    for (const raw of [...${JSON.stringify(bad)}, new Uint8Array([255]), '['.repeat(10000)]) {
      await prepareBackup(new File([raw], 'fout.json'));
      if (!backupReview.hidden || !backupMessage.textContent) return false;
    }
    return true;
  })()`), true);
  assert.deepEqual(await read(), state);

  // Controleer echte UTF-8 bytes aan beide kanten zonder drie grote downloads.
  for (const version of [1, 2]) for (const offset of [-1, 0, 1]) {
    const result = await evaluate(`(async () => {
      const input = ${JSON.stringify(source)};
      if (${version} === 2) { input.formatVersion = 2; input.tasks[0].deadline = "2028-02-29T08:05"; }
      const target = 10485760 + (${offset});
      input.tasks[0].description += 'x'.repeat(target - new Blob([JSON.stringify(input)]).size);
      const file = new File([JSON.stringify(input)], 'groot.json');
      let accepted = false;
      try { await decodeBackup(file); accepted = true; } catch {}
      const click = HTMLAnchorElement.prototype.click;
      let clicked = false;
      HTMLAnchorElement.prototype.click = () => { clicked = true; };
      try { downloadBackup(input); } finally { HTMLAnchorElement.prototype.click = click; }
      return [file.size, accepted, clicked, backupMessage.textContent.includes('te groot')];
    })()`);
    assert.deepEqual(result, [10485760 + offset, offset <= 0, offset <= 0, offset > 0]);
  }
  await cancel();
  console.log('OK Bestandsvalidatie, bytegrenzen, toetsenbord, 320 px en volledige download bij zoeken');

  for (const failure of ['QuotaExceededError', 'NotAllowedError', 'abort']) {
    await select(empty);
    await evaluate(`window.realPut = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        if ('${failure}' !== 'abort') throw new DOMException('test', '${failure}');
        const request = realPut.apply(this, args);
        request.onsuccess = () => this.transaction.abort();
        return request;
      }`);
    await confirm();
    await evaluate('IDBObjectStore.prototype.put = realPut');
    assert.match(await evaluate('backupMessage.textContent'), /mislukt/);
    await cancel();
    await reloadTab(socket);
    assert.deepEqual(await read(), state);
    assert.equal(await evaluate('taskOrder.value'), source.order);
  }

  const edit = `document.querySelector('.task-edit').click();
    const field = document.querySelector('.task-editor input');
    field.value = 'Gewijzigd';
    field.dispatchEvent(new Event('input'));
    document.querySelector('.task-editor button[type=submit]').click();`;
  await withSecondTab(async ([, other]) => {
    await reloadTab(other);
    await select(empty);
    await evaluate(`${actions}.chooseOrder('insertion')`, other);
    await confirm();
    assert.match(await evaluate('backupMessage.textContent'), /gewijzigd/);
    assert.deepEqual(await read(), { ...state, version: 4, revision: 13 });
    await reloadTab(socket);
    await select(empty);
    await evaluate(`(async () => { ${edit} await (${waitForStorage})(); })()`, other);
    const changed = await read();
    assert.equal(changed.revision, 14);
    await confirm();
    assert.match(await evaluate('backupMessage.textContent'), /gewijzigd/);
    assert.deepEqual(await read(), changed);
    await reloadTab(socket);
    await select(empty);
    await confirm();
    await evaluate(`${actions}.add('Verouderd')`, other);
    assert.equal(await evaluate('storageError.hidden', other), false);
  });
  await reloadTab(socket);
  assert.deepEqual(await read(), { version: 4, revision: 15, initialOrder: 'insertion', rubrics: [base], tasks: [] });
  await evaluate(`${actions}.add('Tijdelijk')`);
  await select(exported);
  const temporary = await download('backup-copy');
  assert.deepEqual(temporary, await evaluate('backupSnapshot()'));
  await confirm();
  await reloadTab(socket);
  assert.equal(await evaluate("!window.unsafe && !list.querySelector('img') && list.textContent.includes('<img')"), true);
  await open();
  assert.deepEqual(await download('export-list'), source);
  await cancel();
  await evaluate(`${actions}.chooseOrder('insertion')`);
  await reloadTab(socket);
  assert.equal(await evaluate('taskOrder.value'), 'insertion');
  await select(temporary);
  await confirm();
  await reloadTab(socket);
  assert.deepEqual(await evaluate('backupSnapshot()'), temporary);
  await select(safety);
  await confirm();
  await reloadTab(socket);
  assert.deepEqual(await evaluate('backupSnapshot()'), source);
  await evaluate(`${actions}.chooseOrder('insertion')`);
  await evaluate(`${actions}.search('afwezig')`);
  await open();
  assert.deepEqual(await download('export-list'), { ...source, order: 'insertion' });
  await cancel();
  await reloadTab(socket);
  await evaluate(`${actions}.chooseOrder('open-first')`);
  // Werk door met het v4-record na het terugzetten.
  const act = code => evaluate(`(async () => { ${code}; await (${waitForStorage})(); })()`);
  await act("document.querySelector('.rubric-toggle').click()");
  await act(edit);
  await evaluate(`${actions}.chooseOrder('insertion')`);
  await act("toggleTaskOrdering.click(); document.querySelector('.task-step[data-direction=down]').click()");
  await act('toggleTaskOrdering.click()');
  await evaluate(`${actions}.toggle(0)`);
  await evaluate(`${actions}.search('Gewijzigd')`);
  assert.equal(await evaluate('list.querySelectorAll("li").length'), 1);
  await evaluate('closeSearch.click()');
  await evaluate(`${actions}.add('Weg')`);
  await evaluate(`${actions}.remove(3)`);
  await act("addRubric.click(); rubricName.value = 'Extra'; rubricForm.requestSubmit()");
  await reloadTab(socket);
  const updated = await read();
  assert.equal(updated.version, 4);
  assert.equal(updated.rubrics[0].collapsed, false);
  assert.ok(updated.rubrics.some(item => item.name === 'Extra'));
  assert.equal(updated.tasks.find(item => item.id === 2).description, 'Gewijzigd');
  assert.equal(updated.tasks[0].id, 2);
  assert.equal(updated.tasks[0].completed, true);
  assert.equal(updated.tasks.length, 3);
  await select(empty);
  await evaluate("IDBObjectStore.prototype.put = () => { throw new DOMException('test', 'QuotaExceededError'); }");
  await confirm();
  assert.deepEqual(await read(), updated);
  await reloadTab(socket);
  await select(timed);
  await confirm();
  await reloadTab(socket);
  await open();
  assert.deepEqual(await download('export-list'), timed);
  await cancel();
  // Alleen de tijd verandert. Ook bij gelijke aantallen vervalt de oude bevestiging.
  await withSecondTab(async ([, other]) => {
    await reloadTab(other);
    const changeTime = async (from, to) => {
      await select(source);
      const before = await read();
      assert.equal(before.tasks[1].deadline, `2028-02-29T${from}`);
      await evaluate(`${actions}.search('Café')`, other);
      const expected = structuredClone(before);
      expected.tasks[1].deadline = `2028-02-29T${to}`;
      expected.revision++;
      await evaluate(`(async () => {
        document.querySelector('[data-id="9"] .task-edit').click();
        const time = document.querySelector('#edit-time');
        time.value = '${to}';
        time.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('.task-editor-actions button[type=submit]').click();
        await (${waitForStorage})();
      })()`, other);
      assert.deepEqual(await read(), expected);
      return expected;
    };
    const firstChange = await changeTime('08:05', '09:15');
    await browserCommand('Page.bringToFront');
    await copyConflict(firstChange);
    await browserCommand('Page.bringToFront', {}, other);
    const expected = await changeTime('09:15', '10:25');
    await confirm();
    assert.match(await evaluate('backupMessage.textContent'), /gewijzigd.*Herlaad/);
    assert.equal(await evaluate('backupReview.hidden && review === null'), true);
    await confirm();
    assert.deepEqual(await read(), expected);
    await reloadTab(socket);
    assert.equal(await evaluate('backupDialog.open'), false);
    await select(source);
    assert.deepEqual(await download('backup-copy'), { ...timed, tasks: expected.tasks });
    assert.deepEqual(await read(), expected);
    await confirm();
    assert.deepEqual(await read(), { version: 4, revision: expected.revision + 1,
      initialOrder: source.order, rubrics: source.rubrics, tasks: source.tasks });
  });
  console.log('OK Alleen tijd gewijzigd in tweede tabblad vereist nieuwe vergelijking en bevestiging');
  await reloadTab(socket);
  assert.deepEqual(await evaluate('backupSnapshot()'), source);
  console.log('OK V4 na herstel met taak- en rubriekbeheer, volgorde, zoeken en opslagfout');
  console.log('OK Opslagfouten, abort na put, tabbladconflicten, leeg herstel en export-import-export');
}

async function checkVersionRollback() {
  const previousCommit = '3e6837f';
  const assets = [['/', 'index.html', 'text/html'], ['/app.js', 'app.js', 'text/javascript'], ['/style.css', 'style.css', 'text/css']];
  const root = new URL('../', import.meta.url);
  const versions = await Promise.all(['previous', 'rubrics', 'beforeBackup', 'beforeDeadlines', 'beforeT28'].map(async (version) =>
    new Map(await Promise.all(assets.map(async ([path, file, contentType]) => [path, {
      contentType,
      body: version === 'beforeT28'
        ? execFileSync('git', ['show', `f38c2b8:app/${file}`], { cwd: root })
        : version === 'beforeDeadlines'
        ? execFileSync('git', ['show', `24c1852:app/${file}`], { cwd: root })
        : version === 'beforeBackup'
        ? execFileSync('git', ['show', `9cf3421:app/${file}`], { cwd: root })
        : version === 'previous'
        ? execFileSync('git', ['show', `${previousCommit}:app/${file}`], { cwd: root })
        : await readFile(new URL(`app/${file}`, root)),
    }])))));
  let version = versions[0];
  const server = createServer((request, response) => {
    const asset = version.get(request.url);
    if (!asset) return response.writeHead(404).end();
    response.writeHead(200, {
      'Content-Type': `${asset.contentType}; charset=utf-8`,
      'Cache-Control': 'no-store',
    }).end(asset.body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const testUrl = `http://127.0.0.1:${server.address().port}/`;
    const openVersion = async (index) => {
      version = versions[index];
      const previousLoad = await evaluate('performance.timeOrigin');
      await browserCommand('Page.navigate', { url: testUrl });
      for (let attempt = 0; attempt < 50; attempt++) {
        if (await evaluate(`location.href === ${JSON.stringify(testUrl)} &&
          performance.timeOrigin !== ${previousLoad} && document.readyState === 'complete' &&
          Boolean(document.querySelector('#manage-rubrics')) === ${index !== 0} &&
          !document.querySelector('[aria-busy=true]')`)) return;
        await delay(100);
      }
      throw new Error('De gekozen appversie is niet geladen.');
    };
    const add = (value, selector = '#task-form') => evaluate(`(async () => {
      const target = document.querySelector(${JSON.stringify(selector)});
      target.querySelector('input').value = ${JSON.stringify(value)};
      target.querySelector('button[type=submit]').click();
      await (${waitForStorage})();
    })()`);
    const raw = () => evaluate(`localStorage.getItem(${JSON.stringify(storageKey)})`);
    const rows = () => evaluate(`Array.from(document.querySelectorAll('#tasks li'), row => [
      row.querySelector('.task-description').textContent, row.querySelector('input').checked
    ])`);
    await openVersion(0);
    await add('Bestaande taak vóór de update');
    await evaluate("document.querySelector('#tasks input[type=checkbox]').click()");
    const before = await raw();
    const baseline = [['Bestaande taak vóór de update', true]];
    assert.deepEqual(await rows(), baseline);

    await openVersion(1);
    assert.deepEqual(await rows(), baseline);
    await evaluate("document.querySelector('#add-rubric').click()");
    await add('Vakantie', '#rubric-form');
    await evaluate("document.querySelector('.rubric:last-child .task-add').click()");
    await add('Paspoort controleren');
    const current = await evaluate(`(${rubricSummary})(document)`);
    assert.deepEqual(current, [
      ['Niet ingedeeld', 'gray', 'true', '○ 0', '✓ 1', [baseline[0][0]], false],
      ['Vakantie', 'gray', 'true', '○ 1', '✓ 0', ['Paspoort controleren'], false],
    ]);

    await openVersion(0);
    assert.equal(await raw(), before, 'De oude lijst blijft byte voor byte gelijk vóór de proefwijziging');
    assert.deepEqual(await rows(), baseline);
    await add('Koffer wegen');
    assert.deepEqual(await rows(), [...baseline, ['Koffer wegen', false]]);
    const changed = await raw();
    assert.notEqual(changed, before);

    await openVersion(1);
    assert.deepEqual(await evaluate(`(${rubricSummary})(document)`), current);
    await evaluate(`(${browserActions})(document, ${waitForStorage}).search('vak pas')`);
    assert.deepEqual(await rows(), [['Paspoort controleren', false]]);
    await evaluate("document.querySelector('#close-search').click()");
    assert.deepEqual(await evaluate(`(${rubricSummary})(document)`), current);
    assert.equal(await raw(), changed);
    await evaluate(`(async () => {
      backupButton.click();
      const snapshot = await backupSnapshot();
      snapshot.order = 'open-first';
      await prepareBackup(new File([JSON.stringify(snapshot)], 'test.json'));
      confirmRestore.click();
    })()`);
    const restored = await evaluate(`(${fixtureState})()`);
    assert.equal(restored.version, 4);
    await openVersion(2);
    assert.equal(await evaluate('loadFailed && addButton.disabled && taskOrder.disabled'), true);
    await evaluate("form.requestSubmit()");
    assert.deepEqual(await evaluate(`(${fixtureState})()`), restored);
    await openVersion(1);
    assert.equal(await evaluate('taskOrder.value'), 'open-first');
    assert.deepEqual(await evaluate(`(${fixtureState})()`), restored);
    assert.deepEqual(await evaluate(`(${rubricSummary})(document)`), current);
    await evaluate(`(${browserActions})(document, ${waitForStorage}).add('Na herstel')`);
    await openVersion(1);
    assert.equal((await evaluate(`(${fixtureState})()`)).tasks.at(-1).description, 'Na herstel');
    console.log('OK Softwareherstel v4 via 9cf3421, inclusief schrijfblokkade, voorkeur en nieuwe taak');
    // Het oude tabblad draait echt de JavaScript van vóór T26 op dezelfde origin.
    const rubricId = 'niet-ingedeeld';
    const oldState = {
      version: 2, revision: 7, initialOrder: 'insertion',
      rubrics: [{ id: rubricId, name: 'Niet ingedeeld', color: 'gray', collapsed: false }],
      tasks: [{ id: 1, description: 'A', completed: false, rubricId }, { id: 2, description: 'B', completed: true, rubricId }],
    };
    for (const pending of [false, true]) {
      await evaluate(`localStorage.setItem('${taskOrderKey}', 'open-first'); (${fixtureState})('write', ${JSON.stringify(oldState)})`);
      await openVersion(3);
      await withSecondTab(async ([oldTab, newTab]) => {
        await evaluate(`(async () => {
          backupButton.click();
          await prepareBackup(new File([JSON.stringify({formatVersion:1, order:'insertion', rubrics, tasks:[]})], 'oud.json'));
        })()`, oldTab);
        assert.equal(await evaluate('backupReview.hidden', oldTab), false);
        version = versions[1];
        await browserCommand('Page.enable', {}, newTab);
        const script = pending && await browserCommand('Page.addScriptToEvaluateOnNewDocument', {
          source: `(${instrumentStorage})('order-read-denied', '${taskOrderKey}')`,
        }, newTab);
        await browserCommand('Page.navigate', { url: testUrl }, newTab);
        for (let i = 0; i < 50; i++) {
          if (await evaluate(`location.href === '${testUrl}' && !!document.querySelector('.task-edit')`, newTab)) break;
          await delay(100);
        }
        await evaluate(`(async () => {
          document.querySelector('.task-edit').click();
          document.querySelector('#edit-date').value = '2028-02-29';
          const time = document.querySelector('#edit-time');
          time.value = '08:05';
          time.dispatchEvent(new Event('input', { bubbles: true }));
          document.querySelector('.task-editor').requestSubmit();
          await (${waitForStorage})();
        })()`, newTab);
        const expected = { ...oldState, version: 4, revision: 8,
          ...(pending ? { orderSource: 'initial' } : { initialOrder: 'open-first' }),
          tasks: [{ ...oldState.tasks[0], deadline: '2028-02-29T08:05' }, oldState.tasks[1]] };
        const verify = async order => assert.deepEqual(await evaluate(
          `(async () => [await (${fixtureState})(), localStorage.getItem('${taskOrderKey}')])()`, oldTab), [expected, order]);
        await verify('open-first');
        await evaluate(`(async () => {
          confirmRestore.click();
          while (restoring) await new Promise(resolve => setTimeout(resolve, 20));
          cancelBackup.click();
        })()`, oldTab);
        await verify('open-first');
        const actions = `(${browserActions})(document, ${waitForStorage})`;
        for (const action of ["chooseOrder('insertion')", 'toggle(0)', 'remove(1)']) {
          await evaluate(`${actions}.${action}`, oldTab);
          await verify('insertion');
        }
        if (pending) await browserCommand('Page.removeScriptToEvaluateOnNewDocument', script, newTab);
        await reloadTab(newTab);
        assert.equal(await evaluate('taskOrder.value', newTab), pending ? 'insertion' : 'open-first');
        await verify('insertion');
        if (pending) {
          await evaluate(`${actions}.chooseOrder('open-first')`, newTab);
          delete expected.orderSource;
          expected.initialOrder = 'open-first';
          expected.revision = 9;
          await evaluate(`${actions}.chooseOrder('open-first')`, oldTab);
          await evaluate(`${actions}.chooseOrder('insertion')`, oldTab);
          await verify('insertion');
          await reloadTab(newTab);
          assert.equal(await evaluate('taskOrder.value', newTab), 'open-first');
        }
      });
    }
    // De v4-herstelbasis leest het nieuwe record op dezelfde origin zonder conversie.
    await openVersion(1);
    await evaluate(`(${fixtureState})('write', ${JSON.stringify(reference)})`);
    await openVersion(1);
    await evaluate(`(async () => {
      await (${browserActions})(document, ${waitForStorage}).remove(1);
      document.querySelector('#undo').click();
      await (${waitForStorage})();
    })()`);
    const exportAfterUndo = await evaluate('backupSnapshot()');
    assert.deepEqual(exportAfterUndo, { formatVersion: 2, order: 'insertion', rubrics: reference.rubrics, tasks: reference.tasks });
    for (const index of [4, 1]) {
      await openVersion(index);
      assert.deepEqual(await evaluate(`(${fixtureState})()`), { ...reference, revision: 22 });
      assert.deepEqual(await evaluate('backupSnapshot()'), exportAfterUndo);
      assert.equal(await evaluate("!!document.querySelector('#undo')"), false);
    }
    console.log('OK T28 herstelplan via f38c2b8 en terug met identieke opslag en export');
    console.log('OK Open tabblad 24c1852 bij vaste en uitgestelde voorkeur');
    console.log(`OK Versiewissel met ${previousCommit} op één testadres: oude opslag intact, eigen taak en indeling hersteld`);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

try {
  const repeats = Number(process.env.TAKENLIJST_STORAGE_PROBE_RUNS ?? 0);
  if (repeats > 0) {
    await openBrowser();
    const failures = [];
    for (let attempt = 1; attempt <= repeats; attempt++) {
      for (const concurrent of [false, true]) {
        try {
          await checkTabWrites({ concurrent, attempt });
        } catch (error) {
          console.error(error);
          failures.push(error);
        }
      }
    }
    if (failures.length) throw new AggregateError(failures, 'Een of meer gerichte opslagproeven zijn mislukt.');
  } else {
    await runBrowserSuite();
  }
} finally {
  if (edge?.pid && edge.exitCode === null && edge.signalCode === null) {
    try {
      await closeBrowser((step) => console.log(`Opruimen: ${step}`));
    } finally {
      socket?.close();
      browserSocket?.close();
      if (edge.exitCode === null && edge.signalCode === null) edge.kill();
    }
  }
  socket?.close();
  browserSocket?.close();
  const resolvedProfile = await realpath(profile);
  if (dirname(resolvedProfile) !== tempRoot || !basename(resolvedProfile).startsWith('takenlijst-test-')) {
    throw new Error('Het testprofiel ligt buiten de verwachte tijdelijke map.');
  }
  await rm(resolvedProfile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  console.log('Opruimen: tijdelijk Edge-profiel verwijderd');
}
