---
source: https://composingprograms.com/3ed/getting-started
sourceTitle: 1.1 Getting Started
---

# 1.1 Getting Started

Computer science is a broad academic discipline. The areas of globally distributed systems, theory, robotics, graphics, security, computer architecture, and dozens of emerging sub-fields all expand with new techniques and discoveries every year. The rapid progress of computer science has left few aspects of human life unaffected, and advances in artificial intelligence are increasing the rate of change. Commerce, communication, science, art, leisure, and politics have all become computational domains.

The vast impact of computer science is due in large part to an elegant and powerful set of fundamental ideas: all computing begins with representing information, specifying problem-solving logic to process it, and creating abstractions that manage the complexity of that logic. A programming language, which is one of humanity’s most clever and flexible inventions, is the medium by which these ideas are expressed. Understanding how computer programs are written and organized, as well as how computers run programs to carry out computational processes, provides the background needed to create new programs and expand the impact of computer science even further.

These fundamental ideas have long been taught using the classic textbook _Structure and Interpretation of Computer Programs_ ([SICP](https://mitpress.mit.edu/sicp)) by Harold Abelson and Gerald Jay Sussman with Julie Sussman, first published in 1984. This text borrows heavily from that textbook, which the original authors have kindly licensed for adaptation and reuse.

This third edition of Composing Programs focuses on how to use artificial intelligence (AI) tools to write, extend, and understand computer programs. It requires no human skill at all to tell AI to write programs that have already been fully and precisely described. However, creating novel and useful programs requires someone to invent and describe them, which currently often requires the same thorough understanding of representation, logic, abstraction, and programming languages that are needed to write programs from scratch. Creating programs can be vastly more efficient now, since AI can generate or edit a large program based on only a short description, but the human expertise required to envisage a program’s design, describe it accurately, and improve upon the output of AI tools remains central to the process of creating programs. The right time to learn about effectively using AI to develop programs is just after developing that core understanding, which is why the topic comes at the end of this book.

## Programming in Python

> > A language isn’t something you learn so much as something you join.
>
> [Arika Okrent](https://arikaokrent.com/)

In this text, we will work primarily with the [Python](https://docs.python.org/3/) language.

Python is a widely used programming language that has recruited enthusiasts from many professions: web programmers, game engineers, scientists, academics, and even designers of new programming languages. When you learn Python, you join a million-person-strong community of developers. Developer communities are tremendously important institutions: members help each other solve problems, share their projects and experiences, and collectively develop software and tools. Dedicated members often achieve celebrity and widespread esteem for their contributions.

The Python language itself is the product of a [large volunteer community](https://www.python.org/psf/members/) that prides itself on the [diversity](https://python.org/community/diversity/) of its contributors. The language was conceived and first implemented by [Guido van Rossum](https://en.wikipedia.org/wiki/Guido_van_Rossum) in the late 1980’s. The first chapter of his [Python 3 Tutorial](https://docs.python.org/3/tutorial/appetite.html) explains why Python is so popular, among the many languages available today.

Python excels as an instructional language because, throughout its history, Python’s developers have emphasized the human interpretability of Python code, reinforced by the [Zen of Python](https://www.python.org/dev/peps/pep-0020/) guiding principles of beauty, simplicity, and readability. Python is particularly appropriate for this text because its broad set of features support a variety of different programming styles, which we will explore.

The best way to get started programming in Python is to interact with the interpreter directly. This section describes how to install Python 3 and the Visual Studio Code editor, then initiate an interactive session with the interpreter and start programming. All of this software is free and used regularly by millions of programmers.

## Installing Python 3

Install Python using the official installer for your operating system. Always choose a version of Python labeled **stable** that begins with a 3, such as 3.14.7. The larger the version number, the better.

**Windows.** Download the _Windows installer (64-bit)_ from the [Windows downloads page](https://www.python.org/downloads/windows/) and run it. On the first screen of the installer, check the box labeled **Add python.exe to PATH** before clicking _Install Now_.

**Mac.** Download the _macOS 64-bit universal2 installer_ from the [macOS downloads page](https://www.python.org/downloads/macos/), open the downloaded `.pkg` file, and follow the instructions of the installer.

## Installing and Configuring Visual Studio Code

Editors are applications used to write and edit programs. Visual Studio Code, commonly called VS Code, is the most popular editor globally.

Install Visual Studio Code using the official installer for your operating system, which is available from the [Visual Studio Code download page](https://code.visualstudio.com/download).

**Windows.** Download the _Windows x64 User Installer_ and run it.

**Mac.** Download the _Mac Universal_ archive, open the downloaded file, and drag the _Visual Studio Code_ application into your _Applications_ folder.

When you first open VS Code and are asked to log in to use GitHub Copilot AI features or anything else, you can just close the login window. There’s no need to log in to VS Code.

There are two more important steps once VS Code is installed and open. If you open any of the companion assignments to this edition of the textbook, such as a lab or homework or project from [cs61a.org](http://cs61a.org), then these steps should happen automatically. If instead you just want to write your own programs, then follow these two steps:

1. Add support for Python by clicking the _Extensions_ icon ![Extensions icon](/3ed/img/vscode_extension-6e48208a51b452571a78165ec368c39a.png) in the left sidebar, searching for `python`, and installing the extension called [Python](https://marketplace.visualstudio.com/items?itemName=ms-python.python) published by Microsoft. It should be the top option and have a description that starts with, “Python language support.”
2. Turn off GitHub Copilot by searching for `copilot` and clicking on the pre-installed “GitHub Copilot Chat” extension. Near the top of the page that opens describing the extension, click “Disable AI Features” and then close the extension page.

## Interactive Sessions

In an interactive Python session, you type some Python _code_ after the _prompt_, `>>>`. The Python _interpreter_ reads and executes what you type, carrying out your various commands.

To start an interactive session within VS Code, first select `New Terminal` from the `Terminal` menu, then start the Python interpreter by typing either `py` (Windows) or `python3` (Mac/Linux).

If you see the Python prompt, `>>>`, then you have successfully started an interactive session. Try typing `2 + 2` and pressing enter (Windows) or return (Mac/Linux). You should see the answer 4.

```python
>>> 2 + 2
4
```

Within VS Code, the terminal running the Python interpreter should look something like this:

![](/3ed/img/vscode_terminal-98f51557563a5065d45757cb3a2f9df1.png)

**Tip.** Up and down arrows cycle through the history of Python code you’ve written.

## Errors

Python awaits your commands. You are encouraged to experiment with the language. In the rest of this chapter, type in the expressions you read about and change them around to see what happens. However, be prepared for errors. While programming languages are powerful tools, they are also extremely rigid. Even the smallest spelling and formatting changes will cause unexpected output and errors.

Learning to interpret errors and diagnose the cause of unexpected errors is called _debugging_. Some guiding principles of debugging are:

1. **Test incrementally**: Every well-written program is composed of small, modular components that can be tried individually. Instead of starting with a long and complicated expression, first try evaluating its parts to make sure you get the result you expect. This approach will help you identify problems early and gain confidence in your components.
2. **Isolate errors**: An error in the output of a statement can typically be attributed to a particular place in the code. When trying to diagnose a problem, trace the error to the smallest fragment of code you can before trying to correct it.
3. **Check your assumptions**: Interpreters do carry out your instructions to the letter --- no more and no less. Their output is unexpected when the behavior of some code does not match what the programmer believes (or assumes) that behavior to be. Know your assumptions, then focus your debugging effort on verifying that your assumptions actually hold.
4. **Consult others**: You are not alone! If you don’t understand an error message, ask a friend, instructor, search engine, or AI tool. A lot of valuable programming knowledge is shared in the process of discussing programs.

Incremental testing, modular design, precise assumptions, and discussion are themes that persist throughout this text. Hopefully, they will also persist throughout your computer science career.
