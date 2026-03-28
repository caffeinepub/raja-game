import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { BetType, RoundResult } from "./backend.d";
import { useActor } from "./hooks/useActor";
import {
  InternetIdentityProvider,
  useInternetIdentity,
} from "./hooks/useInternetIdentity";

// Color map: numbers → color
function numberToColor(n: number): "Green" | "Violet" | "Red" {
  if (n === 0 || n === 5) return "Violet";
  if (n === 1 || n === 3 || n === 7 || n === 9) return "Green";
  return "Red";
}

function colorHex(color: string) {
  if (color === "Green") return "#22b05a";
  if (color === "Violet") return "#7b42f2";
  return "#d63b36";
}

const _BET_AMOUNTS = [10n, 50n, 100n, 500n];
const ROUND_DURATION = 30;
const QUICK_WITHDRAW = [100, 200, 500];

const CARD_STYLE = {
  background: "oklch(0.20 0.03 22 / 0.85)",
  border: "1px solid oklch(0.73 0.14 75 / 0.20)",
  boxShadow:
    "0 8px 40px oklch(0 0 0 / 0.4), inset 0 1px 0 oklch(0.73 0.14 75 / 0.10)",
  backdropFilter: "blur(12px)",
};

const INPUT_STYLE = {
  background: "oklch(0.14 0.02 220)",
  border: "1.5px solid oklch(0.35 0.04 220)",
  color: "white",
};

const BG_GRADIENT =
  "linear-gradient(160deg, oklch(0.12 0.04 18), oklch(0.16 0.06 22), oklch(0.10 0.03 250))";

function LogoBlock() {
  return (
    <div className="text-center mb-10">
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.5, type: "spring", bounce: 0.4 }}
        className="text-6xl mb-4 block"
      >
        👑
      </motion.div>
      <h1
        className="text-4xl font-black tracking-widest"
        style={{
          color: "oklch(0.73 0.14 75)",
          textShadow:
            "0 0 30px oklch(0.73 0.14 75 / 0.5), 0 0 60px oklch(0.73 0.14 75 / 0.2)",
        }}
      >
        RAJA GAME
      </h1>
      <p
        className="mt-2 text-sm tracking-wide"
        style={{ color: "oklch(0.60 0.05 220)" }}
      >
        Predict. Bet. Win Big.
      </p>
    </div>
  );
}

function GlowBlob() {
  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      <div
        style={{
          position: "absolute",
          top: "20%",
          left: "50%",
          transform: "translateX(-50%)",
          width: 340,
          height: 340,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, oklch(0.54 0.20 22 / 0.18), transparent 70%)",
          filter: "blur(40px)",
        }}
      />
    </div>
  );
}

function StyledInput({
  id,
  type,
  placeholder,
  value,
  onChange,
  "data-ocid": dataOcid,
}: {
  id: string;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  "data-ocid"?: string;
}) {
  return (
    <input
      id={id}
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      data-ocid={dataOcid}
      className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all"
      style={INPUT_STYLE}
      onFocus={(e) => {
        e.currentTarget.style.borderColor = "oklch(0.73 0.14 75 / 0.6)";
      }}
      onBlur={(e) => {
        e.currentTarget.style.borderColor = "oklch(0.35 0.04 220)";
      }}
    />
  );
}

function LoginScreen({
  onRegister,
  onDemoLogin,
}: { onRegister: () => void; onDemoLogin: (v: boolean) => void }) {
  const { login, isLoggingIn, isInitializing } = useInternetIdentity();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleEmailLogin = () => {
    if (!email || !password) {
      toast.error("Please enter email and password.");
      return;
    }
    const stored = localStorage.getItem(`rg_user_${email}`);
    if (!stored) {
      toast.error("Invalid email or password.");
      return;
    }
    try {
      const user = JSON.parse(stored);
      if (user.password !== password) {
        toast.error("Invalid email or password.");
        return;
      }
      localStorage.setItem("rg_session", email);
      onDemoLogin(true);
    } catch {
      toast.error("Invalid email or password.");
    }
  };

  if (isInitializing) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: BG_GRADIENT }}
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{
            duration: 1.2,
            repeat: Number.POSITIVE_INFINITY,
            ease: "linear",
          }}
          className="w-10 h-10 rounded-full border-4 border-transparent"
          style={{
            borderTopColor: "oklch(0.73 0.14 75)",
            borderRightColor: "oklch(0.73 0.14 75 / 0.4)",
          }}
        />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ background: BG_GRADIENT }}
    >
      <GlowBlob />

      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="relative z-10 w-full max-w-sm"
      >
        <LogoBlock />

        <div className="rounded-2xl p-6 space-y-4" style={CARD_STYLE}>
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold uppercase tracking-widest mb-1.5"
              style={{ color: "oklch(0.73 0.14 75 / 0.8)" }}
            >
              Email Address
            </label>
            <StyledInput
              id="email"
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={setEmail}
              data-ocid="login.input"
            />
          </div>

          <div>
            <label
              htmlFor="pass"
              className="block text-xs font-semibold uppercase tracking-widest mb-1.5"
              style={{ color: "oklch(0.73 0.14 75 / 0.8)" }}
            >
              Password
            </label>
            <StyledInput
              id="pass"
              type="password"
              placeholder="Password"
              value={password}
              onChange={setPassword}
              data-ocid="login.password.input"
            />
          </div>

          <motion.button
            type="button"
            data-ocid="login.email_submit_button"
            onClick={handleEmailLogin}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="w-full py-3.5 rounded-xl font-black text-base tracking-widest transition-all flex items-center justify-center gap-2"
            style={{
              background:
                "linear-gradient(135deg, oklch(0.73 0.14 75), oklch(0.65 0.16 55))",
              color: "oklch(0.14 0.05 18)",
              boxShadow: "0 4px 24px oklch(0.73 0.14 75 / 0.35)",
            }}
          >
            Login with Email
          </motion.button>

          <div className="flex items-center gap-3 my-1">
            <div
              className="flex-1 h-px"
              style={{ background: "oklch(0.35 0.03 220)" }}
            />
            <span
              className="text-xs font-semibold"
              style={{ color: "oklch(0.50 0.03 220)" }}
            >
              OR
            </span>
            <div
              className="flex-1 h-px"
              style={{ background: "oklch(0.35 0.03 220)" }}
            />
          </div>

          <motion.button
            type="button"
            data-ocid="login.submit_button"
            onClick={login}
            disabled={isLoggingIn}
            whileHover={{ scale: isLoggingIn ? 1 : 1.02 }}
            whileTap={{ scale: isLoggingIn ? 1 : 0.97 }}
            className="w-full py-3.5 rounded-xl font-black text-base tracking-widest transition-all disabled:cursor-not-allowed flex items-center justify-center gap-2"
            style={{
              background: isLoggingIn
                ? "oklch(0.55 0.10 75)"
                : "linear-gradient(135deg, oklch(0.73 0.14 75), oklch(0.65 0.16 55))",
              color: "oklch(0.14 0.05 18)",
              boxShadow: isLoggingIn
                ? undefined
                : "0 4px 24px oklch(0.73 0.14 75 / 0.35)",
            }}
          >
            {isLoggingIn ? (
              <>
                <motion.span
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 0.9,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "linear",
                  }}
                  className="inline-block w-4 h-4 rounded-full border-2 border-transparent"
                  style={{
                    borderTopColor: "oklch(0.14 0.05 18)",
                    borderRightColor: "oklch(0.14 0.05 18 / 0.4)",
                  }}
                />
                Connecting...
              </>
            ) : (
              "Login"
            )}
          </motion.button>

          <p
            className="text-center text-xs"
            style={{ color: "oklch(0.50 0.03 220)" }}
          >
            Secured by Internet Identity
          </p>

          <div
            className="text-center text-xs"
            style={{ color: "oklch(0.55 0.04 220)" }}
          >
            Don't have an account?{" "}
            <button
              type="button"
              data-ocid="login.register_link"
              onClick={onRegister}
              className="font-semibold transition-opacity hover:opacity-80"
              style={{ color: "oklch(0.73 0.14 75)", cursor: "pointer" }}
            >
              Register
            </button>
          </div>
        </div>
      </motion.div>

      <div
        className="absolute bottom-4 text-center text-xs"
        style={{ color: "oklch(0.40 0.02 220)" }}
      >
        © {new Date().getFullYear()} Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:opacity-80 transition-opacity"
          style={{ color: "oklch(0.55 0.04 220)" }}
        >
          caffeine.ai
        </a>
      </div>
    </div>
  );
}

