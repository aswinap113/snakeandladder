(function (global) {
  class BoardEntity {
    constructor(start, end, type) {
      if (!Number.isInteger(start) || !Number.isInteger(end)) {
        throw new TypeError("Board entity positions must be integers.");
      }
      this.start = start;
      this.end = end;
      this.type = type;
    }

    Start() {
      return this.start;
    }

    End() {
      return this.end;
    }
  }

  class Snake extends BoardEntity {
    constructor(start, end) {
      if (start <= end) {
        throw new RangeError("A snake must end below its starting square.");
      }
      super(start, end, "snake");
    }
  }

  class Ladder extends BoardEntity {
    constructor(start, end) {
      if (end <= start) {
        throw new RangeError("A ladder must end above its starting square.");
      }
      super(start, end, "ladder");
    }
  }

  class Board {
    constructor(size, entities) {
      if (!Number.isInteger(size) || size < 2) {
        throw new RangeError("Board size must be an integer greater than 1.");
      }
      this.size = size;
      this.entities = new Map();
      for (const entity of entities) {
        if (entity.Start() < 1 || entity.Start() > size || entity.End() < 1 || entity.End() > size) {
          throw new RangeError("Board entities must be placed within the board.");
        }
        if (this.entities.has(entity.Start())) {
          throw new Error(`More than one board entity starts at square ${entity.Start()}.`);
        }
        this.entities.set(entity.Start(), entity);
      }
    }

    Size() {
      return this.size;
    }

    GetUpdatedPositionAfterEntities(position) {
      const entity = this.entities.get(position);
      return entity ? entity.End() : position;
    }

    GetEntityAt(position) {
      return this.entities.get(position) || null;
    }

    GetEntities() {
      return Array.from(this.entities.values());
    }
  }

  class Player {
    constructor(name) {
      if (typeof name !== "string" || name.trim() === "") {
        throw new TypeError("Player name cannot be empty.");
      }
      this.name = name;
      this.position = 0;
    }

    Name() {
      return this.name;
    }

    Position() {
      return this.position;
    }

    SetPosition(position) {
      this.position = position;
    }
  }

  class Dice {
    constructor(minNumber, maxNumber) {
      if (!Number.isInteger(minNumber) || !Number.isInteger(maxNumber) || minNumber > maxNumber) {
        throw new RangeError("Dice bounds must be integers and minimum cannot exceed maximum.");
      }
      this.minNumber = minNumber;
      this.maxNumber = maxNumber;
    }

    Roll() {
      return Math.floor(Math.random() * (this.maxNumber - this.minNumber + 1)) + this.minNumber;
    }
  }

  class PlayersQueue {
    constructor(players) {
      this.items = [...players];
    }

    get length() {
      return this.items.length;
    }

    enqueue(player) {
      this.items.push(player);
    }

    dequeue() {
      return this.items.shift() || null;
    }

    peek() {
      return this.items[0] || null;
    }
  }

  class Game {
    constructor(board, players, dice) {
      this.board = board;
      this.players = [...players];
      this.dice = dice;
      this.playersQueue = new PlayersQueue(players);
      this.status = "paused";
      this.winner = null;
      this.turn = 1;
      this.consecutiveMaxRolls = 0;
      this.turnStartPosition = this.playersQueue.peek().Position();
    }

    CurrentPlayer() {
      return this.playersQueue.peek();
    }

    IsOver() {
      return this.status === "game-over";
    }

    Roll() {
      if (this.IsOver()) {
        throw new Error("The game has already finished.");
      }
      if (this.playersQueue.length < 2) {
        throw new Error("The game needs at least two players.");
      }

      this.status = "playing";
      const player = this.CurrentPlayer();
      const oldPosition = player.Position();
      const waitingToEnter = oldPosition === 0;
      const value = this.dice.Roll();
      const actions = [
        { type: "log", message: `${player.Name()} rolled a ${value}.`, symbol: "●" }
      ];

      if (value === this.dice.maxNumber) {
        this.consecutiveMaxRolls += 1;
      } else {
        this.consecutiveMaxRolls = 0;
      }

      if (this.consecutiveMaxRolls === 3) {
        const turnStartPosition = this.turnStartPosition;
        if (oldPosition !== turnStartPosition) {
          actions.push({ type: "move", from: oldPosition, to: turnStartPosition });
          player.SetPosition(turnStartPosition);
        }
        actions.push({
          type: "log",
          message: `${player.Name()} rolled the maximum three times and returns to ${turnStartPosition}.`,
          symbol: "!"
        });
        this._finishTurn();
        return { player, value, actions, extraRoll: false };
      }

      if (waitingToEnter && value !== 1) {
        actions.push({
          type: "log",
          message: `${player.Name()} needs to roll a 1 to enter the board.`,
          symbol: "!"
        });
      } else {
        const landingPosition = waitingToEnter ? 1 : oldPosition + value;
        if (landingPosition > this.board.Size()) {
          actions.push({
            type: "log",
            message: `${player.Name()} needs an exact roll to reach ${this.board.Size()}.`,
            symbol: "!"
          });
        } else {
          if (landingPosition !== oldPosition) {
            actions.push({ type: "move", from: oldPosition, to: landingPosition });
            player.SetPosition(landingPosition);
          }

          const updatedPosition = this.board.GetUpdatedPositionAfterEntities(landingPosition);
          const entity = updatedPosition === landingPosition
            ? null
            : this.board.GetEntityAt(landingPosition);
          if (entity) {
            const kind = entity.type === "ladder" ? "climbed the ladder" : "was bitten and slid";
            actions.push({
              type: "log",
              message: `${player.Name()} ${kind} to ${updatedPosition}!`,
              symbol: entity.type === "ladder" ? "↑" : "↓"
            });
            actions.push({ type: "move", from: landingPosition, to: updatedPosition });
            player.SetPosition(updatedPosition);
          }

          if (player.Position() === this.board.Size()) {
            this.status = "game-over";
            this.winner = player;
            actions.push({
              type: "log",
              message: `${player.Name()} reached ${this.board.Size()} and won the game!`,
              symbol: "★"
            });
            return { player, value, actions, extraRoll: false };
          }
        }
      }

      const enteredBoard = waitingToEnter && value === 1;
      const extraRoll = value === this.dice.maxNumber || enteredBoard;
      if (extraRoll) {
        const message = enteredBoard
          ? `${player.Name()} entered the board and gets one extra roll.`
          : `${player.Name()} rolled ${value} and gets another turn.`;
        actions.push({ type: "log", message, symbol: enteredBoard ? "1" : "6" });
      } else {
        this._finishTurn();
      }

      return { player, value, actions, extraRoll };
    }

    _finishTurn() {
      const player = this.playersQueue.dequeue();
      this.playersQueue.enqueue(player);
      this.consecutiveMaxRolls = 0;
      this.turn += 1;
      this.turnStartPosition = this.CurrentPlayer().Position();
    }
  }

  class GameBuilder {
    constructor() {
      this.board = null;
      this.players = [];
      this.dice = null;
    }

    SetBoard(size, entities) {
      this.board = new Board(size, entities);
      return this;
    }

    SetPlayers(names) {
      this.players = names.map(name => new Player(name));
      return this;
    }

    SetDice(dice) {
      this.dice = dice;
      return this;
    }

    Build() {
      if (!this.board || this.players.length === 0 || !this.dice) {
        throw new Error("Board, players, and dice must be set before building a game.");
      }
      if (this.players.length < 2) {
        throw new Error("The game needs at least two players.");
      }
      if (this.players.length > 4) {
        throw new Error("The game supports at most four players.");
      }
      return new Game(this.board, this.players, this.dice);
    }
  }

  global.SnakeLadder = {
    Board,
    BoardEntity,
    Dice,
    Game,
    GameBuilder,
    Ladder,
    Player,
    PlayersQueue,
    Snake
  };
})(window);
