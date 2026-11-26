// UniResolve - University Complaint Management Portal

const $ = (id) => document.getElementById(id);

const STORE = {
  complaints: "uniresolve_complaints",
  users: "uniresolve_users",
  notes: "uniresolve_notifications",
  nextId: "uniresolve_next_id"
};

const TITLES = {
  dashboard: "Dashboard",
  submit: "Submit Complaint",
  complaints: "My Complaints",
  details: "Complaint Details",
  notifications: "Notifications"
};

const SEED_USERS = [
  { name: "Aarav Sharma", studentId: "12600001", password: "aarav@123" },
  { name: "Priya Verma", studentId: "12600002", password: "priya@123" },
  { name: "Rohan Mehta", studentId: "12600003", password: "rohan@123" },
  { name: "Sneha Reddy", studentId: "12600004", password: "sneha@123" },
  { name: "Karan Singh", studentId: "12600005", password: "karan@123" }
];

const load = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) || fb; } catch { return fb; } };
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const badge = (s) => `<span class="status ${s.toLowerCase().replace(/\s+/g, "-")}">${esc(s)}</span>`;

let complaints = load(STORE.complaints, []);
let users = load(STORE.users, []);
let notes = load(STORE.notes, []);
let nextId = Number(localStorage.getItem(STORE.nextId)) || 1001;
let currentUser = null;
let otp = { code: "", id: "" };

function save() {
  localStorage.setItem(STORE.complaints, JSON.stringify(complaints));
  localStorage.setItem(STORE.users, JSON.stringify(users));
  localStorage.setItem(STORE.notes, JSON.stringify(notes));
  localStorage.setItem(STORE.nextId, String(nextId));
}

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.add("hidden"), 2400);
}

const ownComplaints = () => complaints.filter((c) => c.ownerId === currentUser.studentId);

// Authentication & Navigation
function showAuth(mode) {
  ["login", "register", "forgot"].forEach((m) => $(m + "-form").classList.toggle("hidden", m !== mode));
  $("login-tab").classList.toggle("active", mode === "login");
  $("register-tab").classList.toggle("active", mode === "register");
  if (mode !== "forgot") {
    otp = { code: "", id: "" };
    $("forgot-form").reset();
    $("forgot-id").readOnly = false;
    $("otp-step").classList.add("hidden");
    $("forgot-submit").textContent = "Send OTP";
  }
}

function loginUser(user) {
  currentUser = user;
  $("auth-screen").classList.add("hidden");
  $("app").classList.remove("hidden");
  $("user-name").textContent = $("welcome-name").textContent = user.name;
  goTo("dashboard");
}

function goTo(page) {
  document.querySelectorAll(".page").forEach((el) => el.classList.add("hidden"));
  $("page-" + page)?.classList.remove("hidden");
  $("page-heading").textContent = TITLES[page] || "UniResolve";
  document.querySelectorAll(".nav-link[data-page]").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
  $("sidebar").classList.remove("open");
  render();
}

// Rendering
function render() {
  if (!currentUser) return;
  const mine = ownComplaints();
  const done = mine.filter((c) => c.status === "Completed").length;

  $("total-count").textContent = mine.length;
  $("pending-count").textContent = mine.length - done;
  $("completed-count").textContent = done;

  $("recent-list").innerHTML = mine.slice(0, 4).map((c) => `
    <div class="row compact">
      <strong>${esc(c.id)}</strong><span>${esc(c.title)}</span>${badge(c.status)}
      <button class="text-btn" data-view="${esc(c.id)}">View</button>
    </div>`).join("");
  $("no-recent").classList.toggle("hidden", mine.length > 0);

  renderList();

  const myNotes = notes.filter((n) => n.ownerId === currentUser.studentId);
  $("note-count").textContent = myNotes.length;
  $("note-list").innerHTML = myNotes.length
    ? myNotes.map((n) => `<div class="note"><div class="note-icon">♧</div><div><p>${esc(n.message)}</p><small>${esc(n.date)}</small></div></div>`).join("")
    : '<p class="empty">No notifications yet.</p>';
}

function renderList() {
  const filter = $("status-filter").value;
  const list = ownComplaints().filter((c) => filter === "All" || c.status === filter);
  $("complaint-list").innerHTML = list.map((c) => `
    <div class="row">
      <strong>${esc(c.id)}</strong>
      <span>${esc(c.title)}<small class="muted sub">${esc(c.category)}</small></span>
      ${badge(c.status)}
      <span class="prio ${esc(c.priority)}">${esc(c.priority)}</span>
      <button class="text-btn" data-view="${esc(c.id)}">View</button>
    </div>`).join("");
  $("no-complaints").classList.toggle("hidden", list.length > 0);
}

