# LearnHarness 手动汉化 · 经验总结

> 2026-12-23 · Windows 桌面版 v0.9.3 实践记录。本文保留了定位过程、漏译案例和补丁思路。
> 只想使用补丁，可以先读 [使用与还原说明](README.md)。

---

## 一、先认架构，别碰错地方

LearnHarness = **Electron 壳 + 内置 Next.js standalone 服务器**。界面文字不在 exe 里，也不在 app.asar 里：

| 位置 | 内容 | 要不要动 |
|---|---|---|
| `resources\app.asar` | Electron 主进程 | ❌ 不解包、不改 |
| `resources\server\standalone\.next\server\chunks\ssr\*.js` | 服务端渲染的 UI 字符串 | ✅ 改 |
| `resources\server\standalone\.next\static\chunks\*.js` | 客户端 hydration 的 UI 字符串 | ✅ 同步改 |

**两套块必须成对同步改**（本次主 SSR 块 859 处 / 主客户端块 858 处），否则服务端和客户端文本不一致可能触发 hydration 报错。

默认安装目录为 `%LOCALAPPDATA%\Programs\learnharness`。

## 二、核心原则：只改"显示上下文"，禁止全量替换

全量提取字符串会得到 8500+ 候选，里面混着库内部报错、SVG path、KaTeX 宏、发给大模型的工具 schema、逻辑键（`"teach"`、`"dark"` 这类参与 `===` 比较的值）。**无差别替换可能破坏功能**，这条路本次已验证是死路，别再试。

正确做法：只在显示属性后面替换。属性白名单：

```
children | label | title | placeholder | description | "aria-label" | ariaLabel
hint | heading | text | note | body | tooltip | emptyLabel | emptyText
confirmLabel | cancelLabel | sendLabel | roster …
```

外加 `children:[...]` 数组内部的字面量。

## 三、第一轮就要覆盖的 5 类漏译写法（本次最大的返工来源）

只写"属性名 + 冒号后第一个字面量"的正则，会漏掉下面这些。本次因此多打了 2 轮补丁、多截了 6 张图。**下次第一遍就全覆盖：**

1. **三元 / 嵌套三元分支**（冒号后第一个字面量是条件值，不是显示文本）
   ```js
   children:"teach"===a?"Teaching":"all"===a?"All":"Practice"
   placeholder:"practice"===v?"What do you want to practice?":"What do you want to learn?"
   children:J.trim()?"No sessions match.":"No sessions yet."
   ```
2. **`??` 兜底**：`label:k??"Dictate"`
3. **解构默认值**：`sendLabel:u="Send"`、`placeholder:y="Ask, answer, or steer the lesson…"`
4. **switch-case 返回**：`case"up-to-date":return"No newer version was found at the last check.";`
5. **模板串前缀**：`` return`Version ${a.version}…` `` → 替换子串 `Version ${` → `版本 ${`

**补漏时的做法**：对已确认纯显示的串做**全局精确字面量替换** `"X"`→`"Y"`（用 `split/join`，不用正则，免转义坑）。这种方法只匹配带双引号的完整字面量，模板串前缀需要单独处理。长句也要检查用途，尤其是歧义短词（All / Send / Dictate / Teaching）先采样全部出现上下文确认是显示用途再换。

## 四、两个容易看走眼的陷阱

- **屏幕大写 ≠ 源码大写**：界面上的 `TEACHING / PRACTICE / DARK` 是 CSS `uppercase` 渲染出来的，源码里是 `"Teaching"` / `"dark"`。按源码形式搜，搜屏幕形式会一无所获。
- **无障碍标签 ≠ 可见文本**：下拉框 AX 名字是"强力 model"，但可见文本其实是占位符"—"（`emptyLabel:"—"`），`model` 只出现在 aria-label 里。排查漏译时要分别检查可见文字和屏幕阅读器读出的标签。

## 五、不译清单（改了会坏或没意义）

- 品牌 / 产品 / 主题 / 模型名：ChatGPT、GitHub Copilot、Grok、Claude Code、Catppuccin、Rosé Pine…
- 发给大模型的工具 schema 描述（不是界面文字）
- SVG path、KaTeX 宏、代码片段、键名（Enter / ArrowDown）、字体预览样张
- 参与逻辑比较的小写值：`"teach"`、`"practice"`、`"dark"`、`"all"`

## 六、如何减少返工

1. 用 Node.js 在本地扫描、替换和校验。先看候选数量，再看少量上下文，避免把整份编译文件贴进对话。
2. 把确认过的翻译写入独立的 JSON 词表。同一个词在不同位置可能含义不同，先用 `sample.js` 查看短词的使用位置。
3. 每次写入前用 `new vm.Script(out)` 做语法检查。语法正确仍可能改变功能，尤其要检查模式切换、表单提交和设置保存。
4. 第一次改写前保留原文件，之后不覆盖这份备份。若第一次运行时软件已被改过，备份也会保留当时的修改。
5. 首页和设置页适合快速检查遗漏。回到源码里对照上下文，再决定是否扩大替换范围。

## 七、迁移到其他版本时怎么查

先在独立副本上确认程序架构和目录。若仍有服务端和客户端两套文件，用 `extract2.js` 提取显示属性附近的候选串，逐条排除逻辑值和非界面文案。它生成的 `ui-strings.json` 含代码上下文，留在本机即可。

| 脚本 | 匹配方式 | 局限 |
|---|---|---|
| [patch.js](patch.js) | 在显示属性和 children 数组里匹配主词表 | 正则无法完整理解嵌套表达式 |
| [pass2.js](pass2.js) | 按第二份词表全局匹配带双引号的字面量 | 同形的逻辑值也可能被改到 |
| [pass3.js](pass3.js) | 补充设置页文案和版本号模板前缀 | 模板前缀按子串替换，需要核对所有命中位置 |

应用更新可能替换编译文件。请为每个版本单独保存原始文件，重新核对词表及上下文，避免将旧版本的备份覆盖到新版本上。
