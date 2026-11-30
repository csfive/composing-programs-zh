---
name: cp-review
description: >-
  Use when reviewing, proofreading, or polishing Chinese translations of Composing
  Programs (sicp/<chapter>/<section>.md) against the English source and GLOSSARY.md.
---

# Composing Programs 审校指南

对照英文原文与仓库规范，审校或润色《Composing Programs》中文译文（`sicp/<chapter>/<section>.md`）。

## 审校原则

- **找真问题，做克制修订**：审校的目的是发现并修正影响准确性、术语一致性与阅读体验的真实问题，而不是整篇推倒重写。原本已经准确、通顺、自然的句子，不要为了显得改过而强行改写。
- **反教条**：同样警惕「机械去翻译腔」留下的后遗症——如果现译文被拆得过于琐碎、带着明显的模板套话或营销号质感，应当恢复成连贯、平实、自然的现代中文技术书表达。

## 审校四个维度（按优先级）

1. **忠实度与技术准确性**
   - 逐段对照英文原文，排查漏译、误译、概念偷换。
   - 核对否定词、条件从句、因果关系、数量与范围限定，确保没有把不确定语气强行写成绝对判断，也没有凭空添油加醋。
   - 确认代码示例、标识符、`>>>` 输出未被误改或翻译。

2. **术语一致性**
   - 对照 [GLOSSARY.md](../../../GLOSSARY.md) 检查核心术语及常见易混词，例如：`evaluate`（求值）vs `compute`（计算）、`parameter`（形参）vs `argument`（参数）、`frame`（帧）vs `framework`（框架）、`environment`（环境）vs `scope`（作用域）、`dispatch`（分派）vs `schedule`（调度）等。
   - 检查重要术语是否遵循「首次出现附英文括注、后文不再重复括注」。

3. **现代技术书的可读性**
   - 检查句式是否符合中文习惯、长句是否层次清晰、段落衔接是否顺畅。
   - 清理无实义填充词与生硬语序，同时保留 John DeNero 温和、清晰、面向初学者的教材语气，避免端腔或油滑口语。

4. **排版与站点完整性**
   - 核对中英文与行内代码间的空格、全角标点、引号「」及书名号《》。
   - 检查外部链接、图片路径、LaTeX 公式、Python Tutor `iframe`（含 `loading="lazy"` 与 `title`）以及 ` ```scheme ` / ` ```scheme off ` 标记是否完整。

## 操作流程

1. 读取目标章节文件，从顶部的 `::: details INFO` 来源链接拉取英文原文，并读取 [GLOSSARY.md](../../../GLOSSARY.md) 与 [TRANSLATION.md](../../../TRANSLATION.md)。
2. 按小节逐段对照原文排查问题，整理清晰的问题列表，每条说明：
   - **位置**（小节与段落/行号）
   - **原文与现译**
   - **问题原因**（归入忠实度 / 术语 / 表达 / 排版中的哪一类）
   - **建议改法**
   - 过滤掉纯粹个人偏好、改不改都可的琐碎微调。
3. 如用户要求直接修改文件，仅就确认的问题落盘修订，并运行验证：
   ```sh
   bun run format:check && bun run build
   ```
   若改动触及第三、四章的 Scheme 代码块，额外运行 `bun run test`。
