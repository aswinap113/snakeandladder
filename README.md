# Snake & Ladder

## Future plans

### Random gift tiles

- Randomly select two board squares as gift tiles for each game.
- When a player lands on a gift tile, give them a randomly selected gift card.
- A gift tile that no player lands on remains inactive for that game.
- Gift cards must be used immediately when received; players cannot save them for later.
- Using Gift Card 3 triggers a game-wide lock: no player can receive another gift card for the rest of that game.

### Gift cards

1. **Swap positions:** Swap the card holder's position with one teammate of their choice.
2. **Gate a tile:** The card holder chooses a board square to gate and a die result required to pass it. For example, a gate on square 45 that requires a 5 lets a player approach square 44, but they must roll a 5 to pass the gate. The gate affects only the next player who crosses it, then it is removed.
3. **Choose a move:** Immediately choose a die value and move that many squares.
4. **Extra turn:** Immediately roll again and take one additional turn.

### Open design questions

- Does a gift tile become inactive after a player claims its card?
- What should happen if the required gate roll would otherwise overshoot the gated square, or a snake or ladder interacts with the gate?
