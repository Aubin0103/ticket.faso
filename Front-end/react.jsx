import React, { useState, useRef, useEffect } from "react";
import { Ticket, Mail, Lock, Eye, EyeOff, CheckCircle2, ArrowRight, QrCode, ShieldCheck, RotateCcw } from "lucide-react";

// ---- Palette (billet d'événement) ----
// --ink:      #15132B  (fond profond, encre)
// --paper:    #F6F2E9  (billet / papier crème)
// --gold:     #E3A343  (accent billet, tampon)
// --teal:     #2BC7B0  (validation / QR actif)
// --muted:    #8B87A6  (texte secondaire sur fond sombre)
// --line:     #2B2750  (séparateurs sur fond sombre)

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function PerforatedEdge({ vertical }) {
  const holes = new Array(vertical ? 14 : 22).fill(0);
  return (
    <div
      className={
        vertical
          ? "flex flex-col justify-between py-3"
          : "flex flex-row justify-between px-3"
      }
      style={{ [vertical ? "width" : "height"]: 14 }}
    >
      {holes.map((_, i) => (
        <div
          key={i}
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: "#15132B",
            flexShrink: 0,
          }}
        />
      ))}
    </div>
  );
}

function QRPreview({ active }) {
  // Grille pseudo-QR déterministe (pas un vrai QR, juste un motif visuel)
  const pattern = [
    1,1,1,0,1,0,1,1,1,
    1,0,1,0,0,0,1,0,1,
    1,0,1,1,1,1,1,0,1,
    0,0,0,1,0,1,0,0,0,
    1,1,0,1,1,1,0,1,1,
    0,0,0,1,0,1,0,0,0,
    1,0,1,1,1,1,1,0,1,
    1,0,1,0,0,0,1,0,1,
    1,1,1,0,1,0,1,1,1,
  ];
  return (
    <div
      className="grid gap-[2px] p-2 rounded-lg transition-colors duration-700"
      style={{
        gridTemplateColumns: "repeat(9, 1fr)",
        background: active ? "#2BC7B0" : "#3A3660",
        width: 96,
        height: 96,
      }}
    >
      {pattern.map((v, i) => (
        <div
          key={i}
          className="rounded-[1px] transition-colors duration-700"
          style={{ background: v ? "#15132B" : "transparent" }}
        />
      ))}
    </div>
  );
}

function Field({ label, icon: Icon, error, children }) {
  return (
    <label className="block mb-4">
      <span className="text-xs uppercase tracking-[0.14em] font-semibold text-[#5A5578] mb-1.5 flex items-center gap-1.5">
        <Icon size={13} />
        {label}
      </span>
      {children}
      {error && (
        <span className="block text-xs text-[#C24545] mt-1.5">{error}</span>
      )}
    </label>
  );
}

const inputBase =
  "w-full rounded-md border bg-[#FBF9F3] px-3.5 py-2.5 text-[15px] text-[#15132B] placeholder:text-[#B2AEC7] outline-none transition-colors focus:border-[#E3A343] focus:ring-2 focus:ring-[#E3A34333]";

