import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app=express();
const origin=process.env.ALLOWED_ORIGIN;
if(!origin) throw new Error("ALLOWED_ORIGIN must be set");
app.use(helmet());
app.use(cors({origin:origin.split(",").map(s=>s.trim())}));
app.use(express.json({limit:"20kb"}));
app.use("/api",rateLimit({windowMs:60_000,limit:10,standardHeaders:"draft-7",legacyHeaders:false}));
app.get("/health",(_,res)=>res.json({ok:true}));
const allowedTypes=["mcq","fill-blank","error-correction","sentence-transformation","verb-form","reorder","short-answer"];
app.post("/api/generate",async(req,res)=>{
  const {grade,topic,unit="",difficulty="medium",count=10,types=["mcq"],exclude=[]}=req.body||{};
  if(!Number.isInteger(grade)||grade<1||grade>12||typeof topic!=="string"||topic.length<2||topic.length>100||typeof unit!=="string"||unit.length>80||!["easy","medium","hard"].includes(difficulty)||!Number.isInteger(count)||count<1||count>20||!Array.isArray(types)||!types.length||types.some(t=>!allowedTypes.includes(t))||!Array.isArray(exclude)||exclude.length>100||exclude.some(x=>typeof x!=="string"||x.length>500))return res.status(400).json({error:"Invalid request"});
  if(!process.env.OPENAI_API_KEY)return res.status(503).json({error:"AI backend is not configured"});
  const instructions="You create original English grammar exercises for Vietnamese school learners. Align level and vocabulary to the requested grade. Do not claim exact textbook unit alignment without verified curriculum. Return JSON only with key questions, an array of objects: type (mcq or text), q, options (four strings if mcq), answer (integer 0-3 for mcq, exact sample string for text), why (Vietnamese explanation), grade, topic, level. Do not include copyrighted copied exercises or pretend to cite provincial exam papers. Ensure every answer is correct and unambiguous. Do not repeat excluded questions.";
  try{
    const response=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":"Bearer "+process.env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:process.env.OPENAI_MODEL||"gpt-4.1-mini",instructions,input:JSON.stringify({grade,topic,unit,difficulty,count,types,exclude}),text:{format:{type:"json_object"}},max_output_tokens:6500})});
    if(!response.ok)return res.status(502).json({error:"AI provider error"});
    const data=await response.json();
    const raw=(data.output||[]).flatMap(o=>o.content||[]).filter(c=>c.type==="output_text").map(c=>c.text).join("");
    const parsed=JSON.parse(raw);
    if(!Array.isArray(parsed.questions))throw new Error("Invalid AI response");
    const unique=new Set(exclude.map(s=>s.toLowerCase().trim()));
    const questions=parsed.questions.filter(q=>{
      if(!q||typeof q.q!=="string"||q.q.length>600||unique.has(q.q.toLowerCase().trim())||!["mcq","text"].includes(q.type)||typeof q.why!=="string")return false;
      if(q.type==="mcq"&&(!Array.isArray(q.options)||q.options.length!==4||q.options.some(x=>typeof x!=="string")||!Number.isInteger(q.answer)||q.answer<0||q.answer>3))return false;
      if(q.type==="text"&&typeof q.answer!=="string")return false;
      unique.add(q.q.toLowerCase().trim());return true;
    }).slice(0,count).map(q=>({...q,grade,topic,level:difficulty}));
    return res.json({questions,warning:"AI-generated exercises require review; textbook mapping and official exam matrix not verified."});
  }catch(e){console.error("Generation failed",e.message);return res.status(502).json({error:"Unable to validate AI-generated questions"})}
});
app.listen(Number(process.env.PORT)||3000,()=>console.log("Grammar Garden API running"));
