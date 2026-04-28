/* Spider Solitaire Bundle */
(function() {
"use strict";

// MiniAdapter
"use strict";

class MiniAdapter {
  static getPlatform() {
    if (typeof wx !== "undefined") {
      return wx;
    }
    if (typeof qq !== "undefined") {
      return qq;
    }
    if (typeof tt !== "undefined") {
      return tt;
    }
    if (typeof my !== "undefined") {
      return my;
    }
    if (typeof swan !== "undefined") {
      return swan;
    }
    return null;
  }

  static getPlatformName() {
    if (typeof wx !== "undefined") {
      return "wx";
    }
    if (typeof qq !== "undefined") {
      return "qq";
    }
    if (typeof tt !== "undefined") {
      return "tt";
    }
    if (typeof my !== "undefined") {
      return "my";
    }
    if (typeof swan !== "undefined") {
      return "swan";
    }
    return "web";
  }

  static getSystemInfoSync() {
    const platform = this.getPlatform();
    if (platform && typeof platform.getSystemInfoSync === "function") {
      try {
        return platform.getSystemInfoSync();
      } catch (error) {
        return {};
      }
    }
    return {
      screenWidth: typeof window !== "undefined" ? window.innerWidth : 1280,
      screenHeight: typeof window !== "undefined" ? window.innerHeight : 720,
      platform: "web"
    };
  }

  static getStorageSync(key) {
    const platform = this.getPlatform();
    if (platform && typeof platform.getStorageSync === "function") {
      try {
        return platform.getStorageSync(key);
      } catch (error) {
        return "";
      }
    }
    if (typeof localStorage !== "undefined") {
      return localStorage.getItem(key) || "";
    }
    return "";
  }

  static setStorageSync(key, value) {
    const platform = this.getPlatform();
    if (platform && typeof platform.setStorageSync === "function") {
      try {
        platform.setStorageSync(key, value);
      } catch (error) {
      }
      return;
    }
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, value);
    }
  }

  static vibrateShort() {
    const platform = this.getPlatform();
    if (platform && typeof platform.vibrateShort === "function") {
      try {
        platform.vibrateShort();
      } catch (error) {
      }
    }
  }

  static onShow(handler) {
    const platform = this.getPlatform();
    if (platform && typeof platform.onShow === "function") {
      platform.onShow(handler);
      return;
    }
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("focus", handler);
    }
  }

  static share(title) {
    const platform = this.getPlatform();
    if (platform && typeof platform.shareAppMessage === "function") {
      try {
        platform.shareAppMessage({
          title: title,
          imageUrl: ""
        });
      } catch (error) {
      }
    }
  }
}




// SpiderSolitaire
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




// SpiderSolitaireScene
"use strict";




const SUIT_SYMBOLS = ["♠", "♥", "♣", "♦"];
const SUIT_COLORS = ["#1E1E1E", "#C93C3C", "#1E1E1E", "#C93C3C"];
const THEME_GROUPS = [
  { id: "default", name: "默认" },
  { id: "palace-characters", name: "人物" },
  { id: "palace-scenes", name: "场景" }
];
const THEME_IMAGE_COUNT = 8;

function drawRoundRect(graphics, x, y, width, height, radius, fillColor, lineColor, lineWidth) {
  graphics.drawRoundRect(
    x,
    y,
    width,
    height,
    radius,
    radius,
    radius,
    radius,
    fillColor,
    lineColor || null,
    lineWidth || 1
  );
}

class SpiderSolitaireScene extends Laya.Sprite {
  constructor() {
    super();
    this.engine = new SpiderSolitaire();
    this.dragging = null;
    this.pendingPointer = null;
    this.animatingMove = null;
    this.animatingDeal = null;
    this.autoPlayEnabled = false;
    this.autoPlayAttempts = 0;
    this.maxAutoPlayAttempts = 20;
    this.lastAutoMove = null;
    this.isAnimating = false;
    this.winCelebrationActive = false;
    this.winCelebrationPlayed = false;
    this.winCelebrationQueued = false;
    this.pendingWinCelebrationSets = null;
    this.winCelebrationState = null;
    this.boardLayer = new Laya.Sprite();
    this.overlayLayer = new Laya.Sprite();
    this.effectLayer = new Laya.Sprite();
    this.uiLayer = new Laya.Sprite();
    this.columnHitAreas = [];
    this.elapsedStartTimestamp = Date.now();
    this.savedDifficulty = parseInt(MiniAdapter.getStorageSync("spider_difficulty") || "1", 10) || 1;
    this.themes = this.createThemeOptions();
    this.cardBackSkins = this.createCardBackSkinOptions();
    this.currentThemeId = MiniAdapter.getStorageSync("spider_background_theme") || MiniAdapter.getStorageSync("spider_theme") || "classic";
    this.currentTheme = this.getThemeById(this.currentThemeId);
    this.currentCardBackSkinId = MiniAdapter.getStorageSync("spider_card_back_skin") || "classic-card-back";
    this.currentCardBackSkin = this.getCardBackSkinById(this.currentCardBackSkinId);
    this.themePanel = null;
    this.themePanelData = null;
    this.activeThemeTab = "background";
    this.themeListDragHandlers = null;
    this.layout = null;

    this.size(Laya.stage.width, Laya.stage.height);
    this.updateLayout();
    this.boardLayer.mouseThrough = true;
    this.uiLayer.mouseThrough = true;
    this.overlayLayer.mouseThrough = true;
    this.effectLayer.mouseThrough = true;
    this.addChild(this.boardLayer);
    this.addChild(this.uiLayer);
    this.addChild(this.overlayLayer);
    this.addChild(this.effectLayer);

    this.createBackground();
    this.createTopBar();
    this.createButtons();
    this.bindGlobalInput();
    this.startNewGame(this.savedDifficulty);
    this.startTimer();
  }

  updateLayout() {
    const stageWidth = this.width || Laya.stage.width || 750;
    const stageHeight = this.height || Laya.stage.height || 1334;
    const minSidePadding = 4;
    const columnGap = 1;
    const usableWidth = stageWidth - minSidePadding * 2;
    const cardWidth = Math.max(50, Math.floor((usableWidth - columnGap * 9) / 10));
    const cardHeight = Math.floor(cardWidth * 1.36);
    const boardWidth = cardWidth * 10 + columnGap * 9;
    const sidePadding = Math.max(10, Math.floor((stageWidth - boardWidth) / 2));
    const buttonGap = 8;
    const buttonHeight = 40;
    const primaryButtonWidth = Math.floor((stageWidth - sidePadding * 2 - buttonGap * 2) / 3);
    const secondaryButtonWidth = Math.floor((stageWidth - sidePadding * 2 - buttonGap * 4) / 5);
    const topSafeGap = 30;
    const bottomSafeGap = 30;
    const titleY = topSafeGap + 30;
    const infoY = titleY + 42;
    const messageY = titleY + 94;
    const row1Y = titleY + 136;
    const row2Y = titleY + 184;
    const row3Y = titleY + 232;
    const stockScale = 0.62;
    const stockHeight = Math.floor(cardHeight * stockScale) + 26;
    const stockAreaY = stageHeight - bottomSafeGap - stockHeight;
    const utilityButtonWidth = Math.floor((stageWidth - sidePadding * 2 - buttonGap * 2) / 3);
    const boardTop = row3Y + buttonHeight + 24;

    this.layout = {
      stageWidth: stageWidth,
      stageHeight: stageHeight,
      topSafeGap: topSafeGap,
      bottomSafeGap: bottomSafeGap,
      sidePadding: sidePadding,
      columnGap: columnGap,
      cardWidth: cardWidth,
      cardHeight: cardHeight,
      faceDownGap: Math.max(10, Math.floor(cardHeight * 0.12)),
      faceUpGap: Math.max(28, Math.floor(cardHeight * 0.5)),
      titleY: titleY,
      infoY: infoY,
      messageY: messageY,
      row1Y: row1Y,
      row2Y: row2Y,
      row3Y: row3Y,
      buttonGap: buttonGap,
      buttonHeight: buttonHeight,
      primaryButtonWidth: primaryButtonWidth,
      secondaryButtonWidth: secondaryButtonWidth,
      utilityButtonWidth: utilityButtonWidth,
      stockAreaY: stockAreaY,
      stockScale: stockScale,
      boardTop: boardTop,
      boardBottomPadding: stockHeight + bottomSafeGap + 20,
      tableHeight: stockAreaY - boardTop - 18,
      boardWidth: boardWidth,
      primaryRowXs: [
        sidePadding,
        sidePadding + primaryButtonWidth + buttonGap,
        sidePadding + (primaryButtonWidth + buttonGap) * 2
      ],
      secondaryRowXs: [
        sidePadding,
        sidePadding + secondaryButtonWidth + buttonGap,
        sidePadding + (secondaryButtonWidth + buttonGap) * 2,
        sidePadding + (secondaryButtonWidth + buttonGap) * 3,
        sidePadding + (secondaryButtonWidth + buttonGap) * 4
      ],
      themeButtonX: sidePadding,
      cardBackButtonX: sidePadding + utilityButtonWidth + buttonGap,
      demoButtonX: sidePadding + (utilityButtonWidth + buttonGap) * 2
    };
  }

  createBackground() {
    this.bg = new Laya.Sprite();
    this.bgImage = new Laya.Sprite();
    this.addChildAt(this.bg, 0);
    this.bg.addChild(this.bgImage);
    this.drawTable();
  }

