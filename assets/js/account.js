/*
  Accounts, likes and star ratings, stored in Firebase.

  - Sign in with Google or email + password (Firebase Authentication).
  - Likes:   Firestore collection "likes",   one doc per person per home: <home>_<uid>
  - Ratings: Firestore collection "ratings", one doc per person per home: <home>_<uid>
  Visitors who are not signed in can see the totals; liking or rating asks them to sign in.
  Security rules that enforce "one like / one rating per person" are in firestore.rules.
*/
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  getAggregateFromServer,
  count,
  average,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// Your Firebase web app settings (safe to publish: access is controlled by
// the security rules, not by keeping this secret).
const firebaseConfig = {
  apiKey: "AIzaSyBEpQHFn0ce3jWB9qohQSv3RuBjIEEe-sY",
  authDomain: "properties-project-2aded.firebaseapp.com",
  projectId: "properties-project-2aded",
  storageBucket: "properties-project-2aded.firebasestorage.app",
  messagingSenderId: "882255436413",
  appId: "1:882255436413:web:317af628114d849eee2f14",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const ui = window.siteUI || {};
const homes = ui.homes || {};

let user = null;
const mine = {}; // home -> { liked: bool, stars: number }
const totals = {}; // home -> { likes, ratings, avg }

const $ = (id) => document.getElementById(id);
const announce = (text) => {
  const status = $("save-status");
  if (status) status.textContent = text;
};
const titleOf = (key) => homes[key]?.title || "this home";

/* ---------- Sign-in dialog ---------- */
const dialog = $("auth-dialog"),
  form = $("auth-form"),
  errorBox = $("auth-error"),
  accountButton = $("account-button");
let mode = "signin"; // or "signup"
let afterSignIn = null;
let returnFocus = null;

function friendlyError(error) {
  const code = error?.code || "";
  const messages = {
    "auth/invalid-credential": "That email and password don't match. Try again.",
    "auth/wrong-password": "That email and password don't match. Try again.",
    "auth/user-not-found": "No account with that email. Create one below.",
    "auth/email-already-in-use": "That email already has an account. Sign in instead.",
    "auth/weak-password": "Use a password of at least 6 characters.",
    "auth/invalid-email": "That doesn't look like an email address.",
    "auth/too-many-requests": "Too many attempts. Wait a minute and try again.",
    "auth/popup-closed-by-user": "",
    "auth/cancelled-popup-request": "",
    "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups and try again.",
    "auth/operation-not-allowed":
      "This sign-in method isn't switched on in Firebase yet (Authentication → Sign-in method).",
    "auth/unauthorized-domain":
      "This web address isn't allowed to sign in yet. Add it in Firebase → Authentication → Settings → Authorized domains.",
    "auth/network-request-failed": "No connection. Check your internet and try again.",
  };
  return code in messages ? messages[code] : "Something went wrong. Please try again.";
}

function setMode(next) {
  mode = next;
  const signup = mode === "signup";
  $("auth-title").textContent = user ? "Your account" : signup ? "Create an account" : "Sign in";
  $("auth-name-row").hidden = !signup;
  $("auth-name").required = signup;
  $("auth-password").autocomplete = signup ? "new-password" : "current-password";
  $("auth-submit").textContent = signup ? "Create account" : "Sign in";
  $("auth-mode").textContent = signup
    ? "Already have an account? Sign in"
    : "New here? Create an account";
  $("auth-reset").hidden = signup;
  errorBox.textContent = "";
}

function renderDialog() {
  $("auth-signed-out").hidden = !!user;
  $("auth-signed-in").hidden = !user;
  if (user) {
    $("auth-title").textContent = "Your account";
    $("auth-who").textContent = user.displayName
      ? `${user.displayName} (${user.email})`
      : user.email || "Signed in";
  } else setMode(mode);
}

function openDialog(reason, then) {
  if (typeof dialog.showModal !== "function") return;
  afterSignIn = then || null;
  returnFocus = document.activeElement;
  $("auth-reason").textContent = reason || "Sign in to like and rate homes.";
  renderDialog();
  ui.lock?.();
  dialog.showModal();
  (user ? $("auth-signout") : $("auth-google")).focus();
}
function closeDialog() {
  if (dialog.open) dialog.close();
}
dialog.addEventListener("close", () => {
  ui.unlock?.();
  errorBox.textContent = "";
  ui.focus ? ui.focus(returnFocus) : returnFocus?.focus?.();
});
$("auth-close").addEventListener("click", closeDialog);
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  )
    closeDialog();
});
$("auth-mode").addEventListener("click", () =>
  setMode(mode === "signup" ? "signin" : "signup"),
);

