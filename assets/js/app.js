/* ======= Global State ======= */
let people=[], ratings=[], competencies=[], roles=[], details=[];
let radarChart;
let currentMode="dashboard";
let selectedCompetency=null;

/* ======= CSV Loader ======= */
function parseCSV(path, cb){
  Papa.parse(path,{download:true,header:true,skipEmptyLines:true,complete:(res)=>cb(res.data)});
}

function loadAllData(){
  parseCSV("data/people.csv", rows=>{
    people = rows.map(r=>({
      person_id: (r["person_id"]||"").trim(),
      name: (r["name"]||"").trim(),
      role: (r["role/job"]||"").trim(),
      score: parseInt(r["overall_score"]||"0",10)
    }));
    populateUserSelect();
  });

  parseCSV("data/ratings.csv", rows=>{
    ratings = rows.map(r=>({
      person_id: (r["person_id"]||"").trim(),
      competency: (r["competency"]||"").trim().toLowerCase(),
      rating: (r["rating"]||"").trim()
    }));
  });

  parseCSV("data/competencies.csv", rows=>{
    competencies = rows.map(r=>({
      competencyKey: (r["competency"]||"").trim().toLowerCase(),
      competency: (r["competency"]||"").trim(),  // display text
      level: (r["level"]||"").trim(),
      item_id: (r["item_id"]||"").trim(),
      item_text: (r["item_text"]||"").trim()
    }));
  });

  parseCSV("data/role_profiles.csv", rows=>{
    roles = rows.map(r=>({
      role: (r["role"]||"").trim(),
      competency: (r["competency"]||"").trim().toLowerCase(),
      expected: (r["expected"]||"").trim()
    }));
  });

  parseCSV("data/rating_details.csv", rows=>{
    details = rows.map(r=>({
      person_id: (r["person_id"]||"").trim(),
      competency: (r["competency"]||"").trim(),
      rating: (r["rating"]||"").trim(),
      detail: r["detail"] ? r["detail"].trim() : ""
    }));
  });
}

/* ======= Sidebar Active / Mode Switching ======= */
function setActive(navId){
  document.querySelectorAll(".sidebar a").forEach(a=>{
    if(!a.classList.contains("disabled")) a.classList.remove("active");
  });
  if(navId!=="navDashboard") document.getElementById(navId).classList.add("active");
  if(navId==="navAll"||navId==="navSingle"){document.getElementById("navDashboard").classList.add("active");}
  clearDetailPanel(true);
}

/* ======= Detail Panel Fade Helpers ======= */
function fadeOutIn(callback){
  const panel=document.getElementById("detailContent");
  panel.classList.remove("show");
  setTimeout(()=>{ callback(); panel.classList.add("show"); }, 250);
}

function clearDetailPanel(soft=false){
  fadeOutIn(()=>{
    document.getElementById("profileName").innerText= soft ? "" : "Welcome";
    document.getElementById("profileRole").innerText="";
    document.getElementById("ratingsTable").innerHTML="";
    document.getElementById("radarChart").style.display="none";
    document.getElementById("radarLabel").style.display="none";
    if(radarChart) radarChart.destroy();
  });
}

/* ======= UI Builders ======= */
function populateUserSelect(){
  const select=document.getElementById("userSelect");
  select.innerHTML="";
  people.forEach((p)=>{ select.innerHTML+=`<option value="${p.person_id}">${p.name} – ${p.role}</option>`; });
}

/* ======= Navigation Handlers ======= */
document.getElementById("navAll").onclick=()=>{ setActive("navAll"); renderAllUsers(); };
document.getElementById("navSingle").onclick=()=>{ setActive("navSingle"); renderSelectUser(); };
document.getElementById("navCompetencies").onclick=()=>{ setActive("navCompetencies"); renderCompetencies(); };
document.getElementById("navRole").onclick=()=>{ setActive("navRole"); renderRole(); };
document.getElementById("navReports").onclick=()=>{ setActive("navReports"); renderReports(); };

