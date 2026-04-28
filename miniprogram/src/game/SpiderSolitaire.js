"use strict";

function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

class SpiderSolitaire {
  constructor() {
    this.difficulty = 1;
    this.easyAssistEnabled = true;
    this.reset(1);
  }

  reset(difficulty) {
    this.difficulty = difficulty || this.difficulty || 1;
    this.score = 500;
    this.moves = 0;
    this.completedSets = [];
    this.history = [];
    this.elapsedSeconds = 0;
    this.seed = Date.now();
    this.cardId = 1;
    this.tableau = [[], [], [], [], [], [], [], [], [], []];
    this.stock = [];
    this.deck = this.createDeck(this.difficulty);
    this.shuffle(this.deck);
    this.dealInitialLayout();
    this.pushHistory("init");
    return this.getSnapshot();
  }

  createDeck(difficulty) {
    const suits = difficulty === 1 ? [0] : difficulty === 2 ? [0, 1] : [0, 1, 2, 3];
    const cards = [];
    const copies = 104 / (suits.length * 13);
    for (let repeat = 0; repeat < copies; repeat += 1) {
      for (let suitIndex = 0; suitIndex < suits.length; suitIndex += 1) {
        for (let rank = 1; rank <= 13; rank += 1) {
          cards.push({
            id: this.cardId++,
            rank: rank,
            suit: suits[suitIndex],
            faceUp: false
          });
        }
      }
    }
    return cards;
  }

  shuffle(cards) {
    for (let index = cards.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      const temp = cards[index];
      cards[index] = cards[randomIndex];
      cards[randomIndex] = temp;
    }
  }

  dealInitialLayout() {
    const counts = [6, 6, 6, 6, 5, 5, 5, 5, 5, 5];
    for (let column = 0; column < counts.length; column += 1) {
      for (let i = 0; i < counts[column]; i += 1) {
        const card = this.deck.pop();
        card.faceUp = i === counts[column] - 1;
        this.tableau[column].push(card);
      }
    }
    while (this.deck.length > 0) {
      const card = this.deck.pop();
      card.faceUp = true;
      this.stock.push(card);
    }
    if (this.easyAssistEnabled) {
      this.easeOpeningLayout();
    }
  }

  easeOpeningLayout() {
    this.arrangeVisibleTops();
    this.arrangeNextStockWave();
  }

  arrangeVisibleTops() {
    const topCards = [];
    for (let column = 0; column < this.tableau.length; column += 1) {
      if (this.tableau[column].length === 0) {
        continue;
      }
      const card = this.tableau[column].pop();
      card.faceUp = true;
      topCards.push(card);
    }
    topCards.sort(function sortTopCards(a, b) {
      if (b.rank !== a.rank) {
        return b.rank - a.rank;
      }
      return a.suit - b.suit;
    });
    for (let column = 0; column < this.tableau.length; column += 1) {
      const card = topCards[column];
      if (card) {
        this.tableau[column].push(card);
      }
    }
  }

  arrangeNextStockWave() {
    if (this.stock.length < 10) {
      return;
    }
    const wave = new Array(10);
    for (let column = 0; column < this.tableau.length; column += 1) {
      const topCard = this.tableau[column][this.tableau[column].length - 1];
      wave[column] = this.extractHelpfulStockCard(topCard);
    }
    for (let column = this.tableau.length - 1; column >= 0; column -= 1) {
      if (wave[column]) {
        wave[column].faceUp = true;
        this.stock.push(wave[column]);
      }
    }
  }