  drawTable() {
    const layout = this.layout;
    const graphics = this.bg.graphics;
    const themed = !!(this.currentTheme && this.currentTheme.background);
    graphics.clear();
    this.bgImage.graphics.clear();
    this.bgImage.removeChildren();
    if (themed) {
      this.bgImage.size(this.width, this.height);
      this.bgImage.loadImage(this.currentTheme.background, null, 0, 0, this.width, this.height);
      graphics.drawRect(0, 0, this.width, this.height, "rgba(6,42,25,0.52)");
    } else {
      graphics.drawRect(0, 0, this.width, this.height, "#106B42");
    }
    for (let i = 0; i < 10; i += 1) {
      const x = layout.sidePadding + i * (layout.cardWidth + layout.columnGap);
      graphics.drawRect(x, layout.boardTop, layout.cardWidth, layout.tableHeight, themed ? "rgba(15,94,58,0.62)" : "#0F5E3A");
      graphics.drawRect(x, layout.boardTop, layout.cardWidth, layout.tableHeight, null, themed ? "rgba(255,232,170,0.34)" : "#0B4A2D", 2);
    }
  }

  createThemeOptions() {
    const themes = [{
      id: "classic",
      name: "经典绿桌",
      image: "",
      background: ""
    }];

    for (let groupIndex = 0; groupIndex < THEME_GROUPS.length; groupIndex += 1) {
      const group = THEME_GROUPS[groupIndex];
      for (let imageIndex = 1; imageIndex <= THEME_IMAGE_COUNT; imageIndex += 1) {
        const imagePath = "assets/themes/" + group.id + "/backgrounds/zhz-" + imageIndex + ".webp";
        themes.push({
          id: group.id + "-" + imageIndex,
          name: group.name + " " + imageIndex,
          image: imagePath,
          background: imagePath
        });
      }
    }

    return themes;
  }

  createCardBackSkinOptions() {
    const skins = [{
      id: "classic-card-back",
      name: "经典牌背",
      image: "",
      cardBack: ""
    }];

    for (let groupIndex = 0; groupIndex < THEME_GROUPS.length; groupIndex += 1) {
      const group = THEME_GROUPS[groupIndex];
      for (let imageIndex = 1; imageIndex <= THEME_IMAGE_COUNT; imageIndex += 1) {
        const imagePath = "assets/themes/" + group.id + "/card-backs/zhz-" + imageIndex + ".webp";
        skins.push({
          id: group.id + "-card-back-" + imageIndex,
          name: group.name + " " + imageIndex,
          image: imagePath,
          cardBack: imagePath
        });
      }
    }

    return skins;
  }



  getThemeById(themeId) {
    for (let i = 0; i < this.themes.length; i += 1) {
      if (this.themes[i].id === themeId) {
        return this.themes[i];
      }
    }
    return this.themes[0];
  }

  getCardBackSkinById(skinId) {
    for (let i = 0; i < this.cardBackSkins.length; i += 1) {
      if (this.cardBackSkins[i].id === skinId) {
        return this.cardBackSkins[i];
      }
    }
    return this.cardBackSkins[0];
  }



  onThemeTap() {
    this.openThemePanel("background");
  }

  onCardBackSkinTap() {
    this.openThemePanel("cardBack");
  }

  openThemePanel(type) {
    if (this.themePanel && this.themePanel.parent && this.activeThemeTab === type) {
      this.closeThemePanel();
      return;
    }
    if (this.themePanel && this.themePanel.parent) {
      this.renderThemeTabList(type);
      return;
    }
    this.activeThemeTab = type;
    this.showThemePanel();
  }

  applyTheme(themeId) {
    const theme = this.getThemeById(themeId);
    this.currentTheme = theme;
    this.currentThemeId = theme.id;
    MiniAdapter.setStorageSync("spider_background_theme", theme.id);
    this.closeThemePanel();
    this.drawTable();
    this.render();
    this.showMessage(theme.background ? "已切换背景：" + theme.name : "已恢复经典背景");
  }

  applyCardBackSkin(skinId) {
    const skin = this.getCardBackSkinById(skinId);
    this.currentCardBackSkin = skin;
    this.currentCardBackSkinId = skin.id;
    MiniAdapter.setStorageSync("spider_card_back_skin", skin.id);
    this.closeThemePanel();
    this.render();
    this.showMessage(skin.cardBack ? "已切换牌背：" + skin.name : "已恢复经典牌背");
  }



  showThemePanel() {
    const panel = new Laya.Sprite();
    const panelWidth = Math.min(this.width - 32, 680);
    const panelHeight = Math.min(this.height - 100, 820);
    const panelX = Math.floor((this.width - panelWidth) / 2);
    const panelY = Math.floor((this.height - panelHeight) / 2);
    const padding = 18;
    const titleHeight = 54;
    const tabHeight = 42;
    const tabGap = 10;
    const listTop = titleHeight + tabHeight + 26;
    const listWidth = panelWidth - padding * 2;
    const listHeight = panelHeight - listTop - padding;
    const tabWidth = Math.floor((listWidth - tabGap) / 2);
    const columns = 3;
    const gap = 10;
    const itemWidth = Math.floor((listWidth - gap * (columns - 1)) / columns);
    const itemHeight = Math.floor(itemWidth * 16 / 9);
    const thumbHeight = Math.floor(itemHeight * 0.75);

    panel.size(this.width, this.height);
    panel.mouseEnabled = true;
    panel.mouseThrough = false;
    panel.graphics.drawRect(0, 0, this.width, this.height, "rgba(0,0,0,0.46)");

    const box = new Laya.Sprite();
    box.size(panelWidth, panelHeight);
    box.mouseEnabled = true;
    drawRoundRect(box.graphics, 0, 0, panelWidth, panelHeight, 18, "#FFF8DC", "#8B6A1B", 3);
    box.pos(panelX, panelY);
    panel.addChild(box);

    const title = this.createLabel("选择换肤图片", 24, "#5A3B00", true);
    title.width = panelWidth;
    title.height = titleHeight;
    title.align = "center";
    title.valign = "middle";
    box.addChild(title);

    const close = this.buildButton("关闭", 82, 34, this.closeThemePanel.bind(this));
    close.pos(panelWidth - padding - 82, 12);
    box.addChild(close);

    const backgroundTab = this.buildThemeTab("背景图", "background", tabWidth, tabHeight);
    backgroundTab.pos(padding, titleHeight + 2);
    box.addChild(backgroundTab);

    const cardBackTab = this.buildThemeTab("牌背图", "cardBack", tabWidth, tabHeight);
    cardBackTab.pos(padding + tabWidth + tabGap, titleHeight + 2);
    box.addChild(cardBackTab);

    const viewport = new Laya.Sprite();
    viewport.pos(padding, listTop);
    viewport.size(listWidth, listHeight);
    viewport.mouseEnabled = true;
    viewport.scrollRect = new Laya.Rectangle(0, 0, listWidth, listHeight);
    box.addChild(viewport);

    const content = new Laya.Sprite();
    viewport.addChild(content);

    this.themePanel = panel;
    this.themePanelData = {
      viewport: viewport,
      content: content,
      listHeight: listHeight,
      columns: columns,
      gap: gap,
      itemWidth: itemWidth,
      itemHeight: itemHeight,
      thumbHeight: thumbHeight,
      tabButtons: {
        background: backgroundTab,
        cardBack: cardBackTab
      }
    };
    this.renderThemeTabList(this.activeThemeTab);
    this.effectLayer.addChild(panel);
  }

  buildThemeTab(label, type, width, height) {
    return this.buildButton(label, width, height, this.renderThemeTabList.bind(this, type));
  }

  renderThemeTabList(type) {
    if (!this.themePanelData) {
      return;
    }
    this.activeThemeTab = type;
    this.updateThemeTabs();
    this.unbindThemeListDrag();

    const data = this.themePanelData;
    const themes = type === "cardBack" ? this.cardBackSkins : this.themes;
    const content = data.content;
    content.removeChildren();
    content.y = 0;

    for (let i = 0; i < themes.length; i += 1) {
      const theme = themes[i];
      const row = Math.floor(i / data.columns);
      const col = i % data.columns;
      const item = this.createThemeItem(theme, data.itemWidth, data.itemHeight, data.thumbHeight, type);
      item.pos(col * (data.itemWidth + data.gap), row * (data.itemHeight + data.gap));
      content.addChild(item);
    }

    const totalRows = Math.ceil(themes.length / data.columns);
    const contentHeight = totalRows * data.itemHeight + Math.max(0, totalRows - 1) * data.gap;
    this.bindThemeListDrag(data.viewport, content, Math.max(0, contentHeight - data.listHeight));
  }

  updateThemeTabs() {
    if (!this.themePanelData) {
      return;
    }
    const tabs = this.themePanelData.tabButtons;
    this.paintButton(tabs.background, tabs.background.width, tabs.background.height, this.activeThemeTab === "background");
    this.paintButton(tabs.cardBack, tabs.cardBack.width, tabs.cardBack.height, this.activeThemeTab === "cardBack");
  }