function RegisterScreen({ onLogin }: { onLogin: () => void }) {
  const { isLoggingIn } = useInternetIdentity();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  const handleRegister = async () => {
    if (!email || !password || !confirmPassword) {
      toast.error("Please fill in all required fields.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    localStorage.setItem(
      `rg_user_${email}`,
      JSON.stringify({ email, password }),
    );
    toast.success("Account created! You can now login.");
    onLogin();
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ background: BG_GRADIENT }}
    >
      <GlowBlob />

      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="relative z-10 w-full max-w-sm"
      >
        <LogoBlock />

        <div className="rounded-2xl p-6 space-y-4" style={CARD_STYLE}>
          <h3
            className="text-center font-bold text-lg tracking-wide"
            style={{ color: "oklch(0.73 0.14 75)" }}
          >
            Create Account
          </h3>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-semibold uppercase tracking-widest mb-1.5"
              style={{ color: "oklch(0.73 0.14 75 / 0.8)" }}
            >
              Email Address{" "}
              <span style={{ color: "oklch(0.54 0.20 22)" }}>*</span>
            </label>
            <StyledInput
              id="reg-email"
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={setEmail}
              data-ocid="register.input"
            />
          </div>

          <div>
            <label
              htmlFor="reg-pass"
              className="block text-xs font-semibold uppercase tracking-widest mb-1.5"
              style={{ color: "oklch(0.73 0.14 75 / 0.8)" }}
            >
              Password <span style={{ color: "oklch(0.54 0.20 22)" }}>*</span>
            </label>
            <StyledInput
              id="reg-pass"
              type="password"
              placeholder="Set Password"
              value={password}
              onChange={setPassword}
              data-ocid="register.password.input"
            />
          </div>

          <div>
            <label
              htmlFor="reg-cpass"
              className="block text-xs font-semibold uppercase tracking-widest mb-1.5"
              style={{ color: "oklch(0.73 0.14 75 / 0.8)" }}
            >
              Confirm Password{" "}
              <span style={{ color: "oklch(0.54 0.20 22)" }}>*</span>
            </label>
            <StyledInput
              id="reg-cpass"
              type="password"
              placeholder="Confirm Password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              data-ocid="register.confirm_password.input"
            />
          </div>

          <div>
            <label
              htmlFor="reg-invite"
              className="block text-xs font-semibold uppercase tracking-widest mb-1.5"
              style={{ color: "oklch(0.73 0.14 75 / 0.8)" }}
            >
              Invite Code{" "}
              <span style={{ color: "oklch(0.50 0.03 220)" }}>(optional)</span>
            </label>
            <StyledInput
              id="reg-invite"
              type="text"
              placeholder="Invite Code (optional)"
              value={inviteCode}
              onChange={setInviteCode}
              data-ocid="register.invite_code.input"
            />
          </div>

          <motion.button
            type="button"
            data-ocid="register.submit_button"
            onClick={handleRegister}
            disabled={isLoggingIn}
            whileHover={{ scale: isLoggingIn ? 1 : 1.02 }}
            whileTap={{ scale: isLoggingIn ? 1 : 0.97 }}
            className="w-full py-3.5 rounded-xl font-black text-base tracking-widest transition-all disabled:cursor-not-allowed flex items-center justify-center gap-2"
            style={{
              background: isLoggingIn
                ? "oklch(0.55 0.10 75)"
                : "linear-gradient(135deg, oklch(0.73 0.14 75), oklch(0.65 0.16 55))",
              color: "oklch(0.14 0.05 18)",
              boxShadow: isLoggingIn
                ? undefined
                : "0 4px 24px oklch(0.73 0.14 75 / 0.35)",
            }}
          >
            {isLoggingIn ? (
              <>
                <motion.span
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 0.9,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "linear",
                  }}
                  className="inline-block w-4 h-4 rounded-full border-2 border-transparent"
                  style={{
                    borderTopColor: "oklch(0.14 0.05 18)",
                    borderRightColor: "oklch(0.14 0.05 18 / 0.4)",
                  }}
                />
                Connecting...
              </>
            ) : (
              "Register"
            )}
          </motion.button>

          <p
            className="text-center text-xs"
            style={{ color: "oklch(0.50 0.03 220)" }}
          >
            Secured by Internet Identity
          </p>

          <div
            className="text-center text-xs"
            style={{ color: "oklch(0.55 0.04 220)" }}
          >
            Already have an account?{" "}
            <button
              type="button"
              data-ocid="register.login_link"
              onClick={onLogin}
              className="font-semibold transition-opacity hover:opacity-80"
              style={{ color: "oklch(0.73 0.14 75)", cursor: "pointer" }}
            >
              Login
            </button>
          </div>
        </div>
      </motion.div>

      <div
        className="absolute bottom-4 text-center text-xs"
        style={{ color: "oklch(0.40 0.02 220)" }}
      >
        © {new Date().getFullYear()} Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:opacity-80 transition-opacity"
          style={{ color: "oklch(0.55 0.04 220)" }}
        >
          caffeine.ai
        </a>
      </div>
    </div>
  );
}