function busy(on) {
  dialog.querySelectorAll("button, input").forEach((el) => {
    if (el.id !== "auth-close") el.disabled = on;
  });
}
async function finishSignIn() {
  const then = afterSignIn;
  afterSignIn = null;
  closeDialog();
  if (then) await then();
}

$("auth-google").addEventListener("click", async () => {
  errorBox.textContent = "";
  busy(true);
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
    await finishSignIn();
  } catch (error) {
    errorBox.textContent = friendlyError(error);
  } finally {
    busy(false);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorBox.textContent = "";
  const email = $("auth-email").value.trim(),
    password = $("auth-password").value,
    name = $("auth-name").value.trim();
  busy(true);
  try {
    if (mode === "signup") {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      if (name) await updateProfile(result.user, { displayName: name });
    } else await signInWithEmailAndPassword(auth, email, password);
    form.reset();
    await finishSignIn();
  } catch (error) {
    errorBox.textContent = friendlyError(error);
  } finally {
    busy(false);
  }
});

$("auth-reset").addEventListener("click", async () => {
  const email = $("auth-email").value.trim();
  if (!email) {
    errorBox.textContent = "Type your email above first, then press “Forgot password?” again.";
    $("auth-email").focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    errorBox.textContent = `If ${email} has an account, a reset link is on its way.`;
  } catch (error) {
    errorBox.textContent = friendlyError(error);
  }
});

$("auth-signout").addEventListener("click", async () => {
  await signOut(auth);
  closeDialog();
  announce("Signed out.");
});

accountButton.hidden = false;
accountButton.addEventListener("click", () => openDialog());

/* ---------- Likes and ratings on each home card ---------- */
const cards = [...document.querySelectorAll(".property-card")]
  .map((card) => {
    const key = card.querySelector("h3 [data-property]")?.dataset.property;
    return key ? { card, key } : null;
  })
  .filter(Boolean);

const starPath =
  "M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z";

cards.forEach(({ card, key }) => {
  mine[key] = { liked: false, stars: 0 };
  totals[key] = { likes: 0, ratings: 0, avg: 0 };
  // Star widget
  const anchor = card.querySelector(".listed-by") || card.querySelector(".address");
  const group = document.createElement("fieldset");
  group.className = "home-rating";
  let html = `<legend class="sr-only">Rate ${titleOf(key)} out of 5</legend><span class="stars">`;
  for (let n = 1; n <= 5; n++)
    html += `<input type="radio" class="sr-only" name="rate-${key}" id="rate-${key}-${n}" value="${n}"><label for="rate-${key}-${n}" title="${n} out of 5"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${starPath}"/></svg><span class="sr-only">${n} star${n > 1 ? "s" : ""}</span></label>`;
  html += `</span><span class="rating-text" aria-live="polite"></span>`;
  group.innerHTML = html;
  anchor?.after(group);
  group.querySelectorAll("input").forEach((input) =>
    input.addEventListener("change", () => rate(key, Number(input.value))),
  );
  // Like count next to the heart
  const heart = card.querySelector("[data-save]");
  if (heart) {
    const badge = document.createElement("span");
    badge.className = "like-count";
    badge.hidden = true;
    heart.append(badge);
    heart.addEventListener("click", () => toggleLike(key));
  }
});

