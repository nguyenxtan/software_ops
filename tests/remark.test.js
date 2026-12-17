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
  ]) assert.ok(validate(text).some(x=>x.startsWith('REMARK.'+code+' ')))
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
  assert.match(sample, /<strong>Cước vận chuyển<\/strong> <span>cont .*<\/span> <strong class="route"><mark>từ<\/mark>/)
  assert.deepEqual(validate(sample.replace(/<[^>]+>/g,'')), [])
})
