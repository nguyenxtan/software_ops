import test from 'node:test'
import assert from 'node:assert/strict'
import {validate} from '../apps/web/remark-rules.js'
import {menuResponse} from '../apps/api/worker.js'
test('remark template v1 validates destination, order and final plate',()=>{
  const valid='Vận chuyển từ A đến B (Biển kiểm soát: TEST)'
  assert.deepEqual(validate(valid),[])
  for(const [text,code] of [
    [valid.replace('B ', 'B Bill 123 '),'FORBIDDEN'],
    [valid.replace('TEST',''),'EMPTY'],
    [valid.replace('TEST','A'.repeat(51)),'LENGTH'],
    [valid+' extra','TRAILING'],
    [valid.replace('từ A đến B','đến B từ A'),'ORDER'],
    [valid.replace('đến B','đến'),'DESTINATION']
  ]) assert.ok(validate(text).some(x=>x===code))
})
test('remark requires login and is the landing page for every role', async()=>{
  assert.equal(menuResponse(null,'remark').status,302)
  for (const role of ['user','admin','owner']) {
    const html=await menuResponse({role},'remark').text()
    assert.match(html,/Hoá đơn điện tử.*Kiểm tra remark/)
    const landing = await menuResponse({role}).text()
    assert.equal(landing, html)
    assert.doesNotMatch(landing,/Tổng quan/)
    assert.doesNotMatch(landing + html,/UploadTool|Chuyển đổi cú pháp|Tra cứu tri thức|Quản lý tài liệu|Sắp ra mắt/)
    assert.match(html,/id="download"/)
  }
})

test('the highlighted example passes the remark rules', async () => {
  const html = await menuResponse({role:'user'}).text()
  const sample = html.match(/<blockquote>(.*?)<\/blockquote>/)[1]
  assert.equal(sample.match(/data-label=/g).length,5)
  assert.match(sample, /<mark>từ<\/mark> Cảng Lạch Huyện/)
  assert.match(sample, /<mark>đến<\/mark> kho bãi ICD Tân Cảng/)
  const text = sample.replace(/<[^>]+>/g,'')
  assert.equal(text,'Cước vận chuyển cont CSNU7996876 + TTHQ +Dịch vụ rút ruột + lưu kho bãi + Nâng hạ + phí CSHT + phí phủ bạt + dịch vụ phủ bạt từ Cảng Lạch Huyện đến kho bãi ICD Tân Cảng (Biển kiểm soát: 15H12218)')
  assert.deepEqual(validate(text), [])
})

import {groups} from '../apps/web/remark-rules.js'
import {errorLog} from '../apps/api/error-log.js'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
test('group multiple reasons into three bullets and detect empty departure',()=>{
  const errors=groups(validate('Vận chuyển A - B (Biển kiểm soát: ) abc'))
  assert.deepEqual(errors.map(([code])=>code),['DDI','DDEN','BKS'])
  assert.equal(errors[1][1],'Thiếu chữ “đến” để xác định điểm đến')
  assert.match(errors[2][1],/trống.*cuối/)
  assert.deepEqual(validate('Vận chuyển từ đến B (Biển kiểm soát: TEST)'),['ORIGIN'])
})
test('log accepts only row numbers and known reasons, separated by account',async()=>{
  const db=new DatabaseSync(':memory:')
  db.exec(readFileSync('migrations/0004-remark-errors.sql','utf8'))
  db.exec(readFileSync('migrations/0006-log-menu.sql','utf8'))
  const store={prepare:sql=>({bind:(...args)=>({
    run:()=>db.prepare(sql).run(...args),first:()=>db.prepare(sql).get(...args)
  })})}
  const call=(actor,body)=>errorLog(new Request('https://example.com/api/remark-errors',
    body?{method:'POST',body:JSON.stringify(body)}:{}),store,{subject:actor,role:'user'})
  for(const input of [[],[[24]],[[24,'private text']],[[24,'TO','invoice']]]){
    assert.equal((await call('a',input)).status,400)
  }
  assert.equal((await call('a',[[24,'TO']])).status,201)
  assert.equal(await (await call('b')).json(),null)
  assert.deepEqual((await (await call('a')).json()).issues,[[24,'TO']])
  db.close()
})

