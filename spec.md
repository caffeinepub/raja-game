# Raja Game

## Current State
New project — no existing application files.

## Requested Changes (Diff)

### Add
- Color/number prediction betting game (Raja Game clone)
- Wallet section showing balance with Deposit button (+500)
- Withdraw button (UI only)
- 30-second countdown timer that resets after each round
- Color betting buttons: Green, Violet, Red
- Number grid 0-9 for number bets
- Result display showing win/loss and the drawn number
- Game logic: random number 0-9 drawn each round; color mapping (0,5=Violet, 1,3,7,9=Green, 2,4,6,8=Red)
- Win payout: number bet wins 9x stake; color bet wins 2x stake
- Default bet amount input (e.g. ₹10 per bet)
- Round history showing last 10 results

### Modify
- N/A

### Remove
- N/A

## Implementation Plan
1. Backend: store player balance, game rounds, place bets, resolve round
2. Frontend: game UI matching dark red theme from design preview
3. Timer countdown with round resolution
4. Color and number selection with active state highlighting
5. Result history list
