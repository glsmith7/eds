"use strict";
const data = {"checklist":"https://www.ehlers-danlos.com/wp-content/uploads/2022/11/hEDS-Dx-Criteria-checklist-1.pdf","pediatric":"https://www.ehlers-danlos.com/diagnosis/","joint":["Little finger extends past 90° at the MCP joint","Thumb reaches the flexor forearm","Elbow extends more than 10°","Knee extends more than 10°"],"hist":["Can or could put both palms flat on the floor with knees straight","Can or could touch thumb to forearm","Could do splits or contort as a child","Shoulder or kneecap dislocated more than once as a child or teen","Considers themself double-jointed"],"systemic":["Unusually soft or velvety skin","Mild skin hyperextensibility","Unexplained striae at typical sites in adolescents, men or prepubertal women without major change in weight or body fat","Bilateral piezogenic heel papules","Recurrent or multiple abdominal hernias","Atrophic scars at two or more sites without papyraceous or hemosideric scars","Pelvic floor, rectal or uterine prolapse in a child, man or nulliparous woman without a known predisposition","Dental crowding and high or narrow palate","Arm span-to-height ratio ≥1.05","At least mild mitral valve prolapse on echocardiography","Aortic root dilatation with Z-score >+2"],"family":"A first-degree relative independently meets hEDS criteria","complications":["Daily recurring musculoskeletal pain in at least two limbs for at least three months","Widespread pain for at least three months","Atraumatic dislocation or instability meeting the criteria below"],"exclusions":["Unusual skin fragility is absent","Other heritable or acquired connective tissue disorders have been assessed and alternative diagnoses excluded as applicable","Other causes of hypotonia or connective tissue laxity have been excluded"]};



const byId = id => document.getElementById(id);
const form = byId("form");
const value = id => byId(id).value;
const checked = id => byId(id).checked;
const selected = (prefix, items) => items.filter((_,i) => checked(prefix+i));
const buttons = {"copy-all":"all","copy-text":"text","copy-short":"short","download-word":"word"};
let report, highlight;

function beighton() {
  const findings = [];
  data.joint.forEach((joint,i) => {
    if (checked("j"+i+"l")) findings.push("Left · "+joint);
    if (checked("j"+i+"r")) findings.push("Right · "+joint);
  });
  if (checked("palms")) findings.push("Both palms flat on the floor");
  return findings;
}

function evaluate(p) {
  const historical = p.beighton === p.cutoff - 1 && p.history >= 2;
  const c1 = p.beighton >= p.cutoff || historical;
  const a = p.systemic >= 5;
  const c = p.complications >= 1 && p.acquired === "no";
  const featureTotal = Number(a) + Number(p.family) + Number(c);
  const pendingC = p.complications >= 1 && p.acquired === "unknown";
  const c2 = featureTotal >= 2 ? "Met" : pendingC && featureTotal === 1 ? "Pending" : "Not met";
  const c3 = p.exclusions.includes("no") ? "Not met" :
    p.exclusions.every(x => x === "yes") && p.acquired !== "unknown" ? "Met" : "Pending";
  const status = !c1 || c2 === "Not met" || c3 === "Not met" ? "not-met"
    : c2 === "Pending" || c3 === "Pending" ? "pending" : "met";
  return {historical,c1,a,c,featureTotal,c2,c3,status};
}

function syncForm() {
  const score = beighton().length;
  const cutoff = Number(value("cutoff"));
  byId("live-score").textContent = score + "/9";
  byId("pediatric").hidden = cutoff !== 6;
  byId("acquired").required = cutoff !== 6;
  if ((cutoff === 4 || cutoff === 5) && score === cutoff - 1) byId("history").open = true;
}

function reset() {
  report = null;
  byId("results").hidden = true;
  byId("empty").hidden = false;
  byId("copy-status").textContent = "";
  for (const id of Object.keys(buttons)) byId(id).disabled = true;
}

