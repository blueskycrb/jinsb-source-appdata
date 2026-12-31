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
