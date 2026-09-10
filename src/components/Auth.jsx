import React, { useState } from "react";
import { T } from "../utils/tokens";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, EmailAuthProvider, reauthenticateWithCredential, updateEmail, updatePassword, } from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";
import { EditableChips } from "./post/EditableChips.jsx";
import { BUSINESS_CATEGORIES, FAVORITE_VARIETALS, FAVORITE_REGIONS, WINE_TYPE_OPTIONS } from "../data/constants.js";
const ACCOUNTS_KEY = "vinea.accounts";
const DEFAULT_NOTIFICATIONS = { messages: true, announcements: true };
const DEFAULT_PROFILE = {
  location: "神戸",
  comment: "関係性の名前は、飲みながらゆっくり決めたい",
  memorableWine: "",
  birthMonth: "",
  profileImage: "",
  joinedCommunityIds: [],
  joinedOpenChatIds: [],
  createdOpenChats: [],
  hiddenOpenChatIds: [],
  blockedUserIds: [],
  blockedByUserIds: [],
  blockedByCount: 0,
  followingUserIds: [],
  followerUserIds: ["a", "c"],
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  border: "1px solid rgba(240,233,222,0.14)",
  borderRadius: 10,
  background: "rgba(46,33,48,0.82)",
  color: T.parchment,
  padding: "12px 13px",
  fontFamily: "'Zen Kaku Gothic New', sans-serif",
  fontSize: 13,
};

const readAccounts = () => {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]");
  } catch {
    return [];
  }
};

const hydrateAccount = (account) => ({
  id: account.id,
  username: account.username,
  displayName: account.displayName || account.username,
  email: account.email,
  notifications: { ...DEFAULT_NOTIFICATIONS, ...account.notifications },
  location: account.location ?? DEFAULT_PROFILE.location,
  comment: account.comment ?? DEFAULT_PROFILE.comment,
  memorableWine: account.memorableWine ?? DEFAULT_PROFILE.memorableWine,
  birthMonth: account.birthMonth ?? DEFAULT_PROFILE.birthMonth,
  profileImage: account.profileImage ?? DEFAULT_PROFILE.profileImage,
  joinedCommunityIds: account.joinedCommunityIds ?? DEFAULT_PROFILE.joinedCommunityIds,
  joinedOpenChatIds: account.joinedOpenChatIds ?? DEFAULT_PROFILE.joinedOpenChatIds,
  createdOpenChats: account.createdOpenChats ?? DEFAULT_PROFILE.createdOpenChats,
  hiddenOpenChatIds: account.hiddenOpenChatIds ?? DEFAULT_PROFILE.hiddenOpenChatIds,
  blockedUserIds: account.blockedUserIds ?? DEFAULT_PROFILE.blockedUserIds,
  blockedByUserIds: account.blockedByUserIds ?? DEFAULT_PROFILE.blockedByUserIds,
  blockedByCount: account.blockedByCount ?? DEFAULT_PROFILE.blockedByCount,
  followingUserIds: account.followingUserIds ?? DEFAULT_PROFILE.followingUserIds,
  followerUserIds: account.followerUserIds ?? DEFAULT_PROFILE.followerUserIds,
});

// Firebase Authのセッションが本物の情報源。ログイン中のuidに対応するローカル
// キャッシュが無ければここで作成する（初回ログイン、別ブラウザでの初回アクセス等）。
export const ensureStoredAccount = (firebaseUser, overrides = {}) => {
  try {
    const accounts = readAccounts();
    const index = accounts.findIndex((item) => item.id === firebaseUser.uid);

    if (index < 0) {
      const fallbackName = firebaseUser.email ? firebaseUser.email.split("@")[0] : firebaseUser.uid;
      const account = {
        id: firebaseUser.uid,
        email: firebaseUser.email,
        username: fallbackName,
        displayName: fallbackName,
        notifications: DEFAULT_NOTIFICATIONS,
        ...DEFAULT_PROFILE,
        ...overrides,
      };
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
      return hydrateAccount(account);
    }

    return hydrateAccount(accounts[index]);
  } catch {
    return hydrateAccount({ id: firebaseUser.uid, email: firebaseUser.email, username: firebaseUser.uid });
  }
};

