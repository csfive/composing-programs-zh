---
name: cp-translate
description: >-
  Use when translating or re-translating chapters or sections of Composing Programs
  (sicp/<chapter>/<section>.md) into Chinese for this repository.
---

# Composing Programs 翻译指南

为本仓库翻译或重译《Composing Programs》（`sicp/<chapter>/<section>.md`）的章节正文。

## 风格定位

译文的目标是**轻松自然的现代中文技术书**：忠实原意、概念准确、贴近 John DeNero 面向 CS 入门读者的友好口吻，重视整段话的可读性与论证节奏。

同时避开两种极端：

- **不要生硬直译**：不要照搬英文语序，不要堆叠长定语、滥用被动或把无实义的「进行 / 加以 / 使得 / 们」硬塞进中文。
- **不要过度 AI 润色**：不要为了所谓的「去翻译腔」强行把逻辑连贯的长句剁碎成电报体短句；不要滥用破折号、三段式排比、公众号或科普文案套话；不要强行拔高意义，也不要用油滑轻浮的网络口语。

**判断标准**：大声朗读译文，听起来应当像一位表达清晰、语气平和、乐于助人的中文母语计算机老师在写教材。

## 操作流程

1. **获取并对照英文原文**
   - 从目标章节顶部的 `::: details INFO` 来源链接（`https://www.composingprograms.com/pages/...`）读取英文原文。
   - 重译时**务必以英文原文为准**，不要只在旧译文上做表面改写，以免沿袭旧误译或偏离原意。

2. **对齐术语与仓库约定**
   - 翻译前先读仓库根目录的 [GLOSSARY.md](../../../GLOSSARY.md) 和 [TRANSLATION.md](../../../TRANSLATION.md)。
   - 术语以 `GLOSSARY.md` 为基准，保持全书一致。如果遇到术语表未收录或明显值得商榷的译法，先向用户指出确认，再统一采用。

3. **通读后按小节翻译**
   - 先通读整节英文，理清全节的叙事线索和前后概念呼应，再逐个 `##` 小节翻译。
   - 根据中文表达习惯自然重组句式，保留原文的举例、转折、限定条件与教学节奏；不增删事实，不把「可能 / 通常」写成「一定 / 必然」。
   - 重要概念在本节首次出现时用全角括号附英文原词，如 `表达式（expression）`，后文只用中文；标题与「函数」「对象」等极常用词不括注。

4. **保护站点结构与交互代码块**
   - 完整保留 `::: details INFO` 来源块、标题层级、外部链接地址、图片路径、LaTeX 公式与 Python Tutor `iframe`（保留 `loading="lazy"` 与 `title` 属性）。
   - 代码块（Python / Scheme）只翻译注释和 docstring；标识符、变量名、函数名、缩进以及 `>>>` 交互提示符后的输出逐字保留。
   - 第三、四章的 ` ```scheme ` 块会被渲染为可交互运行块，` ```scheme off ` 则是纯展示代码块（见 `.vitepress/markdown/scheme-fence.js`），切勿改动 fence 标记。
   - 章节引文译为中文并保留原作者署名；引文里的代码片段保持原样。

5. **通读自检与构建验证**
   - 成稿后通读全文并对照英文原文，检查是否有漏译、误译、否定/因果/范围走样、术语不一致或中英文空格/标点疏漏。
   - 运行以下命令验证格式与构建：
     ```sh
     bun run format
     bun run format:check && bun run build
     ```
   - 如改动涉及第三、四章的 Scheme 代码块，额外运行 `bun run test`。
