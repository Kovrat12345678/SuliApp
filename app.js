// ============================================================
//  SuliApp – Iskolai Tervező  (app.js)
// ============================================================

(() => {
"use strict";

// ---- Tantárgy lista & színek ----
const SUBJECTS = [
    { id:"matek",    name:"Matematika",   css:"subj-math" },
    { id:"magyar",   name:"Irodalom/Nyelvtan", css:"subj-hungarian" },
    { id:"tortenelem",name:"Történelem",  css:"subj-history" },
    { id:"angol",    name:"Angol",        css:"subj-english" },
    { id:"nemet",    name:"Német",        css:"subj-english" },
    { id:"fizika",   name:"Fizika",       css:"subj-physics" },
    { id:"kemia",    name:"Kémia",        css:"subj-chem" },
    { id:"bio",      name:"Biológia",     css:"subj-bio" },
    { id:"foldrajz", name:"Földrajz",     css:"subj-geo" },
    { id:"info",     name:"Informatika",  css:"subj-it" },
    { id:"rajz",     name:"Rajz",         css:"subj-art" },
    { id:"zene",     name:"Ének-zene",    css:"subj-music" },
    { id:"tesi",     name:"Testnevelés",  css:"subj-pe" },
    { id:"drama",    name:"Dráma",        css:"subj-art" },
    { id:"tanc",     name:"Tánc",         css:"subj-pink" },
    { id:"biblia",   name:"Biblia",       css:"subj-orange" },
    { id:"kompetencia", name:"Kompetencia", css:"subj-default" },
    { id:"osztfon",  name:"Osztályfőnöki",css:"subj-default" },
    { id:"egyeb",    name:"Egyéb",        css:"subj-default" },
];

const DAYS = ["Hétfő","Kedd","Szerda","Csütörtök","Péntek"];

// ---- Adatok betöltése / mentése ----
function load(key, def) {
    try { return JSON.parse(localStorage.getItem("suli_"+key)) || def; }
    catch { return def; }
}
function save(key, val) { localStorage.setItem("suli_"+key, JSON.stringify(val)); }

// Adatmodellek
// Adatmodellek
const defaultOrarend = [
    [ // Hétfő
        { subject: "bio", room: "", teacher: "" },
        { subject: "zene", room: "", teacher: "" },
        { subject: "drama", room: "", teacher: "" },
        { subject: "tortenelem", room: "", teacher: "" },
        { subject: "matek", room: "", teacher: "" },
        { subject: "angol", room: "", teacher: "" },
        { subject: "tesi", room: "", teacher: "" }
    ],
    [ // Kedd
        { subject: "osztfon", room: "", teacher: "" },
        { subject: "foldrajz", room: "", teacher: "" },
        { subject: "angol", room: "", teacher: "" },
        { subject: "matek", room: "", teacher: "" },
        { subject: "magyar", room: "", teacher: "" },
        { subject: "tesi", room: "", teacher: "" }
    ],
    [ // Szerda
        { subject: "zene", room: "", teacher: "" },
        { subject: "foldrajz", room: "", teacher: "" },
        { subject: "matek", room: "", teacher: "" },
        { subject: "magyar", room: "", teacher: "" },
        { subject: "tanc", room: "", teacher: "" },
        { subject: "tanc", room: "", teacher: "" },
        { subject: "tesi", room: "", teacher: "" }
    ],
    [ // Csütörtök
        { subject: "magyar", room: "", teacher: "" },
        { subject: "fizika", room: "", teacher: "" },
        { subject: "angol", room: "", teacher: "" },
        { subject: "tortenelem", room: "", teacher: "" },
        { subject: "kemia", room: "", teacher: "" },
        { subject: "rajz", room: "", teacher: "" }
    ],
    [ // Péntek
        { subject: "tortenelem", room: "", teacher: "" },
        { subject: "matek", room: "", teacher: "" },
        { subject: "zene", room: "", teacher: "" },
        { subject: "biblia", room: "", teacher: "" },
        { subject: "info", room: "", teacher: "" },
        { subject: "kemia", room: "", teacher: "" },
        { subject: "kompetencia", room: "", teacher: "" }
    ]
];

let orarend   = load("orarend", defaultOrarend);
let dolgozatok = load("dolgozatok", []);
let hazik      = load("hazi", []);
let jegyek     = load("jegyek", []);

// ---- Állapot ----
let currentDay = new Date().getDay(); // 0=V, 1=H ... 6=Sz
currentDay = (currentDay >= 1 && currentDay <= 5) ? currentDay - 1 : 0;
let currentTab = "orarend";
let currentFilter = "all";
let editingId = null;

// ---- DOM elemek ----
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

const overlay   = $("#modal-overlay");
const modal     = $("#modal");
const modalTitle = $("#modal-title");
const modalBody  = $("#modal-body");
const modalSave  = $("#modal-save");
const modalDel   = $("#modal-delete");
const modalClose = $("#modal-close");

// ---- Dátum & Visszaszámláló ----
function updateHeader() {
    const now = new Date();
    const opts = { year:'numeric', month:'long', day:'numeric', weekday:'long' };
    $("#header-date").textContent = now.toLocaleDateString('hu-HU', opts);

    // Visszaszámláló június 19-ig
    const graduationDate = new Date(now.getFullYear(), 5, 19); // Június = 5. index
    if (now > graduationDate && now.getMonth() > 5) {
        graduationDate.setFullYear(now.getFullYear() + 1);
    }
    const diff = graduationDate - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    
    const countEl = $("#countdown-days");
    if (days > 0) {
        countEl.textContent = days;
    } else if (days === 0) {
        countEl.textContent = "MA!";
        $("#countdown-container small").textContent = "Ballagás!";
    } else {
        countEl.textContent = "VÉGE";
        $("#countdown-container small").textContent = "Jó nyarat!";
    }
}
updateHeader();
setInterval(updateHeader, 60000); // Percenként frissít

// ---- Navigáció ----
$$(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        $$(".nav-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentTab = btn.dataset.tab;
        $$(".tab-content").forEach(t => t.classList.remove("active"));
        $(`#tab-${currentTab}`).classList.add("active");
        render();
    });
});

