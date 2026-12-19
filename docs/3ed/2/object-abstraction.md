---
source: https://composingprograms.com/3ed/object-abstraction
sourceTitle: 2.7 Object Abstraction
---

# 2.7 对象抽象

对象系统允许程序员构建和使用抽象数据表示。在设计用户自定义类的行为时，最后一步通常是规定它们的实例如何配合 Python 的内置语法工作，例如打印、显示、相加、调用和索引。

对象抽象中的一个核心概念是**泛型函数**（generic function），即能够接受多种不同类型值的函数。在 Python 中，实现泛型函数最常见的方式是通过共享接口。

## 字符串转换

为了有效地表示数据，对象值的行为应当符合它所要表达的那类数据，这包括为自身生成字符串表示。在 Python 这样的交互式语言中，数据值的字符串表示尤为重要，因为解释器会在交互会话中自动显示表达式值的字符串表示。

字符串值是人类之间传递信息的基本媒介。字符序列可以显示在屏幕上、打印在纸上、大声朗读、转换为盲文，或者以摩尔斯电码广播。字符串对于编程也同样基础，因为它可以用来表示 Python 表达式。

Python 规定，所有对象都应当生成两种不同的字符串表示：一种是供人类阅读理解的文本，另一种是供 Python 解释器解析的表达式。字符串构造函数 `str` 返回可读的字符串；在可能的情况下，`repr` 函数返回一个能够求值为等价对象的 Python 表达式。`repr` 的文档字符串解释了这一特性：

```text
repr(object) -> string

返回该对象的规范字符串表示。
对于大多数对象类型，eval(repr(object)) == object。
```

Python 在交互会话中打印的，正是对表达式的值调用 `repr` 所得到的结果。

```python
>>> 12e12
12000000000000.0
>>> print(repr(12e12))
12000000000000.0
```

如果不存在能够求值回原始值的表示，Python 通常会生成一段用尖括号括起来的描述。

```python
>>> repr(min)
'<built-in function min>'
```

`str` 构造函数的结果往往与 `repr` 一致，但在某些情况下会提供更易读的文本表示。例如，在日期对象上就能看到 `str` 和 `repr` 的差异。

```python
>>> from datetime import date
>>> tues = date(2011, 9, 12)
>>> repr(tues)
'datetime.date(2011, 9, 12)'
>>> str(tues)
'2011-09-12'
```

定义 `repr` 函数带来了一个新挑战：我们希望它能正确地适用于所有数据类型，甚至包括在实现 `repr` 时还不存在的类型。我们希望它是一个泛型函数，或者说**多态函数**（polymorphic function）——能够施加于多种（poly）不同形态（morph）数据的函数。

对此，对象系统提供了一个优雅的解决方案：`repr` 函数始终会调用其参数上名为 `__repr__` 的方法。

```python
>>> tues.__repr__()
'datetime.date(2011, 9, 12)'
```

只要在用户自定义类中也实现同样的方法，我们就能把 `repr` 的适用范围扩展到未来创建的任何类。这个例子凸显了点表达式的一个普遍优势：它们提供了一种机制，可以把已有函数的适用域扩展到新的对象类型。

`str` 构造函数的实现方式也类似：它会调用其参数上名为 `__str__` 的方法。

```python
>>> tues.__str__()
'2011-09-12'
```

这些多态函数体现了更一般的原则：某些函数应当适用于多种数据类型。而创建这类函数的一种方法，就是在各个类中使用共享的方法名，并分别给出不同的定义。

## 特殊方法

在 Python 中，某些具有**特殊名称**（special name）的方法会在特定情形下由 Python 解释器自动调用。例如，每当构造一个对象时，类的 `__init__` 方法会被自动调用；打印对象时会自动调用 `__str__` 方法；在交互会话中显示值时则会自动调用 `__repr__` 方法。

Python 还为许多其他行为定义了特殊名称。下面介绍其中最常用的一些。

**真值与假值**。我们前面见过，Python 中的数值具有真假值；具体来说，0 是假值，所有其他数值都是真值。事实上，Python 中的所有对象都具有真假值。默认情况下，用户自定义类的对象被视为真值，但可以通过特殊的 `__bool__` 方法来覆盖这一行为。如果对象定义了 `__bool__` 方法，Python 就会调用该方法来确定它的真假值。

例如，假设我们希望余额为 0 的银行账户为假值，可以在 `Account` 类中添加一个 `__bool__` 方法来实现这一行为。

```python
>>> Account.__bool__ = lambda self: self.balance != 0
```

我们可以调用 `bool` 构造函数查看对象的真假值，也可以在布尔上下文中使用任何对象。

