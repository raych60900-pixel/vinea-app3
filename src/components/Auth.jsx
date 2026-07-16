import React, { useState } from "react";
import { T } from "../utils/tokens";

const ACCOUNTS_KEY = "vinea.accounts";
const SESSION_KEY = "vinea.session";
const DEFAULT_NOTIFICATIONS = { cheers: true, messages: true, announcements: true };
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

const bytesToHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

const hashPassword = async (password, salt) => {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest));
};

export const getStoredSession = () => {
  try {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const account = readAccounts().find((item) => item.id === id);
    return account ? {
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
      blockedByCount: account.blockedByCount ?? DEFAULT_PROFILE.blockedByCount,
      followingUserIds: account.followingUserIds ?? DEFAULT_PROFILE.followingUserIds,
      followerUserIds: account.followerUserIds ?? DEFAULT_PROFILE.followerUserIds,
    } : null;
  } catch {
    return null;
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
  try {
    const accounts = readAccounts();
    const index = accounts.findIndex((item) => item.id === id);
    if (index < 0) return { ok: false, reason: "not-found" };
    const account = accounts[index];
    const currentHash = await hashPassword(currentPassword, account.salt);
    if (currentHash !== account.passwordHash) return { ok: false, reason: "incorrect-password" };
    if (accounts.some((item) => item.id !== id && item.email === email)) {
      return { ok: false, reason: "duplicate-email" };
    }

    let passwordUpdate = {};
    if (newPassword) {
      const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
      passwordUpdate = { salt, passwordHash: await hashPassword(newPassword, salt) };
    }
    accounts[index] = { ...account, email, ...passwordUpdate };
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return { ok: true };
  } catch {
    return { ok: false, reason: "storage" };
  }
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

export default function Auth({ onAuthenticated }) {
  const [view, setView] = useState("welcome");
  const [form, setForm] = useState({ email: "", password: "", age: "", gender: "", username: "", identifier: "" });
  const [error, setError] = useState("");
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
    const email = form.email.trim().toLowerCase();
    const username = form.username.trim();
    const age = form.age ? Number(form.age) : null;

    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("有効なメールアドレスを入力してください。");
    if (!/^[A-Za-z0-9]{2,}$/.test(username)) return setError("ユーザーネームは英数字のみ、2文字以上で入力してください。");
    if (form.password.length < 8) return setError("パスワードは8文字以上で設定してください。");
    if (age !== null && (!Number.isInteger(age) || age < 20 || age > 120)) return setError("年齢は20〜120の範囲で入力してください。");

    const accounts = readAccounts();
    if (accounts.some((item) => item.email === email)) return setError("このメールアドレスはすでに登録されています。");
    if (accounts.some((item) => item.username.toLowerCase() === username.toLowerCase())) return setError("このユーザーネームはすでに使われています。");

    setLoading(true);
    try {
      const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
      const account = {
        id: crypto.randomUUID(),
        email,
        username,
        displayName: username,
        notifications: DEFAULT_NOTIFICATIONS,
        ...DEFAULT_PROFILE,
        age,
        gender: form.gender || null,
        salt,
        passwordHash: await hashPassword(form.password, salt),
      };
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
      localStorage.setItem(SESSION_KEY, account.id);
      onAuthenticated({ id: account.id, username, displayName: username, email, notifications: DEFAULT_NOTIFICATIONS, ...DEFAULT_PROFILE }, true);
    } catch {
      setError("アカウントを保存できませんでした。ブラウザの設定をご確認ください。");
    } finally {
      setLoading(false);
    }
  };

  const login = async (event) => {
    event.preventDefault();
    const identifier = form.identifier.trim().toLowerCase();
    if (!identifier || !form.password) return setError("ログイン情報を入力してください。");

    setLoading(true);
    try {
      const account = readAccounts().find(
        (item) => item.email === identifier || item.username.toLowerCase() === identifier,
      );
      const passwordHash = account ? await hashPassword(form.password, account.salt) : "";
      if (!account || account.passwordHash !== passwordHash) {
        setError("ユーザーネーム／メールアドレス、またはパスワードが違います。");
        return;
      }
      localStorage.setItem(SESSION_KEY, account.id);
      onAuthenticated({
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
        blockedByCount: account.blockedByCount ?? DEFAULT_PROFILE.blockedByCount,
        followingUserIds: account.followingUserIds ?? DEFAULT_PROFILE.followingUserIds,
        followerUserIds: account.followerUserIds ?? DEFAULT_PROFILE.followerUserIds,
      }, false);
    } catch {
      setError("ログインできませんでした。もう一度お試しください。");
    } finally {
      setLoading(false);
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
            <Field label="メールアドレス"><input style={inputStyle} type="email" autoComplete="email" value={form.email} onChange={update("email")} placeholder="you@example.com" /></Field>
            <Field label="ユーザーネーム" hint="英数字のみ・2文字以上。プロフィール名は後から変更できます"><input style={inputStyle} autoComplete="username" value={form.username} onChange={update("username")} placeholder="例：Vinea23" maxLength={24} pattern="[A-Za-z0-9]{2,}" /></Field>
            <Field label="パスワード" hint="8文字以上"><input style={inputStyle} type="password" autoComplete="new-password" value={form.password} onChange={update("password")} placeholder="8文字以上" /></Field>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="年齢" optional><input style={inputStyle} type="number" inputMode="numeric" min="20" max="120" value={form.age} onChange={update("age")} placeholder="20歳以上" /></Field>
              <Field label="性別" optional><select style={{ ...inputStyle, appearance: "none" }} value={form.gender} onChange={update("gender")}><option value="">選択しない</option><option value="女性">女性</option><option value="男性">男性</option><option value="ノンバイナリー">ノンバイナリー</option><option value="その他">その他</option></select></Field>
            </div>
            {error && <p role="alert" style={{ color: "#DCA0AE", fontSize: 11, lineHeight: 1.7, margin: 0 }}>{error}</p>}
            <button disabled={loading} style={primaryButton}>{loading ? "準備しています…" : "登録して、はじめる"}</button>
          </form>
        )}

        {view === "login" && (
          <form onSubmit={login} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Field label="ユーザーネーム または メールアドレス"><input style={inputStyle} autoComplete="username" value={form.identifier} onChange={update("identifier")} placeholder="username / you@example.com" /></Field>
            <Field label="パスワード"><input style={inputStyle} type="password" autoComplete="current-password" value={form.password} onChange={update("password")} placeholder="パスワード" /></Field>
            {error && <p role="alert" style={{ color: "#DCA0AE", fontSize: 11, lineHeight: 1.7, margin: 0 }}>{error}</p>}
            <button disabled={loading} style={primaryButton}>{loading ? "ログインしています…" : "ログイン"}</button>
            <button type="button" onClick={() => changeView("signup")} style={{ border: "none", background: "transparent", color: T.gold, fontSize: 10.5, cursor: "pointer", padding: 6 }}>はじめての方はアカウント作成へ</button>
          </form>
        )}
      </div>
    </div>
  );
}
