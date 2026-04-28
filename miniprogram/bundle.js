const fs = require('fs');
const path = require('path');

// 读取JS文件
function readFile(filePath) {
  return fs.readFileSync(path.join(__dirname, filePath), 'utf8');
}

// 移除module.exports和require语句
function processContent(content) {
  // 移除module.exports
  content = content.replace(/module\.exports = .+;/g, '');
  // 移除require语句
  content = content.replace(/const .+ = require\(.+\);/g, '');
  return content;
}

// 读取文件内容
const miniAdapterContent = readFile('src/platform/MiniAdapter.js');
const spiderSolitaireContent = readFile('src/game/SpiderSolitaire.js');
const spiderSolitaireSceneContent = readFile('src/ui/SpiderSolitaireScene.js');
const mainContent = readFile('src/Main.js');

// 处理内容
const processedMiniAdapter = processContent(miniAdapterContent);
const processedSpiderSolitaire = processContent(spiderSolitaireContent);
const processedSpiderSolitaireScene = processContent(spiderSolitaireSceneContent);
const processedMain = processContent(mainContent);

// 创建bundle
const bundleContent = `/* Spider Solitaire Bundle */
(function() {
"use strict";

// MiniAdapter
${processedMiniAdapter}

// SpiderSolitaire
${processedSpiderSolitaire}

// SpiderSolitaireScene
${processedSpiderSolitaireScene}

// Main
${processedMain}

// Global variables
window.SpiderSolitaire = SpiderSolitaire;
window.SpiderSolitaireScene = SpiderSolitaireScene;
window.Main = Main;

})();`;

// 写入文件
fs.writeFileSync(path.join(__dirname, 'game.bundle.js'), bundleContent);
console.log('Bundle created successfully!');
