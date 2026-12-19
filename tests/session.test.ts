import { strict as assert } from 'node:assert'
import test from 'node:test'
import { createRenderer, nextTick } from 'vue'
import { useSession } from '../src/ui/session.ts'
import { initial } from '../src/core/game.ts'
import { encode, STORAGE } from '../src/core/save.ts'
import { SUMMIT } from '../src/core/math.ts'

// Mount the session with an isolated save and deterministic clock. Advancing
// the real session timer catches routing regressions a core-only test misses.
test('navigation and browser Back keep one live game and never confirm a stale import', async t => {
  let time = 100000
  t.mock.method(Date, 'now', () => time)
  const game=initial()
  game.b=SUMMIT-1
  game.charge=574
  game.levels.charger=1
  const store=new Map([[STORAGE, encode(game,time)]])
  const location={hash:'#/upgrades'}
  const navigate=(_:unknown, __:unknown, hash:string)=>{location.hash=hash}
  const timers=new Set<()=>void>()
  const win=Object.assign(new EventTarget(), {
    location, history:{pushState:navigate,replaceState:navigate}, matchMedia:()=>({matches:true}),
    setInterval:(fn:()=>void)=>{timers.add(fn);return 1},
    clearInterval:()=>timers.clear(), setTimeout:()=>0, clearTimeout:()=>{},
  })
  const storage={getItem:(k:string)=>store.get(k),setItem:(k:string,v:string)=>store.set(k,v)}
  const env={window:win,document:new EventTarget(),localStorage:storage}
  for (const [k,v] of Object.entries(env)) {
    const prior=Object.getOwnPropertyDescriptor(globalThis,k)
    Object.defineProperty(globalThis,k,{configurable:true,value:v})
    t.after(()=>{ if(prior) Object.defineProperty(globalThis,k,prior); else Reflect.deleteProperty(globalThis,k) })
  }
  const renderer=createRenderer<object,object>({
    patchProp(){}, insert(){}, remove(){}, createElement:()=>({}), createText:()=>({}), createComment:()=>({}),
    setText(){}, setElementText(){}, parentNode:()=>null, nextSibling:()=>null,
  })
  let session!: ReturnType<typeof useSession>
  const app=renderer.createApp({setup(){session=useSession();return ()=>null}})
  app.mount({})
  const {g,panel,open,purchase,requestImport,confirmReset}=session
  async function elapse(ms:number) {
    time+=ms
    assert.equal(timers.size,1)
    for(const tick of timers) tick()
    await nextTick()
  }
  assert.equal(panel.value,'shop')
  await elapse(2300)
  assert.equal(g.levels.analysis,1)
  assert.equal(panel.value,'shop')
  open('auto')
  await elapse(2000)
  assert.ok(g.b>SUMMIT)
  assert.equal(location.hash,'#/automation')
  const before=g.b
  location.hash='#/upgrades'
  win.dispatchEvent(new Event('hashchange'))
  assert.equal(panel.value,'shop')
  purchase('clock','max')
  assert.equal(g.levels.clock,1)
  open('theory')
  await elapse(2000)
  assert.ok(g.b>before)
  assert.equal(panel.value,'theory')
  requestImport(encode(initial(),time))
  assert.equal(panel.value,'import')
  open('saved')
  location.hash='#/import'
  win.dispatchEvent(new Event('hashchange'))
  assert.equal(panel.value,'saved')
  confirmReset(false)
  assert.ok(g.b>SUMMIT)
  app.unmount()
  assert.equal(timers.size,0)
})
