import {categories} from './log-page.js'
import {reasons} from '../web/remark-rules.js'

function midnight(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return NaN
  const utc=Date.parse(value+'T00:00:00Z')
  if(!Number.isFinite(utc)||new Date(utc).toISOString().slice(0,10)!==value)return NaN
  return utc/1000-7*3600
}

export async function errorLog(request, db, actor) {
  const {subject}=actor
  const reply = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
  if(request.method==='GET'){
    const query=new URL(request.url).searchParams
    const before=Number(query.get('before')) || Number.MAX_SAFE_INTEGER
    const size=[20,50,100].includes(Number(query.get('limit'))) ? Number(query.get('limit')) : 20
    const offset=Number(query.get('offset')) || 0
    if(!Number.isSafeInteger(before) || !Number.isSafeInteger(offset) || offset<0)return reply({},400)
    const all=query.get('scope')==='all'
    if(all || query.get('scope')==='mine'){
      if(all && actor.role!=='owner')return reply({},403)
      const menu=query.get('menu')||''
      if(menu && !Object.hasOwn(categories,menu))return reply({},400)
      const email=(query.get('email')||'').trim().toLowerCase()
      const start=query.get('from') ? midnight(query.get('from')) : 0
      const end=query.get('to') ? midnight(query.get('to'))+86400 : Number.MAX_SAFE_INTEGER
      if(email.length>254 || !(start<end))return reply({},400)
      const {results}=await db.prepare(`
        SELECT l.id,l.created,l.issues,l.menu,count(*) OVER() AS total,
          CASE WHEN l.subject=? THEN ? ELSE u.email END AS account
        FROM remark_errors l LEFT JOIN users u ON u.google_sub=l.subject
        WHERE l.id<? AND l.created>=? AND l.created<?
          AND (?=1 OR l.subject=?) AND (?='' OR l.menu=?)
          AND (?='' OR instr(lower(account),?)>0)
        ORDER BY l.id DESC LIMIT ? OFFSET ?`)
        .bind(subject,actor.email,before,start,end,all?1:0,subject,menu,menu,email,email,size,offset).all()
      const total=results[0]?.total ?? 0
      return reply({entries:results.map(({total,...row})=>({...row,category:categories[row.menu] || row.menu,issues:JSON.parse(row.issues)})),total,more:offset+results.length<total})
    }
    const entry=await db.prepare('SELECT id,created,issues FROM remark_errors WHERE subject=? AND id<? ORDER BY id DESC LIMIT 1').bind(subject,before).first()
    return reply(entry ? {...entry, issues:JSON.parse(entry.issues)} : null)
  }
  if(request.method!=='POST')return reply({},405)
  if(Number(request.headers.get('content-length'))>95000)return reply({},413)
  const menu=new URL(request.url).searchParams.get('menu')||'remark'
  if(!Object.hasOwn(categories,menu))return reply({},400)
  const tool=menu!=='remark'
  const rows=await request.json().catch(()=>null)
  if(!Array.isArray(rows)||!rows.length||rows.length>1000)return reply({},400)
  for(const row of rows){
    if(!Array.isArray(row)||row.length<2||row.length>11)return reply({},400)
    const [line,...ids]=row
    if(!Number.isInteger(line)||line<(tool?1:2)||line>1048576||
       !ids.every(id=>typeof id==='string' && Object.hasOwn(reasons,id) && (reasons[id][0]==='TOOL')===tool))return reply({},400)
  }
  await db.prepare('INSERT INTO remark_errors(subject,issues,menu) VALUES(?,?,?)').bind(subject,JSON.stringify(rows),menu).run()
  return reply({saved:rows.length},201)
}