// ---- Nap választó ----
$$(".day-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        $$(".day-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentDay = parseInt(btn.dataset.day);
        renderOrarend();
    });
});
// Mai nap jelölés
const todayIdx = new Date().getDay();
if (todayIdx >= 1 && todayIdx <= 5) {
    const tBtn = $(`.day-btn[data-day="${todayIdx-1}"]`);
    if (tBtn) tBtn.classList.add("today");
}
// Aktív nap beállítás
$$(".day-btn").forEach(b => b.classList.remove("active"));
$(`.day-btn[data-day="${currentDay}"]`).classList.add("active");

// ---- Szűrő gombok (dolgozat + házi) ----
$$(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const bar = btn.parentElement;
        bar.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.dataset.filter;
        render();
    });
});

// ---- Subject helper ----
function getSubject(id) { return SUBJECTS.find(s => s.id === id) || SUBJECTS[SUBJECTS.length-1]; }
function subjectOptions(selected) {
    return SUBJECTS.map(s => `<option value="${s.id}" ${s.id===selected?'selected':''}>${s.name}</option>`).join('');
}

// =============== RENDER FUNCTIONS ===============

function render() {
    if (currentTab === "orarend") renderOrarend();
    else if (currentTab === "dolgozatok") renderDolgozatok();
    else if (currentTab === "hazi") renderHazi();
    else if (currentTab === "jegyek") renderJegyek();
}

