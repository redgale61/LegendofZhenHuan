"use strict";

const MiniAdapter = require("./platform/MiniAdapter");
const SpiderSolitaireScene = require("./ui/SpiderSolitaireScene");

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

module.exports = Main;
new Main();
