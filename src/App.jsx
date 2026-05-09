import { useState, useEffect, useRef, useCallback } from "react";

// ── Supabase client (inline for this demo) ──────────────────────────────────
const SUPABASE_URL = "https://fzzphlfxuiyjqcjprzri.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ6enBobGZ4dWl5anFjanByenJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxMDU4OTYsImV4cCI6MjA5MzY4MTg5Nn0.mbdX9WaWOSthBemvFCoz3SrzV0wdqOpyvM-C_2BILJk";

// Lightweight Supabase fetch helper (no npm needed for demo)
const sb = {
  async signUp(email, password, username) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": SUPABASE_ANON_KEY },
      body: JSON.stringify({ email, password, data: { username } })
    });
    return res.json();
  },
  async signIn(email, password) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": SUPABASE_ANON_KEY },
      body: JSON.stringify({ email, password })
    });
    return res.json();
  },
  async signOut(token) {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${token}` }
    });
  },
  async getProfile(userId, token) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${userId}&select=*`, {
      headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${token}` }
    });
    const data = await res.json();
    return data[0];
  },
  async upsertProfile(profile, token) {
    await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates"
      },
      body: JSON.stringify(profile)
    });
  },
  async saveWorkout(workout, token) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/workouts`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
        "Prefer": "return=representation"
      },
      body: JSON.stringify(workout)
    });
    return res.json();
  },
  async getWorkouts(userId, token) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/workouts?user_id=eq.${userId}&order=created_at.desc&limit=10`, {
      headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${token}` }
    });
    return res.json();
  },
  async getSquad(userId, token) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/squad?or=(user_id.eq.${userId},friend_id.eq.${userId})&status=eq.connected&select=*`, {
      headers: { "apikey": SUPABASE_ANON_KEY, "Authorization": `Bearer ${token}` }
    });
    return res.json();
  },
  async sendFriendRequest(userId, friendId, token) {
    await fetch(`${SUPABASE_URL}/rest/v1/squad`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ user_id: userId, friend_id: friendId, status: "pending" })
    });
  },
  async acceptFriendRequest(squadId, token) {
    await fetch(`${SUPABASE_URL}/rest/v1/squad?id=eq.${squadId}`, {
      method: "PATCH",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ status: "connected" })
    });
  },
  async updateFocusMode(userId, focusMode, token) {
    await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${userId}`, {
      method: "PATCH",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ focus_mode: focusMode })
    });
  }
};

