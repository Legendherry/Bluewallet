import { auth } from '../firebase-config.js';
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const form = document.getElementById('loginForm');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = form.email.value.trim();
  const password = form.password.value;
  try{
    await signInWithEmailAndPassword(auth, email, password);
    window.location.href = 'dashboard.html';
  }catch(err){
    alert('Login failed: ' + err.message);
  }
});