```python
>>> bool(Account('Spock'))
False
>>> if not Account('Spock'):
        print('Spock is broke')
Spock is broke
```

**序列操作**。我们已经知道，可以调用 `len` 函数来确定序列的长度。

```python
>>> len('Go Bears!')
9
```

`len` 函数会调用其参数的 `__len__` 方法来确定长度。所有内置序列类型都实现了这个方法。

```python
>>> 'Go Bears!'.__len__()
9
```

如果序列没有提供 `__bool__` 方法，Python 会根据它的长度来判断其真假值：空序列为假值，非空序列为真值。

```python
>>> bool('')
False
>>> bool([])
False
>>> bool('Go Bears!')
True
```

`__getitem__` 方法由元素选取运算符触发，但也可以直接调用。

```python
>>> 'Go Bears!'[3]
'B'
>>> 'Go Bears!'.__getitem__(3)
'B'
```

**可调用对象**。在 Python 中，函数是一等对象，因此可以像数据一样四处传递，也可以像其他对象一样拥有属性。Python 还允许我们通过定义 `__call__` 方法，创建能够像函数一样「调用」的对象。借助这个方法，我们可以定义一个行为类似于高阶函数的类。

例如，考虑下面这个高阶函数，它返回一个把常量加到其参数上的函数。

```python
>>> def make_adder(n):
        def adder(k):
            return n + k
        return adder

>>> add_three = make_adder(3)
>>> add_three(4)
7
```

我们可以创建一个定义了 `__call__` 方法的 `Adder` 类，来提供相同的功能。

```python
>>> class Adder:
        def __init__(self, n):
            self.n = n
        def __call__(self, k):
            return self.n + k

>>> add_three_obj = Adder(3)
>>> add_three_obj(4)
7
```

在这里，`Adder` 类的行为与高阶函数 `make_adder` 相似，`add_three_obj` 对象的行为与函数 `add_three` 相似。数据与函数之间的界线在这里被进一步模糊了。

**算术运算**。特殊方法还可以定义 `+`、`*` 等内置运算符施加于用户自定义对象时的行为。为了提供这种通用性，Python 会遵循特定协议来施加每个运算符。例如，在对包含 `+` 运算符的表达式求值时，Python 会检查表达式左、右两个操作数上的特殊方法：它先检查左操作数的值上有没有 `__add__` 方法；若没有（或无法处理该运算），再检查右操作数的值上有没有 `__radd__` 方法。一旦找到，就以另一个操作数的值作为参数调用该方法。下面马上会看到一个例子。如果读者想进一步了解细节，Python 官方文档列出了完整的[运算符对应方法名](https://docs.python.org/py3k/reference/datamodel.html#special-method-names)，《Dive into Python 3》中也有一章专门讲解许多[特殊方法名](https://diveintopython3.net/special-method-names.html)的用法。

## 示例：比值

整数之比，也称有理数，是一类非常重要的数。像 `1/3` 或 `17/29` 这样的有理数通常写作：

```text
<numerator>/<denominator>
```

其中 `<numerator>`（分子）和 `<denominator>`（分母）都是整数值的占位符。只有同时保留这两部分，才能精确刻画比值；如果直接把两个整数相除，得到的只是 `float` 近似值，会丢失整数原有的精确性。

```python
>>> 1/3
0.3333333333333333
>>> 1/3 == 0.33333333333333330123456789  # 整数相除得到的是近似值
True
```

不过，我们可以用类来为比值创建精确表示。下面定义的类会把传入的分子和分母同时除以它们的最大公约数，从而始终以最简形式存储比值；其中的特殊方法则定义了比值在显示、相加和相乘时的恰当行为。

```python
>>> from __future__ import annotations
>>> import math
>>> class Ratio:
        "整数之比：numer / denom"
        def __init__(self, n: int, d: int):
            g = math.gcd(n, d)
            self.numer = n // g
            self.denom = d // g
        def __str__(self):
            return f'{self.numer}/{self.denom}'
        def __repr__(self):
            return f'Ratio({self.numer}, {self.denom})'
        def __add__(self, other: Ratio):
            return Ratio(self.numer * other.denom + other.numer * self.denom, self.denom * other.denom)
        def __mul__(self, other: Ratio):
            return Ratio(self.numer * other.numer, self.denom * other.denom)
```

```python
>>> half = Ratio(2, 4)
>>> half
Ratio(1, 2)
>>> print(half)
1/2
>>> fifth = Ratio(1, 5)
>>> print(half * fifth)
1/10
>>> print(fifth + fifth)
2/5
```

正如上面的示例所示，我们的有理数实现每次构造对象时都会把比值约分为最简形式，因此 `fifth + fifth` 的结果是五分之二，而不是二十五分之十。
