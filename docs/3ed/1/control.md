---
source: https://composingprograms.com/3ed/control
sourceTitle: 1.5 Control
---

# 1.5 控制

到目前为止，我们能定义的函数的表达能力还非常有限，因为还没引入进行比较并根据比较结果执行不同操作的方法。**控制语句**（control statement）赋予了我们这种能力：它可以根据逻辑比较的结果来控制程序的执行流程。

控制语句不同于我们前面学过的表达式。它不像表达式那样具有一个值；相反，执行一条控制语句决定了解释器接下来应当做什么。

## 语句

我们已经见过三种语句了：赋值语句、`def` 语句和 `return` 语句。这些 Python 代码行本身并不是表达式，尽管它们都包含表达式作为组成部分。

与表达式被求值不同，语句是被**执行**（execute）的。每条语句都描述了解释器状态的某种变化，而执行一条语句就会应用这种变化。正如我们在 `return` 语句和赋值语句中所看到的，执行语句可能会涉及对其内部子表达式的求值。

函数体是一个语句序列。在 Python 中，可以把一个表达式单独写在一行上，此时它会被当作一条语句，称为**表达式语句**（expression statement）。这类表达式的值会被丢弃。

例如，在下面这个例子中漏掉了 `return` 关键字，导致 `mul(x, x)` 成了一条表达式语句，因此 `x` 确实与自身相乘了，但结果被丢弃而没有返回：

```python
>>> def square(x):
        mul(x, x) # 注意！缺少 return，调用结果不会被返回。

>>> print(square(3))
None
>>> y = square(4)
>>> print(y)
None
```

要想对表达式的值做点什么，它必须成为某条更大语句的一部分，比如赋值语句或 `return` 语句。

```python
>>> def square(x):
        return mul(x, x)

>>> print(square(3))
9
>>> y = square(4)
>>> print(y)
16
```

有时候，函数体确实可以只由一条表达式语句构成，例如调用像 `print` 这样的非纯函数。不过，用 `print` 显示一个值并不会返回这个值，因此它无法被赋值给变量或继续参与其他组合运算。

```python
>>> def print_square(x):
        print(mul(x, x))
>>> print_square(3)
9
>>> y = print_square(4)
16
>>> print(y)
None
```

Python 解释器的职责是执行程序，而程序就是语句的序列。不过，大部分有趣的计算工作都来自表达式求值。语句负责控制程序中哪些表达式会被求值、它们在什么环境中求值，以及求值结果该如何处理。

## 复合语句

简单语句是不以冒号结尾的单行语句。复合语句之所以得名，是因为它由其他语句（包括简单语句和复合语句）组成。复合语句通常跨越多行，以一行用冒号结尾的头部（header）开始，头部标明了语句的类型。头部与紧随其后的缩进语句块（suite）合在一起称为一个子句（clause）。复合语句由一个或多个子句构成：

```text
<header>:
    <statement>
    <statement>
    ...
<separating header>:
    <statement>
    <statement>
    ...
...
```

我们可以用这些术语来重新理解已经介绍过的语句：

- 表达式语句、`return` 语句和赋值语句是简单语句。
- `def` 语句是复合语句。跟在 `def` 头部后面的语句块定义了函数体。

每种头部都有专门的规则，决定其语句块中的语句在何时以及是否执行。我们说头部控制着它的语句块。例如，对于 `def` 语句，我们已经看到返回表达式不会立即求值，而是被保存起来，等到定义的函数最终被调用时再使用。

现在我们也可以理解多行程序是如何执行的了：

- 要执行一个语句序列，先执行第一条语句。如果这条语句没有改变控制流，那么就继续执行序列中剩余的语句（如果还有的话）。

这条定义揭示了递归定义的**序列**（sequence）的本质结构：一个序列可以分解为它的第一项和剩余的各项。而语句序列的**剩余部分**本身也是一个语句序列！因此，我们可以递归地应用这条执行规则。

这条规则有一个重要推论：语句按顺序执行，但如果控制流发生改变，后面的语句可能永远不会被执行到。

