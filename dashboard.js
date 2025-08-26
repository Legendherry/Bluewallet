import { auth, db, DAILY_LIMIT, REWARD_PER_TASK, MIN_WITHDRAW } from '../firebase-config.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, getDocs, onSnapshot, doc, getDoc, setDoc, updateDoc, query, orderBy, serverTimestamp, increment } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const balanceEl = document.getElementById('balance');
const tasksTodayEl = document.getElementById('tasksToday');
const progressEl = document.getElementById('tasksProgress');
const taskList = document.getElementById('taskList');
const dailyLimitEl = document.getElementById('dailyLimit');
dailyLimitEl.textContent = DAILY_LIMIT;

const withdrawHint = document.getElementById('withdrawHint');
const withdrawForm = document.getElementById('withdrawForm');
const logoutBtn = document.getElementById('logoutBtn');

function formatNaira(n){ return '₦' + (n || 0).toLocaleString(); }
function todayKey(){
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth()+1).padStart(2,'0');
  const dd = String(d.getDate()).padStart(2,'0');
  return `${yyyy}-${mm}-${dd}`;
}

onAuthStateChanged(auth, async (user) => {
  if(!user){ window.location.href = 'login.html'; return; }
  logoutBtn.onclick = () => signOut(auth);

  const userRef = doc(db, 'users', user.uid);
  const userSnap = await getDoc(userRef);
  if(!userSnap.exists()){
    alert('Profile missing.'); return;
  }
  let data = userSnap.data();

  // Reset daily counter if date changed
  const tKey = todayKey();
  if(data.lastTaskDate !== tKey){
    await updateDoc(userRef, { lastTaskDate: tKey, tasksDoneToday: 0 });
    data = (await getDoc(userRef)).data();
  }

  // Live wallet updates
  onSnapshot(userRef, (snap) => {
    const d = snap.data();
    balanceEl.textContent = formatNaira(d.balance || 0);
    tasksTodayEl.textContent = d.tasksDoneToday || 0;
    const pct = Math.min(100, Math.round(((d.tasksDoneToday||0)/DAILY_LIMIT)*100));
    progressEl.style.width = pct + '%';

    const canWithdraw = (d.balance || 0) >= MIN_WITHDRAW;
    withdrawHint.textContent = canWithdraw ? 'You can request a withdrawal.' : `You need at least ${formatNaira(MIN_WITHDRAW)} to withdraw.`;
  });

  // Load tasks
  await loadTasks(user.uid, userRef);
});

async function loadTasks(uid, userRef){
  taskList.innerHTML = '<small class="muted">Loading tasks...</small>';
  const tasksRef = collection(db, 'tasks');
  const q = query(tasksRef, orderBy('createdAt','desc'));
  const tasksSnap = await getDocs(q);

  taskList.innerHTML = '';
  let count = 0;
  tasksSnap.forEach((tDoc) => {
    if(count >= DAILY_LIMIT) return;
    const t = tDoc.data();
    const card = document.createElement('div');
    card.className = 'card';
    card.style.marginBottom = '12px';
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap">
        <div>
          <div><strong>${t.title || 'Task'}</strong></div>
          <div class="muted">${t.description || ''}</div>
          <div><a href="${t.link}" target="_blank" rel="noopener">Open link</a></div>
        </div>
        <div>
          <button class="btn secondary">Complete (+₦${REWARD_PER_TASK})</button>
        </div>
      </div>
    `;
    const btn = card.querySelector('button');
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try{
        // Check today's limit
        const snap = await getDoc(userRef);
        const u = snap.data();
        if((u.tasksDoneToday || 0) >= DAILY_LIMIT){
          alert('You have reached today’s task limit.');
          return;
        }

        // Prevent duplicate completion for the same task today
        const compRef = doc(db, 'users', uid, 'completions', `${todayKey()}_${tDoc.id}`);
        const compSnap = await getDoc(compRef);
        if(compSnap.exists()){
          alert('You already completed this task today.');
          return;
        }

        await setDoc(compRef, { taskId: tDoc.id, dateKey: todayKey(), createdAt: serverTimestamp() });

        // Increment wallet and daily counter atomically
        await updateDoc(userRef, { balance: increment(REWARD_PER_TASK), tasksDoneToday: increment(1), lastTaskDate: todayKey() });
        btn.textContent = 'Completed ✓';
      }catch(err){
        console.error(err);
        alert('Could not complete task: ' + err.message);
        btn.disabled = false;
      }
    });
    taskList.appendChild(card);
    count++;
  });

  if(count === 0){
    taskList.innerHTML = '<small class="muted">No tasks available right now.</small>';
  }
}

// Withdraw
withdrawForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const amount = Number(document.getElementById('withdrawAmount').value);
  const bankName = document.getElementById('bankName').value.trim();
  const accountNumber = document.getElementById('accountNumber').value.trim();

  if(!amount || amount < MIN_WITHDRAW){ alert('Minimum withdrawal is ₦' + MIN_WITHDRAW); return; }
  if(!bankName || !accountNumber){ alert('Enter bank details.'); return; }

  const user = auth.currentUser;
  if(!user){ alert('Not signed in'); return; }

  const userRef = doc(db, 'users', user.uid);
  const wRef = doc(collection(db, 'withdrawals')); // auto-id

  try{
    const userSnap = await getDoc(userRef);
    const bal = userSnap.data().balance || 0;
    if(bal < amount){ alert('Insufficient balance.'); return; }

    // Create withdrawal and deduct
    await setDoc(wRef, {
      userId: user.uid,
      amount,
      bankName,
      accountNumber,
      status: 'pending',
      createdAt: serverTimestamp()
    });
    await updateDoc(userRef, { balance: increment(-amount) });
    alert('Withdrawal requested. You will be paid after admin review.');
    withdrawForm.reset();
  }catch(err){
    alert('Withdrawal failed: ' + err.message);
  }
});