function WithdrawModal({
  open,
  onClose,
  balance,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  balance: bigint;
  onSuccess: (newBalance: bigint) => void;
}) {
  const { actor } = useActor();
  const [amount, setAmount] = useState("");
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [error, setError] = useState("");

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      setAmount("");
      setError("");
    }
  }, [open]);

  const validate = (val: string) => {
    const n = Number(val);
    if (!val || Number.isNaN(n) || n <= 0) return "Enter a valid amount.";
    if (BigInt(Math.floor(n)) > balance) return "Amount exceeds your balance.";
    return "";
  };

  const handleConfirm = async () => {
    const err = validate(amount);
    if (err) {
      setError(err);
      return;
    }
    if (!actor) return;
    setIsWithdrawing(true);
    try {
      const amt = BigInt(Math.floor(Number(amount)));
      await (actor as any).withdraw(amt);
      const newBal = await actor.getBalance();
      onSuccess(newBal);
      toast.success(`Withdrew ₹${amt} successfully!`);
      onClose();
    } catch {
      toast.error("Withdrawal failed. Insufficient balance.");
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleQuick = (val: number) => {
    setAmount(String(val));
    setError("");
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        data-ocid="withdraw.dialog"
        showCloseButton={false}
        className="border-0 p-0 overflow-hidden max-w-sm"
        style={{
          background: "oklch(0.20 0.03 22 / 0.97)",
          border: "1px solid oklch(0.73 0.14 75 / 0.25)",
          boxShadow:
            "0 20px 60px oklch(0 0 0 / 0.7), inset 0 1px 0 oklch(0.73 0.14 75 / 0.10)",
        }}
      >
        {/* Header */}
        <DialogHeader className="px-6 pt-6 pb-0">
          <DialogTitle
            className="text-xl font-black tracking-wide flex items-center gap-2"
            style={{ color: "oklch(0.73 0.14 75)" }}
          >
            <span>💸</span> Withdraw Funds
          </DialogTitle>
          <div
            className="text-sm mt-1"
            style={{ color: "oklch(0.55 0.04 220)" }}
          >
            Available balance:{" "}
            <span
              className="font-bold"
              style={{ color: "oklch(0.73 0.14 75)" }}
            >
              ₹{balance.toString()}
            </span>
          </div>
        </DialogHeader>

        <div className="px-6 pt-4 pb-6 space-y-4">
          {/* Quick amounts */}
          <div>
            <div
              className="text-xs font-semibold uppercase tracking-widest mb-2"
              style={{ color: "oklch(0.55 0.04 220)" }}
            >
              Quick Amount
            </div>
            <div className="flex gap-2">
              {QUICK_WITHDRAW.map((val) => (
                <button
                  type="button"
                  key={val}
                  data-ocid={`withdraw.amount.${val}.button`}
                  onClick={() => handleQuick(val)}
                  disabled={isWithdrawing}
                  className="flex-1 py-2 rounded-lg text-sm font-bold transition-all active:scale-95 disabled:cursor-not-allowed"
                  style={{
                    background:
                      amount === String(val)
                        ? "oklch(0.54 0.20 22)"
                        : "oklch(0.28 0.05 22 / 0.5)",
                    border:
                      amount === String(val)
                        ? "1.5px solid oklch(0.54 0.20 22)"
                        : "1.5px solid oklch(0.40 0.06 22 / 0.4)",
                    color:
                      amount === String(val) ? "white" : "oklch(0.70 0.06 22)",
                  }}
                >
                  ₹{val}
                </button>
              ))}
            </div>
          </div>

          {/* Custom amount input */}
          <div>
            <div
              className="text-xs font-semibold uppercase tracking-widest mb-1.5"
              style={{ color: "oklch(0.55 0.04 220)" }}
            >
              Or Enter Amount (₹)
            </div>
            <input
              type="number"
              min={1}
              placeholder="0"
              value={amount}
              data-ocid="withdraw.input"
              onChange={(e) => {
                setAmount(e.target.value);
                setError("");
              }}
              disabled={isWithdrawing}
              className="w-full px-4 py-3 rounded-xl text-lg font-bold outline-none transition-all disabled:opacity-50"
              style={{
                background: "oklch(0.14 0.02 220)",
                border: error
                  ? "1.5px solid oklch(0.54 0.20 22)"
                  : "1.5px solid oklch(0.35 0.04 220)",
                color: "white",
              }}
              onFocus={(e) => {
                if (!error)
                  e.currentTarget.style.borderColor =
                    "oklch(0.73 0.14 75 / 0.6)";
              }}
              onBlur={(e) => {
                if (!error)
                  e.currentTarget.style.borderColor = "oklch(0.35 0.04 220)";
              }}
            />
            {error && (
              <p
                data-ocid="withdraw.error_state"
                className="mt-1.5 text-xs font-semibold"
                style={{ color: "oklch(0.65 0.18 22)" }}
              >
                ⚠️ {error}
              </p>
            )}
          </div>

          {/* Actions */}
          <DialogFooter className="flex gap-2 pt-1">
            <button
              type="button"
              data-ocid="withdraw.cancel_button"
              onClick={onClose}
              disabled={isWithdrawing}
              className="flex-1 py-3 rounded-xl font-semibold text-sm transition-all active:scale-95 disabled:opacity-50"
              style={{
                background: "transparent",
                border: "1px solid oklch(0.40 0.04 220)",
                color: "oklch(0.55 0.04 220)",
              }}
            >
              Cancel
            </button>
            <motion.button
              type="button"
              data-ocid="withdraw.confirm_button"
              onClick={handleConfirm}
              disabled={isWithdrawing || !amount}
              whileHover={{ scale: isWithdrawing || !amount ? 1 : 1.02 }}
              whileTap={{ scale: isWithdrawing || !amount ? 1 : 0.97 }}
              className="flex-1 py-3 rounded-xl font-black text-sm tracking-wider transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{
                background:
                  isWithdrawing || !amount
                    ? "oklch(0.35 0.08 22)"
                    : "linear-gradient(135deg, oklch(0.60 0.22 22), oklch(0.50 0.20 38))",
                color: "white",
                boxShadow:
                  isWithdrawing || !amount
                    ? undefined
                    : "0 4px 20px oklch(0.54 0.20 22 / 0.4)",
              }}
            >
              {isWithdrawing ? (
                <>
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 0.9,
                      repeat: Number.POSITIVE_INFINITY,
                      ease: "linear",
                    }}
                    className="inline-block w-4 h-4 rounded-full border-2 border-transparent"
                    style={{
                      borderTopColor: "white",
                      borderRightColor: "rgba(255,255,255,0.4)",
                    }}
                  />
                  <span data-ocid="withdraw.loading_state">Withdrawing...</span>
                </>
              ) : (
                "Withdraw"
              )}
            </motion.button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface DepositScreenProps {
  balance: bigint;
  onBack: () => void;
  onDeposit: () => Promise<void>;
}