export default function InscriptionBilletterie() {
  const [step, setStep] = useState("form"); // form | confirm | done
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState({});
  const [sentCode, setSentCode] = useState("");
  const [codeInput, setCodeInput] = useState(["", "", "", "", "", ""]);
  const [codeError, setCodeError] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  const codeRefs = useRef([]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  function validateForm() {
    const errs = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(email)) errs.email = "Adresse e-mail invalide.";
    if (password.length < 8)
      errs.password = "8 caractères minimum.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;
    const code = generateCode();
    setSentCode(code);
    setResendTimer(30);
    setStep("confirm");
  }

  function handleCodeChange(idx, val) {
    if (!/^[0-9]?$/.test(val)) return;
    const next = [...codeInput];
    next[idx] = val;
    setCodeInput(next);
    setCodeError("");
    if (val && idx < 5) codeRefs.current[idx + 1]?.focus();
  }

  function handleCodeKeyDown(idx, e) {
    if (e.key === "Backspace" && !codeInput[idx] && idx > 0) {
      codeRefs.current[idx - 1]?.focus();
    }
  }

  function verifyCode() {
    const entered = codeInput.join("");
    if (entered.length < 6) {
      setCodeError("Saisissez les 6 chiffres du code.");
      return;
    }
    if (entered !== sentCode) {
      setCodeError("Code incorrect. Vérifiez votre boîte mail.");
      return;
    }
    setStep("done");
  }

  function resend() {
    if (resendTimer > 0) return;
    const code = generateCode();
    setSentCode(code);
    setResendTimer(30);
    setCodeInput(["", "", "", "", "", ""]);
    setCodeError("");
    codeRefs.current[0]?.focus();
  }

  function resetAll() {
    setStep("form");
    setEmail("");
    setPassword("");
    setErrors({});
    setSentCode("");
    setCodeInput(["", "", "", "", "", ""]);
    setCodeError("");
    setResendTimer(0);
  }

  return (
    <div
      className="min-h-full w-full flex items-center justify-center p-6"
      style={{ background: "#15132B", fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      <div className="w-full max-w-3xl flex flex-col md:flex-row rounded-2xl overflow-hidden shadow-2xl">
        {/* ---- Souche du billet (gauche) ---- */}
        <div
          className="relative md:w-[38%] p-7 flex flex-col justify-between"
          style={{
            background:
              "linear-gradient(160deg, #1D1A3C 0%, #15132B 70%)",
          }}
        >
          <div>
            <div className="flex items-center gap-2 text-[#E3A343]">
              <Ticket size={20} />
              <span
                className="text-[13px] font-bold uppercase tracking-[0.2em]"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                PassNumérique
              </span>
            </div>
            <p className="mt-6 text-[11px] uppercase tracking-[0.16em] text-[#8B87A6]">
              Compte membre
            </p>
            <p
              className="mt-1 text-[26px] leading-tight text-[#F6F2E9]"
              style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600 }}
            >
              Votre entrée<br />vers chaque événement
            </p>
            <p className="mt-4 text-[13px] text-[#8B87A6] leading-relaxed">
              Un compte vérifié = un billet activable. Le QR ci-dessous
              s'active une fois votre adresse e-mail confirmée.
            </p>
          </div>

          <div className="mt-8 flex items-end justify-between">
            <div className="font-mono text-[10px] text-[#5A5578] tracking-widest">
              <div>N° {sentCode ? sentCode.slice(0, 3) + "-" + sentCode.slice(3) : "•••-•••"}</div>
              <div className="mt-1 flex items-center gap-1.5">
                {step === "done" ? (
                  <>
                    <ShieldCheck size={12} className="text-[#2BC7B0]" />
                    <span className="text-[#2BC7B0]">VÉRIFIÉ</span>
                  </>
                ) : (
                  <span>EN ATTENTE</span>
                )}
              </div>
            </div>
            <QRPreview active={step === "done"} />
          </div>
        </div>

        {/* ---- Ligne perforée verticale ---- */}
        <div className="hidden md:block" style={{ background: "#15132B" }}>
          <div className="h-full flex items-stretch" style={{ background: "#F6F2E9" }}>
            <PerforatedEdge vertical />
          </div>
        </div>
        <div className="md:hidden" style={{ background: "#F6F2E9" }}>
          <PerforatedEdge />
        </div>

        {/* ---- Corps du billet / formulaire (droite) ---- */}
        <div className="flex-1 p-7 md:p-9" style={{ background: "#F6F2E9" }}>
          {step === "form" && (
            <form onSubmit={handleSubmit} noValidate>
              <h2
                className="text-[22px] text-[#15132B] mb-1"
                style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700 }}
              >
                Créer mon compte
              </h2>
              <p className="text-[13px] text-[#6B6688] mb-6">
                Renseignez vos informations pour composter votre premier billet.
              </p>

              <Field label="Adresse e-mail" icon={Mail} error={errors.email}>
                <input
                  type="email"
                  className={inputBase}
                  style={{ borderColor: errors.email ? "#C24545" : "#E3DFCB" }}
                  placeholder="vous@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </Field>

              <Field label="Mot de passe" icon={Lock} error={errors.password}>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    className={inputBase + " pr-10"}
                    style={{ borderColor: errors.password ? "#C24545" : "#E3DFCB" }}
                    placeholder="8 caractères minimum"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B87A6] hover:text-[#15132B]"
                    tabIndex={-1}
                  >
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </Field>

              <button
                type="submit"
                className="mt-2 w-full flex items-center justify-center gap-2 rounded-md py-3 text-[14px] font-semibold text-[#15132B] transition-transform active:scale-[0.99]"
                style={{ background: "#E3A343" }}
              >
                Envoyer le code de confirmation
                <ArrowRight size={16} />
              </button>
            </form>
          )}

          {step === "confirm" && (
            <div>
              <h2
                className="text-[22px] text-[#15132B] mb-1"
                style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700 }}
              >
                Confirmez votre e-mail
              </h2>
              <p className="text-[13px] text-[#6B6688] mb-1">
                Un code à 6 chiffres a été envoyé à
              </p>
              <p className="text-[13px] font-semibold text-[#15132B] mb-5">{email}</p>

              {/* Bandeau démo : affiche le code car aucun serveur mail n'est branché ici */}
              <div className="mb-6 rounded-md border border-dashed border-[#E3A343] bg-[#FBF3E1] px-3.5 py-2.5 text-[12px] text-[#8A6116]">
                Mode démo — aucun e-mail réel n'est envoyé. Code simulé :{" "}
                <span className="font-mono font-bold tracking-widest">{sentCode}</span>
              </div>

              <div className="flex gap-2 mb-3">
                {codeInput.map((v, i) => (
                  <input
                    key={i}
                    ref={(el) => (codeRefs.current[i] = el)}
                    value={v}
                    onChange={(e) => handleCodeChange(i, e.target.value)}
                    onKeyDown={(e) => handleCodeKeyDown(i, e)}
                    inputMode="numeric"
                    maxLength={1}
                    className="w-11 h-12 text-center text-lg font-mono rounded-md border bg-[#FBF9F3] text-[#15132B] outline-none focus:border-[#E3A343] focus:ring-2 focus:ring-[#E3A34333]"
                    style={{ borderColor: codeError ? "#C24545" : "#E3DFCB" }}
                  />
                ))}
              </div>
              {codeError && (
                <p className="text-xs text-[#C24545] mb-3">{codeError}</p>
              )}

              <button
                onClick={verifyCode}
                className="mt-1 w-full flex items-center justify-center gap-2 rounded-md py-3 text-[14px] font-semibold text-[#15132B]"
                style={{ background: "#E3A343" }}
              >
                Confirmer et activer le billet
                <QrCode size={16} />
              </button>

              <div className="mt-4 flex items-center justify-between text-[12px] text-[#6B6688]">
                <button
                  onClick={() => setStep("form")}
                  className="underline underline-offset-2 hover:text-[#15132B]"
                >
                  Modifier mes informations
                </button>
                <button
                  onClick={resend}
                  disabled={resendTimer > 0}
                  className="flex items-center gap-1 disabled:opacity-50 hover:text-[#15132B]"
                >
                  <RotateCcw size={12} />
                  {resendTimer > 0 ? `Renvoyer (${resendTimer}s)` : "Renvoyer le code"}
                </button>
              </div>
            </div>
          )}

          {step === "done" && (
            <div className="flex flex-col items-center text-center py-6">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mb-4"
                style={{ background: "#2BC7B022" }}
              >
                <CheckCircle2 size={30} color="#2BC7B0" />
              </div>
              <h2
                className="text-[22px] text-[#15132B] mb-2"
                style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700 }}
              >
                Compte activé
              </h2>
              <p className="text-[13px] text-[#6B6688] max-w-[280px] mb-6">
                Votre e-mail est vérifié et votre compte est prêt. Vous pouvez
                maintenant réserver des billets numériques avec QR code.
              </p>
              <div className="w-full rounded-md bg-[#FBF9F3] border border-[#E3DFCB] px-4 py-3 text-left text-[13px] text-[#15132B] mb-6">
                <div className="flex justify-between py-1">
                  <span className="text-[#8B87A6]">E-mail</span>
                  <span className="font-medium">{email}</span>
                </div>
                <div className="flex justify-between py-1 border-t border-[#E3DFCB] mt-1 pt-2">
                  <span className="text-[#8B87A6]">Statut</span>
                  <span className="font-medium text-[#2BC7B0]">Vérifié</span>
                </div>
              </div>
              <button
                onClick={resetAll}
                className="text-[13px] underline underline-offset-2 text-[#6B6688] hover:text-[#15132B]"
              >
                Tester une nouvelle inscription
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}