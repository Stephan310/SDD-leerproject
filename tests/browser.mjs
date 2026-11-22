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

async function findPage() {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (launchError) throw launchError;
    if (edge.exitCode !== null) throw new Error(`Browser stopped: ${edge.exitCode}`);
    const file = await readFile(portFile, 'utf8')
      .catch((error) => {
        if (error.code !== 'ENOENT') throw error;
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
    const timeout = setTimeout(() => reject(new Error(`Geen browserantwoord op opdracht ${id} (socket ${socket.readyState}, browser ${edge.exitCode}).`)), 5000);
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
  const closed = once(edge, 'exit', { signal: AbortSignal.timeout(10000) });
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
    const remove = (index) => doc.querySelectorAll('#tasks li button')[index].click();
    const tasks = () => Array.from(doc.querySelectorAll('#tasks li'), (row) => [
      row.querySelector('.task-description').textContent,
      row.querySelector('input').checked,
    ]);
    return { doc, add, toggle, remove, tasks };
}

function instrumentStorage(fault) {
  const storage = Storage.prototype;
  const getItem = storage.getItem;
  window.storageCalls = [];
  storage.getItem = function (key) {
    if (fault === 'read-denied') throw new DOMException('Leestoegang geweigerd', 'SecurityError');
    return getItem.call(this, key);
  };
  for (const method of ['setItem', 'removeItem', 'clear']) {
    const original = storage[method];
    storage[method] = function (...args) {
      window.storageCalls.push(method);
      if (fault === 'quota') throw new DOMException('Opslag vol', 'QuotaExceededError');
      if (fault === 'write-denied') throw new DOMException('Schrijftoegang geweigerd', 'SecurityError');
      return original.apply(this, args);
    };
  }
}

async function check(name, run, expected, inputValue = null) {
  const result = await evaluate(`(async () => {
    const key = ${JSON.stringify(storageKey)};
    const actions = ${browserActions};
    document.querySelector('#test-frame')?.remove();
    localStorage.removeItem(key);
    let frame;
    async function open(fault) {
      frame?.remove();
      frame = document.createElement('iframe');
      frame.id = 'test-frame';
      if (fault) {
        const html = await (await fetch('/')).text();
        const script = '(' + ${JSON.stringify(instrumentStorage.toString())} + ')(' + JSON.stringify(fault) + ');';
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
      ...await open(), open, reload, key, inputValue: ${JSON.stringify(inputValue)},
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
        name: row.querySelector('button').getAttribute('aria-label'),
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

  await check('Leesbare opslag zonder lijst laat de eerste taak toe', ({ doc, add, tasks, key }) => {
    const initial = [localStorage.getItem(key), !doc.querySelector('#empty').hidden];
    add('Lezen');
    return [initial, tasks()];
  }, [[null, true], [['Lezen', false]]]);

  for (const fault of ['corrupt', 'read-denied']) {
    await check(`Laadfout zonder opslagwijziging: ${fault}`, async ({ open, key, inputValue }) => {
      const raw = inputValue === 'corrupt'
        ? '  [{ "id": 1, invalid }]  '
        : '  [{"id":1,"description":"Lezen","completed":true}]  ';
      localStorage.setItem(key, raw);
      const { doc, add, tasks } = await open(inputValue);
      const message = doc.querySelector('#storage-error');
      const afterLoad = localStorage.getItem(key);
      const disabled = doc.querySelector('#description').disabled &&
        doc.querySelector('button[type=submit]').disabled && tasks().length === 0;
      add('Boodschappen doen');
      doc.querySelector('form').dispatchEvent(new doc.defaultView.Event('submit', { cancelable: true }));
      const afterAdd = localStorage.getItem(key);
      return {
        message: !message.hidden && message.textContent.includes('Laden is mislukt'),
        disabled, tasks: tasks(), calls: doc.defaultView.storageCalls,
        unchanged: afterLoad === raw && afterAdd === raw,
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
