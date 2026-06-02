
  const getHealthSuggestion = (phase, crampsLoggedToday = false) => {
    if (phase === "menstrual") return "🩸 Rest, iron-rich foods (leafy greens), and gentle walks support energy levels.";
    if (phase === "follicular") return "🌱 Energy often rises. Great time for moderate exercise.";
    if (phase === "ovulation") return "✨ High energy & fertility window. Practice safe intimacy if desired.";
    if (phase === "luteal") {
      if (crampsLoggedToday) return "🩹 Mild cramps are common. Heating pads and magnesium-rich foods may help.";
      return "🌙 Luteal phase: support mood with complex carbs, omega-3s, and quality sleep.";
    }
    return "🌸 Maintain balanced lifestyle; track what feels right.";
  };

  const STORAGE = { profile: "sally_wellness_pro_v2", gallery: "sally_gallery_v2", symptomLogs: "sally_symptoms_v2", crampsLogs: "sally_cramps_v2" };
  let currentCycleStart = new Date(), cycleLength = 28;
  // IMPORTANT: Set default local image path here
  const DEFAULT_LOCAL_IMAGE = "sally.jpeg";
  let profileData = { 
    fullName: "Sally", 
    bio: "", 
    partnerName: "Sylvester", 
    partnerAccess: false, 
    profilePicture: DEFAULT_LOCAL_IMAGE  // Use local image as default
  };
  let galleryImages = [], symptomEntries = {}, crampsEntries = {};

  function toYMD(d) { let dt = new Date(d); return dt.toISOString().split('T')[0]; }
  function fileToDataURL(f) { return new Promise(r => { const rd = new FileReader(); rd.onloadend = () => r(rd.result); rd.readAsDataURL(f); }); }

  function getCycleDayInfo(baseStart, targetDate, len) {
    const start = new Date(baseStart); start.setHours(0,0,0,0);
    const target = new Date(targetDate); target.setHours(0,0,0,0);
    let diff = Math.floor((target - start) / 86400000);
    if (diff < 0) diff = 0;
    return (diff % len) + 1;
  }
  function getPhaseName(day) { if (day<=5) return "menstrual"; if (day<=13) return "follicular"; if (day<=17) return "ovulation"; return "luteal"; }
  function getPhaseDisplay(p) { return p==="menstrual"?"🩸 Menstrual":p==="follicular"?"🌱 Follicular":p==="ovulation"?"✨ Ovulation":"🌙 Luteal"; }
  function isCrampsWindow(day) { return day >= 18 && day <= 23; }
  function computePredictions(start, len) { let s = new Date(start); let next = new Date(s); next.setDate(s.getDate() + len); let ovu = new Date(s); ovu.setDate(s.getDate() + 13); return { nextPeriod: next, ovulationDate: ovu }; }

  function generateMedicallySafeAlerts(start, len, today = new Date()) {
    let preds = computePredictions(start, len);
    let todayCycle = getCycleDayInfo(start, today, len);
    let alerts = [];
    let daysToPeriod = Math.ceil((preds.nextPeriod - today) / 86400000);
    if (daysToPeriod >=0 && daysToPeriod <= 3) alerts.push({type:"period", msg:`📆 Period may begin in ${daysToPeriod} days. Rest & prepare.`});
    let ovulDiff = Math.ceil((preds.ovulationDate - today) / 86400000);
    if (ovulDiff >=0 && ovulDiff <= 2) alerts.push({type:"fertility", msg:`✨ Fertile window approaching. This is an estimate.`});
    if (isCrampsWindow(todayCycle)) alerts.push({type:"cramps", msg:`⚠️ Cramps may occur (days 18–23). Heat therapy, hydration can help.`, crampsSpecial: true});
    if (alerts.length===0) alerts.push({type:"info", msg:"✅ Cycle tracking shows typical patterns. Keep up with self-care."});
    return alerts;
  }

  let currentDisplayMonth = new Date();
  function renderAll() {
    let start = currentCycleStart, len = cycleLength;
    let year = currentDisplayMonth.getFullYear(), month = currentDisplayMonth.getMonth();
    let firstDay = new Date(year, month, 1);
    let daysInMonth = new Date(year, month+1, 0).getDate();
    let startWeekday = firstDay.getDay();
    let html = "";
    for(let i=0; i<startWeekday; i++) html += `<div></div>`;
    for(let d=1; d<=daysInMonth; d++) {
      let dateObj = new Date(year, month, d);
      let cycleDay = getCycleDayInfo(start, dateObj, len);
      let phase = getPhaseName(cycleDay);
      let phaseClass = phase==="menstrual"?"phase-menstrual":phase==="follicular"?"phase-follicular":phase==="ovulation"?"phase-ovulation":"phase-luteal";
      let crampsClass = isCrampsWindow(cycleDay) ? "cramps-alert-day" : "";
      let ymd = toYMD(dateObj);
      let moodIcon = symptomEntries[ymd]?.mood ? symptomEntries[ymd].mood.charAt(0) : "📝";
      let crampsIcon = crampsEntries[ymd] ? " 🤍" : "";
      html += `<div class="day-cell ${phaseClass} ${crampsClass}" data-date="${ymd}"><strong>${d}</strong><br><small>${getPhaseDisplay(phase).slice(0,2)}</small><br>${moodIcon}${crampsIcon}</div>`;
    }
    document.getElementById("calendarView").innerHTML = html;
    document.querySelectorAll(".day-cell").forEach(cell => {
      cell.addEventListener("click", () => {
        let date = cell.dataset.date;
        document.getElementById("selectedDayInfo").innerHTML = `📅 ${date}`;
        window.selectedLogDate = date;
        if(symptomEntries[date]) { document.getElementById("symptomInput").value = symptomEntries[date].symptom || ""; document.getElementById("moodSelect").value = symptomEntries[date].mood || "😊 Happy"; }
        else { document.getElementById("symptomInput").value = ""; document.getElementById("moodSelect").value = "😊 Happy"; }
        if(crampsEntries[date]) document.getElementById("crampsIntensitySelect").value = crampsEntries[date].intensity || "none";
        else document.getElementById("crampsIntensitySelect").value = "none";
      });
    });
    let todayCycleVal = getCycleDayInfo(start, new Date(), len);
    let todayPhase = getPhaseName(todayCycleVal);
    document.getElementById("todayPhaseBadge").innerHTML = getPhaseDisplay(todayPhase);
    let crampsActive = isCrampsWindow(todayCycleVal);
    document.getElementById("crampsAlertBadge").style.display = crampsActive ? "inline-flex" : "none";
    if(crampsActive) document.getElementById("crampsAlertBadge").innerHTML = `<i class="fas fa-exclamation-triangle"></i> Cramps window (Day ${todayCycleVal})`;
    
    let preds = computePredictions(start, len);
    document.getElementById("nextPeriodPrediction").innerHTML = preds.nextPeriod.toDateString();
    document.getElementById("ovulationPrediction").innerHTML = preds.ovulationDate.toDateString();
    let alertsArr = generateMedicallySafeAlerts(start, len, new Date());
    document.getElementById("alertsContainer").innerHTML = alertsArr.map(a => `<div class="alert-card ${a.crampsSpecial ? 'cramps-special-alert' : ''}"><i class="fas ${a.type==='cramps'?'fa-heartbeat':'fa-info-circle'}"></i> ${a.msg}</div>`).join("");
    
    let upcomingDays = [];
    for(let i=18; i<=23; i++) { let d = new Date(start); d.setDate(start.getDate() + (i-1)); upcomingDays.push(`day ${i} (${d.toDateString()})`); }
    document.getElementById("crampsCurrentWindowInfo").innerHTML = `📆 Upcoming cramps days: ${upcomingDays.join(', ')}.`;
    
    let crampsCount = Object.keys(crampsEntries).filter(ymd => { let d = new Date(ymd); let cyc = getCycleDayInfo(currentCycleStart, d, cycleLength); return cyc>=18 && cyc<=23; }).length;
    document.getElementById("crampsStats").innerHTML = `${crampsCount} day(s) logged`;
    
    let recentCramp = crampsActive || Object.keys(crampsEntries).some(k => { let diff = (new Date() - new Date(k)) / 86400000; return diff <= 2 && diff >=0; });
    let healthMsg = getHealthSuggestion(todayPhase, recentCramp);
    document.getElementById("healthySuggestionBox").innerHTML = `<i class="fas fa-apple-alt"></i> <strong>Wellness suggestion:</strong> ${healthMsg}`;
    
    let tbl = "<table><thead><tr><th>Day</th><th>Phase</th><th>Guidance</th></tr></thead><tbody>";
    for(let i=1;i<=28;i++) {
      let ph = getPhaseName(i);
      let guidance = (i>=18 && i<=23) ? "Cramps possible; rest" : (i<=5 ? "Rest, iron-rich" : "Balanced activity");
      tbl += `<tr><td>${i}</td><td>${getPhaseDisplay(ph)}</td><td>${guidance}</td></tr>`;
    }
    tbl += "</tbody></table>";
    document.getElementById("phaseTableView").innerHTML = tbl;
    renderMoodChart();
  }

  let moodChart;
  function renderMoodChart() {
    const moodVal = {"😊 Happy":5,"😌 Calm":4,"😢 Sad":2,"😤 Irritable":1,"😴 Tired":3};
    let last7 = [];
    for(let i=6;i>=0;i--) { let d = new Date(); d.setDate(d.getDate()-i); let ymd = toYMD(d); if(symptomEntries[ymd]?.mood) last7.push(moodVal[symptomEntries[ymd].mood] || 3); else last7.push(null); }
    let ctx = document.getElementById('moodChart').getContext('2d');
    if(moodChart) moodChart.destroy();
    moodChart = new Chart(ctx, { type: 'line', data: { labels: ['-6','-5','-4','-3','-2','-1','Today'], datasets: [{ label: 'Well-being (1-5)', data: last7, borderColor: '#e9a6c2', tension: 0.2, fill: false }] }, options: { responsive: true, maintainAspectRatio: true } });
  }

  function renderGallery() {
    let cont = document.getElementById("galleryContainer");
    if(!galleryImages.length) { cont.innerHTML = `<div style="grid-column:1/-1; text-align:center;">🌸 Add wellness images</div>`; return; }
    cont.innerHTML = galleryImages.map((url, idx) => `<div style="position:relative;"><img src="${url}" class="gallery-img" onclick="previewImage('${url}')"><i class="fas fa-trash-alt" style="position:absolute; top:4px; right:4px; background:rgba(0,0,0,0.5); border-radius:50%; padding:4px; color:white; font-size:10px; cursor:pointer;" onclick="removeGalleryImage(${idx})"></i></div>`).join("");
  }
  window.removeGalleryImage = (idx) => { galleryImages.splice(idx,1); persistAll(); renderGallery(); };
  window.previewImage = (url) => { let modal = document.createElement('div'); modal.className = 'modal'; modal.innerHTML = `<div class="modal-content"><img src="${url}" style="max-width:100%; border-radius:1rem;"><br><button class="btn-outline mt-2" onclick="this.closest('.modal').remove()">Close</button></div>`; document.body.appendChild(modal); modal.onclick = (e) => { if(e.target === modal) modal.remove(); }; };

  async function addImageFromFile(file) { if(!file.type.startsWith('image/')) return; galleryImages.push(await fileToDataURL(file)); persistAll(); renderGallery(); }
  
  async function handleProfileUpload(file) { 
    if(file && file.type.startsWith('image/')) { 
      profileData.profilePicture = await fileToDataURL(file); 
      document.getElementById("profileImg").src = profileData.profilePicture; 
      persistAll(); 
    } 
  }
  
  function resetToLocalImage() {
    profileData.profilePicture = DEFAULT_LOCAL_IMAGE;
    document.getElementById("profileImg").src = DEFAULT_LOCAL_IMAGE;
    persistAll();
    alert("✅ Reset to local image: " + DEFAULT_LOCAL_IMAGE);
  }
  
  function persistAll() {
    localStorage.setItem("sally_last_period", toYMD(currentCycleStart));
    localStorage.setItem("sally_cycle_len", cycleLength);
    localStorage.setItem(STORAGE.profile, JSON.stringify(profileData));
    localStorage.setItem(STORAGE.gallery, JSON.stringify(galleryImages));
    localStorage.setItem(STORAGE.symptomLogs, JSON.stringify(symptomEntries));
    localStorage.setItem(STORAGE.crampsLogs, JSON.stringify(crampsEntries));
  }
  
  function loadAllData() {
    let p = localStorage.getItem(STORAGE.profile); 
    if(p) {
      let savedData = JSON.parse(p);
      profileData = {...profileData, ...savedData};
    }
    document.getElementById("fullNameInput").value = profileData.fullName;
    document.getElementById("bioText").value = profileData.bio;
    document.getElementById("partnerName").value = profileData.partnerName;
    document.getElementById("partnerAccessToggle").checked = profileData.partnerAccess;
    
    // Set profile image - use saved or default local
    const imgElement = document.getElementById("profileImg");
    if(profileData.profilePicture && profileData.profilePicture !== "") {
      imgElement.src = profileData.profilePicture;
    } else {
      imgElement.src = DEFAULT_LOCAL_IMAGE;
    }
    
    galleryImages = JSON.parse(localStorage.getItem(STORAGE.gallery) || "[]");
    symptomEntries = JSON.parse(localStorage.getItem(STORAGE.symptomLogs) || "{}");
    crampsEntries = JSON.parse(localStorage.getItem(STORAGE.crampsLogs) || "{}");
    let lastP = localStorage.getItem("sally_last_period");
    if(lastP) currentCycleStart = new Date(lastP);
    let lenStored = localStorage.getItem("sally_cycle_len");
    if(lenStored) cycleLength = parseInt(lenStored);
    document.getElementById("cycleLengthInput").value = cycleLength;
    if(currentCycleStart && !isNaN(currentCycleStart)) document.getElementById("lastPeriodDate").value = toYMD(currentCycleStart);
    else { currentCycleStart = new Date(); currentCycleStart.setDate(1); document.getElementById("lastPeriodDate").value = toYMD(currentCycleStart); }
    renderGallery(); renderAll();
  }
  
  function saveProfile() {
    profileData.fullName = document.getElementById("fullNameInput").value;
    profileData.bio = document.getElementById("bioText").value;
    profileData.partnerName = document.getElementById("partnerName").value;
    profileData.partnerAccess = document.getElementById("partnerAccessToggle").checked;
    let newLen = parseInt(document.getElementById("cycleLengthInput").value);
    if(!isNaN(newLen) && newLen>=21) cycleLength = newLen;
    let newPeriod = document.getElementById("lastPeriodDate").value;
    if(newPeriod) currentCycleStart = new Date(newPeriod);
    persistAll(); renderAll();
    alert("✅ Profile saved.");
  }
  
  function resetCycle() { if(confirm("Reset cycle to today as Day 1?")) { currentCycleStart = new Date(); currentCycleStart.setHours(0,0,0,0); document.getElementById("lastPeriodDate").value = toYMD(currentCycleStart); persistAll(); renderAll(); } }
  function logSymptom() { if(!window.selectedLogDate) { alert("Select a day first"); return; } symptomEntries[window.selectedLogDate] = { symptom: document.getElementById("symptomInput").value, mood: document.getElementById("moodSelect").value }; persistAll(); renderAll(); alert("Logged."); }
  function logCramps() { let today = toYMD(new Date()); let intensity = document.getElementById("crampsIntensitySelect").value; crampsEntries[today] = { intensity, recorded: new Date().toISOString() }; persistAll(); renderAll(); alert(`Cramps logged: ${intensity}.`); }
  function generateShareLink() { let url = new URL(window.location.href); url.searchParams.set("view", "shared"); navigator.clipboard.writeText(url.toString()); alert("Read-only share link copied."); }
  function checkSharedMode() { if(new URLSearchParams(window.location.search).get("view") === "shared") { document.getElementById("roleBadge").innerHTML = "👁️ Viewer"; document.querySelectorAll("button, input, textarea, select").forEach(el => el.disabled = true); document.getElementById("shareBtn").style.display = "none"; document.getElementById("exportShareLinkBtn").style.display = "none"; } }
  function initNav() { let nav = document.getElementById("calendarNav"); nav.innerHTML = `<button id="prevMonthBtn" class="btn-outline btn-sm"><i class="fas fa-chevron-left"></i> Prev</button><span>${currentDisplayMonth.toLocaleString('default', { month:'short', year:'numeric' })}</span><button id="nextMonthBtn" class="btn-outline btn-sm">Next <i class="fas fa-chevron-right"></i></button>`; document.getElementById("prevMonthBtn").onclick = () => { currentDisplayMonth.setMonth(currentDisplayMonth.getMonth()-1); renderAll(); initNav(); }; document.getElementById("nextMonthBtn").onclick = () => { currentDisplayMonth.setMonth(currentDisplayMonth.getMonth()+1); renderAll(); initNav(); }; }
  
  window.onload = () => { 
    loadAllData(); 
    initNav(); 
    document.getElementById("saveProfileBtn").onclick = saveProfile; 
    document.getElementById("resetCycleBtn").onclick = resetCycle; 
    document.getElementById("logSymptomBtn").onclick = logSymptom; 
    document.getElementById("logCrampsBtn").onclick = logCramps; 
    document.getElementById("exportShareLinkBtn").onclick = generateShareLink; 
    document.getElementById("shareBtn").onclick = generateShareLink;
    document.getElementById("resetToLocalBtn").onclick = resetToLocalImage;
    document.getElementById("addGalleryUrlBtn").onclick = () => { let u = prompt("Image URL:"); if(u) { galleryImages.push(u); persistAll(); renderGallery(); } }; 
    document.getElementById("galleryFileInput").onchange = (e) => Array.from(e.target.files).forEach(f => addImageFromFile(f)); 
    document.getElementById("profileUploadInput").onchange = (e) => { if(e.target.files[0]) handleProfileUpload(e.target.files[0]); }; 
    checkSharedMode(); 
  };
