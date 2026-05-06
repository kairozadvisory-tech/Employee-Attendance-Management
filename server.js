/**
 * Aglow Rec Solutions — Attendance Portal Server
 * Node.js + Express with JSON file database
 */
const express = require('express');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const cors    = require('cors');
const fs      = require('fs');
const path    = require('path');
const { v4: uuid } = require('uuid');

const app  = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'aglow-rec-solutions-secret-2024-xyz';
const DB_PATH = path.join(__dirname, 'data');

// ─── Ensure data directory ──────────────────────────────────────────────────
if (!fs.existsSync(DB_PATH)) fs.mkdirSync(DB_PATH, { recursive: true });

// ─── Simple JSON DB ──────────────────────────────────────────────────────────
function readDB(file) {
  const fp = path.join(DB_PATH, file + '.json');
  if (!fs.existsSync(fp)) return [];
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')); }
  catch(e) { return []; }
}
function writeDB(file, data) {
  fs.writeFileSync(path.join(DB_PATH, file + '.json'), JSON.stringify(data, null, 2));
}

// ─── Seed default data ───────────────────────────────────────────────────────
function seedData() {
  if (readDB('users').length === 0) {
    const users = [
      { id: uuid(), name: 'Admin User', email: 'admin@aglowrec.in',
        passwordHash: bcrypt.hashSync('admin123', 10), role: 'admin',
        dept: 'Management', phone: '+91 8866080227', joining: '2020-01-01', active: true },
      { id: uuid(), name: 'Rahul Sharma', email: 'rahul@aglowrec.in',
        passwordHash: bcrypt.hashSync('emp123', 10), role: 'employee',
        dept: 'Recruitment', phone: '+91 9876543210', joining: '2022-03-15', active: true },
      { id: uuid(), name: 'Priya Mehta', email: 'priya@aglowrec.in',
        passwordHash: bcrypt.hashSync('emp123', 10), role: 'employee',
        dept: 'HR', phone: '+91 9876543211', joining: '2021-07-20', active: true },
      { id: uuid(), name: 'Amit Kumar', email: 'amit@aglowrec.in',
        passwordHash: bcrypt.hashSync('emp123', 10), role: 'employee',
        dept: 'Operations', phone: '+91 9876543212', joining: '2023-01-10', active: true },
      { id: uuid(), name: 'Sneha Joshi', email: 'sneha@aglowrec.in',
        passwordHash: bcrypt.hashSync('emp123', 10), role: 'employee',
        dept: 'Recruitment', phone: '+91 9876543213', joining: '2022-11-05', active: true },
    ];
    writeDB('users', users);
    console.log('✓ Demo users seeded');
  }
  if (readDB('attendance').length === 0) {
    writeDB('attendance', []);
  }
  if (readDB('leaves').length === 0) {
    writeDB('leaves', []);
  }
}
seedData();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function auth(req, res, next) {
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(h.split(' ')[1], JWT_SECRET);
    next();
  } catch(e) { res.status(401).json({ error: 'Invalid token' }); }
}
function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}

// ─── AUTH ────────────────────────────────────────────────────────────────────
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  const users = readDB('users');
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.active);
  if (!user || !bcrypt.compareSync(password, user.passwordHash))
    return res.status(401).json({ error: 'Invalid email or password' });
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
  const { passwordHash, ...safe } = user;
  res.json({ token, user: safe });
});

app.get('/api/me', auth, (req, res) => {
  const users = readDB('users');
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { passwordHash, ...safe } = user;
  res.json(safe);
});

// ─── EMPLOYEES ───────────────────────────────────────────────────────────────
app.get('/api/employees', auth, adminOnly, (req, res) => {
  const users = readDB('users').filter(u => u.role === 'employee');
  const att   = readDB('attendance');
  const lvs   = readDB('leaves');
  const result = users.map(u => {
    const { passwordHash, ...safe } = u;
    const total   = att.filter(a => a.empId === u.id).length;
    const lvDays  = lvs.filter(l => l.empId === u.id && l.status === 'Approved').reduce((s,l) => s+l.days, 0);
    const pending = lvs.filter(l => l.empId === u.id && l.status === 'Pending').length;
    return { ...safe, totalPresent: total, totalLeaveDays: lvDays, pendingLeaves: pending };
  });
  res.json(result);
});

app.post('/api/employees', auth, adminOnly, (req, res) => {
  const { name, email, password, dept, phone, joining } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password required' });
  const users = readDB('users');
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase()))
    return res.status(400).json({ error: 'Email already exists' });
  const user = { id: uuid(), name, email, passwordHash: bcrypt.hashSync(password, 10),
    role: 'employee', dept: dept || 'Recruitment', phone: phone || '',
    joining: joining || new Date().toISOString().split('T')[0], active: true };
  users.push(user);
  writeDB('users', users);
  const { passwordHash, ...safe } = user;
  res.json(safe);
});

app.put('/api/employees/:id', auth, adminOnly, (req, res) => {
  const users = readDB('users');
  const idx = users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Employee not found' });
  const { name, email, password, dept, phone, joining, active } = req.body;
  if (email && users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.id !== req.params.id))
    return res.status(400).json({ error: 'Email already in use' });
  if (name) users[idx].name = name;
  if (email) users[idx].email = email;
  if (dept) users[idx].dept = dept;
  if (phone !== undefined) users[idx].phone = phone;
  if (joining) users[idx].joining = joining;
  if (active !== undefined) users[idx].active = active;
  if (password) users[idx].passwordHash = bcrypt.hashSync(password, 10);
  // Sync name/dept on related records
  if (name || dept) {
    const att = readDB('attendance');
    att.forEach(a => { if (a.empId === req.params.id) { if(name) a.empName=name; if(dept) a.dept=dept; } });
    writeDB('attendance', att);
    const lvs = readDB('leaves');
    lvs.forEach(l => { if (l.empId === req.params.id) { if(name) l.empName=name; if(dept) l.dept=dept; } });
    writeDB('leaves', lvs);
  }
  writeDB('users', users);
  const { passwordHash, ...safe } = users[idx];
  res.json(safe);
});