function buildReport() {
  const cutoff = Number(value("cutoff"));
  const exam = beighton();
  if (cutoff === 6) return {
    status:"pending", title:"Use the pediatric hypermobility framework",
    explanation:"Beighton score " + exam.length + "/9. Reassess for hEDS after biological maturity.",
    criteria:[], details:[["Beighton manoeuvres present",exam]], source:data.pediatric
  };
  const history = selected("h",data.hist);
  const systemic = selected("a",data.systemic);
  const signs = [["thumb-sign","thumb"],["wrist-sign","wrist"]].filter(([id])=>checked(id)).map(([,label])=>label);
  if (signs.length) systemic.push("Arachnodactyly · bilateral " + signs.join(" and ") + " sign" + (signs.length > 1 ? "s, counted once" : ""));
  const complications = selected("c",data.complications);
  const acquired = value("acquired");
  const exclusions = data.exclusions.map((_,i)=>value("e"+i));
  const family = checked("b");
  const e = evaluate({cutoff,beighton:exam.length,history:history.length,systemic:systemic.length,
    family,complications:complications.length,acquired,exclusions});
  const note = acquired === "yes" ? "Feature C excluded because of acquired connective tissue disease."
    : acquired === "unknown" ? "Acquired connective tissue disease status is unknown. Feature C cannot yet be counted." : "";
  return {
    status:e.status,
    title:{met:"Meets the 2017 hEDS criteria","not-met":"2017 hEDS criteria not met",pending:"Assessment incomplete"}[e.status],
    explanation:note || (e.status === "met" ? "All three criteria are met." : "All three criteria must be met for hEDS."),
    criteria:[
      ["1 · Generalized joint hypermobility",(e.c1 ? "Met" : "Not met") + " · " + exam.length + "/9, cutoff " + cutoff + (e.historical ? " · supported by " + history.length + "/5 history items" : "")],
      ["2 · Features A, B and C",e.c2 + " · " + e.featureTotal + "/3 features qualify (2 required)"],
      ["3 · Exclusions",e.c3 + " · " + exclusions.filter(x=>x==="yes").length + "/3 confirmed"]
    ],
    details:[
      ["Criterion 1 · Beighton and history",[...(exam.length ? exam : ["No Beighton findings selected"]),"Positive history items: "+history.length+"/5",...history]],
      ["Feature A · " + systemic.length + "/12 (" + (e.a ? "met" : "5 required") + ")",systemic],
      ["Feature B · " + (family ? "Met" : "Not met"),family ? [data.family] : []],
      ["Feature C · " + (e.c ? "Met" : "Not counted"),[...complications,...(note ? [note] : [])]],
      ["Criterion 3 · Exclusions",data.exclusions.map((x,i)=>x+" · "+({yes:"Confirmed",no:"Not met","":"Not yet assessed"}[exclusions[i]]))]
    ],
    source:data.checklist
  };
}

function element(tag,text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function render() {
  report = buildReport();
  const box = byId("results");
  box.dataset.state = report.status;
  byId("outcome").textContent = report.title;
  byId("explanation").textContent = report.explanation;
  byId("summary").replaceChildren();
  for (const [name,result] of report.criteria) {
    const row = byId("summary").insertRow();
    row.insertCell().textContent = name;
    row.insertCell().textContent = result;
  }
  byId("result-table").hidden = !report.criteria.length;
  const dl = byId("detail-list");
  dl.replaceChildren();
  for (const [label,findings] of report.details) {
    const content = element("dd");
    if (findings.length) {
      const list = element("ul");
      list.append(...findings.map(x=>element("li",x)));
      content.append(list);
    } else content.textContent = "No findings selected.";
    dl.append(element("dt",label),content);
  }
  byId("empty").hidden = true;
  box.hidden = false;
  for (const id of Object.keys(buttons)) byId(id).disabled = false;
}

function copy(mode,button) {
  if (!report) return;
  const rows = [];
  const add = (text,size=11,bold=false,bullet=false,source="") =>
    rows.push({text,size,color:size===18 ? "#075e59" : "#16303a",after:bullet ? 2 : 5,bold,bullet,source});
  add(report.title,18,true);
  add(report.explanation);
  for (const [name,result] of report.criteria) add(name+" · "+result);
  if (mode !== "short") {
    add("Calculation details",13,true);
    for (const [label,findings] of report.details) {
      add(label,11,true);
      for (const finding of findings) add(finding,11,false,true);
    }
  }
  add("Diagnostic framework",10,false,false,report.source);
  if (mode === "word") {
    saveWordReport(rows,"heds-criteria-results.rtf");
    byId("copy-status").textContent = "Word file downloaded.";
    return;
  }
  const rich = element("div");
  for (const row of rows) {
    const line = element("p");
    line.style.margin = "0 0 "+row.after+"pt";
    const span = element(row.bold ? "strong" : "span",(row.bullet ? "• " : "")+row.text);
    span.style.cssText = "font-family:Calibri,Arial,sans-serif;font-size:"+row.size+"pt;color:"+row.color;
    line.append(span);
    if (row.source) {
      const link = element("a","see source");
      link.href = row.source;
      link.style.fontSize = "8pt";
      line.append(" ",link);
    }
    rich.append(line);
  }
  const plain = rows.map(row=>(row.bullet ? "• " : "")+row.text+(row.source ? " · "+row.source : "")).join("\r\n");
  let copied = false;
  function handle(event) {
    if (!event.clipboardData) return;
    event.clipboardData.setData("text/plain",plain);
    if (mode !== "text") event.clipboardData.setData("text/html",rich.outerHTML);
    event.preventDefault();
    copied = true;
  }
  document.addEventListener("copy",handle);
  try { document.execCommand("copy"); }
  catch { /* The browser can block clipboard access. */ }
  finally { document.removeEventListener("copy",handle); }
  byId("copy-status").textContent = copied ? "Copied." : "Clipboard access was blocked.";
  clearTimeout(highlight);
  for (const id of Object.keys(buttons)) byId(id).classList.remove("copied");
  if (copied) {
    button.classList.add("copied");
    highlight = setTimeout(()=>button.classList.remove("copied"),1200);
  }
}

form.addEventListener("change",()=>{
  syncForm();
  if (report && form.checkValidity()) render();
  else if (report) reset();
});
form.addEventListener("submit",event=>{event.preventDefault();render();});
form.addEventListener("reset",()=>{
  reset();
  queueMicrotask(syncForm);
});
for (const [id,mode] of Object.entries(buttons)) {
  const button = byId(id);
  button.addEventListener("click",()=>copy(mode,button));
}
