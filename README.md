# 蜘蛛纸牌

基于 LayaAir 开发的经典 Windows《蜘蛛纸牌》小游戏，默认优先适配微信小游戏，并通过平台适配层兼容 QQ、字节、支付宝、百度等小游戏宿主。

## 已实现内容

- 两副扑克牌共 104 张
- `1` 花色、`2` 花色、`4` 花色三档难度
- 经典 `10` 列开局与 `5` 轮发牌
- 合法移动校验、空列移动、自动翻开暗牌
- 同花色 `K-A` 完整顺子自动移除
- 计分、步数、计时、提示、撤销、重新开局
- 纯代码绘制牌面，无需额外图片资源

## 目录结构

- `src/game/SpiderSolitaire.js`：规则引擎
- `src/ui/SpiderSolitaireScene.js`：LayaAir 场景与交互
- `src/platform/MiniAdapter.js`：小游戏平台适配
- `src/Main.js`：应用入口

## 运行说明

### 微信开发者工具直接运行

1. 打开微信开发者工具。
2. 选择“小游戏”项目。
3. 导入目录 `/Users/leeco/Documents/trae_projects/SpiderCards_codex`。
4. `AppID` 可先使用测试号或 `touristappid`。
5. 导入后直接点击编译即可运行，入口文件为 `game.js`。

### LayaAir IDE

1. 使用 LayaAir IDE 打开项目目录。
2. 预览 `Web` 版本或继续导出其他小游戏平台。

## 平台兼容策略

- 优先识别 `wx`
- 回退支持 `qq`、`tt`、`my`、`swan`
- 存档、震动、分享、系统信息均走统一适配层

## 说明

本项目重点实现经典蜘蛛纸牌的核心玩法与可扩展架构，当前目录已经补入微信小游戏可直接运行所需的 `weapp-adapter.js` 与 LayaAir 运行库文件。