function render(key) {
  const entry = cards.find((c) => c.key === key);
  if (!entry) return;
  const { card } = entry,
    me = mine[key],
    all = totals[key];
  // Stars: show my rating if I have one, otherwise the average (rounded).
  const shown = me.stars || 0;
  card.querySelectorAll(".home-rating input").forEach((input) => {
    const n = Number(input.value);
    input.checked = n === shown;
    input.nextElementSibling.classList.toggle("is-on", n <= shown);
    input.nextElementSibling.classList.toggle(
      "is-avg",
      !shown && n <= Math.round(all.avg),
    );
  });
  const parts = [];
  if (all.ratings)
    parts.push(`★ ${all.avg.toFixed(1)} (${all.ratings} ${all.ratings === 1 ? "rating" : "ratings"})`);
  parts.push(me.stars ? `You: ${me.stars}/5` : user ? "Rate this home" : "Sign in to rate");
  card.querySelector(".rating-text").textContent = parts.join(" · ");
  // Heart
  const heart = card.querySelector("[data-save]");
  if (heart) {
    heart.setAttribute("aria-pressed", String(me.liked));
    heart.setAttribute(
      "aria-label",
      `${me.liked ? "Unlike" : "Like"} ${titleOf(key)}${all.likes ? ` (${all.likes} ${all.likes === 1 ? "like" : "likes"})` : ""}`,
    );
    const badge = heart.querySelector(".like-count");
    badge.textContent = all.likes;
    badge.hidden = !all.likes;
  }
}
const renderAll = () => cards.forEach(({ key }) => render(key));

async function loadTotals(key) {
  try {
    const [likes, ratings] = await Promise.all([
      getAggregateFromServer(query(collection(db, "likes"), where("home", "==", key)), {
        n: count(),
      }),
      getAggregateFromServer(query(collection(db, "ratings"), where("home", "==", key)), {
        n: count(),
        avg: average("stars"),
      }),
    ]);
    totals[key] = {
      likes: likes.data().n,
      ratings: ratings.data().n,
      avg: ratings.data().avg || 0,
    };
  } catch (error) {
    console.warn("Could not load totals for", key, error);
  }
  render(key);
}
async function loadMine() {
  await Promise.all(
    cards.map(async ({ key }) => {
      mine[key] = { liked: false, stars: 0 };
      if (!user) return;
      const id = `${key}_${user.uid}`;
      try {
        const [like, rating] = await Promise.all([
          getDoc(doc(db, "likes", id)),
          getDoc(doc(db, "ratings", id)),
        ]);
        mine[key] = {
          liked: like.exists(),
          stars: rating.exists() ? rating.data().stars : 0,
        };
      } catch (error) {
        console.warn("Could not load your likes/ratings", error);
      }
    }),
  );
  renderAll();
}

async function toggleLike(key) {
  if (!user) {
    openDialog(`Sign in to like ${titleOf(key)}.`, () => toggleLike(key));
    return;
  }
  const ref = doc(db, "likes", `${key}_${user.uid}`);
  const was = mine[key].liked;
  // Update the screen straight away, then save.
  mine[key].liked = !was;
  totals[key].likes += was ? -1 : 1;
  render(key);
  try {
    if (was) await deleteDoc(ref);
    else await setDoc(ref, { home: key, uid: user.uid, at: serverTimestamp() });
    announce(`${titleOf(key)} ${was ? "unliked" : "liked"}.`);
  } catch (error) {
    mine[key].liked = was;
    totals[key].likes += was ? 1 : -1;
    render(key);
    announce("Couldn't save your like. Please try again.");
    console.warn(error);
  }
}

async function rate(key, stars) {
  if (!user) {
    render(key); // undo the star the visitor clicked
    openDialog(`Sign in to rate ${titleOf(key)}.`, () => rate(key, stars));
    return;
  }
  const before = mine[key].stars;
  mine[key].stars = stars;
  render(key);
  try {
    await setDoc(doc(db, "ratings", `${key}_${user.uid}`), {
      home: key,
      uid: user.uid,
      stars,
      at: serverTimestamp(),
    });
    announce(`You rated ${titleOf(key)} ${stars} out of 5.`);
    loadTotals(key);
  } catch (error) {
    mine[key].stars = before;
    render(key);
    announce("Couldn't save your rating. Please try again.");
    console.warn(error);
  }
}

onAuthStateChanged(auth, async (current) => {
  user = current;
  const label = accountButton.querySelector(".account-label");
  label.textContent = user
    ? (user.displayName || user.email || "Account").split(/[ @]/)[0]
    : "Sign in";
  accountButton.classList.toggle("is-signed-in", !!user);
  accountButton.setAttribute(
    "aria-label",
    user ? `Your account (${user.email || "signed in"})` : "Sign in",
  );
  if (dialog.open) renderDialog();
  await loadMine();
});

renderAll();
cards.forEach(({ key }) => loadTotals(key));