// ─── TRANSLATIONS ─────────────────────────────────────────────────────────
const LANGS = {
  en: {
    flag: "🇬🇧", label: "English",
    greeting: "Good Morning", tagline: "Let's Get Moving!",
    home: "Home", train: "Train", squad: "Squad", stats: "Stats",
    focusMode: "Focus Mode", exitFocus: "Exit Focus Mode",
    focusDesc: "No distractions. Just you.", focusPaused: "Friend updates are paused.",
    sessionActive: "SESSION ACTIVE", startSession: "START SESSION", ready: "Ready?",
    pause: "Pause", start: "Start", thisWeek: "This Week",
    calories: "Calories", duration: "Duration", exercises: "Exercises", friendsActive: "Active Friends",
    quickStart: "Quick Start", upperBody: "Upper Body", lowerBody: "Lower Body",
    corePower: "Core Power", cardioBurn: "Cardio Burn",
    squadActivity: "Squad Activity", seeAll: "See All →",
    needFocus: "Need to focus?", focusCta: "Enable Focus Mode to pause squad updates.",
    goFocus: "Go Focus", connected: "Connected", suggested: "People You May Know",
    connect: "Connect", notNow: "Not Now", connectInfo: "Connect to see each other's workout progress.",
    yourProgress: "Your Progress", keepCrushing: "Keep crushing it 💪",
    workouts: "Workouts", streak: "Streak", active: "Active",
    musclesWeek: "Muscles This Week", leaderboard: "Squad Leaderboard",
    progress: "Progress", sets: "sets", reps: "reps", sec: "sec",
    workoutComplete: "Workout Complete!", squadNotified: "Your squad has been notified!",
    upper: "Upper", lower: "Lower", core: "Core", cardio: "Cardio",
    focused: "Focused", resting: "Resting", offline: "Offline", online: "Active",
    readiness: "Readiness", fatigue: "Fatigue", formTip: "Form Tip",
    adaptive: "Adaptive Load", highFatigue: "High fatigue — consider lighter weights today.",
    formReminder: "Keep your core tight and back straight.",
    dayStreak: "Day Streak", personalBest: "Personal Best", today: "today",
    language: "Language", signUp: "Sign Up", signIn: "Sign In", signOut: "Sign Out",
    email: "Email", password: "Password", username: "Username",
    createAccount: "Create Account", alreadyHave: "Already have an account?",
    noAccount: "Don't have an account?", saving: "Saving...", saved: "Saved ✓",
    loading: "Loading...", error: "Something went wrong. Try again.",
    welcomeBack: "Welcome back", letsGo: "Let's crush it today!",
  },
  fr: {
    flag: "🇫🇷", label: "Français",
    greeting: "Bonjour", tagline: "En Avant !",
    home: "Accueil", train: "Entraîner", squad: "Équipe", stats: "Stats",
    focusMode: "Mode Focus", exitFocus: "Quitter le Focus",
    focusDesc: "Zéro distraction. Juste toi.", focusPaused: "Mises à jour en pause.",
    sessionActive: "SESSION ACTIVE", startSession: "DÉMARRER", ready: "Prêt ?",
    pause: "Pause", start: "Démarrer", thisWeek: "Cette Semaine",
    calories: "Calories", duration: "Durée", exercises: "Exercices", friendsActive: "Amis actifs",
    quickStart: "Démarrage Rapide", upperBody: "Haut du Corps", lowerBody: "Bas du Corps",
    corePower: "Gainage", cardioBurn: "Cardio",
    squadActivity: "Activité Équipe", seeAll: "Voir Tout →",
    needFocus: "Besoin de focus ?", focusCta: "Activer le mode focus pour suspendre les mises à jour.",
    goFocus: "Focus", connected: "Connectés", suggested: "Suggestions",
    connect: "Connecter", notNow: "Pas maintenant", connectInfo: "Connectez-vous pour voir vos progrès mutuels.",
    yourProgress: "Vos Progrès", keepCrushing: "Continue comme ça 💪",
    workouts: "Séances", streak: "Série", active: "Actif",
    musclesWeek: "Muscles Cette Semaine", leaderboard: "Classement Équipe",
    progress: "Progression", sets: "séries", reps: "rép.", sec: "sec",
    workoutComplete: "Séance Terminée !", squadNotified: "Ton équipe a été notifiée !",
    upper: "Haut", lower: "Bas", core: "Gainage", cardio: "Cardio",
    focused: "Focalisé", resting: "Repos", offline: "Hors ligne", online: "Actif",
    readiness: "Forme", fatigue: "Fatigue", formTip: "Conseil Forme",
    adaptive: "Charge Adaptative", highFatigue: "Fatigue élevée — envisage un poids plus léger.",
    formReminder: "Garde le ventre serré et le dos droit.",
    dayStreak: "Jours de Suite", personalBest: "Record", today: "aujourd'hui",
    language: "Langue", signUp: "S'inscrire", signIn: "Se connecter", signOut: "Déconnexion",
    email: "Email", password: "Mot de passe", username: "Nom d'utilisateur",
    createAccount: "Créer un compte", alreadyHave: "Déjà un compte ?",
    noAccount: "Pas de compte ?", saving: "Sauvegarde...", saved: "Sauvegardé ✓",
    loading: "Chargement...", error: "Une erreur s'est produite. Réessayez.",
    welcomeBack: "Bon retour", letsGo: "On écrase tout aujourd'hui !",
  },
  es: {
    flag: "🇪🇸", label: "Español",
    greeting: "Buenos Días", tagline: "¡A Moverse!",
    home: "Inicio", train: "Entrenar", squad: "Equipo", stats: "Stats",
    focusMode: "Modo Enfoque", exitFocus: "Salir del Enfoque",
    focusDesc: "Sin distracciones. Solo tú.", focusPaused: "Actualizaciones pausadas.",
    sessionActive: "SESIÓN ACTIVA", startSession: "INICIAR", ready: "¿Listo?",
    pause: "Pausa", start: "Iniciar", thisWeek: "Esta Semana",
    calories: "Calorías", duration: "Duración", exercises: "Ejercicios", friendsActive: "Amigos activos",
    quickStart: "Inicio Rápido", upperBody: "Tren Superior", lowerBody: "Tren Inferior",
    corePower: "Core", cardioBurn: "Cardio",
    squadActivity: "Actividad del Equipo", seeAll: "Ver Todo →",
    needFocus: "¿Necesitas enfocarte?", focusCta: "Activa el Modo Enfoque para pausar notificaciones.",
    goFocus: "Enfocar", connected: "Conectados", suggested: "Personas que quizás conozcas",
    connect: "Conectar", notNow: "Ahora no", connectInfo: "Conecta para ver el progreso mutuo.",
    yourProgress: "Tu Progreso", keepCrushing: "¡Sigue así! 💪",
    workouts: "Sesiones", streak: "Racha", active: "Activo",
    musclesWeek: "Músculos Esta Semana", leaderboard: "Clasificación del Equipo",
    progress: "Progreso", sets: "series", reps: "reps", sec: "seg",
    workoutComplete: "¡Entreno Completo!", squadNotified: "¡Tu equipo ha sido notificado!",
    upper: "Superior", lower: "Inferior", core: "Core", cardio: "Cardio",
    focused: "Enfocado", resting: "Descansando", offline: "Sin conexión", online: "Activo",
    readiness: "Forma", fatigue: "Fatiga", formTip: "Consejo de Forma",
    adaptive: "Carga Adaptativa", highFatigue: "Alta fatiga — considera pesos más ligeros.",
    formReminder: "Mantén el core apretado y la espalda recta.",
    dayStreak: "Días Seguidos", personalBest: "Récord Personal", today: "hoy",
    language: "Idioma", signUp: "Registrarse", signIn: "Iniciar sesión", signOut: "Cerrar sesión",
    email: "Correo", password: "Contraseña", username: "Nombre de usuario",
    createAccount: "Crear cuenta", alreadyHave: "¿Ya tienes cuenta?",
    noAccount: "¿No tienes cuenta?", saving: "Guardando...", saved: "Guardado ✓",
    loading: "Cargando...", error: "Algo salió mal. Inténtalo de nuevo.",
    welcomeBack: "Bienvenido de nuevo", letsGo: "¡Hoy lo damos todo!",
  },
  pt: {
    flag: "🇧🇷", label: "Português",
    greeting: "Bom Dia", tagline: "Vamos Nessa!",
    home: "Início", train: "Treinar", squad: "Equipe", stats: "Stats",
    focusMode: "Modo Foco", exitFocus: "Sair do Foco",
    focusDesc: "Sem distrações. Só você.", focusPaused: "Atualizações pausadas.",
    sessionActive: "SESSÃO ATIVA", startSession: "INICIAR", ready: "Pronto?",
    pause: "Pausar", start: "Iniciar", thisWeek: "Esta Semana",
    calories: "Calorias", duration: "Duração", exercises: "Exercícios", friendsActive: "Amigos ativos",
    quickStart: "Início Rápido", upperBody: "Membros Superiores", lowerBody: "Membros Inferiores",
    corePower: "Core", cardioBurn: "Cardio",
    squadActivity: "Atividade da Equipe", seeAll: "Ver Tudo →",
    needFocus: "Precisa de foco?", focusCta: "Ative o Modo Foco para pausar notificações.",
    goFocus: "Focar", connected: "Conectados", suggested: "Pessoas que você pode conhecer",
    connect: "Conectar", notNow: "Agora não", connectInfo: "Conecte-se para ver o progresso mútuo.",
    yourProgress: "Seu Progresso", keepCrushing: "Continue arrasando! 💪",
    workouts: "Treinos", streak: "Sequência", active: "Ativo",
    musclesWeek: "Músculos Esta Semana", leaderboard: "Ranking da Equipe",
    progress: "Progresso", sets: "séries", reps: "reps", sec: "seg",
    workoutComplete: "Treino Concluído!", squadNotified: "Sua equipe foi notificada!",
    upper: "Superior", lower: "Inferior", core: "Core", cardio: "Cardio",
    focused: "Focado", resting: "Descansando", offline: "Offline", online: "Ativo",
    readiness: "Prontidão", fatigue: "Fadiga", formTip: "Dica de Forma",
    adaptive: "Carga Adaptativa", highFatigue: "Alta fadiga — considere pesos mais leves.",
    formReminder: "Mantenha o core firme e as costas retas.",
    dayStreak: "Dias Seguidos", personalBest: "Recorde Pessoal", today: "hoje",
    language: "Idioma", signUp: "Cadastrar", signIn: "Entrar", signOut: "Sair",
    email: "Email", password: "Senha", username: "Nome de usuário",
    createAccount: "Criar conta", alreadyHave: "Já tem uma conta?",
    noAccount: "Não tem conta?", saving: "Salvando...", saved: "Salvo ✓",
    loading: "Carregando...", error: "Algo deu errado. Tente novamente.",
    welcomeBack: "Bem-vindo de volta", letsGo: "Hoje a gente arrasa!",
  },
};