/* ======= Upload Handlers (add here) ======= */
function handleCSVUpload(inputId, targetArray, mapper, postAction){
  document.getElementById(inputId).addEventListener("change", function(evt){
    const file = evt.target.files[0];
    if(file){
      Papa.parse(file, {
        header:true,
        skipEmptyLines:true,
        complete: function(res){
          window[targetArray] = res.data.map(mapper);
          if(postAction) postAction();
          alert("✅ " + inputId.replace("upload","") + " data updated from uploaded file.");
        }
      });
    }
  });
}
// ===== Toggle Upload Visibility =====
document.getElementById("toggleUpload").addEventListener("change", function(){
  const box = document.getElementById("uploadBox");
  if(this.checked){
    box.style.display = "block";
  } else {
    box.style.display = "none";
  }
});

// People
handleCSVUpload("uploadPeople","people", r=>({
  person_id:(r["person_id"]||"").trim(),
  name:(r["name"]||"").trim(),
  role:(r["role/job"]||"").trim(),
  score:parseInt(r["overall_score"]||"0",10)
}), populateUserSelect);

// Ratings
handleCSVUpload("uploadRatings","ratings", r=>({
  person_id:(r["person_id"]||"").trim(),
  competency:(r["competency"]||"").trim().toLowerCase(),
  rating:(r["rating"]||"").trim()
}));

// Competencies
handleCSVUpload("uploadCompetencies","competencies", r=>({
  competencyKey:(r["competency"]||"").trim().toLowerCase(),
  competency:(r["competency"]||"").trim(),
  level:(r["level"]||"").trim(),
  item_id:(r["item_id"]||"").trim(),
  item_text:(r["item_text"]||"").trim()
}));

// Roles
handleCSVUpload("uploadRoles","roles", r=>({
  role:(r["role"]||"").trim(),
  competency:(r["competency"]||"").trim().toLowerCase(),
  expected:(r["expected"]||"").trim()
}));

// Rating Details
handleCSVUpload("uploadDetails","details", r=>({
  person_id:(r["person_id"]||"").trim(),
  competency:(r["competency"]||"").trim(),
  rating:(r["rating"]||"").trim(),
  detail:r["detail"] ? r["detail"].trim() : ""
}));

/* ======= Views ======= */
function renderAllUsers(){
  currentMode="all";
  document.getElementById("mainTitle").innerText="All Users";
  document.getElementById("userSelectBox").style.display="none";
  const container=document.getElementById("cardsContainer");
  container.innerHTML="";

  people.forEach(p=>{
    container.innerHTML+=`
      <div class="user-card" onclick="showUserSummary('${p.person_id}')">
        <div class="user-name">${p.name}</div>
        <div class="user-role">${p.role}</div>
      </div>`;
  });

  if(people.length>0) showUserSummary(people[0].person_id);
}

function renderSelectUser(){
  currentMode="single";
  document.getElementById("mainTitle").innerText="Select User";
  document.getElementById("userSelectBox").style.display="block";
  const container=document.getElementById("cardsContainer");
  container.innerHTML="";

  if(people.length>0){
    document.getElementById("userSelect").value = people[0].person_id;
    renderSingleCard();
  }
}

function renderSingleCard(){
  const pid=document.getElementById("userSelect").value;
  const p=people.find(x=>x.person_id===pid);
  const container=document.getElementById("cardsContainer");
  container.innerHTML="";
  if(p){
    container.innerHTML=`
      <div class="user-card" onclick="showUserDetailsTable('${p.person_id}')">
        <div class="user-name">${p.name}</div>
        <div class="user-role">${p.role}</div>
      </div>`;
    showUserDetailsTable(p.person_id);
  }
}

