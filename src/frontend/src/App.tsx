import { Toaster } from "@/components/ui/sonner";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { BetType, RoundResult } from "./backend.d";
import { useActor } from "./hooks/useActor";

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

export default function App() {
  const { actor } = useActor();
  const [balance, setBalance] = useState<bigint>(0n);
  const [roundId, setRoundId] = useState<bigint>(1n);
  const [timeLeft, setTimeLeft] = useState(ROUND_DURATION);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [betAmount, setBetAmount] = useState<bigint>(10n);
  const [betPlaced, setBetPlaced] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<RoundResult[]>([]);
  const [lastResult, setLastResult] = useState<{
    number: number;
    color: string;
    won: boolean;
    amount: bigint;
  } | null>(null);
  const [isResolving, setIsResolving] = useState(false);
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
      const result = await actor.resolveRound(roundIdRef.current);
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
          { color: col, number: result.number, timestamp: result.timestamp },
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
        const result = await actor.resolveRound(roundIdRef.current);
        const num = Number(result.number);
        const col = result.color;
        setLastResult({ number: num, color: col, won: false, amount: 0n });
        setHistory((prev) =>
          [
            { color: col, number: result.number, timestamp: result.timestamp },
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

  // Timer — use ref to avoid stale closure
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
      const newBal = await actor.deposit();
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
          <div className="flex items-center gap-3">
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
          </div>
        </div>
      </header>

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

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-4 space-y-4">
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
              background:
                "linear-gradient(135deg, oklch(0.32 0.13 22), oklch(0.22 0.09 18))",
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
                  background: "oklch(0.18 0.06 18 / 0.6)",
                  color: "oklch(0.73 0.14 75)",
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
                      background: "oklch(0.12 0.01 220)",
                      width: 72,
                      height: 88,
                      fontSize: 64,
                      fontWeight: 900,
                      fontVariantNumeric: "tabular-nums",
                      color: timerUrgent ? "oklch(0.54 0.20 22)" : "white",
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
              style={{ background: "oklch(0.18 0.06 18 / 0.6)" }}
            >
              <motion.div
                className="h-full rounded-full"
                style={{
                  background: timerUrgent
                    ? "oklch(0.54 0.20 22)"
                    : "oklch(0.73 0.14 75)",
                }}
                animate={{ width: `${timerPercent}%` }}
                transition={{ duration: 0.9, ease: "linear" }}
              />
            </div>
            <div
              className="text-center mt-1 text-xs"
              style={{ color: "oklch(0.73 0.14 75 / 0.6)" }}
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
                  border: `1px solid ${lastResult.won ? "oklch(0.64 0.18 155 / 0.3)" : "oklch(0.54 0.20 22 / 0.3)"}`,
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
                    className="aspect-square rounded-xl font-black text-xl text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: isSelected
                        ? tileColor
                        : "oklch(0.18 0.01 220)",
                      border: isSelected
                        ? `2px solid ${tileColor}`
                        : "2px solid oklch(0.32 0.02 220)",
                      boxShadow: isSelected
                        ? `0 0 15px ${tileColor}80`
                        : undefined,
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