export const updateStoredProfile = (id, { displayName, username }) => {
  try {
    const accounts = readAccounts();
    const index = accounts.findIndex((item) => item.id === id);
    if (index < 0) return { ok: false, reason: "not-found" };
    if (accounts.some((item) => item.id !== id && item.username.toLowerCase() === username.toLowerCase())) {
      return { ok: false, reason: "duplicate" };
    }
    accounts[index] = { ...accounts[index], displayName, username };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return { ok: true };
  } catch {
    return { ok: false, reason: "storage" };
  }
};

export const updateStoredProfileDetails = (id, profile) => {
  try {
    const accounts = readAccounts();
    const index = accounts.findIndex((item) => item.id === id);
    if (index < 0) return false;
    accounts[index] = { ...accounts[index], ...profile };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return true;
  } catch {
    return false;
  }
};

export const updateStoredNotifications = (id, notifications) => {
  try {
    const accounts = readAccounts();
    const index = accounts.findIndex((item) => item.id === id);
    if (index < 0) return false;
    accounts[index] = { ...accounts[index], notifications: { ...DEFAULT_NOTIFICATIONS, ...notifications } };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return true;
  } catch {
    return false;
  }
};

export const updateStoredCredentials = async (id, { email, currentPassword, newPassword }) => {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== id) {
    return { ok: false, reason: "not-found" };
  }

  try {
    const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
    await reauthenticateWithCredential(currentUser, credential);
  } catch (error) {
    if (error.code === "auth/invalid-credential" || error.code === "auth/wrong-password") {
      return { ok: false, reason: "incorrect-password" };
    }
    if (error.code === "auth/too-many-requests") {
      return { ok: false, reason: "too-many-requests" };
    }
    return { ok: false, reason: "storage" };
  }

  try {
    if (email && email !== currentUser.email) {
      await updateEmail(currentUser, email);
    }
    if (newPassword) {
      await updatePassword(currentUser, newPassword);
    }
  } catch (error) {
    if (error.code === "auth/email-already-in-use") {
      return { ok: false, reason: "duplicate-email" };
    }
    if (error.code === "auth/invalid-email") {
      return { ok: false, reason: "invalid-email" };
    }
    if (error.code === "auth/weak-password") {
      return { ok: false, reason: "weak-password" };
    }
    if (error.code === "auth/requires-recent-login") {
      return { ok: false, reason: "incorrect-password" };
    }
    return { ok: false, reason: "storage" };
  }

  try {
    const accounts = readAccounts();
    const index = accounts.findIndex((item) => item.id === id);
    if (index >= 0) {
      accounts[index] = { ...accounts[index], email };
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    }
  } catch {
    // localStorageは表示用の副本。真実の情報源はFirebase Auth側にある
  }

  return { ok: true };
};

function Field({ label, optional, hint, children }) {
  return (
    <label style={{ display: "block" }}>
      <span style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 7 }}>
        <span style={{ color: T.parchment, fontSize: 11.5, letterSpacing: "0.08em" }}>{label}</span>
        {optional && <span style={{ color: T.parchDim, fontSize: 9.5 }}>任意</span>}
      </span>
      {children}
      {hint && <span style={{ display: "block", color: T.parchDim, fontSize: 9.5, marginTop: 5 }}>{hint}</span>}
    </label>
  );
}