**实践建议**。缩进语句块时，所有行必须采用相同的缩进量和相同的方式（使用空格，不要用 Tab）。任何缩进不一致都会引发错误。

## 局部赋值

起初我们说过，用户定义函数的函数体只包含一条带有单个返回表达式的 `return` 语句。事实上，函数可以定义超出单个表达式的一系列操作。

每当应用一个用户定义函数时，其定义体中的语句序列就会在以本次调用所创建的局部帧开头的环境中执行。`return` 语句会改变控制流：一旦执行到第一条 `return` 语句，函数应用过程就随之结束，`return` 表达式的值就是该次函数调用的返回值。

赋值语句也可以出现在函数体内部。例如，下面这个函数通过两步计算，返回两个数之差的绝对值占第一个数的百分比：

```py tutor
def percent_difference(x, y):
    difference = abs(x-y)
    return 100 * difference / x
result = percent_difference(40, 50)
```

赋值语句的效果是在当前环境的第一个帧中将一个名称绑定到一个值。因此，函数体内的赋值语句无法影响全局帧。函数只能操作自己的局部帧，这一事实大大简化了编程：纯函数只通过接收参数和返回值彼此交互，而不会影响其他函数的行为。

当然，`percent_difference` 函数也可以写成如下所示的单个表达式，只是返回表达式会更复杂一些：

```python
>>> def percent_difference(x, y):
        return 100 * abs(x-y) / x
>>> percent_difference(40, 50)
25.0
```

到目前为止，局部赋值还没有增强我们定义函数的表达能力；只有当它与其他控制语句结合时，才会发挥出这种威力。不过，单靠给中间量赋予名称，局部赋值本身就已经能让复杂表达式的含义更加清晰。

## 条件语句