app.delete('/api/employees/:id', auth, adminOnly, (req, res) => {
  const users = readDB('users');
  if (!users.find(u => u.id === req.params.id)) return res.status(404).json({ error: 'Not found' });
  writeDB('users', users.filter(u => u.id !== req.params.id));
  writeDB('attendance', readDB('attendance').filter(a => a.empId !== req.params.id));
  writeDB('leaves', readDB('leaves').filter(l => l.empId !== req.params.id));
  res.json({ success: true });
});

// ─── ATTENDANCE ───────────────────────────────────────────────────────────────
app.get('/api/attendance', auth, (req, res) => {
  let att = readDB('attendance');
  const { empId, date, month, year } = req.query;
  // Non-admin can only see their own
  if (req.user.role !== 'admin') att = att.filter(a => a.empId === req.user.id);
  if (empId) att = att.filter(a => a.empId === empId);
  if (date)  att = att.filter(a => a.date === date);
  if (month) att = att.filter(a => a.date.startsWith(month)); // e.g. "2024-03"
  if (year)  att = att.filter(a => a.date.startsWith(year));  // e.g. "2024"
  res.json(att.sort((a,b) => b.date.localeCompare(a.date)));
});

app.post('/api/attendance/checkin', auth, (req, res) => {
  const att = readDB('attendance');
  const today = new Date().toISOString().split('T')[0];
  if (att.find(a => a.empId === req.user.id && a.date === today))
    return res.status(400).json({ error: 'Already checked in today' });
  const users = readDB('users');
  const user = users.find(u => u.id === req.user.id);
  const rec = { id: uuid(), empId: req.user.id, empName: req.user.name, dept: user?.dept || '',
    date: today, checkIn: new Date().toISOString(), checkOut: null, status: 'Present' };
  att.push(rec);
  writeDB('attendance', att);
  res.json(rec);
});

app.put('/api/attendance/checkout', auth, (req, res) => {
  const att = readDB('attendance');
  const today = new Date().toISOString().split('T')[0];
  const rec = att.find(a => a.empId === req.user.id && a.date === today);
  if (!rec) return res.status(404).json({ error: 'No check-in found for today' });
  if (rec.checkOut) return res.status(400).json({ error: 'Already checked out' });
  rec.checkOut = new Date().toISOString();
  writeDB('attendance', att);
  res.json(rec);
});

// ─── LEAVES ──────────────────────────────────────────────────────────────────
app.get('/api/leaves', auth, (req, res) => {
  let lvs = readDB('leaves');
  const { empId, status, month, year } = req.query;
  if (req.user.role !== 'admin') lvs = lvs.filter(l => l.empId === req.user.id);
  if (empId)  lvs = lvs.filter(l => l.empId === empId);
  if (status) lvs = lvs.filter(l => l.status === status);
  if (month)  lvs = lvs.filter(l => l.from.startsWith(month));
  if (year)   lvs = lvs.filter(l => l.from.startsWith(year));
  res.json(lvs.sort((a,b) => new Date(b.appliedOn) - new Date(a.appliedOn)));
});

app.post('/api/leaves', auth, (req, res) => {
  const { type, from, to, reason } = req.body;
  if (!type || !from || !to || !reason) return res.status(400).json({ error: 'All fields required' });
  if (new Date(from) > new Date(to)) return res.status(400).json({ error: 'Invalid date range' });
  const users = readDB('users');
  const user  = users.find(u => u.id === req.user.id);
  const days  = Math.max(1, Math.round((new Date(to) - new Date(from)) / 86400000) + 1);
  const lv = { id: uuid(), empId: req.user.id, empName: req.user.name,
    dept: user?.dept || '', type, from, to, days, reason,
    status: 'Pending', appliedOn: new Date().toISOString(), decidedOn: null, decidedBy: null };
  const lvs = readDB('leaves');
  lvs.push(lv);
  writeDB('leaves', lvs);
  res.json(lv);
});

app.put('/api/leaves/:id', auth, adminOnly, (req, res) => {
  const lvs = readDB('leaves');
  const lv = lvs.find(l => l.id === req.params.id);
  if (!lv) return res.status(404).json({ error: 'Leave not found' });
  const { status } = req.body;
  if (!['Approved','Rejected'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  lv.status = status;
  lv.decidedOn = new Date().toISOString();
  lv.decidedBy = req.user.name;
  writeDB('leaves', lvs);
  res.json(lv);
});

// ─── STATS ───────────────────────────────────────────────────────────────────
app.get('/api/stats', auth, adminOnly, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const month = today.slice(0,7);
  const att   = readDB('attendance');
  const lvs   = readDB('leaves');
  const emps  = readDB('users').filter(u => u.role === 'employee' && u.active);
  res.json({
    totalEmployees: emps.length,
    presentToday:   att.filter(a => a.date === today).length,
    onLeaveToday:   lvs.filter(l => l.status === 'Approved' && l.from <= today && l.to >= today).length,
    pendingLeaves:  lvs.filter(l => l.status === 'Pending').length,
    presentThisMonth: att.filter(a => a.date.startsWith(month)).length,
  });
});

// ─── START ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Aglow Rec Solutions Attendance Portal`);
  console.log(`   Running at http://localhost:${PORT}`);
  console.log(`   Admin: admin@aglowrec.in / admin123`);
  console.log(`   Staff: rahul@aglowrec.in / emp123\n`);
});