// ---- Órarend ----
function renderOrarend() {
    const list = $("#orarend-list");
    const lessons = orarend[currentDay] || [];
    if (!lessons.length) {
        list.innerHTML = `<div class="empty-state"><div class="empty-icon">📅</div><p>Nincs még óra felvéve ${DAYS[currentDay].toLowerCase()}re.<br>Nyomd meg a + gombot!</p></div>`;
        return;
    }
    list.innerHTML = lessons.map((l, i) => {
        const s = getSubject(l.subject);
        return `<div class="lesson-card" data-idx="${i}" style="animation-delay:${i*0.06}s">
            <div class="ora-num ${s.css}">${i+1}.</div>
            <div class="ora-info">
                <div class="ora-name">${s.name}</div>
                <div class="ora-detail">${l.room ? '📍 '+l.room : ''}${l.teacher ? ' · 👤 '+l.teacher : ''}</div>
            </div>
            <div class="ora-time">${l.startTime||''}<br>${l.endTime||''}</div>
        </div>`;
    }).join('');
    list.querySelectorAll(".lesson-card").forEach(c => {
        c.addEventListener("click", () => openOraModal(parseInt(c.dataset.idx)));
    });
}

// ---- Dolgozatok ----
function renderDolgozatok() {
    const list = $("#dolgozat-list");
    let items = [...dolgozatok];
    const now = new Date(); now.setHours(0,0,0,0);
    
    if (currentFilter === "upcoming") items = items.filter(d => new Date(d.date) >= now);
    else if (currentFilter === "past") items = items.filter(d => new Date(d.date) < now);
    
    items.sort((a,b) => new Date(a.date) - new Date(b.date));
    
    if (!items.length) {
        list.innerHTML = `<div class="empty-state"><div class="empty-icon">📝</div><p>Nincs dolgozat${currentFilter==='upcoming'?' a jövőben':currentFilter==='past'?' a múltban':''}.<br>Nyomd meg a + gombot!</p></div>`;
        return;
    }
    list.innerHTML = items.map((d, i) => {
        const s = getSubject(d.subject);
        const dDate = new Date(d.date);
        const diff = Math.ceil((dDate - now) / 86400000);
        let badge = '', priority = 'low';
        if (diff < 0) { badge = '<span class="item-badge badge-past">Megírt</span>'; }
        else if (diff === 0) { badge = '<span class="item-badge badge-today">Ma!</span>'; priority = 'high'; }
        else if (diff <= 3) { badge = `<span class="item-badge badge-upcoming">${diff} nap</span>`; priority = 'high'; }
        else if (diff <= 7) { badge = `<span class="item-badge badge-upcoming">${diff} nap</span>`; priority = 'medium'; }
        else { badge = `<span class="item-badge badge-upcoming">${diff} nap</span>`; }
        
        return `<div class="item-card priority-${priority}" data-id="${d.id}" style="animation-delay:${i*0.06}s">
            <div class="item-top">
                <span class="item-subject">${s.name}</span>
                <span class="item-date">${formatDate(d.date)}</span>
            </div>
            <div class="item-title">${escHtml(d.title)}</div>
            ${d.desc ? `<div class="item-desc">${escHtml(d.desc)}</div>` : ''}
            ${badge}
        </div>`;
    }).join('');
    list.querySelectorAll(".item-card").forEach(c => {
        c.addEventListener("click", () => openDolgozatModal(c.dataset.id));
    });
}

