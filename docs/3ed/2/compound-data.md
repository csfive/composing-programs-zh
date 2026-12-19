---
source: https://composingprograms.com/3ed/compound-data
sourceTitle: 2.3 Compound Data
---

# 2.3 复合数据

当我们思考现实世界中想要用程序表示的种种事物时，会发现其中大多数都具有复合结构。例如，一个地理位置包含纬度和经度坐标；一个日期包含年、月、日。实践证明，引入专用类型来表示现实世界中的概念（比如位置和日期），是组织复杂程序的绝佳方式。

## 对象隐喻

对象将值和行为结合在一起。对象的核心特征在于，它不仅表示信息，还表现出与其所表示的信息相符的行为。打印对象时，它会提供描述自身的文本；如果对象由多个部分组成，它也会提供访问这些部分的途径。对象将信息与功能打包在一起，从而提供抽象表示。

在 Python 中，所有值都是对象。数据不再只是由函数操控的数字，而是具有类型、并由类型赋予行为的对象。Python 的 `date` 类型就是一个很好的例子。虽然程序完全可以用一个整数列表（年、月、日）来表示日期，但 `date` 对象内部打包了大量与日期相关的功能。

```python
>>> from datetime import date
>>> date
<class 'datetime.date'>
>>> final = date(2026, 12, 18)
>>> final
datetime.date(2026, 12, 18)
```

名称 `date` 绑定到一个**类**（class），它表示某一类值。具体的日期称为该类的**实例**（instance）或**对象**（object）。我们通过调用该类并传入描述实例的参数来**构造**（construct）实例。

尽管 `final` 是由基本数字构造出来的，但它的行为就像一个真正的日期。例如，用另一个日期减去它会得到一个时间差，而且可以直接打印出来。

```python
>>> print(date(2026, 12, 21) - final)
3 days, 0:00:00
```

对象具有**属性**（attribute），即属于该对象的命名值。与许多其他编程语言一样，Python 使用点记法来指定对象的属性。

> `<expression> . <name>`

上面，`<expression>` 求值为一个对象，`<name>` 是该对象的某个属性名。

属性名在全局环境中并不可用，它们专属于点号前面的那个对象实例。

```python
>>> final.year
2026
>>> final.day
18
```

对象还具有**方法**（method），即值为函数的属性。形象地说，我们认为对象「知道」如何执行这些方法。从实现上看，方法就是函数，它根据参数和所属对象共同计算结果。例如，`final` 的 `strftime` 方法（即 “string format of time” 的缩写，意为「时间的字符串格式化」）接受一个参数，用于指定日期的显示方式（例如，`%A` 表示完整拼写出星期几）。

```python
>>> final.strftime('%A, %B %d')
'Friday, December 18'
```

计算 `strftime` 的返回值需要两项输入：描述输出格式的字符串，以及打包在 `final` 中的日期信息。该方法内部会应用与日期相关的逻辑来得出结果。我们从未声明过 2026 年 12 月 18 日是星期五，但知道对应的星期几本来就是日期含义的一部分。通过将行为和信息打包在一起，这个 Python 对象为我们提供了一个可靠且自洽的日期抽象。

日期是对象，数字、字符串、列表和范围同样也都是对象。它们不仅表示值，还表现出与其所表示的值相符的行为，也同样拥有属性和方法。例如，字符串就提供了许多便于处理文本的方法。

```python
>>> '1234'.isnumeric()
True
>>> 'rOBERT dE nIRO'.swapcase()
'Robert De Niro'
>>> 'eyes'.upper().endswith('YES')
True
```

## 数据类

为了用对象来表示地理位置，我们希望编程语言能够支持引入一个新类 `Position`，把纬度和经度组合为一个**复合**对象，使程序可以把它作为一个整体概念单元来操作，同时又能通过点表达式访问其中的两个坐标。

我们当然可以用包含两个元素的列表来表示位置，但那样每次访问坐标时，都得记住到底是纬度在前还是经度在前。

相反，我们可以借助带有 `dataclass` 装饰器（decorator）的 `class` 语句，创建一个具有 `lat` 和 `lon` 属性的 `Position` 类型。`class` 语句用于创建用户自定义的新类型，关于面向对象编程的「2.5 节」会详细介绍 `class` 语句的更多细节。`dataclass` 装饰器简化了为复合数据创建类的过程。`class` 头部下方缩进的行声明了：每个 `Position` 对象都包含两个属性 `lat` 和 `lon`，预期它们都是数字。

