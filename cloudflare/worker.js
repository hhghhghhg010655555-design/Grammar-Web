// Grammar Garden — Cloudflare Worker Gemini proxy
// Configure GEMINI_API_KEY as a Cloudflare Secret. Never commit the key.
const TYPES=["mcq","fill-blank","error-correction","sentence-transformation","verb-form","reorder","short-answer"];
function json(value,status=200,origin=""){return new Response(JSON.stringify(value),{status,headers:{"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":origin,"Vary":"Origin","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}})}
export default {async fetch(request,env){
 const allowed=env.ALLOWED_ORIGIN||"https://hhghhghhg010655555-design.github.io";
 const origin=request.headers.get("Origin")||"";
 const corsOrigin=origin===allowed?origin:"";
 if(request.method==="OPTIONS")return new Response(null,{status:corsOrigin?204:403,headers:{"Access-Control-Allow-Origin":corsOrigin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"86400","Vary":"Origin"}});
 const url=new URL(request.url);
 if(url.pathname==="/health"&&request.method==="GET")return json({ok:true,provider:"gemini",configured:!!env.GEMINI_API_KEY},200,corsOrigin);
 if(url.pathname!=="/api/generate"||request.method!=="POST")return json({error:"Not found"},404,corsOrigin);
 if(origin!==allowed)return json({error:"Origin not allowed"},403,corsOrigin);
 if(!env.GEMINI_API_KEY)return json({error:"Gemini API key has not been configured"},503,corsOrigin);
 if(Number(request.headers.get("Content-Length")||0)>15000)return json({error:"Request too large"},413,corsOrigin);
 let body;try{body=await request.json()}catch{return json({error:"Invalid JSON"},400,corsOrigin)}
 const {grade,topic,unit="",difficulty="medium",count=10,types=["mcq"],exclude=[]}=body||{};
 if(!Number.isInteger(grade)||grade<1||grade>12||typeof topic!=="string"||topic.length<2||topic.length>100||typeof unit!=="string"||unit.length>80||!["easy","medium","hard"].includes(difficulty)||!Number.isInteger(count)||count<1||count>15||!Array.isArray(types)||types.length<1||types.length>7||types.some(x=>!TYPES.includes(x))||!Array.isArray(exclude)||exclude.length>70||exclude.some(x=>typeof x!=="string"||x.length>300))return json({error:"Invalid request parameters"},400,corsOrigin);
 // Best-effort limit per edge isolate; production requires a durable global limiter (e.g. Durable Objects).
 const prompt="Create original English grammar practice exercises for Vietnamese students. Return ONLY a JSON object {questions:[...]}. Every question must have: type ('mcq' or 'text'), q (question text), options (exactly four strings for mcq), answer (0-3 index for mcq or exact sample English answer for text), why (clear Vietnamese explanation). Use requested types as a mix: mcq=>mcq, other types=>text. Match grade and difficulty, avoid ambiguity, give only original exercises, do not copy textbook or claim official province exam alignment. For text answers prefer unambiguous one-answer prompts. Do not repeat excluded prompts. Request: "+JSON.stringify({grade,topic,unit,difficulty,count,types,exclude});
 const model=env.GEMINI_MODEL||"gemini-2.5-flash-lite";
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),27000);
 try{
  const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent",{method:"POST",signal:controller.signal,headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",temperature:0.65,maxOutputTokens:5500}})});
  if(!response.ok){const status=response.status===429?429:502;return json({error:status===429?"Gemini free quota exceeded. Please try later.":"Gemini provider error ("+response.status+")"},status,corsOrigin)}
  const data=await response.json();const raw=(data.candidates?.[0]?.content?.parts||[]).map(p=>p.text||"").join("");
  const parsed=JSON.parse(raw);if(!Array.isArray(parsed.questions))throw Error("Unexpected Gemini output");
  const seen=new Set(exclude.map(x=>x.trim().toLowerCase()));
  const questions=parsed.questions.filter(q=>{
   if(!q||typeof q.q!=="string"||!q.q.trim()||q.q.length>650||seen.has(q.q.trim().toLowerCase())||!["mcq","text"].includes(q.type)||typeof q.why!=="string")return false;
   if(q.type==="mcq"&&(!Array.isArray(q.options)||q.options.length!==4||q.options.some(v=>typeof v!=="string"||!v.trim())||!Number.isInteger(q.answer)||q.answer<0||q.answer>3))return false;
   if(q.type==="text"&&(typeof q.answer!=="string"||!q.answer.trim()))return false;
   seen.add(q.q.trim().toLowerCase());return true;
  }).slice(0,count).map(q=>({type:q.type,q:q.q,options:q.type==="mcq"?q.options:[],answer:q.answer,why:q.why,grade,topic,level:difficulty}));
  if(!questions.length)throw Error("No valid exercises");
  return json({questions,provider:"gemini",warning:"AI-generated questions require teacher review; Global Success Unit mapping and provincial exam matrix are not verified."},200,corsOrigin);
 }catch(e){return json({error:e.name==="AbortError"?"AI request timed out":"AI response could not be validated"},502,corsOrigin)}finally{clearTimeout(timeout)}
}};
