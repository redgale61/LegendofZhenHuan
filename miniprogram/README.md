# 微信小游戏导入目录

请在微信开发者工具中直接导入这个目录：

`/Users/leeco/Documents/trae_projects/SpiderCards_codex/miniprogram`

不要导入上一级根目录，也不要导入 `src` 或 `libs` 子目录。

此目录已经包含：

- `game.js`
- `game.json`
- `project.config.json`
- `game.project.config.json`
- `weapp-adapter.js`
- `libs/`
- `src/`

## 网页局域网试玩

在此目录启动静态服务器：

```bash
node server.js
```

启动后终端会显示本机和局域网访问地址，例如：

```text
本地访问: http://localhost:8080
局域网访问: http://你的局域网IP:8080
```

同一局域网内的手机或电脑打开局域网访问地址即可游玩。需要换端口时可以使用：

```bash
node server.js 8081
```
