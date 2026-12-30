// Public catalogue only. Never forward visitor credentials or accept a query from the caller.
export default async function gallery(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='GET')return res.status(405).end()
 const headers={apikey:process.env.SUPABASE_PUBLISHABLE_KEY}
 async function read(path,ms=3500){
  const result=await fetch(process.env.SUPABASE_URL+'/rest/v1/'+path,{headers,signal:AbortSignal.timeout(ms)})
  if(!result.ok)throw Error('Catalogue unavailable')
  return result.json()
 }
 try{
  const [content,media,reviews]=await Promise.all([
   read('fvs_content?select=intro,story,booking,phone,instagram&limit=1'),
   read('fvs_media?select=id,title,category,kind,path,hidden,starting_price,created_at&order=created_at.desc,id.desc'),
   read('fvs_reviews?select=name,body,rating,source&order=created_at.desc,id.asc',1700).catch(()=>null)
  ])
  // Built-in design IDs need tombstones to stop the static catalogue from restoring them.
  const items=media.flatMap(m=>!m.hidden?[m]:m.path?[]:[{id:m.id,kind:'photo',hidden:true}])
  res.status(200).json({settings:content[0],media:items,reviews})
 }catch{res.status(503).end()}
}
