import Map "mo:core/Map";
import List "mo:core/List";
import Array "mo:core/Array";
import Principal "mo:core/Principal";
import Nat "mo:core/Nat";
import Time "mo:core/Time";
import Order "mo:core/Order";
import Runtime "mo:core/Runtime";
import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";



actor {
  // Access control state
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // Types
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

  public type PlayerDTO = {
    balance : Nat;
  };

  type PlayerEntry = {
    principal : Principal;
    player : Player;
  };

  module PlayerEntry {
    public func compare(entry1 : PlayerEntry, entry2 : PlayerEntry) : Order.Order {
      switch (Nat.compare(entry1.player.balance, entry2.player.balance)) {
        case (#equal) { entry1.principal.toText().compare(entry2.principal.toText()) };
        case (order) { order };
      };
    };
  };

  type RoundResult = {
    number : Nat;
    color : Text;
    timestamp : Time.Time;
  };

  public type Winner = {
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

  type ResolveRoundResult = {
    number : Nat;
    color : Text;
    timestamp : Time.Time;
    winners : [Winner];
  };

  public type UserProfile = {
    name : Text;
  };

  // State
  let players = Map.empty<Principal, Player>();
  let roundResults = List.empty<RoundResult>();
  let pendingBets = List.empty<(Principal, Bet)>();
  var lastRoundTimestamp = Time.now() - 70_000_000_000;
  let userProfiles = Map.empty<Principal, UserProfile>();

  // User Profile Functions
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Helper functions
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

  func getOrCreatePlayer(principal : Principal) : Player {
    switch (players.get(principal)) {
      case (null) {
        let newPlayer : Player = {
          balance = 1000;
          bets = List.empty<Bet>();
        };
        players.add(principal, newPlayer);
        newPlayer;
      };
      case (?player) { player };
    };
  };

  func validateBalance(player : Player, betAmount : Nat) {
    if (player.balance < betAmount) {
      Runtime.trap("Not enough balance for this bet. ");
    };
  };

  func touchPlayer(principal : Principal) : () {
    ignore getOrCreatePlayer(principal); // Side effect: adds new player if not exists.
  };

  // Place a bet
  public shared ({ caller }) func placeBet(betType : BetType, amount : Nat, roundId : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can place bets");
    };

    if (600_000_000_000 - (Time.now() - lastRoundTimestamp) <= 0) {
      Runtime.trap("Betting is currently closed. Please try again shortly ");
    };

    if (amount <= 0) { Runtime.trap("Bet amount must be greater than zero. ") };

    let player = getOrCreatePlayer(caller);
    validateBalance(player, amount);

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

  // Cancel bet
  public shared ({ caller }) func cancelBet(roundId : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can cancel bets");
    };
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
    touchPlayer(caller); // Ensure player exists.
  };

  // Deposit (add balance or create player)
  public shared ({ caller }) func deposit() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can deposit");
    };
    let player = getOrCreatePlayer(caller);
    let newBalance = player.balance + 500;
    let updatedPlayer : Player = { balance = newBalance; bets = player.bets };
    players.add(caller, updatedPlayer);
  };

  // Withdraw (deduct from balance)
  public shared ({ caller }) func withdraw(amount : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can withdraw");
    };
    if (amount == 0) { Runtime.trap("Withdraw amount must be greater than zero.") };
    let player = getOrCreatePlayer(caller);
    if (player.balance < amount) {
      Runtime.trap("Insufficient balance for withdrawal.");
    };
    let updatedPlayer : Player = { balance = player.balance - amount; bets = player.bets };
    players.add(caller, updatedPlayer);
  };

  // Get balance
  public query ({ caller }) func getBalance() : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view balance");
    };
    switch (players.get(caller)) {
      case (null) { 1000 };
      case (?player) { player.balance };
    };
  };

  // Resolve round (determine winning number/color and pay out winners)
  public shared ({ caller }) func resolveRound(roundId : Nat, betNumber : Nat) : async {
    number : Nat;
    color : Text;
    winners : [Winner];
    id : Nat;
  } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can resolve rounds");
    };
    let number = betNumber % 10;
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

        let player = getOrCreatePlayer(playerId);
        let updatedPlayer : Player = {
          balance = player.balance + wonAmount;
          bets = player.bets;
        };
        players.add(playerId, updatedPlayer);

        if (wonAmount > 0) {
          winners.add({
            player = playerId;
            amountWon = wonAmount + bet.amount;
          });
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
    lastRoundTimestamp := Time.now();

    { number; color; winners = winners.toArray().sort(); id = roundId };
  };

  // Get round history
  public query ({ caller }) func getRoundHistory() : async [RoundResult] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view round history");
    };
    let roundResultsArray = roundResults.toArray();
    let startIndex = Nat.min(20, roundResultsArray.size());
    Array.tabulate(
      Nat.min(20, roundResultsArray.size()),
      func(i) { roundResultsArray[startIndex + i] },
    );
  };
};
