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
export interface UserProfile {
    name: string;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    cancelBet(roundId: bigint): Promise<void>;
    deposit(): Promise<void>;
    withdraw(amount: bigint): Promise<void>;
    getBalance(): Promise<bigint>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getRoundHistory(): Promise<Array<RoundResult>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    placeBet(betType: BetType, amount: bigint, roundId: bigint): Promise<void>;
    resolveRound(roundId: bigint, betNumber: bigint): Promise<{
        id: bigint;
        color: string;
        number: bigint;
        winners: Array<Winner>;
    }>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
}
