---
name: cp-translate
description: >-
  Use when translating or re-translating chapters or sections of Composing Programs
  (docs/classic/<chapter>/<section>.md or docs/3ed/<section>/<slug>.md) into Chinese for this repository.
---

# Composing Programs 翻译指南

为本仓库翻译或重译《Composing Programs》的章节正文，涵盖经典版（`docs/classic/<chapter>/<section>.md`）与第三版（`docs/3ed/<section>/<slug>.md`）。

## 风格定位

译文的目标是**轻松自然的现代中文技术书**：忠实原意、概念准确、贴近 John DeNero 面向 CS 入门读者的友好口吻，重视整段话的可读性与论证节奏。

同时避开两种极端：

- **不要生硬直译**：不要照搬英文语序，不要堆叠长定语、滥用被动或把无实义的「进行 / 加以 / 使得 / 们」硬塞进中文。
- **不要过度 AI 润色**：不要为了所谓的「去翻译腔」强行把逻辑连贯的长句剁碎成电报体短句；不要滥用破折号、三段式排比、公众号或科普文案套话；不要强行拔高意义，也不要用油滑轻浮的网络口语。

**判断标准**：大声朗读译文，听起来应当像一位表达清晰、语气平和、乐于助人的中文母语计算机老师在写教材。

## 操作流程

1. **只看英文原文，彻底脱离旧译文**
   - 直接从 `https://www.composingprograms.com/pages/<slug>.html`（或预处理提取出的英文原页 HTML）读取英文原文。
   - 重译时**禁止阅读或基于旧 `docs/classic/<chapter>/<section>.md` 的中文正文改写**，从零按英文原页翻译，彻底摆脱旧句式、旧误译和旧结构包袱。

2. **对齐术语与仓库约定**
   - 翻译前先读仓库根目录的 [GLOSSARY.md](../../../GLOSSARY.md) 和 [TRANSLATION.md](../../../TRANSLATION.md)。
   - 术语以 `GLOSSARY.md` 为基准，保持全书一致。如果遇到术语表未收录或明显值得商榷的译法，先向用户指出确认，再统一采用。

3. **通读后按小节翻译**
   - 先通读整节英文，理清全节的叙事线索和前后概念呼应，再逐个 `##` 小节翻译。
   - 根据中文表达习惯自然重组句式，保留原文的举例、转折、限定条件与教学节奏；不增删事实，不把「可能 / 通常」写成「一定 / 必然」。
   - **高危逻辑逐词核对**：概念定义句、`and / or / not / only if / stronger than` 等逻辑限定、数字与小数点，以及函数 docstring 与代码实际行为必须严格一致，切忌把逻辑说反。
   - **禁止擅自加粗与禁用斜体**：中文正文不使用斜体（`*...*` / `_..._`）。只将英文原文中确实需要突出的小节引导词或首次定义的核心术语写成 `**粗体**`，英文重读修饰词直接去掉斜体靠中文语序表达，英文书名用《》（外文原名正体括注），章节交叉引用用「」；不要给正文普通短语乱加 `**...**`。
   - **遵循已知代码勘误并使用脚注标注有意偏离**：如 `2.2` 用 `from math import gcd` 替代在 Python 3.9 中移除的 `from fractions import gcd`、`2.3.3` 完全数列表推导式输出为 `[1, 6, 28, 496]`，以及其它现代 Python 兼容性修复或原文明确勘误 / 输出不符之处，直接按勘误修订并使用 Markdown 脚注（`[^id]`）简明说明原因与原文写法；**若原文准确、仅修正普通翻译问题，不要添加脚注**。
   - 重要概念在本节首次出现时用全角括号附英文原词，如 `表达式（expression）`，后文只用中文；标题与「函数」「对象」等极常用词不括注。

4. **使用新版干净 Markdown 标记**
   - **Frontmatter 原文元信息**：文件顶部写 YAML frontmatter，包含 `source` 与 `sourceTitle` 字段，随后空一行接一级标题 `# <节号> <中文标题>`，**不要再写 `::: details INFO` 折叠块**。
   - **图片路径**：经典版中的 `<img src="../img/<file>">` 统一写为 `![中文图注](/img/<file>)`（资源放在 `docs/public/img/`）；第三版（`docs/3ed/`）的图片放在 `docs/public/3ed/img/`，正文写作 `![中文图注](/3ed/img/<file>)`。
   - **代码块语言标记**：普通 Python 代码块统一使用 ` ```python `（不要混用 `py`），Python Tutor 可视化块写为 ` ```py tutor `（若原 `data-step` 为正整数则加 `step=<N>`；需要隐藏历史帧时加 `cumulative=false`），**不要粘贴裸 `<iframe>` HTML**；语法模板与纯文本输出统一使用 ` ```text `（不要留空裸围栏）。
   - **Scheme 代码块**：默认 ` ```scheme ` 仅做语法高亮（适用于含 `<predicate>` 等占位符的语法模板或计算器交互记录）；原页 `<pre id="Coding-JS-...">` 中可实际运行的 Scheme 示例写为 ` ```scheme run `，**不再使用 `scheme off`**。
   - **代码块绝不手敲，统一 4 空格缩进**：直接从英文 HTML 同步代码块（只翻译注释与 docstring），禁止 Tab 与空格混用；标识符、变量名、函数名、大小写、`>>>` 输出及行内代码拼写逐字核对，并检查完整 Python 代码块的语法与缩进。
   - **加粗标点置外**：中文标点一律放在 `**...**` 外侧（例如 `**函数**。正文…`，不要写成 `**函数。**正文…`），避免 CommonMark 解析失效。
   - 保留完整标题层级、外部链接地址与 LaTeX 公式；章节引文译为中文并保留原作者署名，引文里的代码片段保持原样。

5. **收尾扫雷与构建验证**
   - 成稿后通读全文并对照英文原文，检查是否有漏译、误译、残余未译英文段落、残留斜体（`*...*` / `_..._`）、叠字漏字（如「将将」「和和」「信[息]」）、标题层级缺失（`##`）、LaTeX 公式里 `*` 被误写成 `_`、术语不一致或中英文空格/标点疏漏；不要私自塞入第三方博客链接译注。
   - 运行以下命令验证格式与构建：
     ```sh
     bun run format
     bun run format:check && bun run build
     ```
   - 如改动涉及第三、四章的 Scheme 代码块，额外运行 `bun run test`。