function DepositScreen({ balance, onBack, onDeposit }: DepositScreenProps) {
  const [activeMethod, setActiveMethod] = useState<string>("UPI");
  const [isDepositing, setIsDepositing] = useState(false);

  const handleDeposit = async () => {
    setIsDepositing(true);
    try {
      await onDeposit();
      onBack();
    } finally {
      setIsDepositing(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "#5b1a1a" }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 py-4"
        style={{ background: "#7a1f1f" }}
      >
        <button
          type="button"
          data-ocid="deposit.back_button"
          onClick={onBack}
          className="text-white text-xl font-bold leading-none"
          aria-label="Go back"
        >
          ←
        </button>
        <span className="text-white text-lg font-semibold">Deposit</span>
      </div>

      {/* Balance Card */}
      <div
        className="mx-4 mt-4 p-5 rounded-2xl"
        style={{ background: "linear-gradient(to right, #f4b400, #ffcc00)" }}
      >
        <div className="text-3xl font-bold text-black">
          ₹ {balance.toString()}
        </div>
        <div className="text-black/70 text-sm mt-1">Balance</div>
      </div>

      {/* Payment Options */}
      <div className="mx-4 mt-4 flex gap-3">
        {["UPI", "PayTM", "USDT"].map((method) => (
          <button
            key={method}
            type="button"
            data-ocid={`deposit.${method.toLowerCase()}.toggle`}
            onClick={() => setActiveMethod(method)}
            className="flex-1 py-3 rounded-xl text-white text-sm font-medium text-center transition-all"
            style={{
              background: activeMethod === method ? "#f4b400" : "#6d1d1d",
              color: activeMethod === method ? "black" : "white",
              border:
                activeMethod === method
                  ? "2px solid #ffcc00"
                  : "2px solid transparent",
            }}
          >
            {method}
          </button>
        ))}
      </div>

      {/* Channel Section */}
      <div
        className="mx-4 mt-4 p-4 rounded-xl"
        style={{ background: "#8b2a2a" }}
      >
        <div className="text-white font-semibold mb-1">Select Channel</div>
        <div className="text-white/70 text-sm">SG-pay (100 - 50K)</div>
      </div>

      {/* Deposit Button */}
      <div className="mx-4 mt-6">
        <button
          type="button"
          data-ocid="deposit.submit_button"
          onClick={handleDeposit}
          disabled={isDepositing}
          className="w-full py-4 rounded-xl text-black font-bold text-base transition-all active:scale-95 disabled:opacity-60"
          style={{ background: "#f4b400" }}
        >
          {isDepositing ? "Processing..." : "Deposit ₹500"}
        </button>
      </div>
    </div>
  );
}

// ── ProfileScreen ──────────────────────────────────────────────────────────
function ProfileScreen({
  balance,
  onNavigate,
  onMenuClick,
}: {
  balance: bigint;
  onNavigate: (tab: string) => void;
  onMenuClick?: (item: string) => void;
}) {
  const { clear } = useInternetIdentity();
  const handleLogout = () => {
    clear();
    localStorage.removeItem("rg_session");
    window.location.reload();
  };
  const menuItems = [
    { label: "Deposit History", icon: "📥" },
    { label: "Withdraw History", icon: "📤" },
    { label: "Notification", icon: "🔔" },
    { label: "Gift", icon: "🎁" },
  ];

  return (
    <div
      className="min-h-screen pb-24 flex flex-col"
      style={{ background: "#5b1a1a", color: "white" }}
    >
      {/* Header */}
      <header
        className="py-4 text-center text-lg font-bold"
        style={{ background: "#7a1f1f" }}
      >
        Profile
      </header>

      {/* Profile Card */}
      <div
        className="mx-4 mt-4 rounded-2xl p-6 flex flex-col items-center gap-2"
        style={{ background: "#8b2a2a" }}
      >
        <img
          src="https://i.pravatar.cc/100"
          alt="avatar"
          data-ocid="profile.card"
          className="w-20 h-20 rounded-full border-4"
          style={{ borderColor: "oklch(0.73 0.14 75)" }}
        />
        <h2 className="text-xl font-bold mt-1">Member123</h2>
        <p className="text-sm opacity-70">UID: 123456</p>
        <div
          className="mt-2 text-2xl font-bold"
          style={{ color: "oklch(0.73 0.14 75)" }}
        >
          ₹{balance.toString()}
        </div>
        <p className="text-xs opacity-50">Wallet Balance</p>
        <div className="flex gap-3 mt-3">
          <button
            type="button"
            data-ocid="profile.deposit.button"
            onClick={() => onNavigate("wallet")}
            className="px-5 py-2 rounded-full text-sm font-semibold text-black"
            style={{ background: "oklch(0.73 0.14 75)" }}
          >
            + Deposit
          </button>
          <button
            type="button"
            data-ocid="profile.withdraw.button"
            onClick={() => onNavigate("home")}
            className="px-5 py-2 rounded-full text-sm font-semibold"
            style={{ background: "#d63b36", color: "white" }}
          >
            Withdraw
          </button>
        </div>
      </div>

      {/* Menu Items */}
      <div className="mx-4 mt-4 flex flex-col gap-3">
        {menuItems.map((item, i) => (
          <motion.button
            key={item.label}
            type="button"
            data-ocid={`profile.menu.item.${i + 1}`}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06 }}
            onClick={() => item.label === "Gift" && onMenuClick?.(item.label)}
            className="flex items-center justify-between px-5 py-4 rounded-xl w-full text-left"
            style={{ background: "#8b2a2a" }}
          >
            <div className="flex items-center gap-3">
              <span className="text-xl">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
            </div>
            <ChevronRight size={18} style={{ opacity: 0.5 }} />
          </motion.button>
        ))}

        <motion.button
          type="button"
          data-ocid="profile.logout.button"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: menuItems.length * 0.06 }}
          onClick={handleLogout}
          className="flex items-center justify-between px-5 py-4 rounded-xl w-full text-left"
          style={{ background: "#6b1a1a", color: "#ff7c7c" }}
        >
          <div className="flex items-center gap-3">
            <span className="text-xl">🚪</span>
            <span className="font-medium">Logout</span>
          </div>
          <ChevronRight size={18} style={{ opacity: 0.5 }} />
        </motion.button>
      </div>
    </div>
  );
}

