# AppData for jinsb（源仓库）

把 Fouad Raheb 的越狱插件 **AppData**（iOS 11–14，Substrate）移植成 jinsb 的 JS 脚本插件，并打包成一个可直接添加的 jinsb 源。

- `repo.json`：源索引（脚本已内联，jinsb「源」页直接读这个文件）
- `src/`：源目录源码（`source.json` + `tweaks/AppData/package.json` + `tweaks/AppData/tweak.js`），用 jinsb 仓库的 `tools/make_source.py` 重新生成 `repo.json`

## 在 jinsb 里添加

「源」页 → 右上角 `+` → 填：

```
https://raw.githubusercontent.com/blueskycrb/jinsb-source-appdata/main/repo.json
```

添加后点进 **AppData** → 安装（安装时自动把「插件」页里的 AppData 开关打开）。

> 仓库必须是公开的，`raw.githubusercontent.com` 才能免登录读取。

## 使用

1. 打开 jinsb，让它注入 SpringBoard（默认启动就会注入，日志里出现 `[INJ] RESULT: SpringBoard call channel ready`）。
2. 确认「插件」页里 **AppData** 是开着的（首次注入前打开即可）。
3. 回到桌面，**长按任意 App 图标** → 菜单里多出一项 **AppData**。
4. 点它，弹出面板，显示：
   - App 名称、Version、Badge
   - Bundle ID
   - Data container / Bundle container 路径
5. 按钮：
   - **Copy Bundle ID**：复制到剪贴板
   - **Clear Caches**：删除该 App 的 `Library/Caches` 和 `tmp` 并重建空目录
   - **Close**：关闭面板

日志页里会有 `[JS com.blueskycrb.appdata] ...` 行（面板打开、按钮点击、清理结果等）。

## 应用内版：AppData (in-app)

本源的第二个包 **AppData (in-app)**（`app: "*"`，需要 jinsb ci-12 或更新）跑在普通 App 里，而不是 SpringBoard：

1. jinsb →「应用」页 → 选任意 App（比如抖音、丰巢）→ 页面里的 `AppData (in-app)` 开关保持打开 → 点 **Inject**。
2. 进入该 App 后，屏幕右侧中间有一个蓝色 **AD** 圆钮；点它弹出面板：
   - App 名称、版本（build）
   - Bundle ID、Data container（`$HOME`）、Bundle container
   - Caches + tmp 当前条目数
3. 面板按钮：
   - **Copy Bundle ID**：复制到剪贴板
   - **Clear Caches**：清空该 App 自己的 `Library/Caches` 与 `tmp`
   - **Close**：关闭面板

它只在已注入的 App 进程内工作（脚本启动后立刻经主队列取 `UIApplication -windows` 把按钮挂到窗口，之后用 `UIViewController -viewDidAppear:` 补挂；按钮点击经 `UIApplication -openURL:` 分派），对 App 自身只是多一个悬浮按钮。jinsb 内置源从 ci-14 起自带这个包的最新版，不必添加本源。

> 注意：原版 **AppData**（长按主屏图标那一个）是 SpringBoard 插件，只能在 SpringBoard 里用；把它勾给普通 App 不会有任何效果。「应用」页里原版 AppData 不会出现，只有 `AppData (in-app)` 会出现。

## 与原版 AppData 的差异

jinsb 的脚本不能把 block 传给 SpringBoard，所以：

- 没有 `UIAlertController` 动作列表，面板是纯 `UIView` + `UILabel` + `UIButton`；
- 按钮通过 hook `SBApplicationController -applicationWithBundleIdentifier:` 回调脚本（按钮作为参数传入，按标题分发；正常调用原样放行）；
- 暂未实现：Offload App、Reset Permissions、改图标名、打开 Filza、App Groups、跳转 App Store 页面。

原版功能参考：<https://github.com/FouadRaheb/AppData>（MIT）。

## 重新构建 repo.json

```bash
python3 tools/make_source.py src --inline repo.json     # 在 jinsb 仓库里执行，src 指到本仓库的 src 目录
```