function renderCompetencies(){
  currentMode="competencies";
  document.getElementById("mainTitle").innerText="Competencies";
  document.getElementById("userSelectBox").style.display="none";
  const container=document.getElementById("cardsContainer");

  const gradients = [
    "linear-gradient(135deg,#667eea,#764ba2)",
    "linear-gradient(135deg,#ff9966,#ff5e62)",
    "linear-gradient(135deg,#36d1dc,#5b86e5)",
    "linear-gradient(135deg,#f7971e,#ffd200)",
    "linear-gradient(135deg,#00b09b,#96c93d)",
    "linear-gradient(135deg,#ec77ab,#7873f5)"
  ];

  const uniqueComps=[...new Set(competencies.map(c=>c.competency))];
  let btnHtml="";
  uniqueComps.forEach((c,i)=>{
    let style=`background:${gradients[i % gradients.length]};`;
    btnHtml+=`<button class="competency-btn d-block w-100" style="${style}" onclick="selectCompetency('${c.replace(/'/g,"&#39;")}')"><i class="fas fa-bolt me-2"></i>${c}</button>`;
  });

  container.innerHTML = `
    <div id="compButtons">${btnHtml}</div>
    <div class="mt-3">
      <label class="form-label d-block">Select Level</label>
      <div id="levelButtons" class="btn-group d-flex" role="group" data-selected="Developing">
        <button type="button" class="btn level-btn level-developing active flex-fill" onclick="setLevel('Developing', this)">
          <i class="fas fa-seedling me-1"></i> Developing
        </button>
        <button type="button" class="btn level-btn level-capability flex-fill" onclick="setLevel('Capability', this)">
          <i class="fas fa-chart-line me-1"></i> Capability
        </button>
        <button type="button" class="btn level-btn level-strong flex-fill" onclick="setLevel('Strong', this)">
          <i class="fas fa-star me-1"></i> Strong
        </button>
      </div>
    </div>
  `;

  fadeOutIn(()=>{
    document.getElementById("profileName").innerText="Select a competency";
    document.getElementById("profileRole").innerText="";
    document.getElementById("ratingsTable").innerHTML="";
    document.getElementById("radarChart").style.display="none";
    document.getElementById("radarLabel").style.display="none";
    if(radarChart) radarChart.destroy();
  });
}

function renderRole(){
  currentMode="role";
  document.getElementById("mainTitle").innerText="Role Profiles";
  document.getElementById("userSelectBox").style.display="none";
  const container=document.getElementById("cardsContainer");

  const gradients = [
    "linear-gradient(135deg,#36d1dc,#5b86e5)",
    "linear-gradient(135deg,#ff9966,#ff5e62)",
    "linear-gradient(135deg,#00b09b,#96c93d)",
    "linear-gradient(135deg,#667eea,#764ba2)",
    "linear-gradient(135deg,#f7971e,#ffd200)"
  ];

  const uniqueRoles=[...new Set(roles.map(r=>r.role))];
  let btnHtml="";
  uniqueRoles.forEach((role,i)=>{
    let style=`background:${gradients[i % gradients.length]};`;
    btnHtml+=`
      <button class="competency-btn d-block w-100 mb-2" style="${style}"
        onclick="showRoleDetails('${role.replace(/'/g,"&#39;")}')">
        <i class="fas fa-user-tie me-2"></i>${role}
      </button>`;
  });

  container.innerHTML = `
    <div id="roleButtons">${btnHtml}</div>
    <div class="text-muted small mt-2">Click a role to view its competency expectations.</div>
  `;

  clearDetailPanel();
}

function renderReports(){
  currentMode="reports";
  document.getElementById("mainTitle").innerText="Reports";
  document.getElementById("userSelectBox").style.display="none";
  document.getElementById("cardsContainer").innerHTML = `
    <div class="table-wrap p-4 text-center">
      <i class="fas fa-chart-line fa-2x text-muted mb-2"></i>
      <div class="text-muted">Reports view coming soon.</div>
    </div>`;
  clearDetailPanel();
}