// ---- Házi ----
function renderHazi() {
    const list = $("#hazi-list");
    let items = [...hazik];
    
    if (currentFilter === "todo") items = items.filter(h => !h.done);
    else if (currentFilter === "done") items = items.filter(h => h.done);
    
    items.sort((a,b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return new Date(a.deadline) - new Date(b.deadline);
    });
    
    if (!items.length) {
        list.innerHTML = `<div class="empty-state"><div class="empty-icon">✏️</div><p>Nincs házi feladat.<br>Nyomd meg a + gombot!</p></div>`;
        return;
    }
    list.innerHTML = items.map((h, i) => {
        const s = getSubject(h.subject);
        const done = h.done;
        return `<div class="item-card ${done?'done-card':''}" data-id="${h.id}" style="animation-delay:${i*0.06}s">
            <div class="hazi-check ${done?'checked':''}" data-hid="${h.id}"></div>
            <div class="item-top">
                <span class="item-subject">${s.name}</span>
                <span class="item-date">${h.deadline ? formatDate(h.deadline) : ''}</span>
            </div>
            <div class="item-title" style="padding-right:40px">${escHtml(h.title)}</div>
            ${h.desc ? `<div class="item-desc">${escHtml(h.desc)}</div>` : ''}
            ${done ? '<span class="item-badge badge-done">Kész ✓</span>' : '<span class="item-badge badge-todo">Tennivaló</span>'}
        </div>`;
    }).join('');
    
    // Checkbox kattintás
    list.querySelectorAll(".hazi-check").forEach(ch => {
        ch.addEventListener("click", (e) => {
            e.stopPropagation();
            const id = ch.dataset.hid;
            const h = hazik.find(x => x.id === id);
            if (h) { h.done = !h.done; save("hazi", hazik); renderHazi(); }
        });
    });
    // Kártya kattintás
    list.querySelectorAll(".item-card").forEach(c => {
        c.addEventListener("click", (e) => {
            if (e.target.classList.contains("hazi-check") || e.target.closest(".hazi-check")) return;
            openHaziModal(c.dataset.id);
        });
    });
}

// ---- Jegyek ----
function renderJegyek() {
    // Összesítés
    const summary = $("#jegyek-summary");
    if (jegyek.length) {
        const avg = (jegyek.reduce((s,j)=>s+j.grade,0)/jegyek.length).toFixed(2);
        const best = Math.max(...jegyek.map(j=>j.grade));
        const worst = Math.min(...jegyek.map(j=>j.grade));
        const count = jegyek.length;
        summary.innerHTML = `
            <div class="grade-stat"><div class="stat-value" style="color:var(--accent)">${avg}</div><div class="stat-label">Átlag</div></div>
            <div class="grade-stat"><div class="stat-value" style="color:var(--green)">${count}</div><div class="stat-label">Összesen</div></div>
            <div class="grade-stat"><div class="stat-value" style="color:#55efc4">${best}</div><div class="stat-label">Legjobb</div></div>
            <div class="grade-stat"><div class="stat-value" style="color:var(--red)">${worst}</div><div class="stat-label">Legrosszabb</div></div>`;
    } else {
        summary.innerHTML = '';
    }
    
    const list = $("#jegyek-list");
    if (!jegyek.length) {
        list.innerHTML = `<div class="empty-state"><div class="empty-icon">⭐</div><p>Nincs még jegy felvéve.<br>Nyomd meg a + gombot!</p></div>`;
        return;
    }
    const sorted = [...jegyek].sort((a,b) => new Date(b.date) - new Date(a.date));
    list.innerHTML = sorted.map((j, i) => {
        const s = getSubject(j.subject);
        return `<div class="grade-item" data-id="${j.id}" style="animation-delay:${i*0.06}s">
            <div class="grade-circle grade-${j.grade}">${j.grade}</div>
            <div class="grade-info">
                <div class="grade-subj">${s.name}</div>
                <div class="grade-desc">${escHtml(j.title||'')}</div>
                <div class="grade-date">${formatDate(j.date)}</div>
            </div>
        </div>`;
    }).join('');
    list.querySelectorAll(".grade-item").forEach(c => {
        c.addEventListener("click", () => openJegyModal(c.dataset.id));
    });
}

// =============== MODAL FUNCTIONS ===============

function openModal(title, bodyHtml, onSave, onDelete) {
    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHtml;
    modalSave.onclick = onSave;
    if (onDelete) {
        modalDel.style.display = 'block';
        modalDel.onclick = onDelete;
    } else {
        modalDel.style.display = 'none';
    }
    overlay.classList.add("open");
}