  extractHelpfulStockCard(targetCard) {
    if (!targetCard) {
      return this.stock.pop() || null;
    }
    const desiredRank = targetCard.rank - 1;
    let card = null;
    if (desiredRank >= 1) {
      card = this.extractStockCard(function matchExactSuit(stockCard) {
        return stockCard.rank === desiredRank && stockCard.suit === targetCard.suit;
      });
      if (card) {
        return card;
      }
      card = this.extractStockCard(function matchExactRank(stockCard) {
        return stockCard.rank === desiredRank;
      });
      if (card) {
        return card;
      }
    }
    card = this.extractStockCard(function matchSameSuitDescending(stockCard) {
      return stockCard.suit === targetCard.suit && stockCard.rank < targetCard.rank;
    });
    if (card) {
      return card;
    }
    return this.stock.pop() || null;
  }

  extractStockCard(predicate) {
    for (let i = this.stock.length - 1; i >= 0; i -= 1) {
      if (predicate(this.stock[i])) {
        return this.stock.splice(i, 1)[0];
      }
    }
    return null;
  }

  createBuckets(cards) {
    const buckets = {};
    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      if (!buckets[card.suit]) {
        buckets[card.suit] = {};
      }
      if (!buckets[card.suit][card.rank]) {
        buckets[card.suit][card.rank] = [];
      }
      buckets[card.suit][card.rank].push(card);
    }
    return buckets;
  }

  takeCardFromBuckets(buckets, preferredRank, preferredSuits, rankOrder) {
    const suits = preferredSuits && preferredSuits.length ? preferredSuits : Object.keys(buckets).map(Number);
    if (preferredRank) {
      for (let i = 0; i < suits.length; i += 1) {
        const suit = suits[i];
        if (buckets[suit] && buckets[suit][preferredRank] && buckets[suit][preferredRank].length > 0) {
          return buckets[suit][preferredRank].pop();
        }
      }
    }
    const ranks = rankOrder && rankOrder.length ? rankOrder : [13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
    for (let r = 0; r < ranks.length; r += 1) {
      const rank = ranks[r];
      for (let i = 0; i < suits.length; i += 1) {
        const suit = suits[i];
        if (buckets[suit] && buckets[suit][rank] && buckets[suit][rank].length > 0) {
          return buckets[suit][rank].pop();
        }
      }
    }
    return null;
  }

  flattenBuckets(buckets) {
    const cards = [];
    const suits = Object.keys(buckets).map(Number).sort(function sortSuit(a, b) {
      return a - b;
    });
    for (let s = 0; s < suits.length; s += 1) {
      const suit = suits[s];
      for (let rank = 13; rank >= 1; rank -= 1) {
        const pile = buckets[suit][rank] || [];
        while (pile.length > 0) {
          cards.push(pile.pop());
        }
      }
    }
    return cards;
  }

  getSnapshot() {
    return cloneState({
      difficulty: this.difficulty,
      score: this.score,
      moves: this.moves,
      elapsedSeconds: this.elapsedSeconds,
      completedSets: this.completedSets,
      tableau: this.tableau,
      stock: this.stock
    });
  }

  setElapsedSeconds(seconds) {
    this.elapsedSeconds = Math.max(0, Math.floor(seconds));
  }

  pushHistory(action) {
    this.history.push({
      action: action,
      state: this.getSnapshot()
    });
    if (this.history.length > 150) {
      this.history.shift();
    }
  }

  undo() {
    if (this.history.length <= 1) {
      return false;
    }
    this.history.pop();
    const previous = cloneState(this.history[this.history.length - 1].state);
    this.restore(previous);
    return true;
  }

  restore(snapshot) {
    this.difficulty = snapshot.difficulty;
    this.score = snapshot.score;
    this.moves = snapshot.moves;
    this.elapsedSeconds = snapshot.elapsedSeconds;
    this.completedSets = snapshot.completedSets;
    this.tableau = snapshot.tableau;
    this.stock = snapshot.stock;
  }

  getColumn(columnIndex) {
    return this.tableau[columnIndex];
  }

  canLiftSequence(columnIndex, startIndex) {
    const column = this.getColumn(columnIndex);
    if (!column || startIndex < 0 || startIndex >= column.length) {
      return false;
    }
    if (!column[startIndex].faceUp) {
      return false;
    }
    for (let i = startIndex; i < column.length - 1; i += 1) {
      const current = column[i];
      const next = column[i + 1];
      if (!current.faceUp || !next.faceUp) {
        return false;
      }
      if (current.rank !== next.rank + 1) {
        return false;
      }
    }
    return true;
  }

  canMove(columnIndex, startIndex, targetColumnIndex) {
    if (columnIndex === targetColumnIndex) {
      return false;
    }
    if (!this.canLiftSequence(columnIndex, startIndex)) {
      return false;
    }
    const movingCards = this.tableau[columnIndex].slice(startIndex);
    const targetColumn = this.tableau[targetColumnIndex];
    if (targetColumn.length === 0) {
      return true;
    }
    const targetTop = targetColumn[targetColumn.length - 1];
    return targetTop.faceUp && targetTop.rank === movingCards[0].rank + 1;
  }

  move(columnIndex, startIndex, targetColumnIndex) {
    if (!this.canMove(columnIndex, startIndex, targetColumnIndex)) {
      return false;
    }
    this.pushHistory("move");
    const sourceColumn = this.tableau[columnIndex];
    const movingCards = sourceColumn.splice(startIndex);
    const targetColumn = this.tableau[targetColumnIndex];
    for (let i = 0; i < movingCards.length; i += 1) {
      targetColumn.push(movingCards[i]);
    }
    this.moves += 1;
    this.score = Math.max(0, this.score - 1);
    this.flipLastCardIfNeeded(columnIndex);
    this.collectCompletedRuns(targetColumnIndex);
    this.collectCompletedRuns(columnIndex);
    return true;
  }

  flipLastCardIfNeeded(columnIndex) {
    const column = this.tableau[columnIndex];
    if (column.length > 0) {
      const last = column[column.length - 1];
      if (!last.faceUp) {
        last.faceUp = true;
      }
    }
  }

  hasEmptyColumn() {
    for (let i = 0; i < this.tableau.length; i += 1) {
      if (this.tableau[i].length === 0) {
        return true;
      }
    }
    return false;
  }

  canDealFromStock() {
    return this.stock.length >= 10;
  }

  buildHelpfulDealWave() {
    const wave = new Array(this.tableau.length);
    for (let column = 0; column < this.tableau.length; column += 1) {
      const targetColumn = this.tableau[column];
      const topCard = targetColumn.length > 0 ? targetColumn[targetColumn.length - 1] : null;
      wave[column] = this.extractHelpfulStockCard(topCard);
    }
    return wave;
  }

  dealFromStock() {
    if (!this.canDealFromStock()) {
      return false;
    }
    this.pushHistory("deal");
    const wave = this.easyAssistEnabled ? this.buildHelpfulDealWave() : null;
    for (let column = 0; column < this.tableau.length; column += 1) {
      const card = wave ? wave[column] : this.stock.pop();
      if (!card) {
        return false;
      }
      card.faceUp = true;
      this.tableau[column].push(card);
      this.collectCompletedRuns(column);
    }
    this.moves += 1;
    this.score = Math.max(0, this.score - 1);
    return true;
  }

  collectCompletedRuns(columnIndex) {
    const column = this.tableau[columnIndex];
    let collected = false;
    while (column.length >= 13) {
      const run = column.slice(column.length - 13);
      const suit = run[0].suit;
      let complete = true;
      for (let i = 0; i < run.length; i += 1) {
        const card = run[i];
        if (!card.faceUp || card.suit !== suit || card.rank !== 13 - i) {
          complete = false;
          break;
        }
      }
      if (!complete) {
        break;
      }
      const removed = column.splice(column.length - 13, 13);
      this.completedSets.push(removed);
      this.score += 100;
      this.flipLastCardIfNeeded(columnIndex);
      collected = true;
    }
    return collected;
  }

  isWin() {
    return this.completedSets.length === 8;
  }

  getHints() {
    const hints = [];
    for (let from = 0; from < this.tableau.length; from += 1) {
      const column = this.tableau[from];
      for (let start = 0; start < column.length; start += 1) {
        if (!this.canLiftSequence(from, start)) {
          continue;
        }
        for (let to = 0; to < this.tableau.length; to += 1) {
          if (this.canMove(from, start, to)) {
            const movingCards = column.slice(start);
            hints.push({
              fromColumn: from,
              startIndex: start,
              toColumn: to,
              movingCardId: movingCards[0].id,
              movingLength: movingCards.length,
              priority: this.estimateHintPriority(from, start, to)
            });
          }
        }
      }
    }
    const strongHints = hints.filter(function filterStrongHint(hint) {
      return hint.priority >= 4;
    });
    if (strongHints.length === 0 && this.canDealFromStock()) {
      return [];
    }
    const finalHints = strongHints.length > 0 ? strongHints : hints;
    finalHints.sort(function sortByPriority(a, b) {
      return b.priority - a.priority;
    });
    return finalHints;
  }

  estimateHintPriority(from, start, to) {
    let priority = 0;
    const sourceColumn = this.tableau[from];
    const targetColumn = this.tableau[to];
    const movingCard = sourceColumn[start];
    const movingCards = sourceColumn.slice(start);
    const revealHidden = start > 0 && !sourceColumn[start - 1].faceUp;
    const targetTop = targetColumn.length > 0 ? targetColumn[targetColumn.length - 1] : null;
    const pureSuitRun = this.isPureSuitSequence(movingCards);
    const extendsSameSuit = !!(targetTop && targetTop.suit === movingCard.suit);
    const moveToEmpty = targetColumn.length === 0;

    if (revealHidden) {
      priority += 10;
    }
    if (extendsSameSuit) {
      priority += pureSuitRun ? 8 : 5;
    } else if (!moveToEmpty) {
      priority -= pureSuitRun ? 3 : 1;
    }
    if (moveToEmpty) {
      priority += revealHidden ? 3 : -4;
    }
    if (pureSuitRun) {
      priority += 2;
    }
    if (movingCards.length > 1) {
      priority += Math.min(3, movingCards.length - 1);
    }
    if (this.breaksOrderedFaceUpRun(from, start)) {
      priority -= 4;
    }
    if (this.formsCompleteRunAfterMove(from, start, to)) {
      priority += 20;
    }
    return priority;
  }

  isPureSuitSequence(cards) {
    if (!cards || cards.length === 0) {
      return false;
    }
    const suit = cards[0].suit;
    for (let i = 0; i < cards.length - 1; i += 1) {
      if (cards[i].suit !== suit) {
        return false;
      }
      if (cards[i].rank !== cards[i + 1].rank + 1) {
        return false;
      }
    }
    return cards[cards.length - 1].suit === suit;
  }

  breaksOrderedFaceUpRun(columnIndex, startIndex) {
    if (startIndex <= 0) {
      return false;
    }
    const column = this.tableau[columnIndex];
    const previous = column[startIndex - 1];
    const current = column[startIndex];
    if (!previous || !current || !previous.faceUp || !current.faceUp) {
      return false;
    }
    return previous.rank === current.rank + 1 && previous.suit === current.suit;
  }

  formsCompleteRunAfterMove(from, start, to) {
    const source = cloneState(this.tableau[from]);
    const target = cloneState(this.tableau[to]);
    const moving = source.splice(start);
    const merged = target.concat(moving);
    if (merged.length < 13) {
      return false;
    }
    const run = merged.slice(merged.length - 13);
    const suit = run[0].suit;
    for (let i = 0; i < run.length; i += 1) {
      const card = run[i];
      if (!card.faceUp || card.suit !== suit || card.rank !== 13 - i) {
        return false;
      }
    }
    return true;
  }
}

module.exports = SpiderSolitaire;
