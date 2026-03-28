import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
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

const BET_AMOUNTS = [10n, 50n, 100n, 500n];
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

function LoginScreen({ onRegister }: { onRegister: () => void }) {
  const { login, isLoggingIn, isInitializing } = useInternetIdentity();
  const [phone, setPhone] = useState("");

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
              htmlFor="phone"
              className="block text-xs font-semibold uppercase tracking-widest mb-1.5"
              style={{ color: "oklch(0.73 0.14 75 / 0.8)" }}
            >
              Phone Number
            </label>
            <StyledInput
              id="phone"
              type="tel"
              placeholder="Phone Number"
              value={phone}
              onChange={setPhone}
              data-ocid="login.input"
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
  const { login, isLoggingIn } = useInternetIdentity();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  const handleRegister = async () => {
    if (!phone || !password || !confirmPassword) {
      toast.error("Please fill in all required fields.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    toast("Registering...", { duration: 2000 });
    await login();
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
            Register your phone
          </h3>

          <div>
            <label
              htmlFor="reg-phone"
              className="block text-xs font-semibold uppercase tracking-widest mb-1.5"
              style={{ color: "oklch(0.73 0.14 75 / 0.8)" }}
            >
              Phone Number{" "}
              <span style={{ color: "oklch(0.54 0.20 22)" }}>*</span>
            </label>
            <StyledInput
              id="reg-phone"
              type="tel"
              placeholder="Phone Number"
              value={phone}
              onChange={setPhone}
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

function Game() {
  const { actor } = useActor();
  const { clear } = useInternetIdentity();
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

  const timerPercent = (timeLeft / ROUND_DURATION) * 100;
  const timerUrgent = timeLeft <= 5;
  const canBet =
    !betPlaced &&
    (selectedColor !== null || selectedNumber !== null) &&
    timeLeft > 3;

  return (
    <div className="min-h-screen flex flex-col">
      <Toaster position="top-center" theme="dark" />

      {/* Header */}
      <header
        className="sticky top-0 z-50"
        style={{
          background:
            "linear-gradient(180deg, oklch(0.18 0.09 18), oklch(0.20 0.07 18))",
        }}
      >
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">👑</span>
            <h1
              className="text-xl font-bold tracking-widest gold-glow"
              style={{ color: "oklch(0.73 0.14 75)" }}
            >
              RAJA GAME
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right">
              <div className="text-xs text-muted-foreground uppercase tracking-wider">
                Balance
              </div>
              <div
                className="font-bold text-lg"
                style={{ color: "oklch(0.73 0.14 75)" }}
              >
                ₹{balance.toString()}
              </div>
            </div>
            <button
              type="button"
              data-ocid="deposit.button"
              onClick={handleDeposit}
              className="px-3 py-1.5 rounded-md text-sm font-semibold transition-all active:scale-95"
              style={{ background: "oklch(0.54 0.20 22)", color: "white" }}
            >
              + Deposit
            </button>
            <button
              type="button"
              data-ocid="withdraw.open_modal_button"
              onClick={() => setWithdrawOpen(true)}
              className="px-3 py-1.5 rounded-md text-sm font-semibold transition-all active:scale-95"
              style={{
                background: "oklch(0.38 0.14 30 / 0.85)",
                border: "1px solid oklch(0.54 0.18 30 / 0.5)",
                color: "oklch(0.80 0.12 38)",
              }}
            >
              Withdraw
            </button>
            <button
              type="button"
              data-ocid="logout.button"
              onClick={clear}
              className="px-3 py-1.5 rounded-md text-sm font-semibold transition-all active:scale-95"
              style={{
                background: "transparent",
                border: "1px solid oklch(0.40 0.04 220)",
                color: "oklch(0.55 0.04 220)",
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Withdraw Modal */}
      <WithdrawModal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        balance={balance}
        onSuccess={(newBal) => setBalance(newBal)}
      />

      {/* Promo strip */}
      <div
        className="py-2 text-center text-sm font-semibold tracking-wide"
        style={{
          background:
            "linear-gradient(90deg, oklch(0.28 0.10 22), oklch(0.36 0.14 22), oklch(0.28 0.10 22))",
          color: "oklch(0.73 0.14 75)",
        }}
      >
        🎰 Predict the winning color or number — Win BIG! 🎰
      </div>

      {/* WinGo Tabs */}
      <div className="max-w-2xl mx-auto w-full px-4 pt-3">
        <div className="flex gap-2">
          {(["30s", "1Min", "3Min", "5Min"] as const).map((tab) => (
            <button
              type="button"
              key={tab}
              data-ocid={`game.${tab.toLowerCase()}.tab`}
              onClick={() => setActiveTab(tab)}
              className="flex-1 py-2 rounded-xl text-sm font-bold transition-all"
              style={{
                background:
                  activeTab === tab
                    ? "oklch(0.73 0.14 75)"
                    : "oklch(0.22 0.06 18)",
                color:
                  activeTab === tab
                    ? "oklch(0.14 0.05 18)"
                    : "oklch(0.70 0.05 220)",
                border:
                  activeTab === tab
                    ? "2px solid oklch(0.73 0.14 75)"
                    : "2px solid oklch(0.32 0.06 18 / 0.5)",
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-3 space-y-4">
        {/* Main game card */}
        <div
          className="rounded-2xl card-glow overflow-hidden"
          style={{ background: "oklch(0.24 0.01 220)" }}
        >
          {/* Timer section */}
          <div
            data-ocid="timer.panel"
            className="relative px-6 py-5"
            style={{
              background: "oklch(0.73 0.14 75)",
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <div
                className="text-sm font-semibold uppercase tracking-widest"
                style={{ color: "oklch(0.73 0.14 75 / 0.8)" }}
              >
                Round
              </div>
              <div
                className="px-3 py-1 rounded-full text-xs font-bold"
                style={{
                  background: "oklch(0.14 0.05 18 / 0.3)",
                  color: "oklch(0.14 0.05 18)",
                }}
              >
                #{roundId.toString()}
              </div>
            </div>
            <div className="flex items-center justify-center gap-3 my-2">
              {String(timeLeft)
                .padStart(2, "0")
                .split("")
                .map((digit, i) => (
                  <motion.div
                    // biome-ignore lint/suspicious/noArrayIndexKey: stable positional digits
                    key={i}
                    className="flex items-center justify-center rounded-xl"
                    style={{
                      background: "oklch(0.14 0.05 18 / 0.2)",
                      width: 72,
                      height: 88,
                      fontSize: 64,
                      fontWeight: 900,
                      fontVariantNumeric: "tabular-nums",
                      color: timerUrgent
                        ? "oklch(0.54 0.20 22)"
                        : "oklch(0.12 0.04 18)",
                      boxShadow: "inset 0 2px 8px oklch(0 0 0 / 0.6)",
                    }}
                    animate={timerUrgent ? { scale: [1, 1.05, 1] } : {}}
                    transition={{
                      duration: 0.5,
                      repeat: timerUrgent ? Number.POSITIVE_INFINITY : 0,
                    }}
                  >
                    {digit}
                  </motion.div>
                ))}
              <div
                className="text-5xl font-black"
                style={{ color: timerUrgent ? "oklch(0.54 0.20 22)" : "white" }}
              >
                s
              </div>
            </div>
            {/* Progress bar */}
            <div
              className="mt-3 h-1.5 rounded-full overflow-hidden"
              style={{ background: "oklch(0.14 0.05 18 / 0.2)" }}
            >
              <motion.div
                className="h-full rounded-full"
                style={{
                  background: timerUrgent
                    ? "oklch(0.54 0.20 22)"
                    : "oklch(0.14 0.05 18 / 0.5)",
                }}
                animate={{ width: `${timerPercent}%` }}
                transition={{ duration: 0.9, ease: "linear" }}
              />
            </div>
            <div
              className="text-center mt-1 text-xs"
              style={{ color: "oklch(0.14 0.05 18 / 0.7)" }}
            >
              {betPlaced
                ? "⏳ Bet locked — waiting for result..."
                : timeLeft <= 3
                  ? "⚠️ Betting closing!"
                  : "Place your bet before time runs out"}
            </div>
          </div>

          {/* Result notification */}
          <AnimatePresence>
            {lastResult && (
              <motion.div
                data-ocid="result.panel"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mx-4 mt-4 px-4 py-3 rounded-xl flex items-center gap-3"
                style={{
                  background: lastResult.won
                    ? "oklch(0.64 0.18 155 / 0.15)"
                    : "oklch(0.54 0.20 22 / 0.15)",
                  border: `1px solid ${
                    lastResult.won
                      ? "oklch(0.64 0.18 155 / 0.3)"
                      : "oklch(0.54 0.20 22 / 0.3)"
                  }`,
                }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-black flex-shrink-0"
                  style={{ background: colorHex(lastResult.color) }}
                >
                  {lastResult.number}
                </div>
                <div className="flex-1">
                  <div
                    className="font-bold"
                    style={{
                      color: lastResult.won
                        ? "oklch(0.64 0.18 155)"
                        : "oklch(0.54 0.20 22)",
                    }}
                  >
                    {lastResult.won
                      ? `🎉 You Won ₹${lastResult.amount}!`
                      : `😔 You Lost ₹${lastResult.amount}`}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Number {lastResult.number} · {lastResult.color}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Color bets */}
          <div className="px-4 pt-4">
            <div
              className="text-xs font-semibold uppercase tracking-widest mb-2"
              style={{ color: "oklch(0.73 0.14 75 / 0.7)" }}
            >
              Choose Color
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["Green", "Violet", "Red"] as const).map((color) => {
                const isSelected = selectedColor === color;
                const btnBg =
                  color === "Green"
                    ? "oklch(0.64 0.18 155)"
                    : color === "Violet"
                      ? "oklch(0.52 0.22 290)"
                      : "oklch(0.54 0.20 22)";
                const glowClass =
                  color === "Green"
                    ? "btn-green-glow"
                    : color === "Violet"
                      ? "btn-violet-glow"
                      : "btn-red-glow";
                return (
                  <motion.button
                    type="button"
                    key={color}
                    data-ocid={`color.${color.toLowerCase()}.button`}
                    onClick={() => handleSelectColor(color)}
                    disabled={betPlaced}
                    whileHover={{ scale: betPlaced ? 1 : 1.02 }}
                    whileTap={{ scale: betPlaced ? 1 : 0.97 }}
                    className={`relative py-4 px-2 rounded-xl font-bold text-white text-sm transition-all ${glowClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                    style={{
                      background: isSelected
                        ? btnBg
                        : `${btnBg.replace(")", " / 0.25)")}`,
                      border: isSelected
                        ? `2px solid ${btnBg}`
                        : `2px solid ${btnBg.replace(")", " / 0.3)")}`,
                      boxShadow: isSelected
                        ? `0 0 20px ${btnBg.replace(")", " / 0.5)")}`
                        : undefined,
                    }}
                  >
                    <div className="text-center">
                      <div className="text-base">
                        {color === "Green"
                          ? "🟢"
                          : color === "Violet"
                            ? "🟣"
                            : "🔴"}
                      </div>
                      <div className="mt-0.5">{color}</div>
                      <div className="text-xs opacity-80 font-normal">
                        2× win
                      </div>
                    </div>
                    {isSelected && (
                      <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-white animate-pulse" />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Number grid */}
          <div className="px-4 pt-4">
            <div
              className="text-xs font-semibold uppercase tracking-widest mb-2"
              style={{ color: "oklch(0.73 0.14 75 / 0.7)" }}
            >
              Choose Number
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
                const col = numberToColor(n);
                const isSelected = selectedNumber === n;
                const tileColor = colorHex(col);
                return (
                  <motion.button
                    type="button"
                    key={n}
                    data-ocid={`number.${n}.button`}
                    onClick={() => handleSelectNumber(n)}
                    disabled={betPlaced}
                    whileHover={{ scale: betPlaced ? 1 : 1.08 }}
                    whileTap={{ scale: betPlaced ? 1 : 0.93 }}
                    className="aspect-square rounded-full font-black text-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: isSelected ? tileColor : "white",
                      color: isSelected ? "white" : "black",
                      border: isSelected
                        ? `2px solid ${tileColor}`
                        : "2px solid #ddd",
                      boxShadow: isSelected
                        ? `0 0 15px ${tileColor}80`
                        : "0 2px 6px rgba(0,0,0,0.25)",
                    }}
                  >
                    {n}
                  </motion.button>
                );
              })}
            </div>
            <div className="flex gap-3 mt-2 text-xs justify-center">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-game-green inline-block" />{" "}
                1,3,7,9
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-game-violet inline-block" />{" "}
                0,5
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-game-red inline-block" />{" "}
                2,4,6,8
              </span>
            </div>
          </div>

          {/* Bet controls */}
          <div className="px-4 pt-4 pb-5">
            <div
              className="text-xs font-semibold uppercase tracking-widest mb-2"
              style={{ color: "oklch(0.73 0.14 75 / 0.7)" }}
            >
              Bet Amount
            </div>
            <div className="flex gap-2 flex-wrap mb-4">
              {BET_AMOUNTS.map((amt) => (
                <button
                  type="button"
                  key={amt.toString()}
                  data-ocid={`bet.amount.${amt}.button`}
                  onClick={() => !betPlaced && setBetAmount(amt)}
                  disabled={betPlaced}
                  className="px-4 py-2 rounded-full text-sm font-bold transition-all disabled:cursor-not-allowed"
                  style={{
                    background:
                      betAmount === amt
                        ? "oklch(0.73 0.14 75)"
                        : "oklch(0.28 0.01 220)",
                    color:
                      betAmount === amt
                        ? "oklch(0.14 0.05 18)"
                        : "oklch(0.80 0.01 60)",
                    border:
                      betAmount === amt
                        ? "2px solid oklch(0.73 0.14 75)"
                        : "2px solid oklch(0.35 0.02 220)",
                  }}
                >
                  ₹{amt.toString()}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <motion.button
                type="button"
                data-ocid="bet.submit_button"
                onClick={handlePlaceBet}
                disabled={!canBet || isLoading}
                whileHover={{ scale: canBet && !isLoading ? 1.02 : 1 }}
                whileTap={{ scale: canBet && !isLoading ? 0.98 : 1 }}
                className="flex-1 py-3 rounded-xl font-black text-lg tracking-wider transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: canBet
                    ? "linear-gradient(135deg, oklch(0.73 0.14 75), oklch(0.65 0.16 55))"
                    : "oklch(0.30 0.01 220)",
                  color: canBet
                    ? "oklch(0.14 0.05 18)"
                    : "oklch(0.50 0.01 220)",
                  boxShadow: canBet
                    ? "0 4px 20px oklch(0.73 0.14 75 / 0.3)"
                    : undefined,
                }}
              >
                {isLoading
                  ? "Placing..."
                  : betPlaced
                    ? "✓ BET PLACED"
                    : "PLACE BET"}
              </motion.button>

              {betPlaced && (
                <motion.button
                  type="button"
                  data-ocid="bet.cancel_button"
                  onClick={handleCancelBet}
                  disabled={isLoading || timeLeft <= 5}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  whileTap={{ scale: 0.97 }}
                  className="px-4 py-3 rounded-xl font-semibold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    background: "oklch(0.54 0.20 22 / 0.2)",
                    border: "1px solid oklch(0.54 0.20 22 / 0.4)",
                    color: "oklch(0.54 0.20 22)",
                  }}
                >
                  Cancel
                </motion.button>
              )}
            </div>

            {/* Selection summary */}
            <AnimatePresence>
              {(selectedColor || selectedNumber !== null) && !betPlaced && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 px-3 py-2 rounded-lg text-sm text-center"
                  style={{
                    background: "oklch(0.20 0.01 220)",
                    color: "oklch(0.73 0.14 75)",
                  }}
                >
                  Betting ₹{betAmount.toString()} on{" "}
                  <strong>{selectedColor ?? `Number ${selectedNumber}`}</strong>
                  {selectedNumber !== null && (
                    <span className="ml-1 opacity-70">(wins 9×)</span>
                  )}
                  {selectedColor !== null && (
                    <span className="ml-1 opacity-70">(wins 2×)</span>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Recent results */}
        <div
          className="rounded-2xl card-glow p-4"
          style={{ background: "oklch(0.24 0.01 220)" }}
        >
          <div
            className="text-xs font-semibold uppercase tracking-widest mb-3"
            style={{ color: "oklch(0.73 0.14 75 / 0.7)" }}
          >
            Recent Results
          </div>
          {history.length === 0 ? (
            <div
              data-ocid="results.empty_state"
              className="text-center py-6 text-muted-foreground text-sm"
            >
              No results yet — first round in progress!
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {history.map((r, i) => {
                const num = Number(r.number);
                const bg = colorHex(r.color);
                return (
                  <motion.div
                    // biome-ignore lint/suspicious/noArrayIndexKey: stable ordered history
                    key={i}
                    data-ocid={`results.item.${i + 1}`}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-black text-base flex-shrink-0"
                    style={{ background: bg, boxShadow: `0 0 10px ${bg}60` }}
                    title={`Round result: ${num} (${r.color})`}
                  >
                    {num}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer
        className="py-4 text-center text-xs"
        style={{ color: "oklch(0.50 0.02 220)" }}
      >
        © {new Date().getFullYear()} Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:opacity-80 transition-opacity"
          style={{ color: "oklch(0.60 0.05 220)" }}
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}

function AppInner() {
  const { identity, isInitializing } = useInternetIdentity();
  const [view, setView] = useState<"login" | "register">("login");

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

  if (identity) return <Game />;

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
          <LoginScreen onRegister={() => setView("register")} />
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
