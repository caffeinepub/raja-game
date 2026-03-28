import Map "mo:core/Map";
import List "mo:core/List";
import Array "mo:core/Array";
import Principal "mo:core/Principal";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Iter "mo:core/Iter";
import Order "mo:core/Order";
import Runtime "mo:core/Runtime";

actor {
  type RoundResult = {
    number : Nat;
    color : Text;
    timestamp : Time.Time;
  };

  type Bet = {
    betType : BetType;
    amount : Nat;
    roundId : Nat;
    timestamp : Time.Time;
  };

  type Player = {
    balance : Nat;
    bets : List.List<Bet>;
  };

  type PlayerDTO = {
    balance : Nat;
  };

  type BetType = {
    #color : Text;
    #number : Nat;
  };

  module BetType {
    public func compare(betType1 : BetType, betType2 : BetType) : Order.Order {
      switch (betType1, betType2) {
        case (#color(color1), #color(color2)) { Text.compare(color1, color2) };
        case (#color(_), #number(_)) { #less };
        case (#number(_), #color(_)) { #greater };
        case (#number(number1), #number(number2)) { Nat.compare(number1, number2) };
      };
    };
  };

  type ResolveRoundResult = {
    number : Nat;
    color : Text;
    timestamp : Time.Time;
    winners : [Winner];
  };

  type Winner = {
    player : Principal;
    amountWon : Nat;
  };

  module Winner {
    public func compare(winner1 : Winner, winner2 : Winner) : Order.Order {
      switch (Nat.compare(winner1.amountWon, winner2.amountWon)) {
        case (#equal) { winner1.player.toText().compare(winner2.player.toText()) };
        case (order) { order };
      };
    };
  };

  let players = Map.empty<Principal, Player>();
  let roundResults = List.empty<RoundResult>();
  let pendingBets = List.empty<(Principal, Bet)>();

  func getColor(number : Nat) : Text {
    switch (number) {
      case (0) { "Violet" };
      case (5) { "Violet" };
      case (1) { "Green" };
      case (3) { "Green" };
      case (7) { "Green" };
      case (9) { "Green" };
      case (2) { "Red" };
      case (4) { "Red" };
      case (6) { "Red" };
      case (8) { "Red" };
      case (_) { "" };
    };
  };

  public shared ({ caller }) func deposit() : async Nat {
    let player = players.get(caller);
    let newBalance = switch (player) {
      case (null) {
        players.add(
          caller,
          {
            balance = 1500;
            bets = List.empty<Bet>();
          },
        );
        1500;
      };
      case (?player) {
        let updatedPlayer : Player = {
          balance = player.balance + 500;
          bets = player.bets;
        };
        players.add(caller, updatedPlayer);
        updatedPlayer.balance;
      };
    };
    newBalance;
  };

  public query ({ caller }) func getBalance() : async Nat {
    switch (players.get(caller)) {
      case (null) { 1000 };
      case (?player) { player.balance };
    };
  };

  public shared ({ caller }) func placeBet(betType : BetType, amount : Nat, roundId : Nat) : async () {
    if (amount <= 0) { Runtime.trap("Bet amount must be greater than zero. ") };
    let player = switch (players.get(caller)) {
      case (null) { { balance = 1000; bets = List.empty<Bet>() } };
      case (?player) { player };
    };
    if (player.balance < amount) { Runtime.trap("Not enough balance for this bet. ") };
    let bet : Bet = {
      betType;
      amount;
      roundId;
      timestamp = Time.now();
    };
    let updatedPlayer : Player = {
      balance = player.balance - amount;
      bets = player.bets;
    };
    players.add(caller, updatedPlayer);
    pendingBets.add((caller, bet));
  };

  public shared ({ caller }) func resolveRound(roundId : Nat) : async ResolveRoundResult {
    let number = 0; // Should request from frontend for randomness
    let color = getColor(number);
    let roundResult : RoundResult = {
      number;
      color;
      timestamp = Time.now();
    };
    roundResults.add(roundResult);
    if (roundResults.size() > 20) {
      ignore roundResults.removeLast();
    };
    let winners = List.empty<Winner>();
    let remainingPendingBets = List.empty<(Principal, Bet)>();
    for ((playerId, bet) in pendingBets.reverse().values()) {
      if (bet.roundId == roundId) {
        var wonAmount = 0;
        switch (bet.betType) {
          case (#color(betColor)) {
            if (betColor == color) {
              wonAmount := bet.amount * 2;
            };
          };
          case (#number(betNumber)) {
            if (betNumber == number) {
              wonAmount := bet.amount * 9;
            };
          };
        };
        let player = switch (players.get(playerId)) {
          case (null) {
            players.add(
              playerId,
              {
                balance = 1000;
                bets = List.empty<Bet>();
              },
            );
            { balance = 1000; bets = List.empty<Bet>() };
          };
          case (?player) { player };
        };
        let updatedPlayer : Player = {
          balance = player.balance + wonAmount;
          bets = player.bets;
        };
        players.add(playerId, updatedPlayer);
        if (wonAmount > 0) {
          winners.add(
            {
              player = playerId;
              amountWon = wonAmount + bet.amount;
            },
          );
        };
      } else {
        remainingPendingBets.add((playerId, bet));
      };
    };
    pendingBets.clear();
    let reversedPendingBets = remainingPendingBets.reverse();
    for (bet in reversedPendingBets.values()) {
      pendingBets.add(bet);
    };
    {
      number;
      color;
      timestamp = Time.now();
      winners = winners.toArray().sort();
    };
  };

  public query ({ caller }) func getRoundHistory() : async [RoundResult] {
    let roundResultsArray = roundResults.toArray();
    let startIndex = if (roundResultsArray.size() > 20) {
      roundResultsArray.size() - 20;
    } else {
      0;
    };
    Array.tabulate(
      Nat.min(20, roundResultsArray.size()),
      func(i) { roundResultsArray[startIndex + i] },
    );
  };

  public shared ({ caller }) func cancelBet(roundId : Nat) : async () {
    let remainingPendingBets = List.empty<(Principal, Bet)>();
    var hasBet = false;
    for (bet in pendingBets.reverse().values()) {
      if (bet.0 == caller and bet.1.roundId == roundId) {
        hasBet := true;
      } else {
        remainingPendingBets.add(bet);
      };
    };
    if (not hasBet) { Runtime.trap("No bet for this round ") };
    pendingBets.clear();
    let reversedPendingBets = remainingPendingBets.reverse();
    for (bet in reversedPendingBets.values()) {
      pendingBets.add(bet);
    };
    switch (players.get(caller)) {
      case (null) { Runtime.trap("No bet for this round ") };
      case (?player) {
        let updatedPlayer : Player = {
          balance = player.balance;
          bets = player.bets;
        };
        players.add(caller, updatedPlayer);
      };
    };
  };
};