test('owner can filter historical logs by partial email and inclusive Vietnam dates',async()=>{
  const db=new DatabaseSync(':memory:')
  for(const file of ['0002-users','0004-remark-errors','0005-log-date','0006-log-menu']){
    db.exec(readFileSync('migrations/'+file+'.sql','utf8'))
  }
  db.exec("INSERT INTO users(google_sub,email) VALUES ('a','Alice@example.com'),('b','bob@example.com')")
  const insert=db.prepare("INSERT INTO remark_errors(subject,created,issues) VALUES(?,?,'[[4,\"TO\"]]')")
  const start=Date.parse('2026-12-17T00:00:00+07:00')/1000
  for(const offset of [-1,0,86399,86400])insert.run('a',start+offset)
  insert.run('b',start)
  insert.run('owner',start)
  const store={prepare:sql=>({bind:(...args)=>({all:()=>({results:db.prepare(sql).all(...args)})})})}
  const call=(role,filter='')=>errorLog(new Request('https://example.com/api/remark-errors?scope=all&'+filter),store,
    {role,subject:'owner',email:'owner@example.com'})
  for(const role of ['admin','user']){
    assert.equal((await call(role)).status,403)
    assert.doesNotMatch(await menuResponse({role}).text(),/id="logFilters"/)
  }
  assert.doesNotMatch(await menuResponse({role:'owner'}).text(),/id="logFilters"/)
  assert.match(await menuResponse({role:'owner'},'logs').text(),/id="logFilters"/)
  const date='from=2026-12-17&to=2026-12-17'
  const get=async filter=>(await call('owner',filter)).json()
  assert.equal((await get(date)).entries.length,4)
  assert.deepEqual((await get(date+'&email=ALIC')).entries.map(x=>x.id),[3,2])
  assert.equal((await get('email=owner')).entries.length,1)
  assert.equal((await call('owner','from=2026-02-30')).status,400)
  assert.equal((await call('owner','from=2026-12-18&to=2026-12-17')).status,400)
  for(let i=0;i<10;i++)insert.run('b',start)
  const first=await get('email=bob')
  assert.equal(first.more,true)
  assert.equal((await get('email=bob&before='+first.entries.at(-1).id)).entries.length,1)
  db.close()
})

test('log menu migration preserves historical entries and limits personal views',async()=>{
  const db=new DatabaseSync(':memory:')
  for(const file of ['0002-users','0004-remark-errors']){
    db.exec(readFileSync('migrations/'+file+'.sql','utf8'))
  }
  db.exec(`INSERT INTO users(google_sub,email) VALUES('a','a@example.com'),('b','b@example.com');
    INSERT INTO remark_errors(subject,issues) VALUES('a','[[4,"TO"]]'),('b','[[5,"FROM"]]')`)
  db.exec(readFileSync('migrations/0006-log-menu.sql','utf8'))
  const store={prepare:sql=>({bind:(...args)=>({all:()=>({results:db.prepare(sql).all(...args)})})})}
  for(const role of ['user','admin','owner']){
    const owner=role==='owner'
    const html=await menuResponse({role},'logs').text()
    assert.equal(html.includes('name="email"'),owner)
    assert.match(html,/name="menu"/)
    assert.doesNotMatch(html,/id="file"/)
    const call=menu=>errorLog(new Request('https://example.com/api/remark-errors?scope='+(owner?'all':'mine')+'&menu='+menu),store,{role,subject:'a',email:'a@example.com'})
    const {entries}=await (await call('remark')).json()
    assert.equal(entries.length,owner?2:1)
    assert.equal(entries.at(-1).account,'a@example.com')
    assert.equal(entries[0].category,'Hoá đơn điện tử / Kiểm tra remark')
    assert.equal((await call('unknown')).status,400)
  }
  db.close()
})

import {highlight} from '../apps/web/remark-highlight.js'
test('inline hints preserve source text and cover multiple errors',()=>{
  for(const [text,hints] of [
    ['Cước vận chuyển từ Cảng A - kho B (Biển kiểm soát: TEST)',['thiếu “đến”']],
    ['Vận chuyển Cảng A đến B (Biển kiểm soát: TEST)'.normalize('NFD'),[]],
    ['Vận chuyển Cảng A - kho B (Biển kiểm soát: )',['thiếu “đến”','trống']],
    ['Vận chuyển A B',['thiếu / sai BKS']],
    ['Vận chuyển từ đến B Bill (Biển kiểm soát: TEST) xyz',['thiếu điểm đi','>Bill</mark>','nội dung thừa']],
    ['Vận chuyển đến B từ A (Biển kiểm soát: TEST)',['sai thứ tự']],
    ['Vận chuyển từ A đến (Biển kiểm soát: TEST)',['thiếu điểm đến']]
  ]){
    const html=highlight(text,validate(text))
    assert.equal(html.replace(/<[^>]+>/g,''),text)
    for(const hint of hints)assert.ok(html.includes(hint),hint)
  }
  assert.doesNotMatch(highlight('Vận chuyển lưu kho bãi Cảng A đến B (Biển kiểm soát: X)',['FROM']),/missing|mark/)
  assert.doesNotMatch(highlight('Vận chuyển Cảng <img> đến B',['FROM']),/<img>/)
})