// ─── EXERCISE DATA ─────────────────────────────────────────────────────────
const EXERCISES = {
  Upper: [
    { name: "Push-Ups", sets: 3, reps: 15, emoji: "💪", color: "#FF6B6B", tip: "Keep elbows at 45°, core tight." },
    { name: "Pull-Ups", sets: 3, reps: 10, emoji: "🏋️", color: "#FF8E53", tip: "Full extension at the bottom." },
    { name: "Shoulder Press", sets: 3, reps: 12, emoji: "🔝", color: "#FFC93C", tip: "Don't arch your lower back." },
    { name: "Bicep Curls", sets: 3, reps: 15, emoji: "💥", color: "#FF6B6B", tip: "Slow on the way down." },
    { name: "Tricep Dips", sets: 3, reps: 12, emoji: "🤸", color: "#FF8E53", tip: "Keep shoulders down." },
  ],
  Lower: [
    { name: "Squats", sets: 4, reps: 20, emoji: "🦵", color: "#4ECDC4", tip: "Knees track over toes." },
    { name: "Lunges", sets: 3, reps: 12, emoji: "🚶", color: "#45B7D1", tip: "Front shin stays vertical." },
    { name: "Deadlifts", sets: 3, reps: 10, emoji: "🏆", color: "#96CEB4", tip: "Hinge at hips, neutral spine." },
    { name: "Calf Raises", sets: 4, reps: 25, emoji: "⬆️", color: "#4ECDC4", tip: "Full range of motion." },
    { name: "Glute Bridges", sets: 3, reps: 15, emoji: "🍑", color: "#45B7D1", tip: "Squeeze at the top." },
  ],
  Core: [
    { name: "Plank", sets: 3, reps: 60, emoji: "🧘", color: "#A29BFE", tip: "Hips level, breathe steadily." },
    { name: "Crunches", sets: 3, reps: 20, emoji: "🌀", color: "#FD79A8", tip: "Don't pull your neck." },
    { name: "Mountain Climbers", sets: 3, reps: 30, emoji: "⛰️", color: "#6C5CE7", tip: "Keep hips stable." },
    { name: "Russian Twists", sets: 3, reps: 20, emoji: "🌪️", color: "#A29BFE", tip: "Rotate from the torso." },
    { name: "Leg Raises", sets: 3, reps: 15, emoji: "🦿", color: "#FD79A8", tip: "Lower back stays flat." },
  ],
  Cardio: [
    { name: "Jumping Jacks", sets: 3, reps: 30, emoji: "🎉", color: "#FDCB6E", tip: "Land softly, arms full." },
    { name: "Burpees", sets: 3, reps: 10, emoji: "💦", color: "#E17055", tip: "Chest to floor each rep." },
    { name: "High Knees", sets: 3, reps: 30, emoji: "🏃", color: "#00B894", tip: "Drive with your arms." },
    { name: "Jump Rope", sets: 3, reps: 60, emoji: "🪢", color: "#FDCB6E", tip: "Wrists do the turning." },
    { name: "Box Jumps", sets: 3, reps: 12, emoji: "📦", color: "#E17055", tip: "Land with bent knees." },
  ],
};

const CAT_COLORS = { Upper: "#FF6B6B", Lower: "#4ECDC4", Core: "#A29BFE", Cardio: "#FDCB6E" };
const TAB_COLORS = { home: "#FF6B6B", train: "#4ECDC4", squad: "#FD79A8", stats: "#FDCB6E" };

// ─── HELPERS ──────────────────────────────────────────────────────────────
function Ring({ pct, color, size = 44, stroke = 4 }) {
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flexShrink: 0 }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1E1E2E" strokeWidth={stroke} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={circ * (1 - Math.min(pct,100)/100)}
        strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.7s ease" }} />
    </svg>
  );
}

function Bar({ level }) {
  const color = level < 40 ? "#00B894" : level < 70 ? "#FDCB6E" : "#FF6B6B";
  return (
    <div style={{ background: "#1E1E2E", borderRadius: 999, height: 6, overflow: "hidden" }}>
      <div style={{ height: "100%", borderRadius: 999, width: `${level}%`, background: color, transition: "width 0.6s ease" }} />
    </div>
  );
}

