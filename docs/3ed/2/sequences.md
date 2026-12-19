---
source: https://composingprograms.com/3ed/sequences
sourceTitle: 2.2 Sequences
---

# 2.2 序列

序列（sequence）是一组有序的值。在 Python 中，序列并不是某个特定内置类型的实例，而是一种抽象：一组共同的行为。

**长度**。序列具有有限的长度。空序列的长度为 0。

**元素选取**。对于任意小于序列长度的非负整数索引（index），序列中都有一个与之对应的元素；第一个元素的索引从 0 开始。

尽管序列由多个作为值的元素组成，但每个序列本身也是一个值。也就是说，序列可以被赋予名称、作为参数传入函数，或者作为函数的返回值。

这些行为由多种不同的数据类型共同拥有，其中最重要的一种就是 `list`（列表）。

## 列表

列表（list）可以通过将多个表达式放在方括号内、并用逗号分隔来构造。这种表达式称为列表字面值（list literal）。

```python
>>> [10, 20]
[10, 20]
```

访问列表元素有两种方式。第一种是我们已经熟悉的多重赋值（multiple assignment），它会把列表解包成各个元素，并分别绑定到不同的名称上。

```python
>>> pair = [10, 20]
>>> pair
[10, 20]
>>> x, y = pair
>>> x
10
>>> y
20
```

第二种访问列表元素的方式是使用元素选取运算符，它同样用方括号表示。与列表字面值不同，紧跟在另一个表达式后面的方括号表达式不会求值为 `list` 值，而是从前一个表达式的值中选取一个元素。

```python
>>> pair[0]
10
>>> pair[1]
20
```

Python 中的列表（以及大多数其他编程语言中的序列）采用从 0 开始的索引，这意味着索引 0 选取第一个元素，索引 1 选取第二个元素，依此类推。理解这一约定的一个直观角度是：索引表示某个元素相对于列表开头的偏移量。

元素选取运算符的等价函数叫做 `getitem`，它同样使用从 0 开始的位置索引来从列表中选取元素。

```python
>>> from operator import getitem
>>> getitem(pair, 0)
10
>>> getitem(pair, 1)
20
```

`list` 可以有任意有限的长度，现代计算机能够轻松处理包含数百万个元素的列表。

内置函数 `len` 返回序列的长度。下面代码中，`digits` 是一个包含四个元素的列表，索引 3 处的元素是 8。

```python
>>> digits = [1, 8, 2, 8]
>>> len(digits)
4
>>> digits[len(digits) - 1]
8
```

列表之间可以相加，也可以与整数相乘。对于序列而言，加法和乘法并不会把元素相加或相乘，而是拼接和重复序列本身。也就是说，`+` 运算符（以及 `operator` 模块中的 `add` 函数）返回两个列表参数拼接而成的新列表。`*` 运算符（以及 `operator` 模块中的 `mul` 函数）可以接收一个列表和一个整数 `k`，返回由原列表重复 `k` 次构成的新列表。

```python
>>> [2, 7] + digits * 2
[2, 7, 1, 8, 2, 8, 1, 8, 2, 8]
```

任何值都可以放进列表，包括另一个列表。当列表中包含列表时，可以连续多次使用元素选取来访问深层嵌套的元素。

```python
>>> pairs = [[10, 20], [30, 40]]
>>> pairs[1]
[30, 40]
>>> pairs[1][0]
30
```

允许列表包含其他列表，使我们能够构建层次结构——即由多个部分组成的结构，而这些部分本身又由更小的部分组成，如此类推。

```python
>>> dog = [['head', ['face', ['nose', 'eyes']], ['ears']], ['body', ['legs', ['paws']]], 'tail']
>>> dog[0]
['head', ['face', ['nose', 'eyes']], ['ears']]
```

在环境图中，我们可以用**盒与指针**（box-and-pointer）表示法来可视化列表。一个列表被画成一组相邻的格子，里面存放着列表的各个元素。像数字、字符串、布尔值和 `None` 这样的基本值会直接写在格子里；而像函数值和其他列表这样的复合值，则通过箭头指向它们。

```py tutor cumulative=false
one_two = [1, 2]
nested = [[1, 2], [],
          [[3, False, None],
           [4, lambda: 5]]]
```

## 序列迭代

在很多情况下，我们希望遍历序列中的每个元素，并依次对每个元素执行某些计算。这种模式非常常见，因此 Python 专门提供了一种控制语句来处理序列数据：`for` 语句。

