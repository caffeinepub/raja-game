import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface RoundResult {
    color: string;
    number: bigint;
    timestamp: Time;
}
export type BetType = {
    __kind__: "color";
    color: string;
} | {
    __kind__: "number";
    number: bigint;
};
export type Time = bigint;
export interface Winner {
    player: Principal;
    amountWon: bigint;
}
export interface ResolveRoundResult {
    color: string;
    number: bigint;
    timestamp: Time;
    winners: Array<Winner>;
}
export interface backendInterface {
    cancelBet(roundId: bigint): Promise<void>;
    deposit(): Promise<bigint>;
    getBalance(): Promise<bigint>;
    getRoundHistory(): Promise<Array<RoundResult>>;
    placeBet(betType: BetType, amount: bigint, roundId: bigint): Promise<void>;
    resolveRound(roundId: bigint): Promise<ResolveRoundResult>;
}
