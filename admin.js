import { auth, db } from '../firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, updateDoc, doc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

onAuthStateChanged(auth, (user) => {
  if(!user){
    window.location.href = 'login.html'; return;
  }
  // NOTE: In production, restrict admin access via custom claims or rules.
});

// Add task
const form = document.getElementById('taskForm');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = document.getElementById('t_title').value.trim();
  const description = document.getElementById('t_desc').value.trim();
  const link = document.getElementById('t_link').value.trim();
  const reward = Number(document.getElementById('t_reward').value) || 50;

  try{
    await addDoc(collection(db, 'tasks'), { title, description, link, reward, createdAt: serverTimestamp() });
    alert('Task added');
    form.reset();
  }catch(err){
    alert('Error adding task: ' + err.message);
  }
});

// Withdrawals stream
const wrap = document.getElementById('withdrawals');
const q = query(collection(db, 'withdrawals'), orderBy('createdAt','desc'));
onSnapshot(q, (snap) => {
  wrap.innerHTML = '';
  snap.forEach((docSnap) => {
    const w = docSnap.data();
    const div = document.createElement('div');
    div.className = 'card';
    div.style.marginBottom = '12px';
    div.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap">
        <div>
          <div><strong>${(w.amount||0).toLocaleString('en-NG',{style:'currency',currency:'NGN'})}</strong> — ${w.bankName || ''} • ${w.accountNumber || ''}</div>
          <div class="muted">User: ${w.userId} • Status: ${w.status}</div>
        </div>
        <div>
          <button class="btn" data-action="paid">Mark Paid</button>
          <button class="btn ghost" data-action="deny">Deny</button>
        </div>
      </div>
    `;
    div.querySelector('[data-action="paid"]').onclick = async () => {
      await updateDoc(docSnap.ref, { status: 'paid', paidAt: serverTimestamp() });
    };
    div.querySelector('[data-action="deny"]').onclick = async () => {
      await updateDoc(docSnap.ref, { status: 'denied' });
    };
    wrap.appendChild(div);
  });
});