```python
>>> from dataclasses import dataclass

>>> @dataclass
    class Position:
        "表示一个地理位置。"
        lat: float
        lon: float
```

执行完这条 `class` 语句后，就可以通过向 `Position` 传入一对数字来创建新的 `Position` 对象，并用点表达式访问其坐标。

```python
>>> sydney = Position(-33.87, 151.21)
>>> sydney.lat
-33.87
>>> sydney.lon
151.21
>>> sydney
Position(lat=-33.87, lon=151.21)
>>> type(sydney) == Position
True
>>> isinstance(sydney, Position)
True
```

我们可以定义一个接收 `Position` 并返回 `str` 的函数，把位置格式化为带有基本方向（N、S、E、W）的字符串。[^repr]

```python
>>> def format_pos(p: Position) -> str:
        "将位置格式化为带有方向后缀的字符串。"
        assert abs(p.lat) <= 90 and abs(p.lon) <= 180, f'{p!r} is not on Earth!'
        if p.lat >= 0:
            lat_dir = "N"
        else:
            lat_dir = "S"

        if p.lon >= 0:
            lon_dir = "E"
        else:
            lon_dir = "W"

        return f"{abs(p.lat)}° {lat_dir}, {abs(p.lon)}° {lon_dir}"

>>> format_pos(sydney)
'33.87° S, 151.21° E'
```

我们还可以重新定义 `Position` 类，在其中加入一个 `__str__` 方法——即定义在类内部的函数。`__str__` 这个特殊名称会指示 Python：每当某个 `Position` 被打印或传给 `str` 时，都调用 `format_pos`。关于如何为类添加行为的完整说明见面向对象编程的「2.5 节」。目前，我们先专注于确保用户自定义的数据类型在打印时能提供有用的信息。

```python
>>> @dataclass
    class Position:
        "表示一个地理位置。"
        lat: float
        lon: float

        def __str__(self):
            return format_pos(self)
>>> sydney = Position(-33.87, 151.21)
>>> str(sydney)
'33.87° S, 151.21° E'
>>> print('The position of Sydney is', sydney)
The position of Sydney is 33.87° S, 151.21° E
```

## 数据抽象

在继续看更多用户自定义类型的例子之前，值得留意抽象在 `Position` 示例中所起的作用。通过定义一个类，我们可以直接使用 `Position`（访问它的具名属性 `lat` 和 `lon`，或将其打印出来），而不必指明或决定它的基本组成部分是如何存储与组合的。如果不用 `class` 语句，我们就得决定把位置表示成列表、字典还是别的什么结构，而且每次想打印位置时都得手动调用 `format_pos`。

事实上，我们用过的所有内置类也都是抽象。Python 的列表肯定有某种存储和组合元素的方式，但我们只需直接访问列表的长度和元素，而不必关心它在计算机内存中的表示方式。我们可以打印列表，而不必去想构造其打印输出的过程。同样地，字典和字符串也是抽象，它们让我们能够操作复合数据，同时隐藏了字典究竟如何按键查找值、字符串如何表示各种不同字母表中的字符等细节。甚至 `int` 和 `float` 类型也是抽象，让我们不必时刻去想数字究竟是如何通过计算机晶体管存储的。

**数据抽象**（data abstraction）是指给某一类数据命名，并只通过该类型特有的一组固定操作来与复合数据值交互，而不去预设或探究这些操作是如何实现的。它与函数抽象（functional abstraction）类似：函数抽象是指给某个计算过程命名，并通过调用函数来使用它，而不必预设或探究该过程是如何实现的。

最终去了解数据抽象的实现方式，对于构建实用软件既有趣又重要。但学会以抽象的方式使用数据同样很有帮助。经验丰富的程序员不仅理解数字、列表、字典和类是如何实现的，还懂得在使用这些对象类型时不必时时惦记它们的底层实现。许多编程语言共有的「对象」概念，正是为了帮助分离复合数据的使用与实现。

## 链表

