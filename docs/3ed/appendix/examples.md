---
source: https://composingprograms.com/3ed/examples
sourceTitle: 'Appendix: Examples'
---

# 附录：示例

以下是本书的配套代码。每个 Python 文件都可以单独下载并运行；它们的文档字符串中包含文档测试（例如 `python3 -m doctest -v link.py`）。

## Hog Two Ways

[Hog Two Ways](https://composingprograms.com/3ed/dice-example) 是一个 Gleam 项目，它用显式状态处理和状态传递两种方式，替换了 Python 版 Hog 游戏中的可变骰子函数。你可以将整个项目打包下载为 [dice.zip](https://composingprograms.com/3ed/examples/dice/dice.zip)。

## link.py

来自[第 2.3 节](/3ed/compound-data#链表)的链表数据类 `Link`，包含一个 `__str__` 方法，用于把链表格式化为圆括号内的元素序列。

源码：[link.py](https://composingprograms.com/3ed/examples/link.py)

如果要将链表显示为盒与指针图，可以把它的 `repr` 或 `str` 输出粘贴到[绘图工具](https://composingprograms.com/3ed/draw)中。

```python [link.py]
from __future__ import annotations
from dataclasses import dataclass

type LinkedList[T] = Link[T] | tuple[()]

@dataclass
class Link[T]:
    """Link 包含一个类型为 T 的 first 值和链表的其余部分 rest。

    rest 要么是另一个 Link，要么是空元组。

    >>> s = Link(3, Link(4, Link(5)))
    >>> s.first
    3
    >>> s.rest.first
    4
    >>> s.rest.rest.first
    5
    >>> s.rest.rest.rest == ()
    True
    >>> s
    Link(first=3, rest=Link(first=4, rest=Link(first=5, rest=())))
    >>> s.rest.rest
    Link(first=5, rest=())
    >>> print(s)
    (3 4 5)
    """
    first: T
    rest: LinkedList[T] = ()  # rest 默认为空链表

    def __str__(self):
        return format_link(self)

def format_link(s: Link):
    """返回把 Link s 格式化为圆括号内元素序列后的字符串。"""
    string = '(' + str(s.first)
    remaining = s.rest
    while isinstance(remaining, Link):
        string += ' ' + str(remaining.first)
        remaining = remaining.rest
    assert remaining == (), f'{s!r} is not a LinkedList'
    return string + ')'

```

## tree.py

来自[第 2.3 节](/3ed/compound-data#树)的 `Tree` 数据类，包含一个 `__str__` 方法，用于把每条分支缩进打印在其标签下方。

源码：[tree.py](https://composingprograms.com/3ed/examples/tree.py)

[绘图工具](https://composingprograms.com/3ed/draw)可以根据树的 `repr` 或 `str` 输出画出对应的树图。

```python [tree.py]
from __future__ import annotations
from dataclasses import dataclass, field

@dataclass
class Tree[T]:
    """Tree 包含一个标签（类型为 T）和由若干子树组成的 branches 列表。

    >>> t = Tree(3, [Tree(1, []), Tree(2, [Tree(1, []), Tree(1, [])])])
    >>> t.branches[0]
    Tree(label=1, branches=[])
    >>> len(t.branches)
    2
    >>> t.branches[1].label
    2
    >>> len(t.branches[1].branches)
    2
    >>> expr = Tree(10, [Tree(6, [Tree(2), Tree('*'), Tree(3)]), Tree('+'), Tree(4)])
    >>> print(expr)
    10
      6
        2
        *
        3
      +
      4
    """
    label: T
    branches: list[Tree[T]] = field(default_factory=list)  # branches 默认为 []

    def __str__(self):
        return format_tree(self)

def format_tree(t: Tree, indent='') -> str:
    "将树格式化为每条分支缩进显示在其标签下方的形式。"
    assert isinstance(t, Tree), f'{t!r} is not a Tree'
    assert isinstance(t.branches, list), f'branches of {t!r} is not a list'
    string = indent + str(t.label)
    for b in t.branches:
        string += '\n' + format_tree(b, indent + '  ')
    return string

def is_leaf(t: Tree) -> bool:
    "返回 Tree t 是否为没有分支的叶节点。"
    return not t.branches
```