  addThemeSection(content, titleText, themes, itemWidth, itemHeight, thumbHeight, columns, gap, startY, type) {
    const sectionTitle = this.createLabel(titleText, 19, "#5A3B00", true);
    sectionTitle.pos(2, startY);
    content.addChild(sectionTitle);

    const gridY = startY + 32;
    for (let i = 0; i < themes.length; i += 1) {
      const theme = themes[i];
      const row = Math.floor(i / columns);
      const col = i % columns;
      const item = this.createThemeItem(theme, itemWidth, itemHeight, thumbHeight, type);
      item.pos(col * (itemWidth + gap), gridY + row * (itemHeight + gap));
      content.addChild(item);
    }

    const totalRows = Math.ceil(themes.length / columns);
    return gridY + totalRows * itemHeight + Math.max(0, totalRows - 1) * gap;
  }

  createThemeItem(theme, width, height, thumbHeight, type) {
    const item = new Laya.Sprite();
    const active = type === "cardBack"
      ? this.currentCardBackSkin && this.currentCardBackSkin.id === theme.id
      : this.currentTheme && this.currentTheme.id === theme.id;
    item.size(width, height);
    item.mouseEnabled = true;
    drawRoundRect(item.graphics, 0, 0, width, height, 10, active ? "#FFE9A8" : "#FFFFFF", active ? "#FFB300" : "#C9A85A", active ? 2 : 1);
    if (theme.image) {
      const thumb = new Laya.Sprite();
      thumb.loadImage(theme.image, null, 4, 4, width - 8, thumbHeight, null, null, 0, true);
      item.addChild(thumb);
    } else if (type === "cardBack") {
      const previewWidth = Math.floor(thumbHeight * 0.68);
      const previewX = Math.floor((width - previewWidth) / 2);
      drawRoundRect(item.graphics, previewX, 4, previewWidth, thumbHeight, 8, "#D9E7F5", "#1D1D1D", 2);
      drawRoundRect(item.graphics, previewX + 6, 10, previewWidth - 12, thumbHeight - 12, 6, "#22577A", null, 1);
      for (let x = previewX + 13; x < previewX + previewWidth - 10; x += 12) {
        for (let y = 18; y < thumbHeight - 4; y += 12) {
          item.graphics.drawCircle(x, y, 2, "#8CC0DE");
        }
      }
    } else {
      drawRoundRect(item.graphics, 4, 4, width - 8, thumbHeight, 6, "#106B42", "#0B4A2D", 2);
    }

    const label = this.createLabel(theme.name, 12, "#4E3A08", true);
    label.width = width;
    label.align = "center";
    label.pos(0, thumbHeight + 6);
    item.addChild(label);
    item.on(Laya.Event.CLICK, this, type === "cardBack" ? this.applyCardBackSkin : this.applyTheme, [theme.id]);
    return item;
  }

  bindThemeListDrag(viewport, content, maxScrollY) {
    this.unbindThemeListDrag();
    let dragging = false;
    let lastY = 0;
    const startDragList = function startDragList() {
      dragging = true;
      lastY = Laya.stage.mouseY;
    };
    const moveDragList = function moveDragList() {
      if (!dragging || maxScrollY <= 0) {
        return;
      }
      const currentY = Laya.stage.mouseY;
      const deltaY = currentY - lastY;
      lastY = currentY;
      content.y = Math.min(0, Math.max(-maxScrollY, content.y + deltaY));
    };
    const endDragList = function endDragList() {
      dragging = false;
    };

    this.themeListDragHandlers = {
      viewport: viewport,
      start: startDragList,
      move: moveDragList,
      end: endDragList
    };
    viewport.on(Laya.Event.MOUSE_DOWN, this, startDragList);
    Laya.stage.on(Laya.Event.MOUSE_MOVE, this, moveDragList);
    Laya.stage.on(Laya.Event.MOUSE_UP, this, endDragList);
  }

  unbindThemeListDrag() {
    if (!this.themeListDragHandlers) {
      return;
    }
    this.themeListDragHandlers.viewport.off(Laya.Event.MOUSE_DOWN, this, this.themeListDragHandlers.start);
    Laya.stage.off(Laya.Event.MOUSE_MOVE, this, this.themeListDragHandlers.move);
    Laya.stage.off(Laya.Event.MOUSE_UP, this, this.themeListDragHandlers.end);
    this.themeListDragHandlers = null;
  }

  closeThemePanel() {
    if (!this.themePanel) {
      return;
    }
    this.unbindThemeListDrag();
    this.themePanel.offAll();
    this.themePanel.removeSelf();
    this.themePanel.destroy(true);
    this.themePanel = null;
    this.themePanelData = null;
  }

  createTopBar() {
    this.titleText = this.createLabel("蜘蛛纸牌", 30, "#F7F0C9", true);
    this.uiLayer.addChild(this.titleText);

    this.infoText = this.createLabel("", 18, "#FFFFFF", false);
    this.infoText.wordWrap = true;
    this.infoText.leading = 4;
    this.uiLayer.addChild(this.infoText);

    this.messageText = this.createLabel("", 18, "#FFE082", false);
    this.messageText.wordWrap = true;
    this.uiLayer.addChild(this.messageText);
    this.positionTopBar();
  }

  positionTopBar() {
    const layout = this.layout;
    this.titleText.pos(layout.sidePadding, layout.titleY);
    this.infoText.width = layout.stageWidth - layout.sidePadding * 2;
    this.infoText.pos(layout.sidePadding, layout.infoY);
    this.messageText.width = layout.stageWidth - layout.sidePadding * 2;
    this.messageText.pos(layout.sidePadding, layout.messageY);
  }

  createButtons() {
    this.buttons = [];
    this.buttons.push(this.createButton("新游戏", 0, 0, this.layout.primaryButtonWidth, this.layout.buttonHeight, this.onNewGameTap.bind(this)));
    this.buttons.push(this.createButton("撤销", 0, 0, this.layout.primaryButtonWidth, this.layout.buttonHeight, this.onUndoTap.bind(this)));
    this.buttons.push(this.createButton("提示", 0, 0, this.layout.primaryButtonWidth, this.layout.buttonHeight, this.onHintTap.bind(this)));
    this.buttons.push(this.createButton("发牌", 0, 0, this.layout.secondaryButtonWidth, this.layout.buttonHeight, this.onDealTap.bind(this)));
    this.buttons.push(this.createButton("托管", 0, 0, this.layout.secondaryButtonWidth, this.layout.buttonHeight, this.onAutoPlayTap.bind(this)));
    this.buttons.push(this.createButton("换肤", 0, 0, this.layout.utilityButtonWidth, this.layout.buttonHeight, this.onThemeTap.bind(this)));
    this.buttons.push(this.createButton("换牌背面皮肤", 0, 0, this.layout.utilityButtonWidth, this.layout.buttonHeight, this.onCardBackSkinTap.bind(this)));
    this.buttons.push(this.createButton("通关动画", 0, 0, this.layout.utilityButtonWidth, this.layout.buttonHeight, this.onWinDemoTap.bind(this)));
    this.newGameButton = this.buttons[0];
    this.undoButton = this.buttons[1];
    this.hintButton = this.buttons[2];
    this.dealButton = this.buttons[3];
    this.autoPlayButton = this.buttons[4];
    this.themeButton = this.buttons[5];
    this.cardBackSkinButton = this.buttons[6];
    this.winDemoButton = this.buttons[7];

    this.difficultyButtons = [
      this.createDifficultyButton("1花色", 0, 0, 1),
      this.createDifficultyButton("2花色", 0, 0, 2),
      this.createDifficultyButton("4花色", 0, 0, 4)
    ];
    this.positionButtons();
  }

  positionButtons() {
    const layout = this.layout;
    this.buttons[0].pos(layout.primaryRowXs[0], layout.row1Y);
    this.buttons[1].pos(layout.primaryRowXs[1], layout.row1Y);
    this.buttons[2].pos(layout.primaryRowXs[2], layout.row1Y);
    this.buttons[3].pos(layout.secondaryRowXs[0], layout.row2Y);
    this.buttons[4].pos(layout.secondaryRowXs[1], layout.row2Y);
    this.difficultyButtons[0].pos(layout.secondaryRowXs[2], layout.row2Y);
    this.difficultyButtons[1].pos(layout.secondaryRowXs[3], layout.row2Y);
    this.difficultyButtons[2].pos(layout.secondaryRowXs[4], layout.row2Y);
    this.buttons[5].pos(layout.themeButtonX, layout.row3Y);
    this.buttons[6].pos(layout.cardBackButtonX, layout.row3Y);
    this.buttons[7].pos(layout.demoButtonX, layout.row3Y);
  }

  createDifficultyButton(label, x, y, difficulty) {
    return this.createButton(label, x, y, this.layout.secondaryButtonWidth, this.layout.buttonHeight, this.startNewGame.bind(this, difficulty));
  }

  createButton(label, x, y, width, height, handler) {
    const button = this.buildButton(label, width, height, handler);
    button.pos(x, y);
    this.uiLayer.addChild(button);
    return button;
  }

  buildButton(label, width, height, handler) {
    const button = new Laya.Sprite();
    button.size(width, height);
    this.paintButton(button, width, height, false);
    button.on(Laya.Event.CLICK, this, handler);

    const text = this.createLabel(label, 18, "#513900", true);
    text.width = width;
    text.height = height;
    text.align = "center";
    text.valign = "middle";
    button.addChild(text);
    button.labelText = text;
    return button;
  }

  setButtonLabel(button, label) {
    if (button && button.labelText) {
      button.labelText.text = label;
    }
  }