// ─── AUTH SCREEN ──────────────────────────────────────────────────────────
function AuthScreen({ onAuth, t }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      let result;
      if (isSignUp) {
        result = await sb.signUp(email, password, username);
        if (result.error) throw new Error(result.error.message);
        // After signup auto sign in
        result = await sb.signIn(email, password);
      } else {
        result = await sb.signIn(email, password);
      }
      if (result.error) throw new Error(result.error.message);
      onAuth(result);
    } catch (e) {
      setError(e.message || t.error);
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#07070F", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 28, fontFamily: "'Nunito', sans-serif", color: "#fff" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800;900&family=Fredoka+One&display=swap');*{box-sizing:border-box;margin:0;padding:0}.inp{width:100%;background:#0F0F1A;border:1.5px solid #1E1E2E;borderRadius:14px;padding:14px 16px;color:#fff;fontSize:14px;fontFamily:'Nunito',sans-serif;outline:none;transition:border 0.2s}.inp:focus{border-color:#4ECDC4}.btn{transition:all .18s cubic-bezier(.34,1.56,.64,1);cursor:pointer}.btn:hover{transform:scale(1.04)}.btn:active{transform:scale(.95)}`}</style>

      {/* Background blobs */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: -100, right: -80, width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle,#FF6B6B1A,transparent 70%)" }} />
        <div style={{ position: "absolute", bottom: 50, left: -80, width: 260, height: 260, borderRadius: "50%", background: "radial-gradient(circle,#A29BFE1A,transparent 70%)" }} />
      </div>

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 380 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>🏋️</div>
          <div style={{ fontSize: 32, fontWeight: 900, fontFamily: "'Fredoka One', cursive", background: "linear-gradient(90deg,#FF6B6B,#FFC93C,#4ECDC4)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>FitSquad</div>
          <div style={{ fontSize: 13, color: "#444", marginTop: 6, fontWeight: 600 }}>{isSignUp ? "Create your account" : `${t.welcomeBack} 👋`}</div>
        </div>

        {/* Form */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {isSignUp && (
            <input className="inp" placeholder={t.username} value={username} onChange={e => setUsername(e.target.value)}
              style={{ width: "100%", background: "#0F0F1A", border: "1.5px solid #1E1E2E", borderRadius: 14, padding: "14px 16px", color: "#fff", fontSize: 14, fontFamily: "'Nunito'", outline: "none" }} />
          )}
          <input className="inp" placeholder={t.email} value={email} onChange={e => setEmail(e.target.value)} type="email"
            style={{ width: "100%", background: "#0F0F1A", border: "1.5px solid #1E1E2E", borderRadius: 14, padding: "14px 16px", color: "#fff", fontSize: 14, fontFamily: "'Nunito'", outline: "none" }} />
          <input className="inp" placeholder={t.password} value={password} onChange={e => setPassword(e.target.value)} type="password"
            style={{ width: "100%", background: "#0F0F1A", border: "1.5px solid #1E1E2E", borderRadius: 14, padding: "14px 16px", color: "#fff", fontSize: 14, fontFamily: "'Nunito'", outline: "none" }} />

          {error && <div style={{ fontSize: 12, color: "#FF6B6B", fontWeight: 700, textAlign: "center", padding: "8px 0" }}>{error}</div>}

          <button className="btn" onClick={handleSubmit} disabled={loading}
            style={{ background: "linear-gradient(135deg,#4ECDC4,#45B7D1)", border: "none", borderRadius: 16, padding: "16px 0", color: "#fff", fontSize: 15, fontWeight: 900, fontFamily: "'Nunito'", boxShadow: "0 6px 20px #4ECDC444", opacity: loading ? 0.7 : 1 }}>
            {loading ? t.loading : isSignUp ? t.createAccount : t.signIn}
          </button>

          <div style={{ textAlign: "center", fontSize: 13, color: "#444", marginTop: 4 }}>
            {isSignUp ? t.alreadyHave : t.noAccount}{" "}
            <span onClick={() => { setIsSignUp(!isSignUp); setError(""); }} style={{ color: "#4ECDC4", fontWeight: 800, cursor: "pointer" }}>
              {isSignUp ? t.signIn : t.signUp}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────
export default function App() {
  const [lang, setLang] = useState("en");
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [session, setSession] = useState(null); // Supabase session
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState("home");
  const [cat, setCat] = useState("Upper");
  const [done, setDone] = useState({});
  const [focusMode, setFocusMode] = useState(false);
  const [squadData, setSquadData] = useState([]);
  const [workoutHistory, setWorkoutHistory] = useState([]);
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionTime, setSessionTime] = useState(0);
  const [fatigue, setFatigue] = useState(38);
  const [readiness, setReadiness] = useState(82);
  const [showNudge, setShowNudge] = useState(false);
  const [nudgeIdx, setNudgeIdx] = useState(0);
  const [showFormTip, setShowFormTip] = useState(null);
  const [connectModal, setConnectModal] = useState(null);
  const [activePlan, setActivePlan] = useState(null);
  const [saving, setSaving] = useState(false);
  const [weekLog, setWeekLog] = useState([
    {d:"Mon",ok:true},{d:"Tue",ok:false},{d:"Wed",ok:true},
    {d:"Thu",ok:false},{d:"Fri",ok:true},{d:"Sat",ok:false},{d:"Sun",ok:false}
  ]);
  const timerRef = useRef();
  const t = LANGS[lang];

  // ── Load profile & squad after login ──
  useEffect(() => {
    if (!session) return;
    const load = async () => {
      const p = await sb.getProfile(session.user.id, session.access_token);
      if (p) { setProfile(p); setFatigue(p.fatigue || 38); setReadiness(p.readiness || 82); }
      else {
        // Create profile on first login
        await sb.upsertProfile({ id: session.user.id, username: session.user.user_metadata?.username || "Athlete", avatar: "🧑‍💻", streak: 0, fatigue: 38, readiness: 82, focus_mode: false }, session.access_token);
        setProfile({ username: session.user.user_metadata?.username || "Athlete", streak: 0 });
      }
      const history = await sb.getWorkouts(session.user.id, session.access_token);
      if (Array.isArray(history)) setWorkoutHistory(history);
    };
    load();
  }, [session]);

  // ── Session timer ──
  useEffect(() => {
    if (sessionActive) { timerRef.current = setInterval(() => setSessionTime(s => s+1), 1000); }
    else clearInterval(timerRef.current);
    return () => clearInterval(timerRef.current);
  }, [sessionActive]);

  // ── Nudge ticker ──
  useEffect(() => {
    if (focusMode) return;
    const nudges = ["🔥 Alex just hit a PR!", "⚡ Sam finished cardio in 28 min!", "💪 Jordan crushed their core!", "🎯 You're almost done — keep going!"];
    const id = setInterval(() => {
      setNudgeIdx(i => (i+1) % nudges.length);
      setShowNudge(true);
      setTimeout(() => setShowNudge(false), 3800);
    }, 9000);
    return () => clearInterval(id);
  }, [focusMode]);

  const fmt = s => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  const doneCount = Object.values(done).filter(Boolean).length;
  const totalEx = EXERCISES[cat].length;

  const toggleEx = useCallback((key) => {
    setDone(p => ({ ...p, [key]: !p[key] }));
    setFatigue(f => Math.min(100, f+3));
  }, []);

  // ── Save workout to Supabase ──
  const saveWorkout = async () => {
    if (!session || doneCount === 0) return;
    setSaving(true);
    await sb.saveWorkout({
      user_id: session.user.id,
      category: cat,
      completed_exercises: doneCount,
      duration: sessionTime,
    }, session.access_token);
    // Update fatigue in profile
    await sb.upsertProfile({ id: session.user.id, fatigue, readiness }, session.access_token);
    const history = await sb.getWorkouts(session.user.id, session.access_token);
    if (Array.isArray(history)) setWorkoutHistory(history);
    setSaving(false);
  };

  // ── Focus mode ──
  const enterFocus = async () => {
    setFocusMode(true);
    if (!sessionActive) { setSessionActive(true); setSessionTime(0); }
    if (session) await sb.updateFocusMode(session.user.id, true, session.access_token);
  };
  const exitFocus = async () => {
    setFocusMode(false);
    if (session) await sb.updateFocusMode(session.user.id, false, session.access_token);
  };

  // ── Sign out ──
  const handleSignOut = async () => {
    if (session) await sb.signOut(session.access_token);
    setSession(null);
    setProfile(null);
    setDone({});
    setSessionActive(false);
    setSessionTime(0);
  };

  // ── Not logged in → show auth screen ──
  if (!session) return <AuthScreen onAuth={setSession} t={t} />;

  const nudges = ["🔥 Alex just hit a PR!", "⚡ Sam finished cardio in 28 min!", "💪 Jordan crushed their core!", "🎯 Keep going — almost done!"];

  // ── FOCUS OVERLAY ──
  if (focusMode) return (
    <div style={{ minHeight:"100vh", background:"#050508", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:24, padding:32, maxWidth:430, margin:"0 auto", fontFamily:"'Nunito',sans-serif", color:"#fff" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800;900&family=Fredoka+One&display=swap');*{box-sizing:border-box;margin:0;padding:0}@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}.float{animation:float 3s ease-in-out infinite}.btn{transition:all .18s ease;cursor:pointer}.btn:hover{transform:scale(1.05)}`}</style>
      <div style={{ fontSize:72 }} className="float">🎯</div>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:28, fontWeight:900, fontFamily:"'Fredoka One', cursive" }}>{t.focusMode}</div>
        <div style={{ fontSize:14, color:"#555", marginTop:6 }}>{t.focusDesc}</div>
      </div>
      <div style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:24, padding:"20px 40px", textAlign:"center" }}>
        <div style={{ fontSize:11, color:"#444", fontWeight:800, letterSpacing:2, textTransform:"uppercase", marginBottom:8 }}>{t.sessionActive}</div>
        <div style={{ fontSize:52, fontWeight:900, fontFamily:"'Fredoka One', cursive", color:"#4ECDC4" }}>{fmt(sessionTime)}</div>
      </div>
      <div style={{ fontSize:12, color:"#333", textAlign:"center", maxWidth:260, lineHeight:1.7 }}>{t.focusPaused}</div>
      <button className="btn" onClick={exitFocus} style={{ background:"linear-gradient(135deg,#FF6B6B,#FF8E53)", border:"none", borderRadius:18, padding:"16px 40px", color:"#fff", fontSize:15, fontWeight:900, fontFamily:"'Nunito'" }}>
        {t.exitFocus}
      </button>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:"#07070F", fontFamily:"'Nunito',sans-serif", color:"#fff", maxWidth:430, margin:"0 auto", position:"relative", overflow:"hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Fredoka+One&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:0}
        .btn{transition:all .18s cubic-bezier(.34,1.56,.64,1);cursor:pointer}
        .btn:hover{transform:scale(1.05) translateY(-1px)}
        .btn:active{transform:scale(.94)}
        .card{transition:all .22s cubic-bezier(.34,1.56,.64,1);cursor:pointer}
        .card:hover{transform:translateY(-3px) scale(1.01)}
        .card:active{transform:scale(.97)}
        @keyframes slideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pop{0%{transform:scale(.5);opacity:0}70%{transform:scale(1.1)}100%{transform:scale(1);opacity:1}}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
        @keyframes nudge{from{opacity:0;transform:translateY(-100%)}to{opacity:1;transform:translateY(0)}}
        .slide-up{animation:slideUp .35s ease forwards}
        .pop{animation:pop .3s ease forwards}
        .float-anim{animation:float 3s ease-in-out infinite}
        .pulse{animation:pulse 2s infinite}
        .nudge-enter{animation:nudge .4s ease forwards}
      `}</style>

      {/* Ambient blobs */}
      <div style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:0 }}>
        <div style={{ position:"absolute", top:-120, right:-80, width:320, height:320, borderRadius:"50%", background:"radial-gradient(circle,#FF6B6B1A,transparent 70%)" }} />
        <div style={{ position:"absolute", bottom:100, left:-100, width:280, height:280, borderRadius:"50%", background:"radial-gradient(circle,#A29BFE1A,transparent 70%)" }} />
      </div>

      {/* Nudge */}
      {showNudge && tab !== "squad" && (
        <div className="nudge-enter" style={{ position:"fixed", top:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:430, zIndex:40, background:"rgba(253,121,168,0.12)", backdropFilter:"blur(20px)", borderBottom:"1px solid rgba(253,121,168,0.15)", padding:"10px 20px", display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:7, height:7, borderRadius:"50%", background:"#FD79A8", flexShrink:0 }} className="pulse" />
          <div style={{ fontSize:13, fontWeight:700, color:"#FD79A8" }}>{nudges[nudgeIdx]}</div>
        </div>
      )}

      {/* Form tip modal */}
      {showFormTip && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:55, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }} onClick={() => setShowFormTip(null)}>
          <div className="pop" style={{ background:"#0F0F1A", border:"1px solid #A29BFE44", borderRadius:24, padding:24, maxWidth:320, textAlign:"center" }}>
            <div style={{ fontSize:40, marginBottom:12 }}>🧠</div>
            <div style={{ fontSize:14, fontWeight:800, color:"#A29BFE", marginBottom:8 }}>{t.formTip}</div>
            <div style={{ fontSize:15, fontWeight:700, color:"#fff", lineHeight:1.7 }}>{showFormTip}</div>
            <button className="btn" onClick={() => setShowFormTip(null)} style={{ marginTop:20, background:"#1E1E2E", border:"none", borderRadius:12, padding:"10px 28px", color:"#888", fontWeight:800, fontFamily:"'Nunito'", fontSize:13 }}>Got it ✓</button>
          </div>
        </div>
      )}

      {/* Language picker */}
      {showLangPicker && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.85)", zIndex:60, display:"flex", alignItems:"flex-end", justifyContent:"center" }} onClick={() => setShowLangPicker(false)}>
          <div className="pop" style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:"28px 28px 0 0", padding:28, width:"100%", maxWidth:430 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize:16, fontWeight:900, fontFamily:"'Fredoka One', cursive", marginBottom:20, textAlign:"center" }}>🌍 {t.language}</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
              {Object.entries(LANGS).map(([code, l]) => (
                <button key={code} className="btn" onClick={() => { setLang(code); setShowLangPicker(false); }}
                  style={{ background: lang===code ? "linear-gradient(135deg,#4ECDC4,#45B7D1)" : "#1A1A2E", border:"none", borderRadius:16, padding:"14px 16px", display:"flex", alignItems:"center", gap:10, cursor:"pointer", fontFamily:"'Nunito'" }}>
                  <span style={{ fontSize:22 }}>{l.flag}</span>
                  <span style={{ fontSize:13, fontWeight:800, color: lang===code ? "#fff" : "#888" }}>{l.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── HEADER ── */}
      <div style={{ position:"relative", zIndex:1, padding:"50px 20px 10px", display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
        <div>
          <div style={{ fontSize:11, color:"#444", fontWeight:800, letterSpacing:1.5, textTransform:"uppercase" }}>{t.greeting}, {profile?.username || "Athlete"} 👋</div>
          <div style={{ fontSize:26, fontWeight:900, fontFamily:"'Fredoka One', cursive", marginTop:4, background:"linear-gradient(90deg,#FF6B6B,#FFC93C,#4ECDC4,#A29BFE)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>{t.tagline}</div>
        </div>
        <div style={{ display:"flex", gap:8, alignItems:"center" }}>
          <button className="btn" onClick={() => setShowLangPicker(true)} style={{ background:"#1A1A2E", border:"1px solid #2A2A3E", borderRadius:14, padding:"8px 12px", fontSize:18, lineHeight:1, border:"none" }}>{LANGS[lang].flag}</button>
          <button className="btn" onClick={enterFocus} style={{ background:"#1A1A2E", border:"1px solid #2A2A3E", borderRadius:14, padding:"8px 11px", color:"#888", fontSize:11, fontWeight:800, fontFamily:"'Nunito'", lineHeight:1.5, border:"none" }}>🎯<br/>FOCUS</button>
          <button className="btn" onClick={handleSignOut} style={{ background:"#1A1A2E", border:"none", borderRadius:14, padding:"8px 12px", color:"#555", fontSize:11, fontWeight:800, fontFamily:"'Nunito'" }}>⏻</button>
          <div style={{ background:"linear-gradient(135deg,#FF6B6B,#FF8E53)", borderRadius:14, padding:"8px 12px", textAlign:"center", boxShadow:"0 4px 16px #FF6B6B44" }}>
            <div style={{ fontSize:18 }}>🔥</div>
            <div style={{ fontSize:11, fontWeight:900 }}>{profile?.streak || 0}d</div>
          </div>
        </div>
      </div>

      {/* ── SCROLL AREA ── */}
      <div style={{ position:"relative", zIndex:1, padding:"0 20px", paddingBottom:108, overflowY:"auto", maxHeight:"calc(100vh - 120px)" }}>

        {/* ════ HOME ════ */}
        {tab === "home" && (
          <div className="slide-up">
            {fatigue > 65 && (
              <div style={{ background:"rgba(255,107,107,0.1)", border:"1px solid rgba(255,107,107,0.25)", borderRadius:16, padding:"12px 16px", marginBottom:14, display:"flex", gap:12, alignItems:"center" }}>
                <div style={{ fontSize:22 }}>⚠️</div>
                <div style={{ fontSize:12, color:"#FF6B6B88", fontWeight:700, flex:1, lineHeight:1.6 }}><strong style={{ color:"#FF6B6B" }}>{t.adaptive}</strong> — {t.highFatigue}</div>
              </div>
            )}

            {/* Session bar */}
            <div style={{ background: sessionActive ? "linear-gradient(135deg,#4ECDC4,#45B7D1)" : "#0F0F1A", border: sessionActive ? "none" : "1px solid #1E1E2E", borderRadius:20, padding:"16px 20px", marginBottom:14, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div>
                <div style={{ fontSize:10, fontWeight:800, opacity:0.7, letterSpacing:1.5, textTransform:"uppercase" }}>{sessionActive ? t.sessionActive : t.startSession}</div>
                <div style={{ fontSize:28, fontWeight:900, fontFamily:"'Fredoka One', cursive", marginTop:2 }}>{sessionActive ? fmt(sessionTime) : t.ready}</div>
              </div>
              <button className="btn" onClick={() => { setSessionActive(s => !s); if (!sessionActive) setSessionTime(0); }}
                style={{ background: sessionActive ? "rgba(255,255,255,0.22)" : "linear-gradient(135deg,#4ECDC4,#45B7D1)", border:"none", borderRadius:14, padding:"11px 20px", color:"#fff", fontSize:13, fontWeight:900, fontFamily:"'Nunito'" }}>
                {sessionActive ? `⏸ ${t.pause}` : `▶ ${t.start}`}
              </button>
            </div>

            {/* Readiness & fatigue */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:14 }}>
              {[
                { label:t.readiness, val:readiness, color:"#00B894", icon:"😌", note:"Feeling good" },
                { label:t.fatigue, val:fatigue, color: fatigue>70?"#FF6B6B":fatigue>40?"#FDCB6E":"#00B894", icon:"⚡", note: fatigue>65?"High load":"Normal" },
              ].map(({ label, val, color, icon, note }) => (
                <div key={label} style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:18, padding:16 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
                    <span style={{ fontSize:11, color:"#444", fontWeight:800, textTransform:"uppercase", letterSpacing:1 }}>{label}</span>
                    <span style={{ fontSize:13, fontWeight:900, color }}>{val}%</span>
                  </div>
                  <Bar level={val} />
                  <div style={{ fontSize:11, color:"#444", marginTop:8 }}>{icon} {note}</div>
                </div>
              ))}
            </div>

            {/* Weekly log */}
            <div style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:20, padding:18, marginBottom:14 }}>
              <div style={{ fontSize:11, fontWeight:800, color:"#444", textTransform:"uppercase", letterSpacing:1.5, marginBottom:14 }}>{t.thisWeek}</div>
              <div style={{ display:"flex", justifyContent:"space-between" }}>
                {weekLog.map(({ d, ok }) => (
                  <div key={d} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
                    <button className="btn" onClick={() => setWeekLog(p => p.map(x => x.d===d?{...x,ok:!x.ok}:x))}
                      style={{ width:36, height:36, borderRadius:12, background: ok?"linear-gradient(135deg,#4ECDC4,#45B7D1)":"#1A1A2E", border:"none", color:"#fff", fontSize:14, cursor:"pointer", boxShadow: ok?"0 4px 12px #4ECDC455":"none" }}>
                      {ok?"✓":""}
                    </button>
                    <div style={{ fontSize:10, color:"#333", fontWeight:700 }}>{d}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:14 }}>
              {[
                { label:t.workouts, value: workoutHistory.length, emoji:"🏅", color:"#FDCB6E" },
                { label:t.duration, value: fmt(sessionTime), emoji:"⏱️", color:"#4ECDC4" },
                { label:t.exercises, value: doneCount, emoji:"✅", color:"#A29BFE" },
                { label:t.streak, value:`${profile?.streak||0}d`, emoji:"🔥", color:"#FF6B6B" },
              ].map(({ label, value, emoji, color }) => (
                <div key={label} style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:18, padding:16 }}>
                  <div style={{ fontSize:22 }}>{emoji}</div>
                  <div style={{ fontSize:26, fontWeight:900, fontFamily:"'Fredoka One', cursive", color, marginTop:6 }}>{value}</div>
                  <div style={{ fontSize:10, color:"#333", fontWeight:800, textTransform:"uppercase", letterSpacing:1, marginTop:2 }}>{label}</div>
                </div>
              ))}
            </div>

            {/* Quick start */}
            <div style={{ fontSize:11, fontWeight:800, color:"#444", textTransform:"uppercase", letterSpacing:1.5, marginBottom:12 }}>{t.quickStart}</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
              {[
                { label:t.upperBody, emoji:"💪", bg:"linear-gradient(135deg,#FF6B6B,#FF8E53)", c:"Upper" },
                { label:t.lowerBody, emoji:"🦵", bg:"linear-gradient(135deg,#4ECDC4,#45B7D1)", c:"Lower" },
                { label:t.corePower, emoji:"🌀", bg:"linear-gradient(135deg,#A29BFE,#FD79A8)", c:"Core" },
                { label:t.cardioBurn, emoji:"⚡", bg:"linear-gradient(135deg,#FDCB6E,#E17055)", c:"Cardio" },
              ].map(({ label, emoji, bg, c }) => (
                <div className="card" key={c} onClick={() => { setTab("train"); setCat(c); }}
                  style={{ background:bg, borderRadius:20, padding:18, boxShadow:"0 8px 24px rgba(0,0,0,0.4)" }}>
                  <div style={{ fontSize:28 }} className="float-anim">{emoji}</div>
                  <div style={{ fontSize:14, fontWeight:900, fontFamily:"'Fredoka One', cursive", marginTop:10 }}>{label}</div>
                  <div style={{ fontSize:11, opacity:0.75, marginTop:5 }}>5 {t.exercises}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ════ TRAIN ════ */}
        {tab === "train" && (
          <div className="slide-up">
            <div style={{ display:"flex", gap:8, overflowX:"auto", paddingBottom:8, marginBottom:16 }}>
              {Object.keys(EXERCISES).map(k => (
                <button key={k} className="btn" onClick={() => { setCat(k); setDone({}); }}
                  style={{ background: cat===k ? CAT_COLORS[k] : "#0F0F1A", border: cat===k?"none":"1px solid #1E1E2E", color: cat===k?"#fff":"#555", borderRadius:50, padding:"10px 22px", fontSize:13, fontWeight:800, cursor:"pointer", whiteSpace:"nowrap", fontFamily:"'Nunito'", boxShadow: cat===k?`0 4px 16px ${CAT_COLORS[k]}55`:"none" }}>
                  {t[k.toLowerCase()]}
                </button>
              ))}
            </div>

            <div style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:16, padding:16, marginBottom:16 }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
                <span style={{ fontSize:11, fontWeight:800, color:"#444", textTransform:"uppercase", letterSpacing:1 }}>{t.progress}</span>
                <span style={{ fontSize:12, fontWeight:900 }}>{doneCount}/{totalEx}</span>
              </div>
              <div style={{ background:"#1A1A2E", borderRadius:999, height:8, overflow:"hidden" }}>
                <div style={{ height:"100%", borderRadius:999, background:`linear-gradient(90deg,${CAT_COLORS[cat]},${CAT_COLORS[cat]}88)`, width:`${(doneCount/totalEx)*100}%`, transition:"width .5s ease", boxShadow:`0 0 10px ${CAT_COLORS[cat]}88` }} />
              </div>
            </div>

            <div style={{ background:"rgba(162,155,254,0.08)", border:"1px solid rgba(162,155,254,0.2)", borderRadius:14, padding:"11px 14px", marginBottom:14, display:"flex", gap:10, alignItems:"center" }}>
              <span style={{ fontSize:18 }}>🧠</span>
              <span style={{ fontSize:12, color:"#A29BFE88", fontWeight:700, flex:1, lineHeight:1.6 }}><strong style={{ color:"#A29BFE" }}>{t.formTip}</strong> — {t.formReminder}</span>
            </div>

            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {EXERCISES[cat].map((ex, i) => {
                const key = `${cat}-${i}`;
                const isDone = done[key];
                return (
                  <div key={key} style={{ background: isDone?`${ex.color}12`:"#0F0F1A", border:`1.5px solid ${isDone?ex.color+"55":"#1E1E2E"}`, borderRadius:20, padding:"14px 16px", display:"flex", alignItems:"center", gap:14 }}>
                    <div style={{ width:50, height:50, borderRadius:15, background:`${ex.color}18`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:26, flexShrink:0 }}>{ex.emoji}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:15, fontWeight:800, fontFamily:"'Fredoka One', cursive", textDecoration: isDone?"line-through":"none", color: isDone?"#333":"#fff" }}>{ex.name}</div>
                      <div style={{ fontSize:12, color:"#444", marginTop:3 }}>{ex.sets} {t.sets} × {ex.reps} {ex.name==="Plank"||ex.name==="Jump Rope"?t.sec:t.reps}</div>
                      <button onClick={() => setShowFormTip(ex.tip)} style={{ marginTop:5, background:"none", border:"none", color:"#A29BFE", fontSize:11, fontWeight:700, cursor:"pointer", fontFamily:"'Nunito'", padding:0 }}>🧠 {t.formTip}</button>
                    </div>
                    <button className="btn" onClick={() => toggleEx(key)} style={{ width:36, height:36, borderRadius:12, flexShrink:0, background: isDone?ex.color:"#1A1A2E", border:"none", color:"#fff", fontSize:16, boxShadow: isDone?`0 4px 14px ${ex.color}55`:"none" }}>
                      {isDone?"✓":""}
                    </button>
                  </div>
                );
              })}
            </div>

            {doneCount === totalEx && totalEx > 0 && (
              <div style={{ marginTop:18, background:"linear-gradient(135deg,#00B894,#00CEC9)", borderRadius:22, padding:24, textAlign:"center" }}>
                <div style={{ fontSize:44 }}>🎉</div>
                <div style={{ fontSize:20, fontWeight:900, fontFamily:"'Fredoka One', cursive", marginTop:10 }}>{t.workoutComplete}</div>
                <div style={{ fontSize:13, opacity:0.85, marginTop:6, marginBottom:16 }}>{t.squadNotified}</div>
                <button className="btn" onClick={saveWorkout} disabled={saving}
                  style={{ background:"rgba(255,255,255,0.2)", border:"none", borderRadius:14, padding:"12px 28px", color:"#fff", fontSize:14, fontWeight:900, fontFamily:"'Nunito'" }}>
                  {saving ? t.saving : `💾 ${t.saved}`}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ════ SQUAD ════ */}
        {tab === "squad" && (
          <div className="slide-up">
            <div style={{ fontSize:24, fontWeight:900, fontFamily:"'Fredoka One', cursive", marginBottom:4 }}>Your Squad</div>
            <div style={{ fontSize:13, color:"#444", marginBottom:18 }}>Train together, grow stronger 💪</div>

            <div style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:20, padding:18, marginBottom:20, display:"flex", gap:14, alignItems:"center" }}>
              <div style={{ fontSize:30 }}>🎯</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:14, fontWeight:800, fontFamily:"'Fredoka One', cursive" }}>{t.needFocus}</div>
                <div style={{ fontSize:12, color:"#444", marginTop:3, lineHeight:1.6 }}>{t.focusCta}</div>
              </div>
              <button className="btn" onClick={enterFocus} style={{ background:"linear-gradient(135deg,#4ECDC4,#45B7D1)", border:"none", borderRadius:14, padding:"11px 14px", color:"#fff", fontSize:12, fontWeight:900, fontFamily:"'Nunito'", whiteSpace:"nowrap" }}>{t.goFocus}</button>
            </div>

            {/* Real squad from Supabase */}
            {squadData.length > 0 ? (
              <>
                <div style={{ fontSize:11, fontWeight:800, color:"#444", textTransform:"uppercase", letterSpacing:1.5, marginBottom:12 }}>{t.connected} · {squadData.length}</div>
                {squadData.map((s, i) => (
                  <div key={i} style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:20, padding:16, display:"flex", alignItems:"center", gap:14, marginBottom:10 }}>
                    <div style={{ width:48, height:48, borderRadius:14, background:"#1A1A2E", display:"flex", alignItems:"center", justifyContent:"center", fontSize:24 }}>🧑</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:14, fontWeight:800 }}>Squad Member</div>
                      <div style={{ fontSize:12, color:"#444", marginTop:3 }}>🟢 {t.online}</div>
                    </div>
                    <Ring pct={50} color="#FD79A8" size={42} stroke={4} />
                  </div>
                ))}
              </>
            ) : (
              <div style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:20, padding:28, textAlign:"center" }}>
                <div style={{ fontSize:40, marginBottom:12 }}>👥</div>
                <div style={{ fontSize:15, fontWeight:800, fontFamily:"'Fredoka One', cursive", marginBottom:8 }}>No squad yet</div>
                <div style={{ fontSize:13, color:"#444", lineHeight:1.7 }}>Share your profile ID with friends so they can connect with you!</div>
                <div style={{ marginTop:14, background:"#1A1A2E", borderRadius:12, padding:"10px 16px", fontSize:12, color:"#4ECDC4", fontWeight:700, wordBreak:"break-all" }}>
                  Your ID: {session?.user?.id?.slice(0,8)}...
                </div>
              </div>
            )}
          </div>
        )}

        {/* ════ STATS ════ */}
        {tab === "stats" && (
          <div className="slide-up">
            <div style={{ fontSize:24, fontWeight:900, fontFamily:"'Fredoka One', cursive", marginBottom:4 }}>{t.yourProgress}</div>
            <div style={{ fontSize:13, color:"#444", marginBottom:18 }}>{t.keepCrushing}</div>

            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:16 }}>
              {[
                { val: workoutHistory.length, label:t.workouts, emoji:"🏅" },
                { val:`${profile?.streak||0}d`, label:t.dayStreak, emoji:"🔥" },
                { val: `${Math.round(workoutHistory.reduce((a,w)=>a+(w.duration||0),0)/60)}m`, label:t.active, emoji:"⏱️" },
              ].map(({ val, label, emoji }) => (
                <div key={label} style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:18, padding:14, textAlign:"center" }}>
                  <div style={{ fontSize:24 }}>{emoji}</div>
                  <div style={{ fontSize:22, fontWeight:900, fontFamily:"'Fredoka One', cursive", color:"#fff", marginTop:4 }}>{val}</div>
                  <div style={{ fontSize:10, color:"#333", fontWeight:800, marginTop:3, textTransform:"uppercase", letterSpacing:0.5 }}>{label}</div>
                </div>
              ))}
            </div>

            {/* Biometrics */}
            <div style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:20, padding:20, marginBottom:16 }}>
              <div style={{ fontSize:11, fontWeight:800, color:"#444", textTransform:"uppercase", letterSpacing:1.5, marginBottom:16 }}>Biometrics</div>
              {[
                { name:t.readiness, pct:readiness, color:"#00B894", icon:"😌" },
                { name:t.fatigue, pct:fatigue, color: fatigue>70?"#FF6B6B":fatigue>40?"#FDCB6E":"#00B894", icon:"⚡" },
              ].map(({ name, pct, color, icon }) => (
                <div key={name} style={{ marginBottom:14 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:7, alignItems:"center" }}>
                    <span style={{ fontSize:13, fontWeight:700 }}>{icon} {name}</span>
                    <span style={{ fontSize:13, fontWeight:900, color }}>{pct}%</span>
                  </div>
                  <Bar level={pct} />
                </div>
              ))}
            </div>

            {/* Recent workouts from Supabase */}
            {workoutHistory.length > 0 && (
              <div style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:20, padding:20, marginBottom:16 }}>
                <div style={{ fontSize:11, fontWeight:800, color:"#444", textTransform:"uppercase", letterSpacing:1.5, marginBottom:16 }}>Recent Workouts</div>
                {workoutHistory.slice(0,5).map((w, i) => (
                  <div key={i} style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12, padding:"10px 12px", background:"#1A1A2E", borderRadius:14 }}>
                    <div style={{ width:36, height:36, borderRadius:10, background:`${CAT_COLORS[w.category]||"#444"}22`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>
                      {w.category==="Upper"?"💪":w.category==="Lower"?"🦵":w.category==="Core"?"🌀":"⚡"}
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:13, fontWeight:800 }}>{w.category} Body</div>
                      <div style={{ fontSize:11, color:"#444", marginTop:2 }}>{w.completed_exercises} exercises · {fmt(w.duration||0)}</div>
                    </div>
                    <div style={{ fontSize:11, color:"#444", fontWeight:700 }}>{new Date(w.created_at).toLocaleDateString()}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Muscle breakdown */}
            <div style={{ background:"#0F0F1A", border:"1px solid #1E1E2E", borderRadius:20, padding:20 }}>
              <div style={{ fontSize:11, fontWeight:800, color:"#444", textTransform:"uppercase", letterSpacing:1.5, marginBottom:16 }}>{t.musclesWeek}</div>
              {[
                { name:t.upperBody, pct:80, color:"#FF6B6B" },
                { name:t.lowerBody, pct:65, color:"#4ECDC4" },
                { name:t.corePower, pct:50, color:"#A29BFE" },
                { name:t.cardioBurn, pct:35, color:"#FDCB6E" },
              ].map(({ name, pct, color }) => (
                <div key={name} style={{ marginBottom:14 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:7 }}>
                    <span style={{ fontSize:13, fontWeight:700 }}>{name}</span>
                    <span style={{ fontSize:13, fontWeight:900, color }}>{pct}%</span>
                  </div>
                  <div style={{ background:"#1A1A2E", borderRadius:999, height:7 }}>
                    <div style={{ background:color, height:"100%", borderRadius:999, width:`${pct}%`, boxShadow:`0 0 8px ${color}66` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── BOTTOM NAV ── */}
      <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:430, background:"rgba(7,7,15,0.96)", backdropFilter:"blur(28px)", borderTop:"1px solid #111", display:"flex", justifyContent:"space-around", padding:"10px 0 26px", zIndex:10 }}>
        {[
          { id:"home", emoji:"🏠", label:t.home },
          { id:"train", emoji:"💪", label:t.train },
          { id:"squad", emoji:"👥", label:t.squad },
          { id:"stats", emoji:"📈", label:t.stats },
        ].map(({ id, emoji, label }) => {
          const active = tab === id;
          const color = TAB_COLORS[id];
          return (
            <button key={id} className="btn" onClick={() => setTab(id)}
              style={{ background:"none", border:"none", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:3, fontFamily:"'Nunito'", minWidth:60 }}>
              <div style={{ width:46, height:46, borderRadius:16, background: active?`${color}1E`:"transparent", display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, boxShadow: active?`0 4px 16px ${color}44`:"none", transition:"all .2s" }}>
                {emoji}
              </div>
              <div style={{ fontSize:10, fontWeight:800, color: active?color:"#2A2A3A" }}>{label}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
    
              
            
      
            
            
            
            
          
          
            
        
                
          
  
  
         
              
                    