/* ======= Detail Views ======= */
function showUserSummary(pid){
  const person=people.find(p=>p.person_id===pid);
  const actualRatings=ratings.filter(r=>r.person_id===pid);
  const expectedRatings=roles.filter(r=>r.role===(person?person.role:""));

  const unionSet = new Set([
    ...actualRatings.map(r=>r.competency),
    ...expectedRatings.map(r=>r.competency)
  ]);
  const labelsLower = [...unionSet];

  fadeOutIn(()=>{
    document.getElementById("profileName").innerText=person?person.name:"User";
    document.getElementById("profileRole").innerText=person?person.role:"";

    let ratingsHtml = `<div class="table-wrap"><table class="table table-sm table-striped mb-0">
      <thead><tr><th>Competency</th><th>Actual</th><th>Expected</th></tr></thead><tbody>`;

    const mapping={"developing":1,"capability":2,"strong":3};
    const pretty=(s)=>s.split(" ").map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(" ");

    labelsLower.forEach(lc=>{
      const actual = (actualRatings.find(r=>r.competency===lc)||{}).rating || "None";
      const expected = (expectedRatings.find(r=>r.competency===lc)||{}).expected || "None";
      const compName = pretty(lc);
      ratingsHtml+=`
        <tr>
          <td>${compName}</td>
          <td><span class="badge ${badgeClass(actual)}">${actual}</span></td>
          <td><span class="badge ${badgeClass(expected)}">${expected}</span></td>
        </tr>`;
    });
    ratingsHtml+="</tbody></table></div>";
    document.getElementById("ratingsTable").innerHTML=ratingsHtml;

    document.getElementById("radarChart").style.display="block";
    document.getElementById("radarLabel").style.display="block";

    const actualVals=labelsLower.map(lc=>{
      const r=actualRatings.find(ar=>ar.competency===lc);
      const key=(r?r.rating:"").toLowerCase();
      return mapping[key]||0;
    });
    const expectedVals=labelsLower.map(lc=>{
      const e=expectedRatings.find(er=>er.competency===lc);
      const key=(e?e.expected:"").toLowerCase();
      return mapping[key]||0;
    });

    if(radarChart) radarChart.destroy();
    const ctx=document.getElementById("radarChart");
    radarChart=new Chart(ctx,{
      type:"radar",
      data:{
        labels: labelsLower.map(pretty),
        datasets:[
          {label:"Actual",data:actualVals,fill:true,backgroundColor:"rgba(102,126,234,0.2)",borderColor:"#667eea"},
          {label:"Expected",data:expectedVals,fill:true,backgroundColor:"rgba(244,67,54,0.2)",borderColor:"#f44336"}
        ]
      },
      options: {
  plugins: {
    legend: {
      display: true,
      labels: {
        font: {
          size: 14,
          weight: "bold"
        },
        color: "#333"
      }
    }
  },
  scales: {
    r: {
      suggestedMin: 0,
      suggestedMax: 3,
      ticks: {
        stepSize: 1,
        callback: (v) => ["","Dev","Cap","Strong"][v],
        font: {
          size: 16,
          weight: "bold"
        },
        color: (ctx) => {
          // 🔹 rotating colors for "Dev", "Cap", "Strong"
          const colors = {
            1: "#ff9800", // orange for Dev
            2: "#2196f3", // blue for Cap
            3: "#4caf50"  // green for Strong
          };
          return colors[ctx.tick.value] || "#555";
      }
      },
      pointLabels: {
        font: {
          size: 15,        /* bigger labels */
          weight: "bold"
        },
        color: (context) => {
          // Assign colors in rotation
          const colors = ["#e91e63","#3f51b5","#009688","#ff9800","#9c27b0","#4caf50","#2196f3"];
          return colors[context.index % colors.length];
        }
      },
      grid: {
        color: "rgba(0,0,0,0.1)"
      },
      angleLines: {
        color: "rgba(0,0,0,0.2)"
      }
    }
  }
}

    });
  });
}