到目前为止，我们只用过内置类型来表示序列。不过，我们也可以自己构造 Python 未内置的序列表示方式。例如，**链表**（linked list）就是一种常见且实用的序列表示。

链表将序列的第一个元素 `first` 和其余部分 `rest` 组合在一起。链表具有递归结构：链表的其余部分本身又是一条链表。我们甚至可以只用二元元组来表示链表，并用空元组表示空链表。由此可见，任何能够组合两个值的方法，都可以用来表示任意长度的序列。

```py tutor cumulative=false
s = (9, (7, (5, (3, ()))))
```

链表与普通的二元元组不同，它具有规整的结构：每个首元素都属于同一种类型，而每个第二个元素都是另一条链表。我们可以用数据类来表达这种结构。

```python
>>> type LinkedList[T] = Link[T] | tuple[()]

>>> @dataclass
    class Link[T]:
        "Link 包含一个类型为 T 的首元素 first 和链表的其余部分 rest。"
        first: T
        rest: LinkedList[T] = ()  # rest 默认为空链表
```

类型 `tuple[()]` 只有一个兼容的值：空元组。

下面的示例演示了如何构造一条包含数字 3、4、5 的链表，以及如何通过 `first` 和 `rest` 属性访问其中的元素。

```python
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
```

链表的显示方式并没有唯一标准，但常见的一种做法是把其中包含的元素放在括号里，不加逗号。这种记法由 Lisp 编程语言引入，它是至今仍被广泛使用的最古老的语言之一。

在 `Link` 类中添加 `__str__` 方法后，每当 `Link` 对象被打印或传给 `str` 时，都会生成这种字符串表示。

```python
>>> def format_link(s: Link):
        """将 Link s 格式化为括号内以空格分隔的元素并返回。"""
        string = '(' + str(s.first)
        remaining = s.rest
        while isinstance(remaining, Link):
            string += ' ' + str(remaining.first)
            remaining = remaining.rest
        assert remaining == (), f'{s!r} is not a LinkedList'
        return string + ')'
>>> @dataclass
    class Link[T]:
        "Link 包含一个类型为 T 的首元素 first 和链表的其余部分 rest。"
        first: T
        rest: LinkedList[T] = ()  # rest 默认为空链表

        def __str__(self):
            return format_link(self)
>>> s = Link(3, Link(4, Link(5)))
>>> print(s)
(3 4 5)
```