  paintButton(button, width, height, highlighted) {
    button.graphics.clear();
    if (highlighted) {
      drawRoundRect(button.graphics, 0, 0, width, height, 10, "#FFF0A8", "#FFB300", 3);
      drawRoundRect(button.graphics, 2, 2, width - 4, height - 4, 10, "#F6D768", null, 1);
    } else {
      drawRoundRect(button.graphics, 0, 0, width, height, 10, "#F8E7A2", "#7B5A1D", 2);
      drawRoundRect(button.graphics, 2, 2, width - 4, height - 4, 10, "#D5B96A", null, 1);
    }
  }

  createLabel(text, fontSize, color, bold) {
    const label = new Laya.Text();
    label.text = text;
    label.fontSize = fontSize;
    label.color = color;
    label.bold = !!bold;
    label.font = "Arial";
    return label;
  }

  bindGlobalInput() {
    Laya.stage.on(Laya.Event.MOUSE_MOVE, this, this.onPointerMove);
    Laya.stage.on(Laya.Event.MOUSE_UP, this, this.onPointerUp);
    Laya.stage.on(Laya.Event.MOUSE_OUT, this, this.onPointerCancel);
    Laya.stage.on(Laya.Event.BLUR, this, this.onPointerCancel);
    Laya.stage.on(Laya.Event.RESIZE, this, this.onResize);
  }

  onResize() {
    this.closeThemePanel();
    this.cancelDragging(false);
    this.pendingPointer = null;
    this.clearTransientEffects(true);
    this.size(Laya.stage.width, Laya.stage.height);
    this.updateLayout();
    this.positionTopBar();
    this.rebuildButtons();
    this.drawTable();
    this.render();
  }

  rebuildButtons() {
    for (let i = 0; i < this.buttons.length; i += 1) {
      this.buttons[i].offAll();
      this.buttons[i].destroy(true);
    }
    for (let i = 0; i < this.difficultyButtons.length; i += 1) {
      this.difficultyButtons[i].offAll();
      this.difficultyButtons[i].destroy(true);
    }
    this.buttons = [];
    this.difficultyButtons = [];
    this.createButtons();
    this.highlightDifficulty();
    this.updateAutoPlayButton();
  }

  startTimer() {
    this.elapsedStartTimestamp = Date.now() - this.engine.elapsedSeconds * 1000;
    Laya.timer.clear(this, this.updateTimer);
    Laya.timer.loop(1000, this, this.updateTimer);
  }

  updateTimer() {
    const seconds = Math.floor((Date.now() - this.elapsedStartTimestamp) / 1000);
    this.engine.setElapsedSeconds(seconds);
    this.updateInfoText();
  }

  startNewGame(difficulty, silentMessage) {
    this.cancelDragging(false);
    this.pendingPointer = null;
    this.clearTransientEffects(true);
    this.lastAutoMove = null;
    this.winCelebrationActive = false;
    this.winCelebrationPlayed = false;
    this.winCelebrationQueued = false;
    this.pendingWinCelebrationSets = null;
    this.winCelebrationState = null;
    this.savedDifficulty = difficulty;
    MiniAdapter.setStorageSync("spider_difficulty", String(difficulty));
    this.engine.reset(difficulty);
    this.elapsedStartTimestamp = Date.now();
    this.highlightDifficulty();
    if (!silentMessage) {
      this.showMessage("新牌局开始");
    }
    this.render();
  }

  highlightDifficulty() {
    for (let i = 0; i < this.difficultyButtons.length; i += 1) {
      const button = this.difficultyButtons[i];
      const active = [1, 2, 4][i] === this.engine.difficulty;
      button.alpha = active ? 1 : 0.72;
    }
  }

  formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
  }

  updateInfoText() {
    this.infoText.text =
      "分数 " + this.engine.score +
      "  步数 " + this.engine.moves +
      "  时间 " + this.formatTime(this.engine.elapsedSeconds) +
      "  完成 " + this.engine.completedSets.length + "/8";
  }

  showMessage(text) {
    this.messageText.text = text;
    Laya.Tween.clearAll(this.messageText);
    this.messageText.alpha = 1;
    Laya.Tween.to(this.messageText, { alpha: 0.15 }, 2200);
  }

  onNewGameTap() {
    this.stopAutoPlay(false);
    if (this.isAnimating) return;
    this.startNewGame(this.engine.difficulty);
  }

  onUndoTap() {
    this.stopAutoPlay(false);
    if (this.isAnimating) return;
    if (this.engine.undo()) {
      this.elapsedStartTimestamp = Date.now() - this.engine.elapsedSeconds * 1000;
      this.showMessage("已撤销上一步");
      this.render();
      return;
    }
    this.showMessage("没有可撤销的操作");
  }

  onHintTap() {
    this.stopAutoPlay(false);
    if (this.isAnimating) return;
    const hints = this.engine.getHints();
    this.clearButtonHighlight();
    if (hints.length === 0) {
      if (this.engine.canDealFromStock()) {
        this.highlightButton(this.dealButton);
        this.showMessage("提示：当前没有可移动牌组，建议发新牌");
      } else {
        this.showMessage("提示：当前没有可移动牌组");
      }
      return;
    }
    const hint = hints[0];
    this.flashColumn(hint.fromColumn);
    this.flashColumn(hint.toColumn);
    this.highlightButton(this.hintButton);
    this.showMessage("提示：第 " + (hint.fromColumn + 1) + " 列可移动到第 " + (hint.toColumn + 1) + " 列");
  }

  onDealTap() {
    this.stopAutoPlay(false);
    if (this.isAnimating) return;
    this.clearButtonHighlight();
    if (this.playDealAnimation()) {
      MiniAdapter.vibrateShort();
      return;
    }
    this.showMessage("库存牌已发完");
  }

  onAutoPlayTap() {
    if (this.autoPlayEnabled) {
      this.stopAutoPlay(true);
      return;
    }
    if (this.isAnimating) {
      return;
    }
    this.autoPlayEnabled = true;
    this.autoPlayAttempts = 1;
    this.updateAutoPlayButton();
    this.showMessage("自动托管已开启");
    this.queueAutoPlayStep(200);
  }

  onWinDemoTap() {
    this.stopAutoPlay(false);
    if (this.winCelebrationActive || this.isAnimating) {
      return;
    }
    this.cancelDragging(false);
    this.pendingPointer = null;
    this.clearButtonHighlight();
    this.clearLayer(this.overlayLayer);
    this.clearTransientEffects(true);
    this.winCelebrationPlayed = false;
    this.queueWinCelebration(this.buildWinCelebrationColumns(true));
    this.showMessage("演示通关动画");
  }

  highlightButton(button) {
    if (!button) {
      return;
    }
    this.clearButtonHighlight();
    this.paintButton(button, button.width, button.height, true);
    button.scale(1.03, 1.03);
    this.highlightedButton = button;
  }

  clearButtonHighlight() {
    if (!this.highlightedButton) {
      return;
    }
    this.paintButton(this.highlightedButton, this.highlightedButton.width, this.highlightedButton.height, false);
    this.highlightedButton.scale(1, 1);
    this.highlightedButton = null;
  }

  flashColumn(columnIndex) {
    const area = this.columnHitAreas[columnIndex];
    if (!area) {
      return;
    }
    const marker = new Laya.Sprite();
    drawRoundRect(
      marker.graphics,
      0,
      0,
      this.layout.cardWidth,
      this.height - this.layout.boardTop - this.layout.boardBottomPadding,
      12,
      null,
      "#FFE082",
      4
    );
    marker.pos(area.x, this.layout.boardTop);
    marker.alpha = 0;
    this.overlayLayer.addChild(marker);
    Laya.Tween.to(marker, { alpha: 1 }, 140, null, Laya.Handler.create(this, function fadeOut() {
      Laya.Tween.to(marker, { alpha: 0 }, 360, null, Laya.Handler.create(this, function removeMarker() {
        marker.removeSelf();
      }));
    }));
  }

  render() {
    this.clearLayer(this.boardLayer);
    this.clearLayer(this.overlayLayer);
    if (!this.dragging && !this.isAnimating && !this.winCelebrationActive && !this.winCelebrationQueued) {
      this.clearLayer(this.effectLayer);
    }
    this.columnHitAreas = [];
    this.updateInfoText();
    this.renderStock();
    this.renderCompletedSets();
    this.renderColumns();
    if (this.engine.isWin()) {
      console.log('Game won! completedSets.length:', this.engine.completedSets.length);
      console.log('winCelebrationPlayed:', this.winCelebrationPlayed);
      console.log('winCelebrationActive:', this.winCelebrationActive);
      console.log('winCelebrationQueued:', this.winCelebrationQueued);
      if (!this.winCelebrationPlayed && !this.winCelebrationActive && !this.winCelebrationQueued) {
        console.log('Calling queueWinCelebration...');
        this.queueWinCelebration();
      } else if (this.winCelebrationPlayed && !this.winCelebrationActive) {
        this.showWinOverlay();
      }
    } else if (this.winCelebrationPlayed && !this.winCelebrationActive) {
      this.showWinOverlay();
    }
    this.updateAutoPlayButton();
    if (this.autoPlayEnabled && !this.isAnimating && !this.dragging) {
      this.queueAutoPlayStep(120);
    }
  }

  renderStock() {
    const layout = this.layout;
    const stockSprite = new Laya.Sprite();
    stockSprite.pos(30, layout.stockAreaY);
    this.boardLayer.addChild(stockSprite);

    const remainingPiles = Math.floor(this.engine.stock.length / 10);
    for (let i = 0; i < Math.max(remainingPiles, 1); i += 1) {
      const sprite = this.drawCardBack();
      sprite.scale(layout.stockScale, layout.stockScale);
      sprite.pos(i * 6, i * 2);
      sprite.alpha = i < remainingPiles ? 1 : 0.18;
      stockSprite.addChild(sprite);
    }

    const label = this.createLabel("库存 " + remainingPiles + "/5", 16, "#FFFFFF", false);
    label.pos(0, Math.floor(layout.cardHeight * layout.stockScale) + 6);
    stockSprite.addChild(label);
  }

  renderCompletedSets() {
    if (this.winCelebrationActive || this.winCelebrationQueued) {
      return;
    }
    const layout = this.layout;
    const baseX = layout.stageWidth - 30 - 188;
    const y = layout.stockAreaY + 6;
    const label = this.createLabel("已完成", 16, "#FFFFFF", true);
    label.pos(baseX, y - 20);
    this.boardLayer.addChild(label);

    for (let i = 0; i < 8; i += 1) {
      const slot = new Laya.Sprite();
      slot.pos(baseX + i * 22, y);
      drawRoundRect(slot.graphics, 0, 0, 38, 54, 8, "#0F5E3A", "#D7C98A", 2);
      if (i < this.engine.completedSets.length) {
        const card = this.engine.completedSets[i][0];
        const doneCard = this.drawCardFront(card, 38, 54, true);
        slot.addChild(doneCard);
      }
      this.boardLayer.addChild(slot);
    }
  }

  renderColumns() {
    if (this.winCelebrationActive || this.winCelebrationQueued) {
      return;
    }
    const layout = this.layout;
    for (let columnIndex = 0; columnIndex < 10; columnIndex += 1) {
      const x = layout.sidePadding + columnIndex * (layout.cardWidth + layout.columnGap);
      this.columnHitAreas.push({ x: x, width: layout.cardWidth });
      const column = this.engine.tableau[columnIndex];
      for (let cardIndex = 0; cardIndex < column.length; cardIndex += 1) {
        if (
          this.animatingDeal &&
          this.animatingDeal.hiddenTopCards &&
          this.animatingDeal.hiddenTopCards[columnIndex] === cardIndex
        ) {
          continue;
        }
        if (
          this.dragging &&
          this.dragging.fromColumn === columnIndex &&
          cardIndex >= this.dragging.startIndex
        ) {
          continue;
        }
        if (
          this.animatingMove &&
          this.animatingMove.fromColumn === columnIndex &&
          cardIndex >= this.animatingMove.startIndex
        ) {
          continue;
        }
        if (
          this.animatingMove &&
          this.animatingMove.toColumn === columnIndex &&
          this.animatingMove.hideCompletedRun &&
          cardIndex >= this.animatingMove.completedRunStartIndex
        ) {
          continue;
        }
        const card = column[cardIndex];
        const y = layout.boardTop + this.getCardOffset(column, cardIndex);
        const sprite = card.faceUp
          ? this.drawCardFront(card, layout.cardWidth, layout.cardHeight, false)
          : this.drawCardBack();
        sprite.pos(x, y);
        sprite.zOrder = cardIndex;
        if (card.faceUp && this.engine.canLiftSequence(columnIndex, cardIndex)) {
          sprite.on(Laya.Event.MOUSE_DOWN, this, this.onCardPointerDown, [columnIndex, cardIndex]);
        }
        this.boardLayer.addChild(sprite);
      }
    }
  }

  getCardOffset(column, cardIndex) {
    let offset = 0;
    for (let i = 0; i < cardIndex; i += 1) {
      offset += column[i].faceUp ? this.layout.faceUpGap : this.layout.faceDownGap;
    }
    return offset;
  }

  drawCardFront(card, width, height, compact) {
    const sprite = new Laya.Sprite();
    const color = SUIT_COLORS[card.suit];
    sprite.size(width, height);
    drawRoundRect(sprite.graphics, 0, 0, width, height, 10, "#FFFDF8", "#1D1D1D", 2);
    drawRoundRect(sprite.graphics, 4, 4, width - 8, height - 8, 8, "#FFFFFF", null, 1);

    const rankText = this.getRankText(card.rank);
    const inset = compact ? 4 : 6;
    const rankSize = compact ? Math.max(14, Math.floor(width * 0.42)) : Math.max(18, Math.floor(width * 0.36));
    const topSuitSize = compact ? Math.max(10, Math.floor(width * 0.28)) : Math.max(12, Math.floor(width * 0.22));
    const largeSuitSize = compact ? Math.max(24, Math.floor(height * 0.58)) : Math.max(38, Math.floor(height * 0.56));
    const largeSuitBottomGap = compact ? 9 : 13;

    const corner = this.createLabel(rankText, rankSize, color, true);
    corner.pos(inset, compact ? 2 : 4);
    sprite.addChild(corner);

    const topSuit = this.createLabel(SUIT_SYMBOLS[card.suit], topSuitSize, color, true);
    topSuit.width = width - inset * 2;
    topSuit.align = "right";
    topSuit.pos(inset, compact ? 4 : 7);
    sprite.addChild(topSuit);

    const largeSuit = this.createLabel(SUIT_SYMBOLS[card.suit], largeSuitSize, color, true);
    largeSuit.width = width;
    largeSuit.align = "center";
    largeSuit.pos(0, Math.floor(height - largeSuitSize - largeSuitBottomGap));
    sprite.addChild(largeSuit);

    return sprite;
  }

  drawCardBack() {
    const width = this.layout.cardWidth;
    const height = this.layout.cardHeight;
    const sprite = new Laya.Sprite();
    const skin = this.currentCardBackSkin;
    sprite.size(width, height);
    if (skin && skin.cardBack) {
      const image = new Laya.Sprite();
      image.size(width, height);
      image.loadImage(skin.cardBack, null, 0, 0, width, height);
      sprite.addChild(image);

      const border = new Laya.Sprite();
      drawRoundRect(border.graphics, 0, 0, width, height, 10, null, "#1D1D1D", 2);
      sprite.addChild(border);
      return sprite;
    }

    drawRoundRect(sprite.graphics, 0, 0, width, height, 10, "#D9E7F5", "#1D1D1D", 2);
    drawRoundRect(sprite.graphics, 6, 6, width - 12, height - 12, 8, "#22577A", null, 1);
    for (let x = 12; x < width - 12; x += 10) {
      for (let y = 12; y < height - 12; y += 10) {
        sprite.graphics.drawCircle(x, y, 2, "#8CC0DE");
      }
    }
    return sprite;
  }

  getRankText(rank) {
    if (rank === 1) return "A";
    if (rank === 11) return "J";
    if (rank === 12) return "Q";
    if (rank === 13) return "K";
    return String(rank);
  }

  onCardPointerDown(columnIndex, cardIndex) {
    this.stopAutoPlay(false);
    if (this.isAnimating) {
      return;
    }
    if (!this.engine.canLiftSequence(columnIndex, cardIndex)) {
      return;
    }
    this.cancelDragging(false);
    const originX = this.layout.sidePadding + columnIndex * (this.layout.cardWidth + this.layout.columnGap);
    const originY = this.layout.boardTop + this.getCardOffset(this.engine.tableau[columnIndex], cardIndex);
    this.pendingPointer = {
      fromColumn: columnIndex,
      startIndex: cardIndex,
      downX: Laya.stage.mouseX,
      downY: Laya.stage.mouseY,
      originX: originX,
      originY: originY
    };
  }

  onPointerMove() {
    if (this.pendingPointer && !this.dragging) {
      const moveX = Laya.stage.mouseX - this.pendingPointer.downX;
      const moveY = Laya.stage.mouseY - this.pendingPointer.downY;
      const distance = Math.sqrt(moveX * moveX + moveY * moveY);
      if (distance > 8) {
        this.beginDragFromPending();
      }
    }
    if (!this.dragging) {
      return;
    }
    this.dragging.sprite.pos(
      Laya.stage.mouseX - this.dragging.offsetX,
      Laya.stage.mouseY - this.dragging.offsetY
    );
  }

  onPointerUp() {
    if (this.pendingPointer && !this.dragging) {
      const pending = this.pendingPointer;
      this.pendingPointer = null;
      this.tryAutoMove(pending.fromColumn, pending.startIndex);
      return;
    }
    if (!this.dragging) {
      return;
    }
    const targetColumn = this.getColumnIndexByX(Laya.stage.mouseX);
    if (targetColumn < 0 || !this.engine.canMove(this.dragging.fromColumn, this.dragging.startIndex, targetColumn)) {
      this.cancelDragging(false);
      this.showMessage("该移动不合法");
      this.render();
      return;
    }
    const dragInfo = this.dragging;
    this.dragging = null;
    this.animateMove(dragInfo.fromColumn, dragInfo.startIndex, targetColumn, dragInfo.sprite, "已移动牌组");
  }

  onPointerCancel() {
    this.pendingPointer = null;
    this.cancelDragging(true);
  }

  cancelDragging(shouldRender) {
    if (!this.dragging) {
      return;
    }
    if (this.dragging.sprite) {
      Laya.Tween.clearAll(this.dragging.sprite);
      this.dragging.sprite.removeSelf();
      this.dragging.sprite.destroy(true);
    }
    this.dragging = null;
    if (shouldRender) {
      this.render();
    }
  }

  clearTransientEffects(resetAnimationState) {
    Laya.timer.clear(this, this.runAutoPlayStep);
    Laya.timer.clear(this, this.startWinCelebration);
    Laya.timer.clear(this, this.finishWinCelebration);
    Laya.timer.clear(this, this.updateWinCelebrationOrbit);
    this.clearLayer(this.effectLayer);
    if (resetAnimationState) {
      this.animatingMove = null;
      this.animatingDeal = null;
      this.lastAutoMove = null;
      this.winCelebrationActive = false;
      this.winCelebrationQueued = false;
      this.pendingWinCelebrationSets = null;
      this.winCelebrationState = null;
      this.isAnimating = false;
    }
  }

  clearLayer(layer) {
    if (!layer) {
      return;
    }
    for (let i = layer.numChildren - 1; i >= 0; i -= 1) {
      const child = layer.getChildAt(i);
      Laya.Tween.clearAll(child);
      if (child.offAll) {
        child.offAll();
      }
      child.destroy(true);
    }
  }

  beginDragFromPending() {
    if (!this.pendingPointer) {
      return;
    }
    const pending = this.pendingPointer;
    this.pendingPointer = null;
    const cards = this.engine.tableau[pending.fromColumn].slice(pending.startIndex);
    const dragSprite = this.createMovingStackSprite(cards);
    dragSprite.pos(pending.originX, pending.originY);
    dragSprite.mouseEnabled = false;
    this.dragging = {
      fromColumn: pending.fromColumn,
      startIndex: pending.startIndex,
      sprite: dragSprite,
      offsetX: pending.downX - pending.originX,
      offsetY: pending.downY - pending.originY
    };
    dragSprite.alpha = 0.92;
    this.render();
    this.effectLayer.addChild(dragSprite);
  }

  tryAutoMove(columnIndex, startIndex) {
    if (this.isAnimating) {
      return;
    }
    const hints = this.engine.getHints();
    let best = null;
    for (let i = 0; i < hints.length; i += 1) {
      const hint = hints[i];
      if (hint.fromColumn === columnIndex && hint.startIndex === startIndex) {
        best = hint;
        break;
      }
    }
    if (!best) {
      this.showMessage("这张牌当前没有可自动移动的位置");
      return;
    }
    this.animateMove(best.fromColumn, best.startIndex, best.toColumn, null, "已自动移动牌组");
  }

  createMovingStackSprite(cards) {
    const sprite = new Laya.Sprite();
    sprite.mouseEnabled = false;
    sprite.mouseThrough = true;
    for (let i = 0; i < cards.length; i += 1) {
      const cardSprite = this.drawCardFront(cards[i], this.layout.cardWidth, this.layout.cardHeight, false);
      cardSprite.pos(0, i * this.layout.faceUpGap);
      sprite.addChild(cardSprite);
    }
    return sprite;
  }

  createCompletedRunSprite(cards) {
    const sprite = new Laya.Sprite();
    sprite.mouseEnabled = false;
    sprite.mouseThrough = true;
    for (let i = 0; i < cards.length; i += 1) {
      const cardSprite = this.drawCardFront(cards[i], 38, 54, true);
      cardSprite.pos(0, i * 2);
      sprite.addChild(cardSprite);
    }
    return sprite;
  }

  createWinCelebrationRunSprite(cards) {
    const sprite = new Laya.Sprite();
    sprite.mouseEnabled = false;
    sprite.mouseThrough = true;
    const compactWidth = 38;
    const compactHeight = 52;
    const overlap = 1;
    for (let i = 0; i < cards.length; i += 1) {
      const cardSprite = this.drawCardFront(cards[i], compactWidth, compactHeight, true);
      cardSprite.pos(0, i * overlap);
      sprite.addChild(cardSprite);
    }
    sprite.size(compactWidth, compactHeight + (cards.length - 1) * overlap);
    sprite.pivot(sprite.width / 2, sprite.height / 2);
    return sprite;
  }

  isLiveDisplayObject(displayObject) {
    return !!(
      displayObject &&
      !displayObject.destroyed &&
      !displayObject._destroyed
    );
  }

  cloneCompletedRun(cards) {
    console.log('cloneCompletedRun called! cards.length:', cards.length);
    const cloned = [];
    for (let i = 0; i < cards.length; i += 1) {
      cloned.push({
        id: cards[i].id,
        rank: cards[i].rank,
        suit: cards[i].suit,
        faceUp: true
      });
    }
    console.log('cloneCompletedRun: cloned.length:', cloned.length);
    return cloned;
  }

  buildDemoCompletedRun(runIndex) {
    const cards = [];
    const suit = runIndex % 4;
    for (let rank = 13; rank >= 1; rank -= 1) {
      cards.push({
        id: -(runIndex * 20 + rank),
        rank: rank,
        suit: suit,
        faceUp: true
      });
    }
    return cards;
  }

  buildWinCelebrationSets(forceDemo) {
    console.log('buildWinCelebrationSets called! forceDemo:', forceDemo);
    console.log('buildWinCelebrationSets: engine.completedSets.length:', this.engine.completedSets.length);
    const sets = [];
    if (!forceDemo) {
      for (let i = 0; i < this.engine.completedSets.length; i += 1) {
        sets.push(this.cloneCompletedRun(this.engine.completedSets[i]));
      }
    }
    console.log('buildWinCelebrationSets: sets.length after completedSets:', sets.length);
    while (sets.length < 8) {
      sets.push(this.buildDemoCompletedRun(sets.length));
    }
    console.log('buildWinCelebrationSets: sets.length after adding demo:', sets.length);
    return sets.slice(0, 8);
  }

  buildWinCelebrationColumns(forceDemo) {
    console.log('buildWinCelebrationColumns called! forceDemo:', forceDemo);
    const sets = this.buildWinCelebrationSets(forceDemo);
    console.log('buildWinCelebrationColumns: sets.length:', sets.length);
    const columns = [];
    for (let i = 0; i < sets.length; i += 1) {
      columns.push(sets[i].slice().reverse());
    }
    console.log('buildWinCelebrationColumns: columns.length:', columns.length);
    return columns;
  }

  getCompletedSlotPosition(slotIndex) {
    return {
      x: this.layout.stageWidth - 30 - 188 + slotIndex * 22,
      y: this.layout.stockAreaY + 6
    };
  }

  getStockLaunchPosition() {
    return {
      x: 30 + 12,
      y: this.layout.stockAreaY + 10
    };
  }

  playDealAnimation() {
    if (!this.engine.canDealFromStock()) {
      return false;
    }
    if (!this.engine.dealFromStock()) {
      return false;
    }

    const hiddenTopCards = [];
    const sprites = [];
    const launch = this.getStockLaunchPosition();
    for (let column = 0; column < this.engine.tableau.length; column += 1) {
      const targetColumn = this.engine.tableau[column];
      hiddenTopCards[column] = targetColumn.length - 1;

      const sprite = this.drawCardFront(
        targetColumn[targetColumn.length - 1],
        this.layout.cardWidth,
        this.layout.cardHeight,
        false
      );
      sprite.pos(launch.x, launch.y);
      sprite.alpha = 0.98;
      sprite.zOrder = 9000 + column;
      sprites.push({
        column: column,
        sprite: sprite,
        targetX: this.layout.sidePadding + column * (this.layout.cardWidth + this.layout.columnGap),
        targetY: this.layout.boardTop + this.getCardOffset(targetColumn, targetColumn.length - 1)
      });
    }

    this.animatingDeal = {
      hiddenTopCards: hiddenTopCards,
      sprites: sprites
    };
    this.lastAutoMove = null;
    this.isAnimating = true;
    this.render();

    for (let i = 0; i < sprites.length; i += 1) {
      this.effectLayer.addChild(sprites[i].sprite);
    }

    let finishedCount = 0;
    for (let i = 0; i < sprites.length; i += 1) {
      const item = sprites[i];
      Laya.Tween.clearAll(item.sprite);
      Laya.Tween.to(
        item.sprite,
        { x: item.targetX, y: item.targetY },
        170,
        null,
        Laya.Handler.create(this, function onDealCardFinish() {
          Laya.Tween.clearAll(item.sprite);
          item.sprite.removeSelf();
          item.sprite.destroy(true);
          finishedCount += 1;
          if (finishedCount >= sprites.length) {
            this.animatingDeal = null;
            this.isAnimating = false;
            this.showMessage("已发出一轮新牌");
            this.render();
          }
        }),
        i * 28
      );
    }
    return true;
  }

  animateMove(fromColumn, startIndex, toColumn, existingSprite, successMessage) {
    if (!this.engine.canMove(fromColumn, startIndex, toColumn)) {
      this.showMessage("该移动不合法");
      this.render();
      return;
    }

    const sourceColumn = this.engine.tableau[fromColumn];
    const movingCards = sourceColumn.slice(startIndex);
    const targetCardsPreview = this.engine.tableau[toColumn].slice();
    const mergedPreview = targetCardsPreview.concat(movingCards);
    const willCompleteRun = this.engine.formsCompleteRunAfterMove(fromColumn, startIndex, toColumn);
    const completedRunCards = willCompleteRun ? mergedPreview.slice(mergedPreview.length - 13) : null;
    const completedRunStartIndex = willCompleteRun ? mergedPreview.length - 13 : -1;
    const startX = this.layout.sidePadding + fromColumn * (this.layout.cardWidth + this.layout.columnGap);
    const startY = this.layout.boardTop + this.getCardOffset(sourceColumn, startIndex);
    const targetX = this.layout.sidePadding + toColumn * (this.layout.cardWidth + this.layout.columnGap);
    const targetY = this.layout.boardTop + this.getCardOffset(targetCardsPreview, targetCardsPreview.length);
    const movingSprite = existingSprite || this.createMovingStackSprite(movingCards);
    if (!existingSprite) {
      movingSprite.pos(startX, startY);
    }
    movingSprite.alpha = 0.98;
    movingSprite.zOrder = 9999;

    this.animatingMove = {
      fromColumn: fromColumn,
      startIndex: startIndex,
      toColumn: toColumn,
      hideCompletedRun: false,
      completedRunStartIndex: -1
    };
    this.isAnimating = true;
    this.render();
    this.effectLayer.addChild(movingSprite);

    Laya.Tween.clearAll(movingSprite);
    Laya.Tween.to(
      movingSprite,
      { x: targetX, y: targetY },
      180,
      null,
      Laya.Handler.create(this, function onMoveFinish() {
        Laya.Tween.clearAll(movingSprite);
        movingSprite.removeSelf();
        movingSprite.destroy(true);
        if (!this.engine.move(fromColumn, startIndex, toColumn)) {
          this.animatingMove = null;
          this.isAnimating = false;
          this.showMessage("自动移动失败");
          this.render();
          return;
        }
        if (!willCompleteRun) {
          this.animatingMove = null;
          this.isAnimating = false;
          this.showMessage(this.engine.isWin() ? "恭喜通关" : successMessage);
          this.render();
          return;
        }

        const completedSlotIndex = this.engine.completedSets.length - 1;
        const completedRunSprite = this.createCompletedRunSprite(completedRunCards);
        const completedStartY = this.layout.boardTop + this.getCardOffset(mergedPreview, completedRunStartIndex);
        const completedTarget = this.getCompletedSlotPosition(completedSlotIndex);

        completedRunSprite.pos(targetX, completedStartY);
        completedRunSprite.alpha = 0.98;
        completedRunSprite.zOrder = 10000;
        this.animatingMove = {
          fromColumn: fromColumn,
          startIndex: startIndex,
          toColumn: toColumn,
          hideCompletedRun: true,
          completedRunStartIndex: completedRunStartIndex
        };
        this.render();
        this.effectLayer.addChild(completedRunSprite);

        Laya.Tween.to(
          completedRunSprite,
          { x: completedTarget.x, y: completedTarget.y },
          220,
          null,
          Laya.Handler.create(this, function onCompleteRunFinish() {
            Laya.Tween.clearAll(completedRunSprite);
            completedRunSprite.removeSelf();
            completedRunSprite.destroy(true);
            this.animatingMove = null;
            this.isAnimating = false;
            this.showMessage(this.engine.isWin() ? "恭喜通关" : successMessage);
            this.render();
          })
        );
      })
    );
  }

  getColumnIndexByX(x) {
    for (let i = 0; i < this.columnHitAreas.length; i += 1) {
      const area = this.columnHitAreas[i];
      if (x >= area.x && x <= area.x + area.width) {
        return i;
      }
    }
    return -1;
  }

  updateAutoPlayButton() {
    if (!this.autoPlayButton) {
      return;
    }
    this.paintButton(
      this.autoPlayButton,
      this.autoPlayButton.width,
      this.autoPlayButton.height,
      this.autoPlayEnabled
    );
    this.autoPlayButton.scale(1, 1);
    this.setButtonLabel(this.autoPlayButton, this.autoPlayEnabled ? "停止" : "托管");
  }

  isReverseOfLastAutoMove(hint) {
    if (!this.lastAutoMove || !hint) {
      return false;
    }
    return (
      hint.fromColumn === this.lastAutoMove.toColumn &&
      hint.toColumn === this.lastAutoMove.fromColumn &&
      hint.movingCardId === this.lastAutoMove.movingCardId &&
      hint.movingLength === this.lastAutoMove.movingLength
    );
  }

  chooseAutoPlayHint(hints) {
    if (!hints || hints.length === 0) {
      return null;
    }
    for (let i = 0; i < hints.length; i += 1) {
      if (!this.isReverseOfLastAutoMove(hints[i])) {
        return hints[i];
      }
    }
    return null;
  }

  queueAutoPlayStep(delay) {
    if (!this.autoPlayEnabled) {
      return;
    }
    Laya.timer.clear(this, this.runAutoPlayStep);
    Laya.timer.once(delay || 120, this, this.runAutoPlayStep);
  }

  stopAutoPlay(showMessage) {
    if (!this.autoPlayEnabled) {
      return;
    }
    this.autoPlayEnabled = false;
    Laya.timer.clear(this, this.runAutoPlayStep);
    this.updateAutoPlayButton();
    if (showMessage) {
      this.showMessage("自动托管已停止");
    }
  }

  runAutoPlayStep() {
    if (!this.autoPlayEnabled || this.isAnimating || this.dragging) {
      return;
    }
    if (this.engine.isWin()) {
      this.autoPlayEnabled = false;
      this.updateAutoPlayButton();
      this.showMessage("自动托管已通关");
      return;
    }

    const hints = this.engine.getHints();
    const best = this.chooseAutoPlayHint(hints);
    if (best) {
      this.lastAutoMove = {
        fromColumn: best.fromColumn,
        toColumn: best.toColumn,
        movingCardId: best.movingCardId,
        movingLength: best.movingLength
      };
      this.animateMove(best.fromColumn, best.startIndex, best.toColumn, null, "自动托管移动");
      return;
    }

    if (this.engine.canDealFromStock()) {
      this.playDealAnimation();
      return;
    }

    if (hints.length > 0) {
      this.lastAutoMove = null;
      const fallback = hints[0];
      this.animateMove(fallback.fromColumn, fallback.startIndex, fallback.toColumn, null, "自动托管移动");
      return;
    }

    if (this.autoPlayAttempts < this.maxAutoPlayAttempts) {
      this.autoPlayAttempts += 1;
      this.startNewGame(this.engine.difficulty, true);
      this.showMessage("自动托管重开第 " + this.autoPlayAttempts + " 局");
      this.queueAutoPlayStep(220);
      return;
    }

    this.autoPlayEnabled = false;
    this.updateAutoPlayButton();
    this.showMessage("自动托管未能在限定局数内通关");
  }

  showWinOverlay() {
    const panel = new Laya.Sprite();
    panel.size(this.width, this.height);
    panel.mouseEnabled = true;
    panel.mouseThrough = false;
    panel.graphics.drawRect(0, 0, this.width, this.height, "rgba(0,0,0,0.38)");
    const box = new Laya.Sprite();
    box.mouseEnabled = true;
    drawRoundRect(box.graphics, 0, 0, 320, 210, 18, "#FFF6D6", "#8B6A1B", 3);
    box.pos((this.width - 320) / 2, (this.height - 210) / 2);

    const title = this.createLabel("胜利", 34, "#7B5A1D", true);
    title.width = 320;
    title.align = "center";
    title.pos(0, 24);
    box.addChild(title);

    const detail = this.createLabel(
      "分数 " + this.engine.score + "  步数 " + this.engine.moves + "  时间 " + this.formatTime(this.engine.elapsedSeconds),
      18,
      "#4E3A08",
      false
    );
    detail.width = 288;
    detail.wordWrap = true;
    detail.align = "center";
    detail.pos(16, 84);
    box.addChild(detail);

    const replay = this.buildButton("再来一局", 140, 40, this.onNewGameTap.bind(this));
    replay.pos(90, 154);
    box.addChild(replay);

    panel.addChild(box);
    this.overlayLayer.addChild(panel);
  }

  queueWinCelebration(customColumns) {
    console.log('queueWinCelebration called! customColumns:', customColumns);
    if (this.winCelebrationQueued || this.winCelebrationActive || this.winCelebrationPlayed) {
      console.log('queueWinCelebration: already queued, active, or played');
      return;
    }
    this.pendingWinCelebrationSets = customColumns || this.buildWinCelebrationColumns(false);
    console.log('queueWinCelebration: pendingWinCelebrationSets set');
    this.winCelebrationQueued = true;
    console.log('queueWinCelebration: winCelebrationQueued set to true');
    // 直接调用startWinCelebration方法，而不是使用Laya.timer.once
    this.startWinCelebration();
    console.log('queueWinCelebration: startWinCelebration called directly');
  }

  startWinCelebration() {
    console.log('startWinCelebration called!');
    if (this.winCelebrationActive || this.winCelebrationPlayed) {
      console.log('startWinCelebration: already active or played');
      return;
    }

    this.winCelebrationQueued = false;
    this.stopAutoPlay(false);
    this.winCelebrationActive = true;
    this.isAnimating = true;
    this.showMessage("通关庆祝开始");
    const celebrationColumns = this.pendingWinCelebrationSets || this.buildWinCelebrationColumns(false);
    this.pendingWinCelebrationSets = null;

    const centerX = Math.floor(this.width / 2);
    const centerY = Math.floor(this.height / 2);
    const totalDuration = 3000;
    const gatherDuration = 1100;
    const fadeDuration = 320;
    const cards = [];
    const columns = [];
    const displayWidth = Math.floor(this.width * 0.9);
    const displayHeight = Math.floor(this.height * 0.74);
    const rawCardWidth = this.layout.cardWidth;
    const rawCardHeight = this.layout.cardHeight;
    const columnGap = 8;
    const rowGap = 6;
    const fitScaleX = (displayWidth - columnGap * 7) / (rawCardWidth * 8);
    const fitScaleY = (displayHeight - rowGap * 12) / (rawCardHeight * 13);
    const cardScale = Math.min(1, fitScaleX, fitScaleY);
    const cardWidth = Math.max(18, Math.floor(rawCardWidth * cardScale));
    const cardHeight = Math.max(24, Math.floor(rawCardHeight * cardScale));
    const gridWidth = cardWidth * 8 + columnGap * 7;
    const gridHeight = cardHeight * 13 + rowGap * 12;
    const gridStartX = Math.floor((this.width - gridWidth) / 2);
    const gridStartY = Math.floor((this.height - gridHeight) / 2);
    const dimmer = new Laya.Sprite();
    dimmer.size(this.width, this.height);
    dimmer.graphics.drawRect(0, 0, this.width, this.height, "rgba(4,20,12,0.24)");
    dimmer.alpha = 0;
    this.effectLayer.addChild(dimmer);
    Laya.Tween.to(dimmer, { alpha: 1 }, 260);

    const boardContainer = new Laya.Sprite();
    boardContainer.pos(centerX, centerY);
    boardContainer.pivot(Math.floor(gridWidth / 2), Math.floor(gridHeight / 2));
    boardContainer.size(gridWidth, gridHeight);
    boardContainer.zOrder = 11999;
    this.effectLayer.addChild(boardContainer);

    for (let columnIndex = 0; columnIndex < celebrationColumns.length; columnIndex += 1) {
      const source = this.getCompletedSlotPosition(columnIndex);
      const columnSprite = new Laya.Sprite();
      columnSprite.size(cardWidth, gridHeight);
      columnSprite.pos(gridStartX + columnIndex * (cardWidth + columnGap), gridStartY);
      columnSprite.alpha = 0;
      columnSprite.y += 24;
      this.effectLayer.addChild(columnSprite);
      columns.push(columnSprite);

      const columnCards = celebrationColumns[columnIndex];
      for (let cardIndex = 0; cardIndex < columnCards.length; cardIndex += 1) {
        const card = columnCards[cardIndex];
        const flyingCard = this.drawCardFront(card, rawCardWidth, rawCardHeight, false);
        const targetCard = this.drawCardFront(card, cardWidth, cardHeight, false);
        const targetY = cardIndex * (cardHeight + rowGap);
        flyingCard.pos(source.x, source.y);
        flyingCard.alpha = 0.98;
        flyingCard.zOrder = 13000 + columnIndex * 20 + cardIndex;
        this.effectLayer.addChild(flyingCard);
        targetCard.pos(0, targetY);
        targetCard.zOrder = 12000 + columnIndex * 20 + cardIndex; // 确保targetCard在flyingCard之下
        columnSprite.addChild(targetCard);
        // 存储targetCard并添加baseX和baseY属性
        targetCard.baseX = 0;
        targetCard.baseY = targetY;
        cards.push(targetCard);
        Laya.Tween.to(
          flyingCard,
          { x: columnSprite.x, y: columnSprite.y + targetY, scaleX: cardScale, scaleY: cardScale },
          260,
          Laya.Ease.cubicOut,
          Laya.Handler.create(this, function onColumnCardArrive() {
            if (this.isLiveDisplayObject(flyingCard)) {
              flyingCard.removeSelf();
              flyingCard.destroy(true);
            }
            targetCard.alpha = 1;
          }),
          columnIndex * 120 + cardIndex * 18
        );
        targetCard.alpha = 0;
      }

      Laya.Tween.to(
        columnSprite,
        { alpha: 1, y: gridStartY },
        220,
        Laya.Ease.backOut,
        null,
        columnIndex * 120
      );
    }

    this.winCelebrationState = {
      cards: cards,
      columns: columns,
      dimmer: dimmer,
      boardContainer: boardContainer,
      startTime: Date.now(),
      totalDuration: totalDuration,
      gatherDuration: gatherDuration,
      fadeDuration: fadeDuration,
      shakeBaseX: centerX,
      shakeBaseY: centerY
    };

    Laya.timer.frameLoop(1, this, this.updateWinCelebrationOrbit);
    Laya.timer.once(totalDuration, this, this.finishWinCelebration);
  }

  updateWinCelebrationOrbit() {
    if (!this.winCelebrationActive || !this.winCelebrationState) {
      return;
    }

    const state = this.winCelebrationState;
    if (!this.isLiveDisplayObject(state.boardContainer)) {
      this.finishWinCelebration();
      return;
    }

    const elapsed = Date.now() - state.startTime;
    const shakeElapsed = Math.max(0, elapsed - state.gatherDuration);
    const shakeWindow = Math.max(1, state.totalDuration - state.gatherDuration - state.fadeDuration);
    const shakeProgress = Math.min(1, shakeElapsed / shakeWindow);
    const fadeStart = state.totalDuration - state.fadeDuration;
    const fadeProgress = elapsed > fadeStart ? Math.min(1, (elapsed - fadeStart) / state.fadeDuration) : 0;
    const shakeX = Math.sin(shakeElapsed / 55) * (4 + shakeProgress * 4);
    const shakeY = Math.cos(shakeElapsed / 70) * (3 + shakeProgress * 3);
    state.boardContainer.pos(state.shakeBaseX + shakeX, state.shakeBaseY + shakeY);
    state.boardContainer.alpha = 1 - fadeProgress;

    for (let i = 0; i < state.cards.length; i += 1) {
      const item = state.cards[i];
      if (!this.isLiveDisplayObject(item)) {
        continue;
      }
      item.alpha = 1 - fadeProgress;
      // 添加牌的抖动效果
      const cardShakeX = Math.sin((shakeElapsed + i * 100) / 45) * (3 + shakeProgress * 3);
      const cardShakeY = Math.cos((shakeElapsed + i * 100) / 60) * (2 + shakeProgress * 2);
      item.pos(item.baseX + cardShakeX, item.baseY + cardShakeY);
    }
    for (let i = 0; i < state.columns.length; i += 1) {
      if (this.isLiveDisplayObject(state.columns[i])) {
        state.columns[i].alpha = 1 - fadeProgress;
      }
    }
  }

  finishWinCelebration() {
    if (!this.winCelebrationActive) {
      return;
    }

    Laya.timer.clear(this, this.updateWinCelebrationOrbit);
    Laya.timer.clear(this, this.finishWinCelebration);

    if (this.winCelebrationState && this.isLiveDisplayObject(this.winCelebrationState.dimmer)) {
      Laya.Tween.clearAll(this.winCelebrationState.dimmer);
    }
    if (this.winCelebrationState && this.isLiveDisplayObject(this.winCelebrationState.boardContainer)) {
      Laya.Tween.clearAll(this.winCelebrationState.boardContainer);
    }

    this.winCelebrationActive = false;
    this.winCelebrationPlayed = true;
    this.pendingWinCelebrationSets = null;
    this.winCelebrationState = null;
    this.isAnimating = false;
    this.showMessage("恭喜通关");
    this.render();
  }
}