> 视频：[条件语句](https://www.youtube.com/watch?v=dijoBZH44kU)

Python 提供了一个用于计算绝对值的内置函数：

```python
>>> abs(-2)
2
```

我们希望能自己实现这样的函数，但这需要比较和选择。我们想表达的是：如果 `x` 为负，`abs(x)` 返回 `-x`；否则，如果 `x` 为 `0`，`abs(x)` 返回 `0`；其余情况下 `x` 为正，`abs(x)` 返回 `x`。在 Python 中，可以用条件语句来表达这种选择：

```py tutor
def absolute_value(x):
    """Compute abs(x)."""
    if x < 0:
        return -x
    elif x == 0:
        return 0
    else:
        return x

result = absolute_value(-2)
```

Python 中的条件语句由一系列头部和语句块组成：一个必需的 `if` 子句、任意多个可选的 `elif` 子句，以及最后可选的 `else` 子句：

```text
if <expression>:
    <suite>
elif <expression>:
    <suite>
else:
    <suite>
```

执行条件语句时，各子句会按顺序被考察。执行一个条件子句的计算过程如下：

1. 求值头部的表达式。
2. 如果结果是真值，就执行对应的语句块，然后跳过条件语句中所有后续子句。

如果执行到了 `else` 子句（这只会在所有 `if` 和 `elif` 表达式都求值为假值时发生），就会执行 `else` 对应的语句块。

### 布尔值与运算符

**布尔上下文**。上面的执行过程提到了「假值」和「真值」。条件子句头部中的表达式被称为处在**布尔上下文**（boolean context）中：它们的真假会影响控制流，但除此之外这些值不会被赋值或返回。Python 包含若干假值，包括 `0`、`None` 以及**布尔**（boolean）值 `False`。其余所有数字都是真值。在第 2 章中，我们会看到 Python 中的每一种内置数据类型都有真值和假值之分。

**布尔值**。Python 有两个布尔值，称为 `True` 和 `False`。布尔值用来表示逻辑表达式中的真假值（truth value）。内置比较运算 `>`、`<`、`>=`、`<=`、`==`、`!=` 都会返回这两个值。

```python
>>> 4 < 2
False
>>> 5 >= 5
True
```

第二个例子读作「5 大于或等于 5」，对应于 `operator` 模块中的 `ge` 函数。

```python
>>> 0 == -0
True
```

最后一个例子读作「0 等于 -0」，对应于 `operator` 模块中的 `eq` 函数。注意，Python 区分了赋值（`=`）与相等比较（`==`），这是许多编程语言共有的约定。

**布尔运算符**。Python 还内置了三个基本的逻辑运算符：

```python
>>> True and False
False
>>> True or False
True
>>> not False
True
```

逻辑表达式有相应的求值过程。这些过程利用了这样一个事实：有时不必求值所有子表达式，就能确定逻辑表达式的真假值，这一特性称为**短路求值**（short-circuiting）。

求值表达式 `<left> and <right>`：

1. 求值子表达式 `<left>`。
2. 如果结果是假值 `v`，那么该表达式求值为 `v`。
3. 否则，该表达式求值为子表达式 `<right>` 的值。

求值表达式 `<left> or <right>`：

1. 求值子表达式 `<left>`。
2. 如果结果是真值 `v`，那么该表达式求值为 `v`。
3. 否则，该表达式求值为子表达式 `<right>` 的值。

求值表达式 `not <exp>`：

1. 求值 `<exp>`；如果结果是假值，则值为 `True`，否则为 `False`。

有了这些值、规则和运算符，我们就能将比较的结果组合起来。执行比较并返回布尔值的函数通常以 `is` 开头，且后面不跟下划线（例如 `isfinite`、`isdigit`、`isinstance` 等）。

## 迭代

> 视频：[迭代](https://www.youtube.com/watch?v=x23Rw591l-s)

除了选择要执行哪些语句之外，控制语句还用来表达重复。如果我们写的每行代码都只执行一次，编程就会是一件非常低效的事情。只有通过重复执行语句，我们才能充分发挥计算机的潜力。我们已经见过一种重复形式：一个函数虽然只定义了一次，却可以被调用很多次。迭代控制结构是另一种多次执行相同语句的机制。

考虑斐波那契数列（Fibonacci numbers），其中每个数都是前两个数之和：

```text
0, 1, 1, 2, 3, 5, 8, 13, 21, ...
```

每个值都是通过反复应用「前两项相加」的规则构造出来的。第 0 项和第 1 项固定为 `0` 和 `1`，因此第 2 项是 `1`。例如，第 8 个斐波那契数是 `21`。

我们可以用 `while` 语句来计算第 `n` 个斐波那契数。我们需要记录当前到达了哪一项（`k`），以及第 `k` 项的值（`curr`）和它的前一项（`pred`）。逐步执行下面这个函数，观察绑定到 `curr` 上的斐波那契数如何一步步演进。

```py tutor step=1 cumulative=false
def fib(n):
    """Compute the nth Fibonacci number, for n >= 1."""
    pred, curr = 0, 1   # Fibonacci numbers 0 and 1
    k = 1               # Which Fib number is curr?
    while k < n:
        pred, curr = curr, pred + curr
        k = k + 1
    return curr

result = fib(8)
```

别忘了，赋值语句中逗号可以分隔多个名称和值。下面这一行：

```python
pred, curr = curr, pred + curr
```

的效果是将名称 `pred` 重新绑定到 `curr` 的值，同时将名称 `curr` 重新绑定到 `pred + curr` 的值。在发生任何重新绑定之前，`=` 右侧的所有表达式都会先完成求值。

这个执行顺序——先求值 `=` 右侧的全部表达式，再更新左侧的绑定——对于该函数的正确性至关重要。

`while` 子句包含一个头部表达式和紧随其后的语句块：

```text
while <expression>:
    <suite>
```

执行一个 `while` 子句的步骤如下：

1. 求值头部的表达式。
2. 如果结果是真值，就执行语句块，然后返回步骤 1。

在步骤 2 中，必须执行完 `while` 子句的整个语句块，才会再次求值头部表达式。

为了防止 `while` 子句的语句块无限执行下去，语句块应当在每次迭代中都改变某些绑定。

不会终止的 `while` 语句称为无限循环（infinite loop）。按下 `<Control>-C` 可以强制 Python 停止循环。

## 测试

**测试**（testing）函数，是指验证函数的行为是否符合预期。我们目前用来编写函数的语言已经足够复杂，需要开始测试自己的实现了。

**测试**（test）是系统地执行这种验证的机制。测试通常写成另一个函数，其中包含对被测函数的一次或多次示例调用，然后把返回值与预期结果进行比对。大多数函数追求通用性，而测试则不同：它挑选特定的参数值进行调用并验证结果。测试同时还起着文档的作用，它展示了应当如何调用一个函数，以及什么样的参数值是合适的。

### 断言

程序员使用 `assert` 语句来验证预期，比如被测函数的输出。`assert` 语句包含一个处于布尔上下文中的表达式，后面跟着一段用引号括起来的文本（单引号或双引号都可以，但要保持一致），当表达式求值为假值时会显示这段文本：

```python
>>> assert fib(8) == 21, 'The 8th Fibonacci number should be 21'
```

当被断言的表达式求值为真值时，执行 `assert` 语句不会产生任何效果；当求值为假值时，`assert` 会引发错误并中止执行。

针对 `fib` 的测试函数应当覆盖多组参数，包括 `n` 的极端取值：

```python
>>> def fib_test():
        assert fib(1) == 1, 'The 1st Fibonacci number should be 1'
        assert fib(3) == 2, 'The 3rd Fibonacci number should be 2'
        assert fib(50) == 12586269025, 'Error at the 50th Fibonacci number'
```

当把 Python 代码写在文件里而不是直接输入解释器时，测试通常会写在同一个文件中，或者写在后缀为 `_test.py` 的相邻文件中。

### 文档测试

Python 提供了一种便捷的方法，可以将简单的测试直接写进函数的文档字符串（docstring）里。文档字符串的第一行应该是对函数的一行简介，后面空一行，接着可以写参数和行为的详细说明。此外，文档字符串中还可以包含一段调用该函数的交互式会话示例：

```python
>>> def sum_naturals(n):
        """返回前 n 个自然数之和。

        >>> sum_naturals(10)
        55
        >>> sum_naturals(100)
        5050
        """
        total, k = 0, 1
        while k <= n:
            total = total + k
            k = k + 1
        return total
```

然后，就可以通过 [doctest 模块](https://docs.python.org/py3k/library/doctest.html)来验证这些交互示例：

```python
>>> from doctest import testmod
>>> testmod()
TestResults(failed=0, attempted=2)
```

如果只想验证单个函数的文档测试示例，可以使用 `doctest` 模块中的 `run_docstring_examples` 函数。可惜这个函数的调用方式稍微有点复杂：第一个参数是要测试的函数；第二个参数始终应为表达式 `globals()` 的结果（`globals` 是一个返回全局环境的内置函数）；第三个参数是 `True`，表示我们希望看到「详细」（verbose）输出，即列出所有运行的测试：

```python
>>> from doctest import run_docstring_examples
>>> run_docstring_examples(sum_naturals, globals(), True)
Finding tests in NoName
Trying:
    sum_naturals(10)
Expecting:
    55
ok
Trying:
    sum_naturals(100)
Expecting:
    5050
ok
```

当函数的返回值与预期结果不符时，`run_docstring_examples` 函数会将其报告为测试失败。

当把 Python 代码写在文件中时，可以在启动 Python 时加上 `doctest` 命令行选项，以运行文件里的所有文档测试：

```text
python3 -m doctest <python_source_file>
```

高效测试的关键在于：每实现完一个新函数，就立刻编写（并运行）测试。甚至在动手实现之前就先写好一些测试，也是很好的习惯，这样脑海里就会有清晰的输入和输出示例。只针对单个函数进行的测试称为**单元测试**（unit test）。全面而彻底的单元测试是良好程序设计的标志。