考虑这样一个问题：统计某个值在序列中出现的次数。我们可以用 `while` 循环实现一个函数来计算这个次数。

```python
>>> def count(s, value):
        """统计 value 在序列 s 中出现的次数。"""
        total, index = 0, 0
        while index < len(s):
            if s[index] == value:
                total = total + 1
            index = index + 1
        return total

>>> count(digits, 8)
2
```

Python 的 `for` 语句可以直接遍历元素的值，完全不用引入 `index` 这个名称，从而简化函数体。

```python
>>> def count(s, value):
        """统计 value 在序列 s 中出现的次数。"""
        total = 0
        for item in s:
            if item == value:
                total = total + 1
        return total

>>> count(digits, 8)
2
```

`for` 语句由单个子句构成，形式如下：

```text
for <name> in <expression>:
    <suite>
```

`for` 语句按以下步骤执行：

1. 对头部的 `<expression>` 求值，结果必须是一个可迭代值。
2. 按顺序针对该可迭代值中的每个元素值：
   A. 在当前帧中将 `<name>` 绑定到该值。
   B. 执行语句块 `<suite>`。

上述执行步骤提到了**可迭代值**（iterable value）。列表是一种序列，而序列属于可迭代值，其元素按序列顺序依次处理。Python 还包含其他可迭代类型，不过我们现在先聚焦于序列；「可迭代对象（iterable）」的通用定义将在「[第 2.8 节](/3ed/lazy-evaluation#可迭代对象)」中介绍。

这一执行步骤带来了一个重要推论：在 `for` 语句执行结束后，`<name>` 会绑定到序列的最后一个元素（除非序列为空）。`for` 循环引入了另一种由语句更新环境的方式。

### 序列解包

程序中有一种常见模式：序列中的元素本身也是序列，而且长度都固定相同。此时，`for` 语句的头部可以包含多个名称，用来把每个元素序列「解包」成各自对应的元素。例如，假设我们有一个由二元素列表组成的列表。

```python
>>> pairs = [[1, 2], [2, 2], [2, 3], [4, 4]]
```

我们希望统计其中第一个元素与第二个元素相等的序对有多少个。

```python
>>> same_count = 0
```

下面这条在头部包含两个名称的 `for` 语句，会把名称 `x` 和 `y` 分别绑定到每个序对的第一个和第二个元素上。

```python
>>> for x, y in pairs:
        if x == y:
            same_count = same_count + 1

>>> same_count
2
```

这种将多个名称同时绑定到定长序列中多个值的模式，称为**序列解包**（sequence unpacking）；它与把多个名称绑定到多个值的赋值语句遵循的是同一种模式。

### 范围

`range`（范围）是 Python 中另一种内置的序列类型，用于表示一段连续的整数。范围通过 `range` 创建，它接收两个整数参数：目标范围的第一个数，以及最后一个数加 1 之后的值。

```python
>>> range(1, 10)  # 包含 1，但不包含 10
range(1, 10)
```

对范围调用 `list` 构造函数会求值为一个包含相同元素的列表，方便我们直接查看其中的元素。

```python
>>> list(range(5, 8))
[5, 6, 7]
```

如果只传入一个参数，它会被解释为从 0 开始的范围中最后一个值加 1 之后的值。

```python
>>> list(range(4))
[0, 1, 2, 3]
```

范围经常出现在 `for` 语句的头部表达式中，用来指定语句块要执行的次数。如果头部中的名称在语句块内根本用不到，一个常见约定是使用单个下划线字符作为该名称。

```python
>>> for _ in range(3):
        print('Go Bears!')

Go Bears!
Go Bears!
Go Bears!
```

对解释器而言，这个下划线只是环境中的一个普通名称，但在程序员的习惯约定中，它表示这个名称不会在后续表达式中出现。

## 序列处理

序列是一种极为常见的复合数据形式，以至于整个程序常常都围绕这一抽象来组织。输入和输出都是序列的模块化组件可以灵活组合、搭配使用，以完成数据处理。将一系列简单而专注的序列处理操作串联成流水线，就能定义出复杂的组件。

### 列表推导式

许多序列处理操作都可以表述为：对序列中的每个元素求值一个固定表达式，并将结果值收集到新的结果序列中。在 Python 中，列表推导式（list comprehension）就是执行这类计算的表达式。

```python
>>> odds = [1, 3, 5, 7, 9]
>>> [x+1 for x in odds]
[2, 4, 6, 8, 10]
```

上面代码中的 `for` 关键字并不是 `for` 语句的一部分，而是列表推导式的一部分，因为它出现在方括号内部。子表达式 `x+1` 会在 `x` 依次绑定到 `odds` 的每个元素时求值，求得的结果会被收集进一个列表。

另一种常见的序列处理操作是筛选出满足某种条件的一部分值。列表推导式同样可以表达这种模式，例如选出 `odds` 中所有能整除 `25` 的元素。

```python
>>> [x for x in odds if 25 % x == 0]
[1, 5]
```

列表推导式的一般形式为：

```text
[<map expression> for <name> in <sequence expression> if <filter expression>]
```

求值列表推导式时，Python 首先对 `<sequence expression>` 求值，它必须返回一个可迭代值。然后，按顺序遍历其中的每个元素，将元素值绑定到 `<name>`；若存在过滤表达式 `<filter expression>`，就先对其求值；如果求值结果为真值（或没有过滤表达式），再对映射表达式 `<map expression>` 求值。映射表达式求得的所有值会被收集进一个列表中。

### 聚合

序列处理的第三种常见模式是将序列中的所有值聚合（aggregate）为单个值。内置函数 `sum`、`min` 和 `max` 都是聚合函数的例子。

把「对每个元素求值表达式」「筛选部分元素」和「聚合元素」这三种模式结合起来，我们就能用序列处理的思路解决问题。

完全数是指等于其所有真因数之和的正整数。`n` 的真因数是指小于 `n` 且能整除 `n` 的正整数。列出 `n` 的所有真因数可以用列表推导式来表达。

```python
>>> def divisors(n):
        return [1] + [x for x in range(2, n) if n % x == 0]

>>> divisors(4)
[1, 2]
>>> divisors(12)
[1, 2, 3, 4, 6]
```

借助 `divisors`，我们可以再用一个列表推导式计算出 1000 以内的所有完全数。（范围从 2 开始，因为 `divisors(1)` 的结果是 `[1]`，其和为 1，但 1 并不是完全数。）

```python
>>> [n for n in range(2, 1000) if sum(divisors(n)) == n]
[6, 28, 496]
```

我们还可以复用 `divisors` 来解决另一个问题：已知面积，求边长为整数的矩形的最小周长。矩形的面积等于高乘以宽。因此，给定面积和高，就能算出宽。我们可以断言高能整除面积，以确保边长是整数。

```python
>>> def width(area, height):
        assert area % height == 0
        return area // height
```

矩形的周长是各边长之和。

```python
>>> def perimeter(width, height):
        return 2 * width + 2 * height
```

边长为整数的矩形，其高一定是面积的因数。考察所有可能的高，就能计算出最小周长。

```python
>>> def minimum_perimeter(area):
        heights = divisors(area)
        perimeters = [perimeter(width(area, h), h) for h in heights]
        return min(perimeters)

>>> area = 80
>>> width(area, 5)
16
>>> perimeter(16, 5)
42
>>> perimeter(10, 8)
36
>>> minimum_perimeter(area)
36
>>> [minimum_perimeter(n) for n in range(1, 10)]
[4, 6, 8, 8, 12, 10, 16, 12, 12]
```

**类型提示**。我们既可以标明某个形式参数或返回值是 `list`，也可以进一步说明它是包含同一类型元素的列表。例如，类型提示 `list[int]` 表示该名称应当用于一个整数列表。

描述 `[[1, 2], [3, 4], [5, 6]]` 的类型提示是 `list[list[int]]`，因为它是一个包含整数列表的列表。至于每个内层列表恰好包含两个整数这一事实，Python 中的列表类型提示无法指定。

```python
>>> def divisible_by(s: list[int], k: int) -> list[int]:
        "s 中能被 k 整除的元素。"
        return [n for n in s if n % k == 0]

>>> divisible_by([3, 4, 5, 6, 7, 8], 4)
[4, 8]
```

### 高阶函数

前面我们在序列处理中观察到的常见模式，也可以用高阶函数（higher-order function）来表达。首先，对序列中的每个元素求值一个表达式，可以表述为将某个函数施加于每个元素。

```python
>>> def apply_to_all(map_fn, s):
        return [map_fn(x) for x in s]
```

只选出使某个表达式为真的元素，可以表述为将一个函数施加于每个元素。

```python
>>> def keep_if(filter_fn, s):
        return [x for x in s if filter_fn(x)]
```

最后，许多形式的聚合操作都可以表述为：反复将一个双参数函数施加于当前累积的 `reduced` 值和序列中的每个元素。

```python
>>> def reduce(reduce_fn, s, initial):
        reduced = initial
        for x in s:
            reduced = reduce_fn(reduced, x)
        return reduced
```

以 `mul` 作为 `reduce_fn`、1 作为 `initial` 值，`reduce` 就可以用来把一个数字序列相乘。

```python
>>> from operator import mul
>>> reduce(mul, [2, 4, 8], 1)
64
```

我们同样可以用这些高阶函数来寻找完全数。

```python
>>> def divisors_of(n):
        divides_n = lambda x: n % x == 0
        return [1] + keep_if(divides_n, range(2, n))

>>> divisors_of(12)
[1, 2, 3, 4, 6]
>>> from operator import add
>>> def sum_of_divisors(n):
        return reduce(add, divisors_of(n), 0)

>>> def perfect(n):
        return sum_of_divisors(n) == n

>>> keep_if(perfect, range(2, 1000))
[6, 28, 496]
```

**惯用名称**。在计算机科学界，`apply_to_all` 更常见的名称是 `map`，`keep_if` 更常见的名称是 `filter`。在 Python 中，内置的 `map` 和 `filter` 是这两个函数的推广，它们并不返回列表。这两个函数将在「[第 2.8 节](/3ed/lazy-evaluation#内置迭代器)」中讨论。上面的 `apply_to_all` 和 `keep_if` 等价于对内置 `map` 和 `filter` 的调用结果再施加 `list` 构造函数。

```python
>>> apply_to_all = lambda map_fn, s: list(map(map_fn, s))
>>> keep_if = lambda filter_fn, s: list(filter(filter_fn, s))
```

`reduce` 函数位于 Python 标准库的 `functools` 模块中。在这个版本里，`initial` 参数是可选的。

```python
>>> from functools import reduce
>>> from operator import mul
>>> def product(s):
        return reduce(mul, s)

>>> product([1, 2, 3, 4, 5])
120
```

在 Python 程序中，直接使用列表推导式比使用高阶函数更常见，但两种序列处理方式都得到了广泛运用。

## 序列抽象

我们已经介绍了两种原生数据类型，它们都满足本节开头提出的条件：长度和元素选取。Python 还为序列类型提供了另外两种行为，进一步扩展了序列抽象。

**成员资格**。我们可以测试某个值是否属于一个序列。Python 提供了 `in` 和 `not in` 两个运算符，根据元素是否出现在序列中而求值为 `True` 或 `False`。

```python
>>> digits
[1, 8, 2, 8]
>>> 2 in digits
True
>>> 1828 not in digits
True
```

**切片**。序列内部还包含着更小的序列。序列的**切片**（slice）是指原序列中由一对整数指定的任意连续片段。与 `range` 构造函数类似，第一个整数表示切片的起始索引，第二个整数表示结束索引加 1 之后的位置。

在 Python 中，序列切片的写法与元素选取相似，也使用方括号。起始索引和结束索引之间用冒号分隔。任何省略的边界都会默认为极值：起始索引默认为 0，结束索引默认为序列的长度。

```python
>>> digits[0:2]
[1, 8]
>>> digits[1:]
[8, 2, 8]
```

列举 Python 序列抽象的这些附加行为，正好让我们有机会思考：一般而言，怎样的数据抽象才算好用。抽象的丰富程度（即它包含多少种行为）会产生两方面的影响。对于抽象的使用者来说，更多的行为可以带来便利；但另一方面，复杂的抽象也需要花更多时间去学习。

序列拥有相当丰富的抽象（包含长度、元素选取、成员资格和切片），是因为它在计算中实在无处不在，多学几种稍复杂的行为是值得的。总体而言，大多数用户自定义的抽象都应当尽量保持简洁。

**延伸阅读**。切片表示法还支持多种特殊情形，例如负数起始值、负数结束值和步长。完整说明可见《Dive Into Python 3》中的[列表切片](https://diveintopython3.net/native-datatypes.html#slicinglists)一节。在本章中，我们只会用到上面介绍的基础特性。

## 字符串

对于计算机科学而言，文本值甚至可能比数字更为基础。Python 程序本身就是以文本形式编写和存储的。Python 中表示文本的原生数据类型称为字符串（string），对应的构造函数是 `str`。

关于 Python 中字符串的表示、书写与操作，有很多细节。字符串是丰富抽象的另一个例子，程序员需要投入不少精力才能掌握它。本节只作为字符串核心行为的简明入门。

字符串字面值可以表示任意文本，两端既可以用单引号也可以用双引号括起来。

```python
>>> 'I am string!'
'I am string!'
>>> "I've got an apostrophe"
"I've got an apostrophe"
>>> '您好'
'您好'
```

我们之前已经在代码中见过字符串了：文档字符串、`print` 调用中的参数，以及 `assert` 语句里的错误消息，都是字符串。

字符串满足本节开头介绍的序列的两个基本条件：有长度，并且支持元素选取。

```python
>>> city = 'Berkeley'
>>> len(city)
8
>>> city[3]
'k'
```

字符串中的元素本身也是只包含单个字符的字符串。字符可以是任意单个字母、标点符号或其他符号。与许多其他编程语言不同，Python 没有独立的字符类型；任何文本都是字符串，表示单个字符的字符串长度为 1。

与列表一样，字符串也可以通过加法和乘法进行组合。

```python
>>> 'Berkeley' + ', CA'
'Berkeley, CA'
>>> 'Shabu ' * 2
'Shabu Shabu '
```

**成员资格**。在这里，字符串的行为与 Python 的其他序列类型有所不同。字符串抽象并没有完全遵循我们针对列表和范围描述的完整序列抽象。特别是，成员运算符 `in` 虽然也能用于字符串，但其行为与用于其他序列时完全不同：它匹配的是子字符串，而不是单个元素。

```python
>>> 'here' in "Where's Waldo?"
True
```

**多行字面值**。字符串并不局限于单行。三引号用来界定跨越多行的字符串字面值。我们在文档字符串中已经大量使用过这种三引号写法了。

```python
>>> """The Zen of Python
claims, "Readability counts."
Read more: import this."""
'The Zen of Python\nclaims, "Readability counts."\nRead more: import this.'
```

在上面的打印结果中，`\n`（读作「反斜杠 n」）是一个表示换行的单个元素。虽然它看起来像是两个字符（反斜杠和「n」），但在计算长度和选取元素时，它被视作单个字符。

**字符串强制转换**。只要把任意对象值作为参数传给 `str` 构造函数，就能在 Python 中从该对象创建一个字符串。这一特性很适合用来由各种类型的对象构造描述性字符串。

```python
>>> str(1 + 1) + ' is an item of ' + str(digits)
'2 is an item of [1, 8, 2, 8]'
```

**字符串插值**。我们还可以把表达式值的字符串表示插入到更大的模板中来创建字符串，这种模板称为 f-string 或**格式化字符串字面值**（formatted string literal）。在字符串字面值前加上字母 `f`，就会指示 Python 对花括号内的所有表达式求值，并将其值的字符串表示包含进来。

```python
>>> f'{1 + 1} is an item of {digits}'
'2 is an item of [1, 8, 2, 8]'
```

**延伸阅读**。在计算机中对文本进行编码是一个复杂的话题。在本章中，我们会抽象掉字符串具体表示的细节。然而，对许多应用程序来说，理解计算机如何编码字符串至关重要。[《Dive Into Python 3》的字符串一章](https://diveintopython3.net/strings.html)介绍了字符编码和 Unicode。[Python 教程中关于 f-string 的小节](https://docs.python.org/3/tutorial/inputoutput.html#formatted-string-literals)则说明了指定值格式的各种方式。

## 字典

字典（dictionary）是 Python 用来存储和操作对应关系的内置数据类型。字典是一组有序的键值对（key-value pair）。字典的用途是提供一种抽象，让我们可以不按连续整数、而是通过富有描述性的键（key）来存储和查找值。

字符串常被用作键，因为我们习惯用字符串来表示事物的名称。下面这个字典字面值给出了几个罗马数字对应的数值。

```python
>>> numerals = {'I': 1, 'V': 5, 'X': 10}
>>> numerals
{'I': 1, 'V': 5, 'X': 10}
>>> len(numerals)
3
```

按键查找值时，使用的正是我们之前用于序列的元素选取运算符。

```python
>>> numerals['X']
10
```

字典中每个键最多只能对应一个值。键值对的顺序由键首次出现的顺序决定，但只会保留最后一个值。

```python
>>> {'X': 11, 'V': 5, 'X': 10}
{'X': 10, 'V': 5}
```

字典的键不能是列表或另一个字典（更一般地说，不能是任何其他[不可哈希](https://docs.python.org/3/glossary.html#term-hashable)的值）。这一限制与 [Python 中字典](https://docs.python.org/3/library/stdtypes.html#dict)的底层实现有关。

字典也支持多种方式来遍历其中的键值对。最简单的方式是使用 `for` 语句遍历键。

```python
>>> for k in numerals:
        print('key:', k, 'value:', numerals[k])
key: I value: 1
key: V value: 5
key: X value: 10
```

同样，也可以把字典的所有键转换成列表。

```python
>>> list(numerals)
['I', 'V', 'X']
```

字典同样可以出现在环境图中。

```py tutor cumulative=false
numerals = {'I': 1, 'V': 5, 'X': 10}
```

字典的类型提示可以只写 `dict`，也可以同时指定键的类型和值的类型。例如，描述 `numerals` 字典的类型提示是 `dict[str, int]`。

### 点记法

借助**点表达式**（dot expression），我们还可以遍历字典的值或键值对。点表达式用于访问复合数据的组成部分，或访问特定类型的值所具有的行为。关于点记法的更多细节将在「第 2.5 节」面向对象编程部分讨论。目前，只需知道 `.values()` 可以访问字典的所有值，`.items()` 可以访问所有键值对就够了。这些称为字典的**方法**（method）。

```python
>>> for v in numerals.values():
        print(v)
1
5
10
>>> for k, v in numerals.items():
        print(k, v)
I 1
V 5
X 10
```

字典上另一个实用的方法是 `get`：如果键存在，它返回该键对应的值，否则返回一个默认值。`get` 接收两个参数，分别是键和默认值。

```python
>>> numerals.get('A', 0)
0
>>> numerals.get('V', 0)
5
```

调用 `dict` 可以把一个键值对列表转换为字典。

```python
>>> dict([[3, 9], [4, 16], [5, 25]])
{3: 9, 4: 16, 5: 25}
```

字典也有类似列表推导式的推导式语法。键表达式和值表达式之间用冒号分隔。求值字典推导式会创建一个新的字典对象。

```python
>>> {x: x*x for x in range(3,6)}
{3: 9, 4: 16, 5: 25}
```

## 元组

元组（tuple）是一种可以作为字典键的序列（只要该元组不包含列表或字典等不允许作为键的值）。它通过元组字面值创建，用逗号分隔各个元素表达式。圆括号是可选的，但在实践中几乎总是会加上。任何值都可以放进元组中。

```python
>>> 1, 2 + 3
(1, 5)
>>> ("the", 1, ("and", "only"))
('the', 1, ('and', 'only'))
>>> type( (10, 20) )
<class 'tuple'>
```

空元组和单元素元组有特殊的字面值语法。

```python
>>> ()    # 0 个元素
()
>>> (10,) # 1 个元素
(10,)
```

与列表一样，元组具有有限的长度，并支持元素选取、切片和成员资格测试。它的元素也可以通过赋值来解包。

```python
>>> code = ('up', 'up', 'down', 'down') + ('left', 'right') * 2
>>> len(code)
8
>>> code[3]
'down'
>>> 'left' in code
True
>>> code[1:3]
('up', 'down')
>>> u, d = code[1:3]
>>> u
'up'
>>> d
'down'
```

由于元组常常用来存放多种类型的值，因此元组的类型提示可以逐个指定每个位置上值的类型。下面的例子包含一个类型提示 `tuple[str, int]`，表示一个二元素元组，依次存放一个 `str` 和一个 `int`。这种类型提示格式与列表的类型提示不同，列表的类型提示只能为所有元素指定一个共同类型。因此，元组的类型提示能够指定元组的长度，而列表的类型提示不能。

```python
>>> def display_age(person: tuple[str, int], year: int) -> None:
        name, year_born = person
        print(name, 'was', year - year_born, 'years old in', year)

>>> keanu = ("Keanu Reeves", 1964)
>>> display_age(keanu, 1999)
Keanu Reeves was 35 years old in 1999
```

如果字典需要复合键，元组是一个常见选择。下面这个字典通过出生年份来区分篮球运动员迈克尔·乔丹（Michael Jordan）和演员迈克尔·B·乔丹（Michael B. Jordan）。

```python
>>> top_movies = {
        ('Michael Jordan', 1963): 'Space Jam',
        ('Michael Jordan', 1987): 'Black Panther',
    }
>>> top_movies[('Michael Jordan', 1963)]
'Space Jam'
```

描述 `top_movies` 字典的精确类型提示是 `dict[tuple[str, int], str]`，表明它的键是二元素元组，值是字符串。