function showUserDetailsTable(pid){
  const person=people.find(p=>p.person_id===pid);
  const userDetails = details.filter(d=>d.person_id===pid);

  fadeOutIn(()=>{
    document.getElementById("profileName").innerText=person ? person.name : "User";
    document.getElementById("profileRole").innerText=person ? person.role : "";

    if(userDetails.length){
      let html = `<div class="table-wrap"><table class="table table-sm table-hover mb-0">
        <thead><tr>
          <th>Competency</th>
          <th>Rating</th>
          <th>Comments</th>
        </tr></thead><tbody>`;

      userDetails.forEach(row=>{
        html += `<tr>
          <td>${row.competency}</td>
          <td><span class="badge ${badgeClass(row.rating)}">${row.rating}</span></td>
          <td>${row.detail || "<span class='text-muted'>—</span>"}</td>
        </tr>`;
      });

      html += `</tbody></table></div>`;
      document.getElementById("ratingsTable").innerHTML = html;
    } else {
      document.getElementById("ratingsTable").innerHTML = `<div class="text-muted">No details found for this user.</div>`;
    }

    document.getElementById("radarChart").style.display="none";
    document.getElementById("radarLabel").style.display="none";
    if(radarChart) radarChart.destroy();
  });
}

function showRoleDetails(roleName){
  const roleData = roles.filter(r=>r.role===roleName);

  fadeOutIn(()=>{
    document.getElementById("profileName").innerText="Role Profile";
    document.getElementById("profileRole").innerText=roleName;

    if(roleData.length){
      let html = `<div class="table-wrap"><table class="table table-sm table-hover mb-0">
        <thead><tr>
          <th>Competency</th>
          <th>Expected Level</th>
        </tr></thead><tbody>`;

      roleData.forEach(row=>{
        html += `<tr>
          <td>${row.competency.charAt(0).toUpperCase()+row.competency.slice(1)}</td>
          <td><span class="badge ${badgeClass(row.expected)}">${row.expected}</span></td>
        </tr>`;
      });

      html += `</tbody></table></div>`;
      document.getElementById("ratingsTable").innerHTML = html;
    } else {
      document.getElementById("ratingsTable").innerHTML = `<div class="text-muted">No competencies defined for this role.</div>`;
    }

    document.getElementById("radarChart").style.display="none";
    document.getElementById("radarLabel").style.display="none";
    if(radarChart) radarChart.destroy();
  });
}

/* ======= Competency detail ======= */
function selectCompetency(c){
  selectedCompetency=c.toLowerCase();
  refreshCompetencyDetail();
}

function refreshCompetencyDetail(){
  if(!selectedCompetency) return;
  const level=document.getElementById("levelButtons").getAttribute("data-selected") || "Developing";

  const items=competencies.filter(x=>x.competencyKey===selectedCompetency && x.level===level);

  fadeOutIn(()=>{
    const compDisplay = competencies.find(x=>x.competencyKey===selectedCompetency)?.competency || selectedCompetency;
    document.getElementById("profileName").innerText="Competency Detail";
    document.getElementById("profileRole").innerText=`${compDisplay} – ${level}`;

    if(items.length>0){
      let html = `<div class="table-wrap"><table class="table table-sm table-hover mb-0 competency-detail-table">
        <thead><tr>
          <th>#</th>
          <th>Item Description</th>
        </tr></thead><tbody>`;

      items.forEach((it, idx) => {
        html += `<tr>
          <td>${idx+1}</td>
          <td>${it.item_text}</td>
        </tr>`;
      });
      html += `</tbody></table></div>`;
      document.getElementById("ratingsTable").innerHTML=html;
    } else {
      document.getElementById("ratingsTable").innerHTML=`<p class="text-muted">No items found for this selection.</p>`;
    }

    document.getElementById("radarChart").style.display="none";
    document.getElementById("radarLabel").style.display="none";
    if(radarChart) radarChart.destroy();
  });
}

/* ======= Helpers ======= */
function setLevel(level, btn){
  document.querySelectorAll("#levelButtons .btn").forEach(b=>b.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById("levelButtons").setAttribute("data-selected", level);
  refreshCompetencyDetail();
}

function badgeClass(r){
  const val = String(r||"").toLowerCase();
  if(val==="strong") return "badge-strong";
  if(val==="capability") return "badge-capability";
  if(val==="developing") return "badge-developing";
  return "badge-none";
}