function closeModal() {
    overlay.classList.remove("open");
    editingId = null;
}
modalClose.addEventListener("click", closeModal);
overlay.addEventListener("click", (e) => { if (e.target === overlay) closeModal(); });

// ---- Óra modal ----
function openOraModal(idx) {
    const isEdit = idx !== null && idx !== undefined;
    const lesson = isEdit ? (orarend[currentDay][idx]||{}) : {};
    const title = isEdit ? "Óra szerkesztése" : "Új óra hozzáadása";
    
    const html = `
        <div class="form-group"><label>Tantárgy</label><select id="f-subject">${subjectOptions(lesson.subject||'')}</select></div>
        <div class="form-group"><label>Terem</label><input id="f-room" value="${escAttr(lesson.room||'')}" placeholder="pl. 201"></div>
        <div class="form-group"><label>Tanár</label><input id="f-teacher" value="${escAttr(lesson.teacher||'')}" placeholder="pl. Kiss Péter"></div>
        <div class="form-group"><label>Kezdés</label><input type="time" id="f-start" value="${lesson.startTime||''}"></div>
        <div class="form-group"><label>Vége</label><input type="time" id="f-end" value="${lesson.endTime||''}"></div>`;
    
    openModal(title, html, () => {
        const data = {
            subject: $("#f-subject").value,
            room: $("#f-room").value.trim(),
            teacher: $("#f-teacher").value.trim(),
            startTime: $("#f-start").value,
            endTime: $("#f-end").value,
        };
        if (!data.subject) return;
        if (isEdit) orarend[currentDay][idx] = data;
        else orarend[currentDay].push(data);
        save("orarend", orarend);
        closeModal();
        renderOrarend();
    }, isEdit ? () => {
        orarend[currentDay].splice(idx, 1);
        save("orarend", orarend);
        closeModal();
        renderOrarend();
    } : null);
}

// ---- Dolgozat modal ----
function openDolgozatModal(id) {
    const isEdit = !!id;
    const item = isEdit ? dolgozatok.find(d => d.id === id) || {} : {};
    const title = isEdit ? "Dolgozat szerkesztése" : "Új dolgozat";
    
    const html = `
        <div class="form-group"><label>Tantárgy</label><select id="f-subject">${subjectOptions(item.subject||'')}</select></div>
        <div class="form-group"><label>Cím / Téma</label><input id="f-title" value="${escAttr(item.title||'')}" placeholder="pl. II. világháború"></div>
        <div class="form-group"><label>Dátum</label><input type="date" id="f-date" value="${item.date||''}"></div>
        <div class="form-group"><label>Megjegyzés</label><textarea id="f-desc" placeholder="Mit kell tanulni...">${item.desc||''}</textarea></div>`;
    
    openModal(title, html, () => {
        const data = {
            id: isEdit ? item.id : uid(),
            subject: $("#f-subject").value,
            title: $("#f-title").value.trim(),
            date: $("#f-date").value,
            desc: $("#f-desc").value.trim(),
        };
        if (!data.title || !data.date) return;
        if (isEdit) { const i = dolgozatok.findIndex(d=>d.id===id); if(i>=0) dolgozatok[i]=data; }
        else dolgozatok.push(data);
        save("dolgozatok", dolgozatok);
        closeModal();
        renderDolgozatok();
    }, isEdit ? () => {
        dolgozatok = dolgozatok.filter(d => d.id !== id);
        save("dolgozatok", dolgozatok);
        closeModal();
        renderDolgozatok();
    } : null);
}