// ── GiftScreen ──────────────────────────────────────────────────────────────
function GiftScreen({ onBack }: { onBack: () => void }) {
  const [code, setCode] = useState("");
  const now = new Date();
  const fmt = (d: Date) =>
    d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const [giftHistory, setGiftHistory] = useState<
    { id: number; amount: number; time: string }[]
  >([
    { id: 1, amount: 500, time: fmt(new Date(now.getTime() - 60000 * 5)) },
    { id: 2, amount: 100, time: fmt(new Date(now.getTime() - 60000 * 30)) },
  ]);

  const handleClaim = () => {
    if (!code.trim()) {
      toast.error("Please enter a gift code.");
      return;
    }
    setGiftHistory((prev) => [
      { id: Date.now(), amount: 500, time: fmt(new Date()) },
      ...prev,
    ]);
    toast.success("Gift Claimed! 🎁 ₹500 added");
    setCode("");
  };

  return (
    <div
      className="flex-1 pb-24"
      style={{ background: "#5b1a1a", color: "white" }}
    >
      {/* Header */}
      <header
        className="flex items-center gap-3 py-4 px-4"
        style={{ background: "#7a1f1f" }}
      >
        <button
          type="button"
          data-ocid="gift.back.button"
          onClick={onBack}
          className="p-1 rounded-full"
          style={{ color: "oklch(0.73 0.14 75)" }}
        >
          <ChevronLeft size={24} />
        </button>
        <span className="text-lg font-bold">Gift</span>
      </header>

      {/* Gift Code Card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mx-4 mt-4 rounded-2xl p-6"
        style={{ background: "#8b2a2a" }}
      >
        <h3
          className="font-bold text-base mb-4"
          style={{ color: "oklch(0.73 0.14 75)" }}
        >
          🎁 Gift Code
        </h3>
        <input
          data-ocid="gift.input"
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Enter gift code"
          className="w-full px-4 py-3 rounded-xl text-white outline-none text-sm"
          style={{
            background: "oklch(0.14 0.02 220)",
            border: "1.5px solid oklch(0.35 0.04 220)",
          }}
        />
        <button
          type="button"
          data-ocid="gift.submit_button"
          onClick={handleClaim}
          className="mt-3 w-full py-3 rounded-xl font-bold text-black text-sm transition-opacity hover:opacity-90"
          style={{ background: "oklch(0.73 0.14 75)" }}
        >
          Receive
        </button>
      </motion.div>

      {/* Gift History */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
        className="mx-4 mt-4 rounded-2xl p-6"
        style={{ background: "#8b2a2a" }}
      >
        <h3
          className="font-bold text-base mb-4"
          style={{ color: "oklch(0.73 0.14 75)" }}
        >
          📜 Gift History
        </h3>
        {giftHistory.length === 0 ? (
          <p
            data-ocid="gift.empty_state"
            className="text-sm opacity-50 text-center py-4"
          >
            No gifts claimed yet.
          </p>
        ) : (
          <div data-ocid="gift.list" className="flex flex-col gap-3">
            {giftHistory.map((g, i) => (
              <div
                key={g.id}
                data-ocid={`gift.item.${i + 1}`}
                className="flex items-center justify-between px-4 py-3 rounded-xl"
                style={{ background: "oklch(0.18 0.03 18)" }}
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg">🎁</span>
                  <span
                    className="font-semibold text-sm"
                    style={{ color: "#22b05a" }}
                  >
                    ₹{g.amount} received
                  </span>
                </div>
                <span className="text-xs opacity-50">{g.time}</span>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ── BottomNav ───────────────────────────────────────────────────────────────
function BottomNav({
  activeTab,
  onNavigate,
}: { activeTab: string; onNavigate: (tab: string) => void }) {
  const tabs = [
    { id: "home", label: "Home", emoji: "🏠" },
    { id: "wallet", label: "Wallet", emoji: "💰" },
    { id: "games", label: "Games", emoji: "🎮" },
    { id: "activity", label: "Activity", emoji: "📊" },
    { id: "profile", label: "Profile", emoji: "👤" },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 flex justify-around items-center py-2 px-1"
      style={{ background: "#7a1f1f", borderTop: "1px solid #a03030" }}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            data-ocid={`nav.${tab.id}.tab`}
            onClick={() => onNavigate(tab.id)}
            className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-all"
            style={{
              color: isActive ? "#f4b400" : "rgba(255,255,255,0.75)",
            }}
          >
            <span style={{ fontSize: 20 }}>{tab.emoji}</span>
          </button>
        );
      })}
    </nav>
  );
}

function Game() {
  const { actor } = useActor();

  const [balance, setBalance] = useState<bigint>(0n);
  const [roundId, setRoundId] = useState<bigint>(1n);
  const [timeLeft, setTimeLeft] = useState(ROUND_DURATION);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [betAmount, setBetAmount] = useState<bigint>(10n);
  const [betPlaced, setBetPlaced] = useState(false);
  const [activeTab, setActiveTab] = useState("1Min");
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<RoundResult[]>([]);
  const [lastResult, setLastResult] = useState<{
    number: number;
    color: string;
    won: boolean;
    amount: bigint;
  } | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [gameView, setGameView] = useState<
    "main" | "deposit" | "profile" | "gift"
  >("main");
  const [txHistory, setTxHistory] = useState<
    { type: "Deposit" | "Withdraw"; amount: number; time: string }[]
  >([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const roundIdRef = useRef(roundId);
  roundIdRef.current = roundId;
  const balanceRef = useRef(balance);
  balanceRef.current = balance;
  const isResolvingRef = useRef(isResolving);
  isResolvingRef.current = isResolving;

  // Fetch initial data
  useEffect(() => {
    if (!actor) return;
    Promise.all([actor.getBalance(), actor.getRoundHistory()]).then(
      ([bal, hist]) => {
        setBalance(bal);
        setHistory(hist.slice().reverse().slice(0, 10));
      },
    );
    // biome-ignore lint/correctness/useExhaustiveDependencies: fetch on mount and actor ready
  }, [actor]);

  const startNewRound = useCallback(() => {
    setTimeLeft(ROUND_DURATION);
    setBetPlaced(false);
    setSelectedColor(null);
    setSelectedNumber(null);
    setRoundId((prev) => prev + 1n);
  }, []);

  const resolveCurrentRound = useCallback(async () => {
    if (isResolvingRef.current || !actor) return;
    setIsResolving(true);
    isResolvingRef.current = true;
    try {
      const result = await actor.resolveRound(
        roundIdRef.current,
        BigInt(Math.floor(Math.random() * 10)),
      );
      const num = Number(result.number);
      const col = result.color;
      const prevBal = balanceRef.current;
      const newBal = await actor.getBalance();
      const won = newBal > prevBal;
      const winAmount = won ? newBal - prevBal : prevBal - newBal;

      setBalance(newBal);
      setLastResult({ number: num, color: col, won, amount: winAmount });
      setHistory((prev) =>
        [
          {
            color: col,
            number: result.number,
            timestamp: 0n,
          },
          ...prev,
        ].slice(0, 10),
      );

      if (won) {
        toast.success(`🎉 You won ₹${winAmount}! Number ${num} (${col})`, {
          duration: 4000,
        });
      } else {
        toast.error(`😔 Result: ${num} (${col}). Better luck next round!`, {
          duration: 4000,
        });
      }
    } catch {
      try {
        const result = await actor.resolveRound(
          roundIdRef.current,
          BigInt(Math.floor(Math.random() * 10)),
        );
        const num = Number(result.number);
        const col = result.color;
        setLastResult({ number: num, color: col, won: false, amount: 0n });
        setHistory((prev) =>
          [
            {
              color: col,
              number: result.number,
              timestamp: 0n,
            },
            ...prev,
          ].slice(0, 10),
        );
        toast(`Round result: ${num} (${col})`, { duration: 3000 });
      } catch {}
    } finally {
      setIsResolving(false);
      isResolvingRef.current = false;
      setTimeout(startNewRound, 2500);
    }
    // biome-ignore lint/correctness/useExhaustiveDependencies: actor accessed via ref pattern
  }, [startNewRound, actor]);

  const resolveRef = useRef(resolveCurrentRound);
  resolveRef.current = resolveCurrentRound;

  // biome-ignore lint/correctness/useExhaustiveDependencies: roundId intentionally triggers timer reset
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimeLeft(ROUND_DURATION);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          resolveRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [roundId]);

  const handleDeposit = async () => {
    try {
      if (!actor) return;
      await actor.deposit();
      const newBal = await actor.getBalance();
      setBalance(newBal);
      setTxHistory((prev) => [
        { type: "Deposit", amount: 500, time: new Date().toLocaleTimeString() },
        ...prev,
      ]);
      toast.success("Deposited ₹500 successfully!");
    } catch {
      toast.error("Deposit failed.");
    }
  };

  const handleSelectColor = (color: string) => {
    if (betPlaced) return;
    setSelectedColor((prev) => (prev === color ? null : color));
    setSelectedNumber(null);
  };

  const handleSelectNumber = (n: number) => {
    if (betPlaced) return;
    setSelectedNumber((prev) => (prev === n ? null : n));
    setSelectedColor(null);
  };

  const handlePlaceBet = async () => {
    if (betPlaced || isLoading) return;
    if (selectedColor === null && selectedNumber === null) return;
    if (balance < betAmount) {
      toast.error("Insufficient balance!");
      return;
    }
    setIsLoading(true);
    try {
      let betType: BetType;
      if (selectedNumber !== null) {
        betType = { __kind__: "number", number: BigInt(selectedNumber) };
      } else {
        betType = { __kind__: "color", color: selectedColor! };
      }
      if (!actor) return;
      await actor.placeBet(betType, betAmount, roundIdRef.current);
      setBetPlaced(true);
      toast.success(`Bet of ₹${betAmount} placed!`);
    } catch {
      toast.error("Failed to place bet. Try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelBet = async () => {
    if (!betPlaced || isLoading) return;
    setIsLoading(true);
    try {
      if (!actor) return;
      await actor.cancelBet(roundIdRef.current);
      setBetPlaced(false);
      toast.success("Bet cancelled.");
    } catch {
      toast.error("Could not cancel bet.");
    } finally {
      setIsLoading(false);
    }
  };

  const timerUrgent = timeLeft <= 5;
  const canBet =
    !betPlaced &&
    (selectedColor !== null || selectedNumber !== null) &&
    timeLeft > 3;

  const activeNavTab =
    gameView === "deposit"
      ? "wallet"
      : gameView === "profile"
        ? "profile"
        : gameView === "gift"
          ? "activity"
          : "home";

  const handleNavNavigate = (tab: string) => {
    if (tab === "home" || tab === "games") setGameView("main");
    else if (tab === "wallet") setGameView("deposit");
    else if (tab === "profile") setGameView("profile");
    else if (tab === "activity") setGameView("gift");
  };

  if (gameView === "deposit") {
    return (
      <div
        className="min-h-screen flex flex-col"
        style={{ background: "#5b1a1a" }}
      >
        <DepositScreen
          balance={balance}
          onBack={() => setGameView("main")}
          onDeposit={handleDeposit}
        />
        <BottomNav activeTab={activeNavTab} onNavigate={handleNavNavigate} />
      </div>
    );
  }

  if (gameView === "profile") {
    return (
      <div
        className="min-h-screen flex flex-col"
        style={{ background: "#5b1a1a" }}
      >
        <ProfileScreen
          balance={balance}
          onNavigate={handleNavNavigate}
          onMenuClick={(item) => {
            if (item === "Gift") setGameView("gift");
          }}
        />
        <BottomNav activeTab={activeNavTab} onNavigate={handleNavNavigate} />
      </div>
    );
  }

  if (gameView === "gift") {
    return (
      <div
        className="min-h-screen flex flex-col"
        style={{ background: "#5b1a1a" }}
      >
        <GiftScreen onBack={() => setGameView("profile")} />
        <BottomNav activeTab="activity" onNavigate={handleNavNavigate} />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col pb-20"
      style={{
        background: "linear-gradient(#6b0f0f, #3b0000)",
        color: "white",
      }}
    >
      <Toaster position="top-center" theme="dark" />

      {/* Withdraw Modal */}
      <WithdrawModal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        balance={balance}
        onSuccess={(newBal) => {
          const amt = Number(balance - newBal);
          setTxHistory((prev) => [
            {
              type: "Withdraw",
              amount: amt,
              time: new Date().toLocaleTimeString(),
            },
            ...prev,
          ]);
          setBalance(newBal);
        }}
      />

      {/* Header */}
      <div
        style={{
          padding: "15px",
          textAlign: "center",
          fontSize: "22px",
          fontWeight: "bold",
        }}
      >
        👑 RAJA GAME
      </div>

      {/* Wallet Card */}
      <div
        style={{
          margin: "10px",
          padding: "15px",
          borderRadius: "15px",
          background: "linear-gradient(145deg,#7a1f1f,#5c1414)",
          boxShadow: "0 4px 10px rgba(0,0,0,0.5)",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "24px" }}>
          ₹ <span data-ocid="wallet.balance">{balance.toString()}</span>
        </h2>
        <p style={{ margin: "4px 0 10px", opacity: 0.8, fontSize: "14px" }}>
          Wallet balance
        </p>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            data-ocid="withdraw.open_modal_button"
            onClick={() => setWithdrawOpen(true)}
            style={{
              flex: 1,
              padding: "12px",
              border: "none",
              borderRadius: "25px",
              fontWeight: "bold",
              background: "#ff5c5c",
              color: "white",
              cursor: "pointer",
            }}
          >
            Withdraw
          </button>
          <button
            type="button"
            data-ocid="deposit.button"
            onClick={() => setGameView("deposit")}
            style={{
              flex: 1,
              padding: "12px",
              border: "none",
              borderRadius: "25px",
              fontWeight: "bold",
              background: "#2ecc71",
              color: "white",
              cursor: "pointer",
            }}
          >
            Deposit
          </button>
        </div>
      </div>

      {/* Notice */}
      <div
        style={{
          margin: "10px",
          padding: "10px",
          borderRadius: "20px",
          background: "#7a1f1f",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span>Welcome to Raja Game</span>
        <span
          style={{
            background: "pink",
            padding: "5px 10px",
            borderRadius: "20px",
            color: "#333",
            fontSize: "13px",
          }}
        >
          Detail
        </span>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-around",
          margin: "10px",
          gap: "8px",
        }}
      >
        {(["30s", "1Min", "3Min", "5Min"] as const).map((tab) => (
          <button
            type="button"
            key={tab}
            data-ocid={`game.${tab.toLowerCase()}.tab`}
            onClick={() => setActiveTab(tab)}
            style={{
              flex: 1,
              padding: "10px 4px",
              borderRadius: "10px",
              border: "none",
              fontWeight: "bold",
              cursor: "pointer",
              background: activeTab === tab ? "#f4b400" : "#5c1414",
              color: activeTab === tab ? "black" : "white",
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Game Box (Timer) */}
      <div
        data-ocid="timer.panel"
        style={{
          background: "linear-gradient(#f4b400,#ffcc00)",
          margin: "10px",
          padding: "15px",
          borderRadius: "15px",
          color: "black",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: "14px", marginBottom: "4px" }}>
          Time remaining · Round #{roundId.toString()}
        </div>
        <div
          style={{
            fontSize: "48px",
            fontWeight: "bold",
            color: timerUrgent ? "#c0392b" : "black",
          }}
        >
          <div
            style={{ display: "flex", gap: "5px", justifyContent: "center" }}
          >
            {timeLeft
              .toString()
              .padStart(2, "0")
              .split("")
              .map((d, i) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: digit position
                  key={i}
                  style={{
                    background: "#000",
                    color: "#fff",
                    padding: "10px",
                    fontSize: "20px",
                    borderRadius: "5px",
                    width: "30px",
                    textAlign: "center",
                    fontWeight: "bold",
                  }}
                >
                  {d}
                </div>
              ))}
          </div>
        </div>
        {betPlaced ? (
          <div style={{ fontSize: "12px", opacity: 0.7 }}>
            ⏳ Bet locked — waiting for result...
          </div>
        ) : timeLeft <= 3 ? (
          <div
            style={{ fontSize: "12px", color: "#c0392b", fontWeight: "bold" }}
          >
            ⚠️ Betting closing!
          </div>
        ) : null}
      </div>

      {/* Last Result */}
      <AnimatePresence>
        {lastResult && (
          <motion.div
            data-ocid="result.panel"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            style={{
              margin: "0 10px 4px",
              padding: "12px 16px",
              borderRadius: "12px",
              background: lastResult.won ? "#1a5c1a" : "#5c1a1a",
              border: `1px solid ${lastResult.won ? "#4ade80" : "#f87171"}`,
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                background: colorHex(lastResult.color),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "black",
                fontSize: "18px",
                color: "white",
                flexShrink: 0,
              }}
            >
              {lastResult.number}
            </div>
            <div>
              <div
                style={{
                  fontWeight: "bold",
                  color: lastResult.won ? "#4ade80" : "#f87171",
                }}
              >
                {lastResult.won
                  ? `🎉 You Won ₹${lastResult.amount}!`
                  : `😔 You Lost ₹${lastResult.amount}`}
              </div>
              <div style={{ fontSize: "12px", opacity: 0.7 }}>
                Number {lastResult.number} · {lastResult.color}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result History Strip */}
      <div
        data-ocid="results.history.panel"
        style={{
          overflowX: "auto",
          whiteSpace: "nowrap",
          margin: "10px",
          padding: "10px",
          background: "#5c1414",
          borderRadius: "10px",
        }}
      >
        {history.length === 0 ? (
          <span style={{ opacity: 0.5, fontSize: "13px" }}>No results yet</span>
        ) : (
          history.map((r, i) => {
            const num = Number(r.number);
            const ballBg =
              r.color === "Green"
                ? "green"
                : r.color === "Red"
                  ? "red"
                  : "purple";
            return (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: stable ordered history
                key={i}
                data-ocid={`results.item.${i + 1}`}
                style={{
                  display: "inline-block",
                  width: "30px",
                  height: "30px",
                  marginRight: "5px",
                  borderRadius: "50%",
                  textAlign: "center",
                  lineHeight: "30px",
                  fontSize: "14px",
                  background: ballBg,
                  color: "white",
                  fontWeight: "bold",
                }}
              >
                {num}
              </div>
            );
          })
        )}
      </div>

      {/* Color Buttons */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-around",
          margin: "10px",
          gap: "8px",
        }}
      >
        {(["Green", "Violet", "Red"] as const).map((color) => {
          const isSelected = selectedColor === color;
          const bg =
            color === "Green"
              ? "#1e8449"
              : color === "Violet"
                ? "#6c3483"
                : "#c0392b";
          return (
            <button
              type="button"
              key={color}
              data-ocid={`color.${color.toLowerCase()}.button`}
              onClick={() => handleSelectColor(color)}
              disabled={betPlaced}
              style={{
                flex: 1,
                padding: "15px",
                borderRadius: "12px",
                border: isSelected
                  ? "3px solid white"
                  : "3px solid transparent",
                textAlign: "center",
                fontWeight: "bold",
                cursor: betPlaced ? "not-allowed" : "pointer",
                background: bg,
                color: "white",
                opacity: betPlaced ? 0.6 : 1,
              }}
            >
              {color}
            </button>
          );
        })}
      </div>

      {/* Number Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5,1fr)",
          gap: "10px",
          padding: "10px",
        }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
          const col = numberToColor(n);
          const isSelected = selectedNumber === n;
          const tileColor = colorHex(col);
          return (
            <button
              type="button"
              key={n}
              data-ocid={`number.${n}.button`}
              onClick={() => handleSelectNumber(n)}
              disabled={betPlaced}
              style={{
                background: isSelected ? tileColor : "#fff",
                color: isSelected ? "white" : "black",
                padding: "15px",
                borderRadius: "50%",
                textAlign: "center",
                fontWeight: "bold",
                border: isSelected
                  ? `2px solid ${tileColor}`
                  : "2px solid #ddd",
                boxShadow: "0 2px 5px rgba(0,0,0,0.5)",
                cursor: betPlaced ? "not-allowed" : "pointer",
                opacity: betPlaced ? 0.6 : 1,
                aspectRatio: "1",
              }}
            >
              {n}
            </button>
          );
        })}
      </div>

      {/* Bet Amounts */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-around",
          margin: "10px",
          gap: "8px",
        }}
      >
        {[
          { label: "x1", value: 10n },
          { label: "x5", value: 50n },
          { label: "x10", value: 100n },
          { label: "x20", value: 200n },
          { label: "x50", value: 500n },
        ].map((m) => (
          <button
            type="button"
            key={m.label}
            data-ocid={`bet.amount.${m.label}.button`}
            onClick={() => !betPlaced && setBetAmount(m.value)}
            disabled={betPlaced}
            style={{
              flex: 1,
              padding: "10px",
              border: "none",
              borderRadius: "20px",
              background: betAmount === m.value ? "#f4b400" : "#5c1414",
              color: betAmount === m.value ? "black" : "white",
              fontWeight: "bold",
              cursor: betPlaced ? "not-allowed" : "pointer",
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Selection summary + Place Bet */}
      {(selectedColor !== null || selectedNumber !== null) && !betPlaced && (
        <div
          style={{
            margin: "0 10px",
            padding: "10px 16px",
            borderRadius: "10px",
            background: "#7a1f1f",
            textAlign: "center",
            fontSize: "14px",
            color: "#f4b400",
          }}
        >
          Betting ₹{betAmount.toString()} on{" "}
          <strong>{selectedColor ?? `Number ${selectedNumber}`}</strong>
        </div>
      )}

      <div style={{ margin: "10px" }}>
        <button
          type="button"
          data-ocid="bet.submit_button"
          onClick={handlePlaceBet}
          disabled={!canBet || isLoading}
          style={{
            width: "100%",
            padding: "15px",
            border: "none",
            borderRadius: "12px",
            background: canBet ? "#f4b400" : "#5c1414",
            color: canBet ? "black" : "rgba(255,255,255,0.4)",
            fontWeight: "bold",
            fontSize: "16px",
            cursor: canBet && !isLoading ? "pointer" : "not-allowed",
          }}
        >
          {isLoading ? "Placing..." : betPlaced ? "✓ BET PLACED" : "PLACE BET"}
        </button>
        {betPlaced && (
          <button
            type="button"
            data-ocid="bet.cancel_button"
            onClick={handleCancelBet}
            disabled={isLoading || timeLeft <= 5}
            style={{
              width: "100%",
              marginTop: "8px",
              padding: "10px",
              border: "1px solid #ff5c5c",
              borderRadius: "12px",
              background: "transparent",
              color: "#ff5c5c",
              fontWeight: "bold",
              cursor: isLoading || timeLeft <= 5 ? "not-allowed" : "pointer",
              opacity: isLoading || timeLeft <= 5 ? 0.5 : 1,
            }}
          >
            Cancel Bet
          </button>
        )}
      </div>

      {/* Recent Results */}
      <div
        style={{
          margin: "10px",
          padding: "15px",
          background: "#7a1f1f",
          borderRadius: "12px",
        }}
      >
        <div
          style={{
            fontSize: "12px",
            fontWeight: "bold",
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            color: "#f4b400",
            marginBottom: "10px",
          }}
        >
          Recent Results
        </div>
        {history.length === 0 ? (
          <div
            data-ocid="results.empty_state"
            style={{
              textAlign: "center",
              padding: "16px",
              opacity: 0.5,
              fontSize: "14px",
            }}
          >
            No results yet
          </div>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {history.map((r, i) => {
              const num = Number(r.number);
              const bg = colorHex(r.color);
              return (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: stable ordered history
                  key={i}
                  data-ocid={`results.item.${i + 1}`}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    background: bg,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                    fontWeight: "bold",
                    fontSize: "16px",
                  }}
                  title={`${num} (${r.color})`}
                >
                  {num}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div
        style={{
          margin: "10px",
          padding: "15px",
          background: "#7a1f1f",
          borderRadius: "12px",
        }}
        data-ocid="tx_history.section"
      >
        <div
          style={{
            fontSize: "12px",
            fontWeight: "bold",
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            color: "#f4b400",
            marginBottom: "10px",
            textAlign: "center",
          }}
        >
          Transaction History
        </div>
        {txHistory.length === 0 ? (
          <div
            data-ocid="tx_history.empty_state"
            style={{
              textAlign: "center",
              padding: "16px",
              opacity: 0.5,
              fontSize: "14px",
            }}
          >
            No transactions yet
          </div>
        ) : (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "8px" }}
            data-ocid="tx_history.list"
          >
            {txHistory.map((tx, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: stable ordered history
                key={i}
                data-ocid={`tx_history.item.${i + 1}`}
                style={{
                  background: "#8b2a2a",
                  borderRadius: "10px",
                  padding: "12px 15px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "bold",
                      padding: "2px 8px",
                      borderRadius: "20px",
                      background: tx.type === "Deposit" ? "#1a5c1a" : "#5c1a1a",
                      color: tx.type === "Deposit" ? "#4ade80" : "#f87171",
                      border: `1px solid ${tx.type === "Deposit" ? "#4ade80" : "#f87171"}`,
                    }}
                  >
                    {tx.type}
                  </span>
                  <span
                    style={{
                      fontWeight: "bold",
                      color: tx.type === "Deposit" ? "#4ade80" : "#f87171",
                    }}
                  >
                    ₹{tx.amount}
                  </span>
                </div>
                <span style={{ fontSize: "12px", opacity: 0.6 }}>
                  {tx.time}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer
        style={{
          padding: "16px",
          textAlign: "center",
          fontSize: "12px",
          color: "rgba(255,255,255,0.4)",
          marginBottom: "8px",
        }}
      >
        © {new Date().getFullYear()} Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: "rgba(255,255,255,0.5)",
            textDecoration: "underline",
          }}
        >
          caffeine.ai
        </a>
      </footer>

      {/* Bottom Nav */}
      <BottomNav activeTab={activeNavTab} onNavigate={handleNavNavigate} />
    </div>
  );
}

function AppInner() {
  const { identity, isInitializing } = useInternetIdentity();
  const [view, setView] = useState<"login" | "register">("login");
  const [demoLoggedIn, setDemoLoggedIn] = useState(
    () => !!localStorage.getItem("rg_session"),
  );

  if (isInitializing) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: BG_GRADIENT }}
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{
            duration: 1.2,
            repeat: Number.POSITIVE_INFINITY,
            ease: "linear",
          }}
          className="w-10 h-10 rounded-full border-4 border-transparent"
          style={{
            borderTopColor: "oklch(0.73 0.14 75)",
            borderRightColor: "oklch(0.73 0.14 75 / 0.4)",
          }}
        />
      </div>
    );
  }

  if (identity || demoLoggedIn) return <Game />;

  return (
    <AnimatePresence mode="wait">
      {view === "login" ? (
        <motion.div
          key="login"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ duration: 0.25 }}
        >
          <LoginScreen
            onRegister={() => setView("register")}
            onDemoLogin={setDemoLoggedIn}
          />
        </motion.div>
      ) : (
        <motion.div
          key="register"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.25 }}
        >
          <RegisterScreen onLogin={() => setView("login")} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <InternetIdentityProvider>
      <AppInner />
    </InternetIdentityProvider>
  );
}
