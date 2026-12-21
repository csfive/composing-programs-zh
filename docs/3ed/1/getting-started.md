---
source: https://composingprograms.com/3ed/getting-started
sourceTitle: 1.1 Getting Started
---

# 1.1 入门

计算机科学是一门覆盖面极广的学科。全球分布式系统、计算理论、机器人学、图形学、安全、计算机体系结构，以及数十个新兴子领域，每年都在涌现新的技术与发现。计算机科学的飞速发展几乎影响了人类生活的方方面面，而人工智能的进步正在进一步加快这种变化。商业、通信、科学、艺术、娱乐与政治，如今都已成为计算发挥作用的领域。

计算机科学之所以能产生如此深远的影响，很大程度上归功于一组优雅而强大的基本思想：一切计算都始于表示信息、描述处理信息的问题求解逻辑，以及构建抽象来管理这些逻辑的复杂度。编程语言是人类最巧妙、最灵活的发明之一，正是用来表达这些思想的媒介。理解计算机程序如何编写与组织，以及计算机如何运行程序来执行计算过程，能为你打下必要的基础，帮助你创作出新的程序，进一步拓展计算机科学的影响力。

长期以来，这些基本思想一直通过经典教材《计算机程序的构造和解释》（Structure and Interpretation of Computer Programs，简称 [SICP](https://mitpress.mit.edu/sicp)）来教授。该书由 Harold Abelson、Gerald Jay Sussman 和 Julie Sussman 合著，首版于 1984 年。本书大量借鉴了这本教材，感谢原作者慷慨授权改编与复用。

《Composing Programs》第三版重点关注如何使用人工智能（AI）工具来编写、扩展和理解计算机程序。如果一个程序已经得到了完整而精确的描述，让 AI 把它写出来根本不需要多少人类技巧。然而，创造新颖而有用的程序，需要有人构思并描述它们；而在目前，这往往仍离不开从零编写程序时所需的扎实基础——对表示、逻辑、抽象与编程语言的理解。如今编写程序的效率确实可以大幅提高，因为 AI 只需要一段简短的描述就能生成或修改大型程序；但构思并设计程序、准确描述需求以及改进 AI 工具输出，依然离不开人类的专业能力，也是创作程序的核心所在。学习如何高效利用 AI 开发程序的最佳时机，恰好是在建立起这些核心理解之后，这也是本书把这一主题放在最后的原因。

## 使用 Python 编程

> 一门语言与其说是用来学的，不如说是用来融入的。
>
> —— [Arika Okrent](https://arikaokrent.com/)

在本书中，我们主要使用 [Python](https://docs.python.org/3/) 语言。

Python 是一门应用广泛的编程语言，吸引了各行各业的爱好者：Web 程序员、游戏工程师、科学家、学者，甚至还包括新编程语言的设计者。学习 Python，意味着你加入了一个拥有数百万开发者的庞大社区。开发者社区是非常重要的组织：成员们互相帮助解决问题、分享项目与经验，并共同开发软件和工具。长期投入的成员往往会凭借自己的贡献赢得声誉和广泛尊重。

Python 语言本身是一个[庞大的志愿者社区](https://www.python.org/psf/members/)的成果，这个社区以贡献者的[多样性](https://python.org/community/diversity/)为荣。Python 由 [Guido van Rossum](https://en.wikipedia.org/wiki/Guido_van_Rossum) 于 20 世纪 80 年代末构思并首次实现。他在 [Python 3 官方教程](https://docs.python.org/3/tutorial/appetite.html)的第一章中，解释了为什么在众多语言中 Python 如此受欢迎。

Python 非常适合用作教学语言，因为在它的整个发展历程中，开发者一直强调代码对人类的可读性与可理解性，这一点也体现在 [Python 之禅](https://www.python.org/dev/peps/pep-0020/)所倡导的优美、简洁与易读的原则上。Python 尤其契合本书，因为它丰富的特性支持多种不同的编程风格，我们将在后续章节中逐一探索。

开始学习 Python 编程的最佳方式，是直接与解释器交互。本节将介绍如何安装 Python 3 和 Visual Studio Code 编辑器，然后启动与解释器的交互式会话并开始编程。这些软件全部免费，并且每天都在被数百万程序员使用。

## 安装 Python 3

请使用适用于你操作系统的官方安装程序来安装 Python。务必选择标记为 **stable**（稳定版）且版本号以 3 开头的版本，例如 3.14.7。版本号越新越好。

**Windows**。从 [Windows 下载页面](https://www.python.org/downloads/windows/)下载 Windows installer (64-bit) 并运行。在安装程序的首个界面上，先勾选 **Add python.exe to PATH**，再点击「Install Now」。

**Mac**。从 [macOS 下载页面](https://www.python.org/downloads/macos/)下载 macOS 64-bit universal2 installer，打开下载的 `.pkg` 文件，按照安装程序的提示完成安装。

## 安装并配置 Visual Studio Code

编辑器是用来编写和修改程序的应用程序。Visual Studio Code（通常简称为 VS Code）是目前全球最受欢迎的编辑器。

请从 [Visual Studio Code 下载页面](https://code.visualstudio.com/download)获取适用于你操作系统的官方安装程序并完成安装。

**Windows**。下载 Windows x64 User Installer 并运行。

**Mac**。下载 Mac Universal 压缩包，打开下载的文件，将 Visual Studio Code 应用程序拖入「应用程序」（Applications）文件夹。

首次打开 VS Code 时，如果它提示你登录以使用 GitHub Copilot AI 功能或其他服务，直接关闭登录窗口即可。使用 VS Code 并不需要登录。

安装并打开 VS Code 后，还有两个重要步骤。如果你打开的是本书第三版的配套作业，例如 [cs61a.org](http://cs61a.org) 上的实验（lab）、课后作业（homework）或项目（project），那么这两个步骤通常会自动完成。如果你只是想自己编写程序，请按以下两步操作：

1. 添加 Python 支持：点击左侧边栏的「Extensions」（扩展）图标 ![扩展图标](/3ed/img/vscode_extension-6e48208a51b452571a78165ec368c39a.webp)，搜索 `python`，安装由 Microsoft 发布的 [Python](https://marketplace.visualstudio.com/items?itemName=ms-python.python) 扩展。它通常位于搜索结果第一位，简介以「Python language support.」开头。
2. 关闭 GitHub Copilot：搜索 `copilot`，点击预装的「GitHub Copilot Chat」扩展。在打开的扩展介绍页面顶部附近，点击「Disable AI Features」，然后关闭该页面。

## 交互式会话

在 Python 的交互式会话（interactive session）中，你在**提示符**（prompt）`>>>` 后面输入 Python **代码**（code）。Python **解释器**（interpreter）会读取并执行你输入的内容，完成你发出的各种指令。

要在 VS Code 中启动交互式会话，先从 `Terminal` 菜单中选择 `New Terminal`，然后输入 `py`（Windows）或 `python3`（Mac/Linux）启动 Python 解释器。

如果看到了 Python 提示符 `>>>`，说明你已经成功启动了交互式会话。试着输入 `2 + 2`，然后按回车键（Windows 为 Enter，Mac/Linux 为 Return），你应该会看到结果 4。

```python
>>> 2 + 2
4
```

在 VS Code 中，运行 Python 解释器的终端看起来大致如下图所示：

![VS Code 中运行 Python 解释器的终端](/3ed/img/vscode_terminal-98f51557563a5065d45757cb3a2f9df1.webp)

**提示**。按上下方向键可以浏览你之前输入过的 Python 代码历史记录。

## 错误

Python 随时等待着你的指令。我们鼓励你多动手尝试这门语言。在本章剩下的内容里，不妨把读到的表达式都亲手敲一遍，改一改再看看会发生什么。不过，也要做好遇到错误的准备。编程语言虽然是强大的工具，却也非常严格。哪怕是最微小的拼写或格式差异，都可能引发意料之外的输出和错误。

学习如何解读错误信息并诊断意外错误的成因，叫做**调试**（debugging）。调试有一些值得遵循的指导原则：

1. **增量测试**：每一个写得好的程序都由小而模块化的组件构成，这些组件可以单独测试。不要一上来就尝试一个又长又复杂的表达式，而是先对它的各个部分分别求值，确认结果符合预期。这样做能帮助你尽早发现问题，并对各个组件建立信心。
2. **隔离错误**：某条语句引发的错误通常可以追溯到代码中的某个特定位置。诊断问题时，在动手修改之前，先尽可能将出错范围缩小到最小的代码片段。
3. **检查你的假设**：解释器确实会一字不差地执行你的指令——不多也不少。当输出不符合预期时，是因为代码的实际行为与程序员以为（或假设）的行为不一致。先弄清楚自己的假设，再把调试精力集中在验证这些假设是否真的成立上。
4. **向他人求助**：你不是一个人在面对问题！如果看不懂某条错误信息，可以向朋友、老师请教，或者借助搜索引擎和 AI 工具。许多宝贵的编程知识正是在讨论程序的过程中传递开的。

增量测试、模块化设计、严谨的假设与交流讨论，是贯穿本书始终的主题。希望它们也会伴随你的整个计算机科学之旅。
