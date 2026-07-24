// coins.js — wallet: bag of holding + 3 ability bags (jump, heart, ball).
// All coin operations flow through this module.

function createWallet(startingCoins) {
  return {
    bag: startingCoins,
    jump: 0,
    heart: 0,
    ball: 0,
    spentThisLevel: { jump: 0, heart: 0, ball: 0 },

    spend(pool) {
      if (this[pool] <= 0) return false;
      this[pool]--;
      this.spentThisLevel[pool]++;
      return true;
    },

    assign(pool, amount) {
      amount = Math.min(amount, this.bag);
      this.bag -= amount;
      this[pool] += amount;
    },

    midLevelExchange(pool) {
      if (this.bag < BAG_EXCHANGE_RATE) return false;
      this.bag -= BAG_EXCHANGE_RATE;
      this[pool]++;
      return true;
    },

    resetLevelTracking() {
      this.spentThisLevel = { jump: 0, heart: 0, ball: 0 };
    },

    refundLevel() {
      this.jump  += this.spentThisLevel.jump;
      this.heart += this.spentThisLevel.heart;
      this.ball  += this.spentThisLevel.ball;
      this.spentThisLevel = { jump: 0, heart: 0, ball: 0 };
    },

    loseSpent() {
      this.spentThisLevel = { jump: 0, heart: 0, ball: 0 };
    },

    returnUnspent() {
      this.bag += this.jump + this.heart + this.ball;
      this.jump = 0;
      this.heart = 0;
      this.ball = 0;
      this.spentThisLevel = { jump: 0, heart: 0, ball: 0 };
    },

    totalCoins() {
      return this.bag + this.jump + this.heart + this.ball;
    }
  };
}
