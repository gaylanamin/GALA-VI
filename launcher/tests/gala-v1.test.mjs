import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8')
test('GALA V1 has a passive version label and no upstream launcher controls',()=>{
  const shell = read('src/shell.ts')
  assert.doesNotMatch(shell,/class="hub-link"|data-link="project"/)
  for(const file of ['src/actionbar.ts','src/updates.ts']){
    assert.match(read(file),/<span class="gala-version">V1<\/span>/)
    assert.doesNotMatch(read(file),/popovertarget="update-menu"/)
  }
  assert.doesNotMatch(read('src/pages/settings/rows.ts'),/data-action="(check-update|previous-versions)"/)
})
test('GALA V1 does not schedule or expose upstream release checks',()=>{
  assert.doesNotMatch(read('src/main.ts'),/checkForUpdates\(/)
  assert.doesNotMatch(read('src-tauri/src/main.rs'),/^\s*(check_update|previous_releases|install_update),$/m)
})
test('Home uses the waterfront artwork without challenge UI or handlers',()=>{
  for(const file of ['src/actionbar.ts','src/gala.css','src/main.ts']){
    assert.doesNotMatch(read(file),/gala-drive|free drive|driving challenge/i)
  }
  assert.match(read('src/gala.css'),/brand\/coast\.png/)
})