完整的 [Link 类](https://composingprograms.com/3ed/examples/#link-py)见示例附录。

可视化链表（无论它是用元组还是数据类创建的）最常见的方法是使用盒与指针图（box-and-pointer diagram）：每个 `Link` 画成一对格子，分别存放它的 `first` 和 `rest`，空链表则通过在最后一个 `Link` 的 `rest` 格中画一条斜线来表示。下图展示的是 `Link(3, Link(4, Link(5)))`，它打印出来是 `(3 4 5)`。

![链表 (3 4 5) 的盒与指针图](/3ed/img/77605507bb76b3d77497f09be992e175.svg)

下面两个示例函数以链表作为参数：`len_link` 返回链表中包含的元素个数，`getitem_link` 按索引位置返回元素。

```python
>>> def len_link(s: LinkedList):
        """返回链表的长度。"""
        length = 0
        while isinstance(s, Link):
            length += 1
            s = s.rest
        return length
>>> len_link(s)
3

>>> def getitem_link(s: LinkedList, i: int):
        """返回非空链表中索引为 i 的元素。"""
        while i > 0:
            assert isinstance(s, Link), 'Index out of range'
            s = s.rest
            i -= 1
        assert isinstance(s, Link), 'Index out of range'
        return s.first
>>> getitem_link(s, 1)
4
```

**类型变量**。与 `list` 一样，`LinkedList` 通常存放类型相同的元素。`LinkedList[T]` 和 `Link[T]` 中包含一个类型变量（type variable）`T`，代表其中所有元素共享的类型，它可以被替换为任意类型。例如，`LinkedList[int]` 表示所有元素都是 `int` 值的链表。接收或返回链表的函数可以选择注明链表内部元素的类型。

```python
>>> def sum_link(s: LinkedList[float]) -> float:
        """返回数字链表中所有元素之和。"""
        total = 0
        while isinstance(s, Link):
            total += s.first
            s = s.rest
        return total
>>> sum_link(s)
12
```

这些例子展示了一种处理链表的常见计算模式：迭代的每一步都在原链表越来越短的后缀上进行操作。

**递归操作**。`len_link`、`getitem_link` 和 `sum_link` 都是迭代实现的。它们逐个剥离 `Link`，直到抵达链表末尾（`len_link` 和 `sum_link`）或找到目标元素（`getitem_link`）。我们也可以用递归来实现这三个函数。

```python
>>> four = Link(1, Link(2, Link(3, Link(4))))
>>> print(four)
(1 2 3 4)
>>> def len_link_recursive(s: LinkedList) -> int:
        """返回链表 s 的长度。"""
        if not isinstance(s, Link):
            return 0
        return 1 + len_link_recursive(s.rest)
>>> len_link_recursive(four)
4

>>> def getitem_link_recursive(s: LinkedList, i: int):
        """返回链表 s 中索引为 i 的元素。"""
        assert isinstance(s, Link), 'Index out of range'
        if i == 0:
            return s.first
        return getitem_link_recursive(s.rest, i - 1)
>>> getitem_link_recursive(four, 1)
2

>>> def sum_link_recursive(s: LinkedList[float]) -> float:
        """返回数字链表中所有元素之和。"""
        if not isinstance(s, Link):
            return 0
        return s.first + sum_link_recursive(s.rest)
>>> sum_link_recursive(s)
12
```

递归同样适合用于变换和组合链表。

```python
>>> def extend_link(s: LinkedList, t: LinkedList) -> LinkedList:
        """返回一个链表，依次包含 s 的元素和 t 的元素。"""
        if not isinstance(s, Link):
            return t
        else:
            return Link(s.first, extend_link(s.rest, t))

>>> print(extend_link(four, four))
(1 2 3 4 1 2 3 4)

>>> def apply_to_all_link(f, s: LinkedList) -> LinkedList:
        """返回一个新链表，其元素是对 s 的每个元素应用 f 的结果。"""
        if not isinstance(s, Link):
            return s
        else:
            return Link(f(s.first), apply_to_all_link(f, s.rest))

>>> print(apply_to_all_link(lambda x: x*x, four))
(1 4 9 16)

>>> def keep_if_link(f, s: LinkedList) -> LinkedList:
        """返回一个新链表，仅保留 s 中使 f 返回真值的元素。"""
        if not isinstance(s, Link):
            return s
        else:
            kept = keep_if_link(f, s.rest)
            if f(s.first):
                return Link(s.first, kept)
            else:
                return kept

>>> print(keep_if_link(lambda x: x%2 == 0, four))
(2 4)

>>> def join_link(s: LinkedList, separator: str) -> str:
        """返回由 separator 分隔 s 中所有元素组成的字符串。"""
        if not isinstance(s, Link):
            return ""
        elif not isinstance(s.rest, Link):
            return str(s.first)
        else:
            return str(s.first) + separator + join_link(s.rest, separator)

>>> print(join_link(four, ", "))
1, 2, 3, 4
```

**递归构造**。当需要逐步构造序列时，链表尤其有用，这种情况在递归计算中经常出现。

「第 1 章」的 `count_partitions` 函数通过树形递归过程统计了用不超过 `m` 的部分划分整数 `n` 的方式数量。有了序列之后，我们还可以用类似的过程把这些划分逐一列举出来。

我们沿用计数时的递归分析：用大小不超过 `m` 的整数划分 `n`，涉及以下两种情形：

1. 用大小不超过 `m` 的整数划分 `n-m`（对应包含 `m` 的划分），或
2. 用大小不超过 `m-1` 的整数划分 `n`（对应不含 `m` 的划分）。

至于基本情况，0 只有一种空划分，而划分负整数或使用小于 1 的部分则是不可能的。

```python
>>> def partitions(n: int, m: int) -> list[LinkedList[int]]:
        """返回将 n 划分为不超过 m 的若干部分的所有方式。
        每种划分都表示为一条链表。
        """
        if n == 0:
            return [()] # 包含空划分的列表
        elif n < 0 or m == 0:
            return []
        else:
            with_m = [Link(m, s) for s in partitions(n-m, m)]
            without_m = partitions(n, m-1)
            return with_m + without_m
```

在递归情况中，我们构造了两个由划分组成的子列表。第一个子列表使用了 `m`，因此我们在递归调用 `partitions(n-m, m)` 返回的每个元素前加上 `m`，构成 `with_m`。这里使用链表比使用 Python 原生列表更高效，因为在链表开头插入元素只需构造一个新的 `Link`。

`partitions` 的返回值是一个（普通的 Python）列表，里面装着若干条链表。借助 `join_link`，我们可以把每种划分打印成便于阅读的形式。

```python
>>> def print_partitions(n: int, m: int) -> None:
        "打印将 n 划分为不超过 m 的若干部分的所有方式。"
        for p in partitions(n, m):
            print(join_link(p, " + "))
>>> print_partitions(6, 4)
4 + 2
4 + 1 + 1
3 + 3
3 + 2 + 1
3 + 1 + 1 + 1
2 + 2 + 2
2 + 2 + 1 + 1
2 + 1 + 1 + 1 + 1
1 + 1 + 1 + 1 + 1 + 1
```

**嵌套链表**。链表的 `first` 元素可以是任意对象，包括另一条链表。把链表放进链表中就能创建嵌套结构，而盒与指针图很适合用来可视化这些结构。下图展示的是 `Link(Link(3, Link(Link(4))), Link(Link(5, Link(6)), Link(7)))`，它打印出来是 `((3 (4)) (5 6) 7)`。

![链表 ((3 (4)) (5 6) 7) 的盒与指针图](/3ed/img/0cc3e4f23b2b081dbc719c69d3dd881d.svg)

## 树

在列表中嵌套列表可以创建层级结构，但**树**（tree）是一种更基础的数据抽象，它为层级值的组织与操作引入了规整的结构。

一棵树包含一个根标签（可以是任意值）和一个分支序列。树的每个分支本身也是一棵树。没有分支的树称为叶节点（leaf）。包含在树中的任何树（例如分支的分支）都称为该树的子树（sub-tree）。每棵子树的根称为该树的一个节点（node）。

下面是一个简单的 `Tree` 数据类。

```python
>>> from __future__ import annotations  # 适用于 Python 3.12 和 3.13
>>> from dataclasses import field
>>> @dataclass
    class Tree[T]:
        "Tree 包含一个类型为 T 的标签 label 和一个由子树组成的列表 branches。"
        label: T
        branches: list[Tree[T]] = field(default_factory=list)  # branches 默认为 []
```

在 Python 3.12 和 3.13 中，必须在定义前执行 `from __future__ import annotations`，才能用这种类型提示语法让 `Tree` 包含 `list[Tree[T]]` 属性。在 Python 3.14 及更高版本中，则不再需要这行导入。

之所以必须用 `field(default_factory=list)` 这样略显复杂的表达式来给 `branches` 提供默认空列表，而不能直接写 `[]`，是因为「2.4 节」将讨论的变更（mutation）概念。这个表达式能确保每个叶节点都获得自己独立的空分支列表，而不会与其他 `Tree` 对象共享同一个列表。

树可以通过嵌套表达式来构造。下面的 `Tree` 对象 `t` 的根标签为 3，有两个分支。

```python
>>> t = Tree(3, [Tree(1), Tree(2, [Tree(1), Tree(1)])])
>>> t.branches[0]
Tree(label=1, branches=[])
>>> len(t.branches)
2
>>> t.branches[1].label
2
>>> len(t.branches[1].branches)
2
```

这里我们引入一种字符串表示，把树中的所有标签按缩进展示出来，以体现它们在树分支中的深度。给 `Tree` 类新增 `__str__` 方法后，每当 `Tree` 对象被打印或传给 `str` 时，都会调用 `format_tree`。

```python
>>> def format_tree(t: Tree, indent='') -> str:
        "将树格式化为每个分支缩进在标签下方的形式。"
        assert isinstance(t, Tree), f'{t!r} is not a Tree'
        assert isinstance(t.branches, list), f'branches of {t!r} is not a list'
        string = indent + str(t.label)
        for b in t.branches:
            string += '\n' + format_tree(b, indent + '  ')
        return string
>>> @dataclass
    class Tree[T]:
        "Tree 包含一个类型为 T 的标签 label 和一个由子树组成的列表 branches。"
        label: T
        branches: list[Tree[T]] = field(default_factory=list)  # branches 默认为 []

        def __str__(self):
            return format_tree(self)
```

`is_leaf` 函数接收一个 `Tree` 并返回它是否为叶节点，这能让处理树的程序更易读。

```python
def is_leaf(t: Tree) -> bool:
    "返回 Tree t 是否为没有分支的叶节点。"
    return not t.branches
```

完整的 [Tree 类](https://composingprograms.com/3ed/examples/#tree-py)见示例附录。

下面的例子构造了一棵树，用来表示表达式 `((2 * 3) + 4)` 的求值过程。

```python
>>> expr = Tree(10, [Tree(6, [Tree(2), Tree('*'), Tree(3)]), Tree('+'), Tree(4)])
>>> print(expr)
10
  6
    2
    *
    3
  +
  4
```

### 树抽象

树常用来表示各种层级结构，例如机构的组织架构图、网页的结构，甚至 Python 代码本身。有两种互补且相容的视角来理解树。递归描述与我们的 `Tree` 类相对应，借用了树木的术语：树有分支（branch）和叶节点。

树也可以被描述为一组**节点**的集合，每个节点都是一个 `Tree` 对象，带有标签以及与其他节点的关系。这种描述借用了家谱的术语：某个节点的父节点（parent）是把它作为分支的那个 `Tree`，某个节点的子节点（children）是其分支列表中的各个 `Tree` 对象。某个节点的祖先节点（ancestors）包括它的父节点以及祖先的父节点；后代节点（descendants）包括它的子节点以及后代的子节点。

这两种描述方式都用**根**（root）来指代包含整棵树的 `Tree` 对象，而**根标签**（root label）就是该对象的标签。

可视化一棵树时，通常把每个标签放在一个节点里，再画箭头指向每个子节点，根节点位于最上方。

![树 Tree(label=10, branches=[Tree(label=6, branches=[Tree(label=2, branches=[]), Tree(label='*', branches=[]), Tree(label=3, branches=[])]), Tree(label='+', branches=[]), Tree(label=4, branches=[])]) 的示意图](/3ed/img/bb0b6c19cad459b01dd2e422f29ec3b5.svg)

### 树形递归函数

树形递归函数可以用来构造树。例如，第 `n` 棵斐波那契树的根标签是第 `n` 个斐波那契数，并且当 `n > 1` 时，它有两个同样是斐波那契树的分支。斐波那契树直观地展示了计算斐波那契数的树形递归过程。

```python
>>> def fib_tree(n: int) -> Tree[int]:
        if n == 0 or n == 1:
            return Tree(n)
        else:
            left, right = fib_tree(n-2), fib_tree(n-1)
            fib_n = left.label + right.label
            return Tree(fib_n, [left, right])
>>> print(fib_tree(5))
5
  2
    1
    1
      0
      1
  3
    1
      0
      1
    2
      1
      1
        0
        1
```

我们可以递归地描述这个 `fib_tree(5)` 对象：斐波那契树以一个斐波那契数为标签，并以两棵斐波那契树作为分支。也可以用节点关系来描述它的内容：斐波那契树中每个节点的标签都是其子节点标签之和。

树形递归函数也常用于处理树。例如，`sum_leaves` 函数用于计算一棵树所有叶节点标签之和。

```python
>>> def sum_leaves(t: Tree) -> int:
        if is_leaf(t):
            return t.label
        else:
            branch_sums = [sum_leaves(b) for b in t.branches]
            return sum(branch_sums)
>>> sum_leaves(Tree(5, [Tree(100), Tree(1000, [Tree(3), Tree(20)])]))
123
>>> sum_leaves(fib_tree(5))
5
>>> sum_leaves(fib_tree(6))
8
```

[^repr]: 语法 `f'{p!r} ...'` 会指示 f-string 使用 `Position` 的内置表示，而不是由 `format_pos` 定义的表示。这样一来，一旦我们将 `format_pos` 设为对 `Position` 调用 `str` 或 `print` 时生成输出的函数，在 `format_pos` 内部生成报错信息时就不会再次触发对 `format_pos` 的调用。