// ---- Házi modal ----
function openHaziModal(id) {
    const isEdit = !!id;
    const item = isEdit ? hazik.find(h => h.id === id) || {} : {};
    const title = isEdit ? "Házi szerkesztése" : "Új házi feladat";
    
    const html = `
        <div class="form-group"><label>Tantárgy</label><select id="f-subject">${subjectOptions(item.subject||'')}</select></div>
        <div class="form-group"><label>Feladat</label><input id="f-title" value="${escAttr(item.title||'')}" placeholder="pl. Tk. 45. oldal 3-6. feladat"></div>
        <div class="form-group"><label>Határidő</label><input type="date" id="f-deadline" value="${item.deadline||''}"></div>
        <div class="form-group"><label>Részletek</label><textarea id="f-desc" placeholder="További infók...">${item.desc||''}</textarea></div>`;
    
    openModal(title, html, () => {
        const data = {
            id: isEdit ? item.id : uid(),
            subject: $("#f-subject").value,
            title: $("#f-title").value.trim(),
            deadline: $("#f-deadline").value,
            desc: $("#f-desc").value.trim(),
            done: isEdit ? item.done : false,
        };
        if (!data.title) return;
        if (isEdit) { const i = hazik.findIndex(h=>h.id===id); if(i>=0) hazik[i]=data; }
        else hazik.push(data);
        save("hazi", hazik);
        closeModal();
        renderHazi();
    }, isEdit ? () => {
        hazik = hazik.filter(h => h.id !== id);
        save("hazi", hazik);
        closeModal();
        renderHazi();
    } : null);
}

// ---- Jegy modal ----
function openJegyModal(id) {
    const isEdit = !!id;
    const item = isEdit ? jegyek.find(j => j.id === id) || {} : {};
    const title = isEdit ? "Jegy szerkesztése" : "Új jegy";
    
    const gradeOpts = [1,2,3,4,5].map(g => `<option value="${g}" ${item.grade===g?'selected':''}>${g}</option>`).join('');
    
    const html = `
        <div class="form-group"><label>Tantárgy</label><select id="f-subject">${subjectOptions(item.subject||'')}</select></div>
        <div class="form-group"><label>Jegy</label><select id="f-grade">${gradeOpts}</select></div>
        <div class="form-group"><label>Miből</label><input id="f-title" value="${escAttr(item.title||'')}" placeholder="pl. Dolgozat, Felelet..."></div>
        <div class="form-group"><label>Dátum</label><input type="date" id="f-date" value="${item.date||todayStr()}"></div>`;
    
    openModal(title, html, () => {
        const data = {
            id: isEdit ? item.id : uid(),
            subject: $("#f-subject").value,
            grade: parseInt($("#f-grade").value),
            title: $("#f-title").value.trim(),
            date: $("#f-date").value,
        };
        if (isEdit) { const i = jegyek.findIndex(j=>j.id===id); if(i>=0) jegyek[i]=data; }
        else jegyek.push(data);
        save("jegyek", jegyek);
        closeModal();
        renderJegyek();
    }, isEdit ? () => {
        jegyek = jegyek.filter(j => j.id !== id);
        save("jegyek", jegyek);
        closeModal();
        renderJegyek();
    } : null);
}

// ---- FAB gombok ----
$("#add-ora-btn").addEventListener("click", () => openOraModal(null));
$("#add-dolgozat-btn").addEventListener("click", () => openDolgozatModal(null));
$("#add-hazi-btn").addEventListener("click", () => openHaziModal(null));
$("#add-jegy-btn").addEventListener("click", () => openJegyModal(null));

// =============== UTILS ===============
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
function escHtml(s) { const d=document.createElement('div'); d.textContent=s; return d.innerHTML; }
function escAttr(s) { return s.replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function formatDate(d) {
    if (!d) return '';
    const dt = new Date(d+'T00:00:00');
    return dt.toLocaleDateString('hu-HU', { month:'short', day:'numeric', weekday:'short' });
}
function todayStr() { return new Date().toISOString().slice(0,10); }

// ---- Indulás ----
render();

})();
