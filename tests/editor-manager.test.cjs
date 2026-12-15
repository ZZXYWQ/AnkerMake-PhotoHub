'use strict';
// Exercise discovery without executing any vendor code or connecting to Studio.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const source = fs.readFileSync(path.join(__dirname, '../payload/integration.js'), 'utf8');
const known = ['cavasUtil-ByCG8TNr.js', 'cavasUtil-DzECpb2u.js', 'cavasUtil-CTx3WU6G.js'];
const digest = bytes => createHash('sha256').update(bytes).digest();
const origin = 'https://fixture.invalid';

async function discover(name, bytes, validType = true) {
  const url = origin + '/assets/' + name, imported = [];
  const window = {__EPC_CONFIG:{port:19847, token:'fixture'}};
  const canvases = [];
  const document = {querySelectorAll: s => s === 'canvas' ? canvases : [],
    createElement: () => ({}), head: {appendChild(){}}};
  const canvas = () => ({isConnected:true, ownerDocument:document});
  canvases.push(canvas(), canvas());
  class Manager {
    static getInstance() { return manager; }
    getProjectData() { return {project_info:{project_id:'sample'}, canvases:[{}]}; }
    changeEditorSaveState() {}
  }
  const manager = new Manager();
  manager.canvasEditor = {canvas:{upperCanvasEl:canvases[0],lowerCanvasEl:canvases[1]},
    executeCommand(){}, addImageByDpi(){}};
  const match = source.match(new RegExp("name: '" + name.replace('.', '\\.') + "', hash: '([a-f0-9]{64})'"));
  assert(match, name);
  vm.runInNewContext(source.replace('await import(url)', 'await mockImport(url)'), {
    window, document, URL, location:{origin}, setTimeout(){},
    performance:{getEntriesByType:() => [{name:url}]},
    fetch:async target => target === url ? {ok:true, arrayBuffer:async () => bytes} : {},
    crypto:{subtle:{digest:async (_, data) => data ? digest(data) : Buffer.from(match[1], 'hex')}},
    mockImport:async target => { imported.push(target); return {Y:validType ? Manager : class {}}; }
  });
  await new Promise(resolve => setImmediate(resolve));
  return {host:window.__EPC_HOST, manager, imported, url};
}

(async () => {
  let checked = 0;
  for (const name of known) {
    const folder = process.env.PH_NATIVE_ASSET_FIXTURE;
    let bytes;
    if (folder && fs.existsSync(path.join(folder,name))) {
      bytes = fs.readFileSync(path.join(folder,name));
      const text = bytes.toString('utf8'), index = text.indexOf('getProjectData(){return this.projectModel}');
      const type = text.slice(text.lastIndexOf('var $=class ',index),index);
      assert.match(type, /static getInstance\(\)/);
      assert.match(type, /changeEditorSaveState\(e,t\)/);
      assert.match(text.slice(text.lastIndexOf('export{')), /\$ as Y[,}]/);
      checked++;
    }
    const result = await discover(name, bytes);
    assert.deepEqual(result.imported,[result.url]);
    assert.equal(result.host.manager(),result.manager);
    assert.equal(result.host.project(),'sample:canvas:0');
    assert.equal((await discover(name,bytes,false)).host, undefined);
    const corrupt = await discover(name, Buffer.from('invalid'));
    assert.equal(corrupt.host, undefined);
    assert.deepEqual(corrupt.imported,[]);
  }
  if (process.env.PH_NATIVE_ASSET_FIXTURE) assert(checked, 'Missing ProjectManager fixture');
  console.log('PASS manager discovery, invalid export and hash rejection. Verified source fixtures:', checked);
})().catch(error => {console.error(error);process.exitCode=1;});