function openDetails(id) {
  const c = ownComplaints().find((x) => x.id === id);
  if (!c) return;
  $("complaint-details").innerHTML = `
    <div class="detail-head"><strong>${esc(c.id)}</strong>${badge(c.status)}</div>
    <h3>${esc(c.title)}</h3>
    <p class="muted small">Submitted on ${esc(c.date)}</p>
    <div class="meta">
      <div><span>Category</span><strong>${esc(c.category)}</strong></div>
      <div><span>Department / Location</span><strong>${esc(c.location || "Not specified")}</strong></div>
      <div><span>Priority</span><strong>${esc(c.priority)}</strong></div>
      <div><span>Submitted by</span><strong>${c.anonymous ? "Anonymous" : esc(c.ownerName)}</strong></div>
    </div>
    <strong class="small">Description</strong>
    <p class="desc">${esc(c.description)}</p>
    <div class="meta">
      <div><span>Supporting attachment</span><strong>${esc(c.fileName || "No attachment")}</strong></div>
      <div><span>Admin remarks</span><strong>${esc(c.remarks || "No remarks yet")}</strong></div>
    </div>`;
  goTo("details");
}

// Form Handlers
$("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const id = $("login-id").value.trim();
  const user = users.find((u) => u.studentId === id && u.password === $("login-password").value);
  user ? loginUser(user) : toast("Invalid university ID or password.");
});

$("register-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const studentId = $("register-id").value.trim();
  if (users.some((u) => u.studentId === studentId)) return toast("An account with this university ID already exists.");
  const user = { name: $("register-name").value.trim(), studentId, password: $("register-password").value };
  users.push(user);
  save();
  loginUser(user);
  toast("Account created successfully.");
});

$("forgot-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!otp.code) {
    const id = $("forgot-id").value.trim();
    if (!users.some((u) => u.studentId === id)) return toast("No account found with this university ID.");
    otp = { code: String(Math.floor(100000 + Math.random() * 900000)), id };
    $("otp-msg").textContent = "Your OTP is " + otp.code;
    $("otp-step").classList.remove("hidden");
    $("forgot-id").readOnly = true;
    $("forgot-submit").textContent = "Reset password";
    return;
  }
  if ($("forgot-otp").value.trim() !== otp.code) return toast("Wrong OTP. Please try again.");
  const pw = $("forgot-password").value;
  if (pw.length < 4) return toast("Password must be at least 4 characters.");
  users.find((u) => u.studentId === otp.id).password = pw;
  save();
  showAuth("login");
  toast("Password reset. Please log in with your new password.");
});

$("complaint-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const file = $("c-file").files[0];
  const item = {
    id: "UR-" + nextId++,
    title: $("c-title").value.trim(),
    category: $("c-cat").value,
    location: $("c-loc").value.trim(),
    priority: $("c-prio").value,
    description: $("c-desc").value.trim(),
    fileName: file ? file.name : "",
    anonymous: $("c-anon").checked,
    status: "Pending",
    remarks: "",
    ownerName: currentUser.name,
    ownerId: currentUser.studentId,
    date: new Date().toLocaleDateString()
  };
  complaints.unshift(item);
  notes.unshift({ message: `Your complaint ${item.id} was submitted successfully.`, date: new Date().toLocaleString(), ownerId: currentUser.studentId });
  save();
  e.target.reset();
  goTo("dashboard");
  toast("Complaint submitted successfully.");
});

// UI Events
$("login-tab").onclick = () => showAuth("login");
$("register-tab").onclick = () => showAuth("register");
$("forgot-btn").onclick = () => showAuth("forgot");
$("back-login").onclick = () => showAuth("login");
$("status-filter").onchange = renderList;
$("menu-btn").onclick = () => $("sidebar").classList.toggle("open");
$("logout-btn").onclick = () => {
  currentUser = null;
  $("app").classList.add("hidden");
  $("auth-screen").classList.remove("hidden");
  showAuth("login");
};

document.addEventListener("click", (e) => {
  const toggle = e.target.closest("[data-toggle]");
  if (toggle) {
    const input = $(toggle.dataset.toggle);
    input.type = input.type === "password" ? "text" : "password";
    toggle.textContent = input.type === "password" ? "Show" : "Hide";
    return;
  }
  const nav = e.target.closest("[data-page]");
  if (nav) return goTo(nav.dataset.page);
  const view = e.target.closest("[data-view]");
  if (view) openDetails(view.dataset.view);
});

// Initialize default student accounts
SEED_USERS.forEach((u) => { if (!users.some((s) => s.studentId === u.studentId)) users.push(u); });
save();
showAuth("login");