// Main
"use strict";




class Main {
  constructor() {
    this.init();
  }

  init() {
    try {
      if (typeof Laya === "undefined") {
        throw new Error("未检测到 LayaAir 运行时，请先在项目中引入 LayaAir 引擎库。");
      }

      const info = MiniAdapter.getSystemInfoSync();
      const deviceWidth = info.windowWidth || info.screenWidth || 750;
      const deviceHeight = info.windowHeight || info.screenHeight || 1334;
      const designWidth = 750;
      const designHeight = Math.max(1334, Math.round(designWidth * (deviceHeight / deviceWidth)));

      if (typeof console !== "undefined" && console.log) {
        console.log("[Spider] boot", {
          width: deviceWidth,
          height: deviceHeight,
          designWidth: designWidth,
          designHeight: designHeight,
          platform: MiniAdapter.getPlatformName()
        });
      }

      let initResult;
      if (Laya.init) {
        initResult = Laya.init(designWidth, designHeight, Laya.WebGL);
      } else if (Laya.Laya && Laya.Laya.init) {
        initResult = Laya.Laya.init(designWidth, designHeight, Laya.WebGL);
      } else {
        throw new Error("未找到 Laya.init");
      }

      Promise.resolve(initResult)
        .then(this.onLayaReady.bind(this))
        .catch(this.onBootFailed.bind(this));
    } catch (error) {
      this.onBootFailed(error);
    }
  }

