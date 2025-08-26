import { auth, db, PAYSTACK_PUBLIC_KEY } from '../firebase-config.js';
import { createUserWithEmailAndPassword, updateProfile } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const form = document.getElementById('signupForm');
const btn = document.getElementById('signupBtn');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  btn.disabled = true; btn.textContent = 'Processing...';

  const name = form.name.value.trim();
  const phone = form.phone.value.trim();
  const email = form.email.value.trim();
  const password = form.password.value;

  // Launch Paystack Inline
  const handler = PaystackPop.setup({
    key: PAYSTACK_PUBLIC_KEY,
    email,
    amount: 5000 * 100, // in kobo
    currency: "NGN",
    metadata: { custom_fields: [{ display_name: "Full Name", variable_name: "full_name", value: name }, { display_name: "Phone", variable_name: "phone", value: phone }] },
    callback: async function(response){
      try {
        // Create Auth user
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });

        // Create Firestore user doc
        await setDoc(doc(db, 'users', cred.user.uid), {
          name, phone, email,
          balance: 0,
          tasksDoneToday: 0,
          lastTaskDate: null,
          createdAt: serverTimestamp(),
          registration: { paid: true, reference: response.reference, amount: 5000, date: serverTimestamp() }
        });

        window.location.href = 'dashboard.html';
      } catch(err){
        alert('Signup error: ' + err.message + '\nPayment Ref: ' + response.reference);
        btn.disabled = false; btn.textContent = 'Pay ₦5,000 & Create Account';
      }
    },
    onClose: function(){
      btn.disabled = false; btn.textContent = 'Pay ₦5,000 & Create Account';
    }
  });

  handler.openIframe();
});