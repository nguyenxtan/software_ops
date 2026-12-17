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
  const store={prepare:sql=>({bind:(...args)=>({
    run:()=>db.prepare(sql).run(...args),first:()=>db.prepare(sql).get(...args)
  })})}
  const call=(actor,body)=>errorLog(new Request('https://example.com/api/remark-errors',
    body?{method:'POST',body:JSON.stringify(body)}:{}),store,actor)
  for(const input of [[],[[24]],[[24,'private text']],[[24,'TO','invoice']]]){
    assert.equal((await call('a',input)).status,400)
  }
  assert.equal((await call('a',[[24,'TO']])).status,201)
  assert.equal(await (await call('b')).json(),null)
  assert.deepEqual((await (await call('a')).json()).issues,[[24,'TO']])
  db.close()
})