  onLayaReady() {
    if (!Laya.stage) {
      throw new Error("Laya.stage 初始化失败");
    }

    Laya.stage.scaleMode = Laya.Stage ? Laya.Stage.SCALE_FIXED_WIDTH : "fixedwidth";
    Laya.stage.screenMode = Laya.Stage ? Laya.Stage.SCREEN_VERTICAL : "vertical";
    Laya.stage.bgColor = "#106B42";
    Laya.stage.alignH = Laya.Stage ? Laya.Stage.ALIGN_CENTER : "center";
    Laya.stage.alignV = Laya.Stage ? Laya.Stage.ALIGN_MIDDLE : "middle";

    const scene = new SpiderSolitaireScene();
    Laya.stage.addChild(scene);

    if (typeof console !== "undefined" && console.log) {
      console.log("[Spider] scene mounted");
    }
  }

  onBootFailed(error) {
    try {
      if (typeof console !== "undefined" && console.error) {
        console.error("[Spider] boot failed", error);
      }
    } finally {
      throw error;
    }
  }
}

MiniAdapter.onShow(function onAppShow() {
});


new Main();


// Global variables
window.SpiderSolitaire = SpiderSolitaire;
window.SpiderSolitaireScene = SpiderSolitaireScene;
window.Main = Main;

})();