export default function Auth({ onSignUpSuccess }) {
  const [view, setView] = useState("welcome");
  const [form, setForm] = useState({
    email: "", password: "", age: "", gender: "", username: "", identifier: "",
    accountType: "personal",
    businessName: "", businessCategory: "", businessLocation: "", businessWebsite: "", businessDescription: "",
    handledVarietals: [], handledRegions: [], handledWineTypes: [],
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setError("");
  };

  const changeView = (next) => {
    setView(next);
    setError("");
  };

  const signup = async (event) => {
    event.preventDefault();

    const isBusiness = form.accountType === "business";
    const email = form.email.trim().toLowerCase();
    const username = form.username.trim();
    const age = form.age ? Number(form.age) : null;
    const businessName = form.businessName.trim();
    const businessLocation = form.businessLocation.trim();
    const businessDescription = form.businessDescription.trim();

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return setError("有効なメールアドレスを入力してください。");
    }

    if (!/^[A-Za-z0-9]{2,}$/.test(username)) {
      return setError(
        "ユーザーネームは英数字のみ、2文字以上で入力してください。"
      );
    }

    if (form.password.length < 8) {
      return setError("パスワードは8文字以上で設定してください。");
    }

    if (isBusiness) {
      if (businessName.length < 2) return setError("事業者名は2文字以上で入力してください。");
      if (!form.businessCategory) return setError("業種を選択してください。");
      if (!businessLocation) return setError("所在地を入力してください。");
      if (!businessDescription) return setError("事業者情報を入力してください。");
    } else if (
      age !== null &&
      (!Number.isInteger(age) || age < 20 || age > 120)
    ) {
      return setError("年齢は20〜120の範囲で入力してください。");
    }

    if (
      readAccounts().some(
        (item) => item.username.toLowerCase() === username.toLowerCase()
      )
    ) {
      return setError("このユーザーネームはすでに使われています。");
    }

    setLoading(true);

    try {
      const result = await createUserWithEmailAndPassword(
        auth,
        email,
        form.password
      );

      const profileDoc = isBusiness
        ? {
            email: result.user.email,
            username,
            displayName: businessName,
            accountType: "business",
            businessName,
            businessCategory: form.businessCategory,
            businessLocation,
            businessWebsite: form.businessWebsite.trim(),
            businessDescription,
            handledVarietals: form.handledVarietals,
            handledRegions: form.handledRegions,
            handledWineTypes: form.handledWineTypes,
            verificationStatus: "pending",
            verificationSubmittedAt: new Date(),
            profileImage: "",
            createdAt: new Date(),
          }
        : {
            email: result.user.email,
            username,
            displayName: username,
            accountType: "personal",
            age,
            gender: form.gender || null,
            location: "神戸",
            comment: "関係性の名前は、飲みながらゆっくり決めたい",
            profileImage: "",
            createdAt: new Date(),
          };

      await setDoc(doc(db, "users", result.user.uid), profileDoc);
      ensureStoredAccount(result.user, { username, displayName: profileDoc.displayName, age, gender: form.gender || null });
      onSignUpSuccess(form.accountType);
    } catch (error) {
      console.error("Firebase signup error:", error);

      if (error.code === "auth/email-already-in-use") {
        setError("このメールアドレスはすでに登録されています。");
      } else if (error.code === "auth/invalid-email") {
        setError("メールアドレスの形式が正しくありません。");
      } else if (error.code === "auth/weak-password") {
        setError("パスワードが弱すぎます。8文字以上で設定してください。");
      } else {
        setError("アカウントを作成できませんでした。");
      }
    } finally {
      setLoading(false);
    }
  };



  const login = async (event) => {
    event.preventDefault();

    const identifier = form.identifier.trim().toLowerCase();

    if (!identifier || !form.password) {
      return setError("ログイン情報を入力してください。");
    }

    if (!identifier.includes("@")) {
      return setError(
        "現在はメールアドレスでログインしてください。"
      );
    }

    setLoading(true);

    try {
      // ログイン成功後のuser stateの更新はApp.jsx側のonAuthStateChangedが
      // Firebaseの認証状態を見て行う（ローカルキャッシュの用意も含む）。
      await signInWithEmailAndPassword(auth, identifier, form.password);
    } catch (error) {
      console.error("Firebase login error:", error);

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        setError(
          "メールアドレスまたはパスワードが違います。"
        );
      } else if (error.code === "auth/invalid-email") {
        setError("メールアドレスの形式が正しくありません。");
      } else {
        setError("ログインできませんでした。");
      }
    } finally {
      setLoading(false);
    }
  };
  const resetPassword = async () => {
    const email = form.identifier.trim();

    if (!email) {
      return setError("メールアドレスを入力してください。");
    }

    try {
      await sendPasswordResetEmail(auth, email);
      setError("パスワード再設定メールを送信しました。");
    } catch (error) {
      console.error(error);

      if (error.code === "auth/invalid-email") {
        setError("メールアドレスの形式が正しくありません。");
      } else if (error.code === "auth/user-not-found") {
        setError("このメールアドレスは登録されていません。");
      } else {
        setError("メールを送信できませんでした。");
      }
    }
  };


  const primaryButton = {
    width: "100%", border: "none", borderRadius: 10, padding: "13px 18px",
    background: `linear-gradient(180deg, ${T.bordeaux}, ${T.bordeauxDeep})`,
    color: T.parchment, cursor: loading ? "wait" : "pointer", fontFamily: "'Shippori Mincho', serif",
    fontSize: 13, letterSpacing: "0.18em", boxShadow: "0 8px 24px rgba(142,59,84,0.24)",
  };

  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 50, background: `radial-gradient(100% 55% at 50% 0%, ${T.ink3}, ${T.ink} 65%)`, overflowY: "auto" }}>
      <div style={{ minHeight: "100%", boxSizing: "border-box", padding: "42px 28px 34px", display: "flex", flexDirection: "column" }}>
        <button type="button" onClick={() => changeView("welcome")} aria-label="前の画面へ" style={{ alignSelf: "flex-start", visibility: view === "welcome" ? "hidden" : "visible", border: "none", background: "transparent", color: T.parchDim, padding: "0 0 18px", cursor: "pointer", fontSize: 12 }}>← 戻る</button>

        <div style={{ textAlign: "center", marginTop: view === "welcome" ? 90 : 0, marginBottom: view === "welcome" ? 54 : 30 }}>
          <p style={{ color: T.gold, fontSize: 9.5, letterSpacing: "0.32em", margin: "0 0 13px" }}>WELCOME TO</p>
          <h1 style={{ color: T.parchment, fontFamily: "'Shippori Mincho', serif", fontSize: view === "welcome" ? 35 : 25, letterSpacing: "0.45em", textIndent: "0.45em", margin: 0 }}>Vinèa</h1>
          <div style={{ width: 34, height: 1, margin: "18px auto", background: `linear-gradient(90deg, transparent, ${T.gold}, transparent)` }} />
          <p style={{ color: T.parchDim, fontFamily: "'Shippori Mincho', serif", fontSize: 12, letterSpacing: "0.12em", lineHeight: 1.9, margin: 0 }}>
            {view === "welcome" ? "あなたの感性から、物語をはじめる。" : view === "signup" ? "あなたの畑をつくる。" : "ふたたび、余韻の中へ。"}
          </p>
        </div>

        {view === "welcome" && (
          <div style={{ marginTop: "auto" }}>
            <button type="button" onClick={() => changeView("signup")} style={primaryButton}>アカウントをつくる</button>
            <button type="button" onClick={() => changeView("login")} style={{ ...primaryButton, marginTop: 12, background: "rgba(240,233,222,0.03)", border: "1px solid rgba(201,169,106,0.45)", color: T.gold, boxShadow: "none" }}>ログイン</button>
            <p style={{ color: T.parchDim, fontSize: 9.5, textAlign: "center", lineHeight: 1.8, margin: "18px 0 0" }}>20歳以上の方を対象としたサービスです</p>
          </div>
        )}

        {view === "signup" && (
          <form onSubmit={signup} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <span style={{ display: "block", color: T.parchment, fontSize: 11.5, letterSpacing: "0.08em", marginBottom: 7 }}>アカウントの種類</span>
              <div style={{ display: "flex", gap: 8 }}>
                {[{ id: "personal", label: "個人" }, { id: "business", label: "事業者" }].map((option) => {
                  const active = form.accountType === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setForm((current) => ({ ...current, accountType: option.id }))}
                      style={{
                        flex: 1, border: active ? `1px solid ${T.gold}` : "1px solid rgba(240,233,222,0.14)",
                        borderRadius: 10, padding: "11px 0", background: active ? "rgba(201,169,106,0.12)" : "rgba(46,33,48,0.5)",
                        color: active ? T.gold : T.parchDim, fontFamily: "'Zen Kaku Gothic New', sans-serif", fontSize: 12.5, cursor: "pointer",
                      }}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <Field label="メールアドレス"><input style={inputStyle} type="email" autoComplete="email" value={form.email} onChange={update("email")} placeholder="you@example.com" /></Field>
            <Field label="ユーザーネーム" hint="英数字のみ・2文字以上。プロフィール名は後から変更できます"><input style={inputStyle} autoComplete="username" value={form.username} onChange={update("username")} placeholder="例：Vinea23" maxLength={24} pattern="[A-Za-z0-9]{2,}" /></Field>
            <Field label="パスワード" hint="8文字以上"><input style={inputStyle} type="password" autoComplete="new-password" value={form.password} onChange={update("password")} placeholder="8文字以上" /></Field>

            {form.accountType === "personal" ? (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="年齢" optional><input style={inputStyle} type="number" inputMode="numeric" min="20" max="120" value={form.age} onChange={update("age")} placeholder="20歳以上" /></Field>
                <Field label="性別" optional><select style={{ ...inputStyle, appearance: "none" }} value={form.gender} onChange={update("gender")}><option value="">選択しない</option><option value="女性">女性</option><option value="男性">男性</option><option value="ノンバイナリー">ノンバイナリー</option><option value="その他">その他</option></select></Field>
              </div>
            ) : (
              <>
                <Field label="事業者名"><input style={inputStyle} value={form.businessName} onChange={update("businessName")} placeholder="例：〇〇ワインショップ" maxLength={40} /></Field>
                <Field label="業種"><select style={{ ...inputStyle, appearance: "none" }} value={form.businessCategory} onChange={update("businessCategory")}><option value="">選択してください</option>{BUSINESS_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select></Field>
                <Field label="所在地"><input style={inputStyle} value={form.businessLocation} onChange={update("businessLocation")} placeholder="例：東京都渋谷区" maxLength={60} /></Field>
                <Field label="公式サイト" optional><input style={inputStyle} type="url" value={form.businessWebsite} onChange={update("businessWebsite")} placeholder="https://" /></Field>
                <Field label="事業者情報" hint="どんな事業者か、Vinèaでどんなことをしたいかを書いてください"><textarea style={{ ...inputStyle, resize: "none" }} rows={3} maxLength={300} value={form.businessDescription} onChange={update("businessDescription")} placeholder="例：フランスの自然派ワインを中心に取り扱うインポーターです。" /></Field>
                <div>
                  <span style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 7 }}>
                    <span style={{ color: T.parchment, fontSize: 11.5, letterSpacing: "0.08em" }}>取扱・得意な品種</span>
                    <span style={{ color: T.parchDim, fontSize: 9.5 }}>任意・後から追加できます</span>
                  </span>
                  <EditableChips label="品種" values={form.handledVarietals} onChange={(values) => setForm((current) => ({ ...current, handledVarietals: values }))} suggestions={FAVORITE_VARIETALS} limit={6} />
                </div>
                <div>
                  <span style={{ display: "block", color: T.parchment, fontSize: 11.5, letterSpacing: "0.08em", marginBottom: 7 }}>得意な産地</span>
                  <EditableChips label="産地" values={form.handledRegions} onChange={(values) => setForm((current) => ({ ...current, handledRegions: values }))} suggestions={FAVORITE_REGIONS} limit={6} />
                </div>
                <div>
                  <span style={{ display: "block", color: T.parchment, fontSize: 11.5, letterSpacing: "0.08em", marginBottom: 7 }}>取扱ワインタイプ</span>
                  <EditableChips label="タイプ" values={form.handledWineTypes} onChange={(values) => setForm((current) => ({ ...current, handledWineTypes: values }))} suggestions={WINE_TYPE_OPTIONS} limit={5} />
                </div>
                <p style={{ color: T.parchDim, fontSize: 9.5, lineHeight: 1.8, margin: 0 }}>登録後、Vinèa運営が内容を確認します。確認が完了すると認証済み事業者として表示されます（数日かかる場合があります）。</p>
              </>
            )}

            {error && <p role="alert" style={{ color: "#DCA0AE", fontSize: 11, lineHeight: 1.7, margin: 0 }}>{error}</p>}
            <button disabled={loading} style={primaryButton}>{loading ? "準備しています…" : "登録して、はじめる"}</button>
          </form>
        )}

        {view === "login" && (
          <form onSubmit={login} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Field label="ユーザーネーム または メールアドレス"><input style={inputStyle} autoComplete="username" value={form.identifier} onChange={update("identifier")} placeholder="username / you@example.com" /></Field>
            <Field label="パスワード"><input style={inputStyle} type="password" autoComplete="current-password" value={form.password} onChange={update("password")} placeholder="パスワード" /></Field>
            {error && <p role="alert" style={{ color: "#DCA0AE", fontSize: 11, lineHeight: 1.7, margin: 0 }}>{error}</p>}
            {message && (
              <p
                role="status"
                style={{
                  color: "#8A6B3D",
                  fontSize: 11,
                  lineHeight: 1.7,
                  margin: 0,
                }}
              >
                {message}
              </p>
            )}
            <button disabled={loading} style={primaryButton}>{loading ? "ログインしています…" : "ログイン"}</button>
            <button
              type="button"
              onClick={resetPassword}
              style={{
                border: "none",
                background: "transparent",
                color: T.parchDim,
                fontSize: 10.5,
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              パスワードをお忘れですか？
            </button>
            <button type="button" onClick={() => changeView("signup")} style={{ border: "none", background: "transparent", color: T.gold, fontSize: 10.5, cursor: "pointer", padding: 6 }}>はじめての方はアカウント作成へ</button>
          </form>
        )}
      </div>
    </div>
  );
}
