---
name: cp-review
description: >-
  Use when reviewing, proofreading, or polishing Chinese translations of Composing
  Programs (docs/classic/<chapter>/<section>.md or docs/3ed/<section>/<slug>.md) against the English source and GLOSSARY.md.
---

# Composing Programs 审校指南

对照英文原文与仓库规范，审校或润色《Composing Programs》中文译文（经典版 `docs/classic/<chapter>/<section>.md` 与第三版 `docs/3ed/<section>/<slug>.md`）。

## 审校原则

- **找真问题，做克制修订**：审校的目的是发现并修正影响准确性、术语一致性与阅读体验的真实问题，而不是整篇推倒重写。原本已经准确、通顺、自然的句子，不要为了显得改过而强行改写。
- **反教条**：同样警惕「机械去翻译腔」留下的后遗症——如果现译文被拆得过于琐碎、带着明显的模板套话或营销号质感，应当恢复成连贯、平实、自然的现代中文技术书表达。

## 审校四个维度（按优先级）

1. **忠实度与技术准确性**
   - 逐段对照英文原文，排查漏译、误译、概念偷换，以及残余未译英文段落。
   - 重点核查逻辑高危区：概念定义句、`and / or / not / only if / stronger than` 等逻辑限定、数字与小数点、以及函数 docstring 与代码实际行为是否一致。
   - 确认代码示例、社区勘误与脚注标注准确完整：核对代码块与 `>>>` 输出（是否缺失输出或被误改）。凡有意偏离英文原文之处（如 `2.2` 用 `from math import gcd` 替代已移除的 `from fractions import gcd`、其它现代 Python 兼容性修复，或修正原文明确勘误、`2.3.3` 输出 `[1, 6, 28, 496]` 等输出不符），均应使用 Markdown 脚注（`[^id]`）简明说明；**若英文原文准确、仅修正普通翻译问题，不要添加脚注**。

2. **术语一致性**
   - 对照 [GLOSSARY.md](../../../GLOSSARY.md) 检查核心术语及常见易混词，例如：`evaluate`（求值）vs `compute`（计算）、`parameter`（形参）vs `argument`（参数）、`frame`（帧）vs `framework`（框架）、`environment`（环境）vs `scope`（作用域）、`dispatch`（分派）vs `schedule`（调度）等。
   - 检查重要术语是否遵循「首次出现附英文括注、后文不再重复括注」。

3. **现代技术书的可读性**
   - 检查句式是否符合中文习惯、长句是否层次清晰、段落衔接是否顺畅。
   - 清理无实义填充词、叠字漏字（如「将将」「和和」）、错别字与生硬语序，同时保留 John DeNero 温和、清晰、面向初学者的教材语气，避免端腔或油滑口语。

4. **代码块、排版与站点结构完整性**
   - 检查新版文档元信息与交互块约定：顶部为包含 `source` 与 `sourceTitle` 的 YAML frontmatter（不含 `::: details INFO`）；图片路径经典版使用 `/img/<filename>`、第三版使用 `/3ed/img/<filename>`；普通 Python 代码块统一使用 ` ```python `（无 `py`），语法模板与纯文本使用 ` ```text `（无裸围栏）；Python Tutor 可视化块使用 ` ```py tutor `（无裸 `<iframe>` HTML）；可运行 Scheme 块使用 ` ```scheme run `（且内部不含 `<predicate>` 等语法占位符），静态 Scheme 代码使用 ` ```scheme `（无 `scheme off`）。
   - 检查 Python 代码缩进（统一 4 空格、无 Tab）、行内代码与标识符拼写（如大小写、冒号、点号）以及 LaTeX 公式（如 `*` 误写为 `_`）。
   - 清理中文正文残留的斜体（`*...*` / `_..._`）：首次定义术语改为 `**粗体**`，重读修饰词直接去掉斜体，英文书名改用《》或正体括注，章节交叉引用改用「」；同时清理非原文原有的滥用加粗（`**划重点**`），不留私自添加的第三方博客译注链接。
   - 检查加粗标点位置：中文标点一律放在 `**...**` 外侧（例如 `**函数**。正文…`，不要写成 `**函数。**正文…`），修复因标点内置导致的 CommonMark 破损加粗。
   - 核对中英文与行内代码间的空格、全角标点、引号「」、书名号《》、`##` 小节标题层级及外部链接是否完整。

## 操作流程

1. **先跑机械门禁**：运行 `bun run check:translation <目标文件>`（可加 `--warnings` 查看翻译腔提示），先把脚本能抓的格式、空格、重复括注和分裂术语清干净，把注意力留给语义和文风。
2. **读取基准文件**：读取目标章节文件、对应的英文原文 HTML，以及 [GLOSSARY.md](../../../GLOSSARY.md) 与 [TRANSLATION.md](../../../TRANSLATION.md)。
3. **双视角独立审校**：
   - **第一轮（盲读中文）**：先不对照英文，直接通读中文译文。标记所有读起来卡顿、主语/指代模糊、翻译腔（「进行/加以 + 动词」、过密双破折号）或新手容易困惑的句子。
   - **第二轮（逐段对照英文）**：逐段核对定义句、逻辑限定词、因果方向、术语一致性和代码输出/脚注，找出漏译、误译或擅自增删之处。
4. 合并两轮结果，整理清晰的问题列表，每条说明：
   - **位置**（小节与段落/行号）
   - **原文与现译**
   - **问题原因**（归入忠实度 / 术语 / 表达 / 结构排版中的哪一类）
   - **建议改法**
   - 过滤掉纯粹个人偏好、改不改都可的琐碎微调。
5. 如用户要求直接修改文件，仅就确认的问题落盘修订，并运行验证：
   ```sh
   bun run check:translation
   bun run format:check && bun run build
   ```
   若改动触及第三、四章的 Scheme 代码块，额外运行 `bun run test`。
