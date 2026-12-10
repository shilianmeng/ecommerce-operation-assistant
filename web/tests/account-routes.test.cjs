// Run: node tests/account-routes.test.cjs — no server or database writes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { NextRequest } = require('next/server');

let calls = [];
let reply = () => Response.json({});
function load(file) {
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(compiled, {
    exports, Response, Request, URL, process, console,
    fetch: async (url, init) => { calls.push({url, init}); return reply(); },
    require: (name) => {
      if (name === 'next/cache') return { revalidatePath() {} };
      if (name === '@/lib/api') return { API_BASE_URL: 'http://test.invalid' };
      if (name === '@/lib/session') return { authHeaders: async () => ({ Authorization: 'Bearer test' }) };
      return require(name);
    },
  });
  return exports;
}
function request(data) {
  const form = new FormData();
  for (const [key, value] of Object.entries(data)) form.set(key, value);
  return new Request('http://localhost/test', {method: 'POST', body: form});
}

(async () => {
  const create = load('app/settings/users/create/route.ts');
  const update = load('app/settings/users/update/route.ts');
  const { proxy } = load('proxy.ts');
  let result = await create.POST(request({email: 'test@example.invalid', password: ''}));
  assert.match(result.headers.get('location'), /invalid_password/);
  assert.equal(calls.length, 0);
  result = await update.POST(request({user_id: '2', password: 'password1', password_confirm: 'password2'}));
  assert.match(result.headers.get('location'), /invalid_password/);
  assert.equal(calls.length, 0);
  result = await update.POST(request({user_id: '2', password: 'password1', password_confirm: 'password1'}));
  assert.equal(result.status, 303);
  assert.match(result.headers.get('location'), /password_updated/);
  assert.deepEqual(JSON.parse(calls[0].init.body), {password: 'password1'});
  calls = [];
  result = await update.POST(request({user_id: '2', role: 'owner', password: 'password1', password_confirm: 'password1'}));
  assert.match(result.headers.get('location'), /update_failed/);
  assert.equal(calls.length, 0);
  reply = () => { throw new Error('offline'); };
  result = await create.POST(request({email: 'test@example.invalid', password: 'password1'}));
  assert.match(result.headers.get('location'), /failed/);

  const protectedPage = () => new NextRequest('http://localhost/products?store=1', {headers: {cookie: 'eo_auth_token=test'}});
  reply = () => Response.json({detail: 'User is disabled'}, {status: 403});
  result = await proxy(protectedPage());
  assert.equal(result.status, 303);
  assert.match(result.headers.get('location'), /login\?disabled=1/);
  assert.equal(result.cookies.get('eo_auth_token').value, '');
  reply = () => Response.json({detail: 'Invalid auth token'}, {status: 401});
  assert.match((await proxy(protectedPage())).headers.get('location'), /expired=1/);
  result = await proxy(new NextRequest('http://localhost/products'));
  assert.ok(!result.headers.get('location').includes('expired'));
  reply = () => Response.json({}, {status: 500});
  assert.equal((await proxy(protectedPage())).headers.get('location'), null);
  console.log('Account route and session checks passed (9 scenarios).');
})().catch(error => { console.error(error); process.exitCode = 1; });
