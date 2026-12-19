---
source: https://composingprograms.com/3ed/functional-programming
sourceTitle: 3.2 Functional Programming
---

# 3.2 函数式编程

任何现代计算机上运行的软件，都是用各种编程语言编写的。有些是机器语言，由特定计算机的硬件直接执行，它们关心的是如何用单个存储位和基本的机器指令来表示数据与控制流。高级语言则必须被翻译成机器语言或由机器语言执行，从而隐藏起「把数据表示成比特集合」和「把程序表示成基本指令序列」的细节。这类语言提供了诸如函数定义之类的组合与抽象手段，更适合用来开发复杂的软件。

本节我们将介绍一门高级的**函数式**编程语言，叫做 [Gleam](https://gleam.run)。就函数、名称和环境而言，它采用的计算模型与 Python 非常相似，但只使用了一组很小的语言特性。

Gleam 是一门相对年轻的语言，于 2024 年发布 v1.0.0。它融合了多门成熟语言的特点，尤其是 [ML](<https://en.wikipedia.org/wiki/ML_(programming_language)>)（Meta Language）的类型推断（type inference）系统，以及 [C](<https://en.wikipedia.org/wiki/C_(programming_language)>) 语言的许多语法惯例。就本书而言，它最重要的特点或许在于简洁：这门语言大体上只由函数定义、数据定义、条件表达式和寥寥数项其他特性组成，因此学起来非常快。

阅读时如果想亲手试试书中的示例，可以使用 [Gleam Playground](https://playground.gleam.run/)。

## 函数

本节先对 Gleam 的函数作一概览。如果想更全面地了解 Gleam 函数，可以阅读附录中的 [Gleam 函数与控制](/3ed/gleam-functions-and-control)。该附录节选并整理自完整的 [Gleam 语言导览](https://tour.gleam.run)，省略了本书未涉及的部分特性。

每个 Gleam 函数定义都位于一个 `.gleam` [模块](/3ed/gleam-functions-and-control#modules)文件中，例如这份 [`examples.gleam`](https://composingprograms.com/3ed/examples/functional-programming/examples.gleam)，它包含了本节的所有示例。[函数](/3ed/gleam-functions-and-control#functions)用 `fn` 关键字引入，并可以标记为 `pub`，表示它是**公开的**（public），也就是可以被其他模块导入。Gleam 中的注释以 `//` 开头，函数的文档字符串（docstring）则以 `///` 开头。

```gleam
/// 将一个整数乘以 3
pub fn triple(x: Int) -> Int {
  3 * x
}
```

与 Python 的类型提示类似，每个形式参数和返回值都可以[标注类型](/3ed/gleam-functions-and-control#type-annotations)。具体类型名始终首字母大写，`Int` 是 Gleam 内置的[整数类型](/3ed/gleam-functions-and-control#ints)。

与 Python 不同，Gleam 没有 `return` 关键字或等价语句；函数体以一个表达式结尾，这个表达式的值就是函数的返回值。

同样不同于 Python，这个 `triple` 函数只能用 `Int` 值调用，并且必须返回一个 `Int`。Gleam 程序在运行前，必须先通过类型检查，确认所有隐式和显式的[类型注解都得到了遵守](/3ed/gleam-functions-and-control#type-checking)，否则无法运行。

**Let**。[`let`](/3ed/gleam-functions-and-control#assignments) 将一个名称绑定到表达式的值，作用与 Python 的赋值语句非常相似。

```gleam
/// 计算 x 和 y 的平方和。
pub fn sum_squares(x: Int, y: Int) -> Int {
  let x2 = x * x
  let y2 = y * y
  x2 + y2
}
```

**代码块**。Gleam 使用花括号来创建[代码块](/3ed/gleam-functions-and-control#blocks)（block），代码块以一个表达式结尾，该表达式的值就是整个代码块的值。

```gleam
/// 计算 a*x*x + b*x + c
pub fn quadratic(x: Int, a: Int, b: Int, c: Int) -> Int {
  let ax2 = {
    let x2 = x * x
    a * x2
  }

  // ax2 在此处的作用域内，但 x2 不在
  ax2 + b * x + c
}
```

在复杂的算术表达式中，Gleam 使用花括号代码块而不是圆括号来表示运算顺序。这样一来，圆括号就可以留给定义和调用函数等其他用途。

```gleam
/// 计算 x + 1 的两倍
pub fn add_one_and_double(x: Int) -> Int {
  { x + 1 } * 2
}
```

在代码块内通过 `let` 绑定的名称，无法在该代码块外部访问。

### 字符串与输出

Gleam 的[字符串](/3ed/sequences#字符串)字面值是用双引号括起来的文本。两个字符串可以用 `<>` 运算符拼接，[`gleam/string`](https://hexdocs.pm/gleam_stdlib/gleam/string.html) 模块则提供了丰富的字符串操作函数。要打印字符串，需要先导入 [`gleam/io`](https://hexdocs.pm/gleam_stdlib/gleam/io.html) 模块，再调用 [`io.println`](https://hexdocs.pm/gleam_stdlib/gleam/io.html#println)，它会在单独的一行中输出字符串。

```gleam
import gleam/io
import gleam/string

pub fn print_thrice(s: String) {
  io.println(s)
  io.println(s)
  io.println(s)
}

/// cheer("bears") 会打印：
/// Go BEARS!
/// Go BEARS!
/// Go BEARS!
pub fn cheer(mascot: String) {
  print_thrice("Go " <> string.uppercase(mascot) <> "!")
}
```

如果想打印非字符串值，需要先将其转换为字符串。例如，执行 `import gleam/int` 之后，表达式 `io.println(int.to_string(12))` 会使用 [`int.to_string`](https://hexdocs.pm/gleam_stdlib/gleam/int.html#to_string) 打印 `12`。这些模块都属于 Gleam 的[标准库](https://hexdocs.pm/gleam_stdlib/)。

此外，`echo` 表达式可以连同所在行号一起显示任意值，并求值为所显示的那个值。`echo` 的设计用途是在调试时查看中间值。

### 高阶函数

函数也是值，因此也有类型。Gleam 中函数的类型规定了它接收多少个参数、各参数的类型，以及返回值的类型。为了描述作为参数传入或从另一个函数返回的函数类型，我们可以写出[函数类型](/3ed/sequences#高阶函数)，它同样以 `fn` 开头，只是没有名称。例如，`fn(Int, Int) -> Int` 表示接收两个整数并返回一个整数的函数类型。

```gleam
/// 先对 x 和 y 调用 f，再将结果与 z 一起传给 f。
pub fn combine(x: Int, y: Int, z: Int, f: fn(Int, Int) -> Int) -> Int {
  f(f(x, y), z)
}
```

[匿名函数](/3ed/gleam-functions-and-control#anonymous-functions)（anonymous function）同样使用 `fn` 关键字，行为类似于 Python 的 `lambda` 表达式。例如，`fn(x, y) { x + y }` 定义了一个把两个整数相加的函数。下面的 `twelve` 函数调用 `combine` 计算 3、4、5 之和。

```gleam
/// 3 + 4 + 5
pub fn twelve() -> Int {
  combine(3, 4, 5, fn(x, y) { x + y })
}
```

匿名函数的函数体可以引用其外围作用域（scope）中的名称。不过与 Python 不同，在函数创建之后再用 `let` 重新绑定同一个名称，并不会影响已经创建的那个函数。

```gleam
/// 调用 three() 返回 3，而不是 4。
pub fn three() -> Int {
  let x = 3
  let f = fn() { x }
  let x = 4
  f()
}
```

**泛型函数**。小写类型名用来表示同一个类型在函数签名中多次出现，但可以是任意类型，从而使函数成为[泛型](/3ed/gleam-functions-and-control#generic-functions)（generic）函数。例如，下面的 `twice` 函数可以接收任意输入与返回类型相同的函数，并返回同一类型的值；函数签名中的小写类型名 `t`（即类型变量）每次出现时都指代同一个类型。无论传入操作整数的函数，还是操作字符串的函数，都可以复用它。

```gleam
/// 对 x 连续调用两次函数 f。
fn twice(f: fn(t) -> t, x: t) -> t {
  f(f(x))
}

/// 先后输出 12 和 "Hello!!"，每个值前都会附上所在行号。
pub fn test_twice() {
  let add_one = fn(x) { x + 1 }
  let exclaim = fn(x) { x <> "!" }

  echo twice(add_one, 10)
  echo twice(exclaim, "Hello")
}
```

### 控制

编程语言中的控制手段决定了哪些表达式会被求值、以及在何时求值。定义和调用函数是控制程序执行流最常见的方式，而某种形式的 `if` 语句或表达式（称为**条件结构**，conditional）则是第二种最常见的控制手段。Gleam 提供的是 [`case` 表达式](/3ed/gleam-functions-and-control#case-expressions)：它把头部表达式的值与一系列模式（pattern）匹配，并求值为第一个匹配成功的模式所对应的结果。

最简单的 `case` 表达式，其头部求值结果为 [`True` 或 `False`](/3ed/gleam-functions-and-control#bools)。

```gleam
/// 如果 d 能整除 n，则返回 n / d；否则返回 n。
pub fn attempt_to_divide(n: Int, d: Int) -> Int {
  case n % d == 0 {
    True -> n / d
    False -> n
  }
}
```

头部表达式可以求值为任意类型的值，模式则可以匹配具体的值，或使用[备选模式](/3ed/gleam-functions-and-control#alternative-patterns)。`_` [丢弃模式](/3ed/gleam-functions-and-control#discard-patterns)（discard pattern）能够匹配任意值。在这个例子中，输入 2、3、4 时都会返回 `"Few"`。

```gleam
pub fn describe_positive(n: Int) -> String {
  case n {
    1 -> "One"
    2 | 3 | 4 -> "Few"
    _ -> "Many"
  }
}
```

[守卫](/3ed/gleam-lists-and-data#guards)（guard）是跟在模式后面的 `if` 子句，用来指明匹配该模式还需满足的条件。如果守卫条件不成立，求值过程就会继续尝试下一个模式以寻找匹配。例如，尽管模式 `_` 能匹配任何数，但只有在输入为负数时才会返回 `"Negative"`。

```gleam
pub fn describe(n: Int) -> String {
  case n {
    _ if n < 0 -> "Negative"
    0 -> "None"
    1 -> "One"
    2 | 3 | 4 -> "Few"
    _ -> "Many"
  }
}
```

`case` 表达式的头部可以放置两个或更多用逗号分隔的表达式，称为[多待匹配项](/3ed/gleam-functions-and-control#multiple-subjects)（multiple subjects）。此时每个模式也由逗号分隔出对应数量的组成部分，每一部分各自与相应待匹配项的值进行匹配。

```gleam
/// 当 a 和 b 中恰好有一个为 True 时返回 True，否则返回 False。
pub fn exclusive_or(a: Bool, b: Bool) -> Bool {
  case a, b {
    True, False -> True
    False, True -> True
    _, _ -> False
  }
}
```

布尔值 `a` 和 `b` 可以用 `a && b`（两者都为 `True` 时结果为 `True`）或 `a || b`（任一为 `True` 时结果为 `True`）组合。如果 `a` 为 `True`，则 `!a` 为 `False`，反之亦然。[`gleam/bool`](https://hexdocs.pm/gleam_stdlib/gleam/bool.html) 模块还提供了其他操作布尔值的函数。

### 迭代

Gleam 没有 `for` 或 `while`，因此迭代必须通过[递归](/3ed/gleam-functions-and-control#recursion)来表达。例如，下面这个函数用于计算非负整数 `n` 的阶乘。

```gleam
/// n * (n-1) * (n-2) * ... * 1
pub fn factorial(n: Int) -> Int {
  case n {
    _ if n <= 0 -> 1
    _ -> n * factorial(n - 1)
  }
}
```

使用递归辅助函数来实现某个函数时，辅助函数会定义为顶层函数，而不是嵌套在另一个函数的函数体内。如果一个辅助函数主要是作为另一个函数的实现细节、而非供外部通用调用，就不要给它加上 `pub`。

```gleam
/// 返回将 n 拆分为非递减正整数序列的方案数。
/// 例如，count_all_partitions(5) 统计的是 5、1+4、2+3、1+1+3、1+2+2、1+1+1+2 和 1+1+1+1+1。
pub fn count_all_partitions(n: Int) -> Int {
  count_partitions(n, n)
}

/// 统计使用不超过 m 的部分凑出 n 的方案数，用于实现 count_all_partitions。
fn count_partitions(n: Int, m: Int) -> Int {
  case n {
    0 -> 1
    _ if n < 0 || m == 0 -> 0
    _ -> count_partitions(n - m, m) + count_partitions(n, m - 1)
  }
}
```

## 数据

和 Python 一样，Gleam 也有用于序列和字典的容器类型，同时支持[用户定义类型](/3ed/gleam-lists-and-data#custom-types)。但与 Python 不同的是，Gleam 对任何类型都没有提供值修改（mutation）操作，用户定义类型同样是不可变的（immutable）。

### 列表

Gleam 内置的 [`List` 类型](/3ed/sequences#列表)是由相同类型元素组成的链表（linked list）。列表可以用列表字面值（list literal）创建，即用方括号包裹一组表达式。如果两个列表长度相同且所有对应元素都相等，这两个列表就相等。

```gleam
let s = [1, 2, 2 + 1]
assert s == [1, 2, 3]
```

在列表字面值的右方括号前，可以写上 `..` 并跟一个表示列表其余部分的表达式。一个列表字面值中最多只能有一个 `..`，但跟在 `..` 后面的表达式可以是另一个列表字面值，或者任何求值结果为列表的表达式。

```gleam
let t = [4, 5, ..s]
let u = [3 + 3, ..[7, ..t]]
assert u == [6, 7, 4, 5, 1, 2, 3]
```

访问列表中的元素之前，必须先确认这些元素确实存在，这通常借助 `case` 表达式完成。`case` 表达式的所有模式合起来必须覆盖所有可能的列表形态。因此，任何试图访问特定索引处元素的程序，都必须同时交代列表元素不足时的处理方式。

[列表模式](/3ed/gleam-lists-and-data#list-patterns)（list pattern）与列表字面值语法相同，但目的恰恰相反：列表字面值用若干元素和（可选的）其余列表构造出新列表，而列表模式则为现有列表中的元素和（可选的）其余部分赋予名称。在下面的 `last_two` 示例中，`[a, b]` 匹配恰好包含两个元素的列表，并将 `a` 绑定到第一个元素、`b` 绑定到第二个元素；`[a]` 匹配恰好只有一个元素的列表，并将 `a` 绑定到那个唯一的元素；`[_, ..rest]` 则将 `rest` 绑定到首个元素之后剩余的列表，而首个元素本身不赋予名称。

```gleam
/// 返回整数列表最后两个元素之和。
/// 如果其中某个元素不存在，就用 default 替代。
fn last_two(s: List(Int), default: Int) -> Int {
  case s {
    [a, b] -> a + b
    [a] -> a + default
    [] -> default + default
    [_, ..rest] -> last_two(rest, default)
  }
}
```

跟在 `..` 后面的剩余列表名称也可以省略。下面 `first_two` 函数中的模式 `[a, b, ..]` 会匹配任何至少包含两个元素的列表。

```gleam
/// 返回整数列表前两个元素之和。
/// 如果其中某个元素不存在，就用 default 替代。
fn first_two(s: List(Int), default: Int) -> Int {
  case s {
    [a, b, ..] -> a + b
    [a] -> a + default
    [] -> default + default
  }
}
```

Gleam 标准库提供了[许多列表函数](https://hexdocs.pm/gleam_stdlib/gleam/list.html)，其中也包括与 Python 内置函数相对应的 [`map`](https://hexdocs.pm/gleam_stdlib/gleam/list.html#map)、[`filter`](https://hexdocs.pm/gleam_stdlib/gleam/list.html#filter)、[`all`](https://hexdocs.pm/gleam_stdlib/gleam/list.html#all)、[`any`](https://hexdocs.pm/gleam_stdlib/gleam/list.html#any) 和 [`length`](https://hexdocs.pm/gleam_stdlib/gleam/list.html#length)。Gleam 的 `map` 和 `filter` 都是将列表作为第一个参数、函数作为第二个参数。

```gleam
import gleam/list

/// 返回 s 中所有奇数元素翻倍后的列表。
fn double_each_odd(s: List(Int)) -> List(Int) {
  list.map(list.filter(s, fn(n) { n % 2 != 0 }), fn(n) { 2 * n })
}
```

**管道运算符**。Gleam 标准库中的函数通常把自己所操作的那类数据放在第一个参数的位置，因此列表函数的第一个参数都是列表。[管道运算符](/3ed/gleam-lists-and-data#pipelines)（pipe operator）`|>` 就是为了让一连串此类操作能够按照实际施加的顺序书写。管道表达式会把管道左侧的表达式作为第一个参数插入右侧表达式中，再对右侧表达式求值。[^pipe] 下例中的 [`drop`](https://hexdocs.pm/gleam_stdlib/gleam/list.html#drop) 函数会移除给定列表开头至多指定数量的元素，并返回剩余的列表。

```gleam
import gleam/list

/// 返回 s 中前 k 个元素之后所有偶数元素乘以 3 的列表。
fn triple_each_even_after(s: List(Int), k: Int) -> List(Int) {
  s
  |> list.drop(k)
  |> list.filter(fn(n) { n % 2 == 0 })
  |> list.map(fn(n) { 3 * n })
}
```

**泛型列表**。用小写的[类型变量](/3ed/gleam-functions-and-control#generic-functions)（type variable）来表示列表元素的类型，就能写出适用于任意类型列表的函数。例如，下面的 `alternating` 函数用来判断一个列表是否只由两个值交替组成：对某些值 `x` 和 `y`，形如 `[x, y, x, y, x, y, x, ...]`。

```gleam
fn alternating(s: List(a)) -> Bool {
  case s {
    [] -> True
    [x, _, z, ..] if x != z -> False
    [_, ..rest] -> alternating(rest)
  }
}
```

### 元组

[元组](/3ed/sequences#元组)将固定数量的元素组合在一起，这些元素可以有不同的类型。元组字面值是以 `#(` 开头、以 `)` 结尾、内部用逗号分隔各个表达式的表达式。元组中的元素可以按位置访问：`.0` 表示第一个元素，`.1` 表示第二个元素，依此类推。

```gleam
fn sum_squares(x: Int, y: Int) -> Int {
  let squares = #(x * x, y * y)
  squares.0 + squares.1
}
```

`let` 语句可以用元组模式（其语法与元组字面值相同）为元组中的元素赋予新名称。

```gleam
fn sum_squares(x: Int, y: Int) -> Int {
  let squares = #(x * x, y * y)
  let #(x2, y2) = squares
  x2 + y2
}
```

`case` 模式同样可以给元组里的值命名。元组的类型会逐一列出其元素的类型，因此 `#(Int, Int)` 表示包含两个整数的元组类型。在下面的 `show_fraction` 示例中，分数用一个包含分子和分母的元组来表示。

```gleam
import gleam/int

/// 将分数 (分子, 分母) 转换为字符串。
fn show_fraction(f: #(Int, Int)) -> String {
  case f {
    #(_, 0) -> "undefined"
    #(n, 1) -> int.to_string(n)
    #(n, d) -> int.to_string(n) <> "/" <> int.to_string(d)
  }
}

pub fn show_example() {
  assert show_fraction(#(3, 4)) == "3/4"
  assert show_fraction(#(5, 1)) == "5"
  assert show_fraction(#(2, 0)) == "undefined"
}
```

### Result

内置的 [`Result` 类型](/3ed/gleam-lists-and-data#results)有两个变体（variant）：`Ok` 和 `Error`。它用来表示某个过程的结果——该过程可能成功产生一个值（`Ok` 变体），也可能未能产生值（`Error` 变体）。`Ok` 和 `Error` 各自包含一个字段（field）：前者是产出的值，后者是代表所发生错误的值。如果错误本身不携带额外数据，它的字段类型就是 [`Nil`](/3ed/gleam-lists-and-data#nil)。

许多标准库函数都返回 `Result`。例如，[`list.first`](https://hexdocs.pm/gleam_stdlib/gleam/list.html#first) 函数返回列表的第一个元素，但由于列表可能是空的，它返回的是一个 `Result`。

```gleam
pub fn first(list: List(a)) -> Result(a, Nil)
```

`case` 表达式可以对 `Result` 的两个变体进行模式匹配（pattern matching），从而分别决定存在首个元素和不存在首个元素时该如何处理。

```gleam
/// 如果 result 中包含值，则返回该值；否则返回 default。
fn value_or(result: Result(Int, Nil), default: Int) -> Int {
  case result {
    Ok(value) -> value
    Error(Nil) -> default
  }
}
```

前面的 `first_two` 函数也可以借助 `value_or` 重写，为前两个元素——即 `s` 的第一个元素，以及丢弃 `s` 的首个元素后的第一个元素——提供默认值。

```gleam
fn first_two(s: List(Int), default: Int) -> Int {
  let a = s |> list.first |> value_or(default)
  let b = s |> list.drop(1) |> list.first |> value_or(default)
  a + b
}
```

标准库函数 [`result.unwrap`](https://hexdocs.pm/gleam_stdlib/gleam/result.html#unwrap) 的行为与 `value_or` 相同，但它适用于任意类型的 `Result`。

让每一个可能失败的函数都返回 `Result` 值，正是 Gleam 实现**基于值的错误处理**（value-based error handling）的方式；这也是 Go、Rust 等许多语言的通行做法。与之相对的是 Python 的**基于异常的错误处理**（exception-based error handling）：它允许编写 `s[0]` 这样可能失败的操作（因为 `s` 可能为空），而且不强制要求显式处理错误。

### 字典

字典用于存放键值对。Gleam 的 [`Dict` 类型](https://hexdocs.pm/gleam_stdlib/gleam/dict.html)不保证键值对的存储顺序，但支持根据键高效地查找对应的值。

空字典由 [`dict.new`](https://hexdocs.pm/gleam_stdlib/gleam/dict.html#new) 创建，并可以用 [`dict.insert`](https://hexdocs.pm/gleam_stdlib/gleam/dict.html#insert) 添加条目。非空字典可以由 [`dict.from_list`](https://hexdocs.pm/gleam_stdlib/gleam/dict.html#from_list) 从键值对元组列表创建。根据键获取值的函数是 [`dict.get`](https://hexdocs.pm/gleam_stdlib/gleam/dict.html#get)，它返回一个 `Result`。

```gleam
pub fn from_list(list: List(#(k, v))) -> Dict(k, v)

pub fn get(from: Dict(k, v), get: k) -> Result(v, Nil)
```

下面的 `invert` 函数会建立一个从 `f` 的每个输出映射回其输入的字典，然后返回一个函数，用于根据输出反查输入。如果传入的是 `f` 在 `inputs` 上从未产生过的输出，结果就是 `Error`。

```gleam
import gleam/dict
import gleam/list

/// 返回 f 在 inputs 对应输出上的反函数：
/// 对 inputs 中的每个 x，都有 invert(f, inputs)(f(x)) == Ok(x)。
pub fn invert(f: fn(a) -> b, inputs: List(a)) -> fn(b) -> Result(a, Nil) {
  let inverse = dict.from_list(list.map(inputs, fn(x) { #(f(x), x) }))
  fn(y) { dict.get(inverse, y) }
}

pub fn invert_example() {
  let sqrt = invert(fn(x) { x * x }, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  assert sqrt(49) == Ok(7)
  assert sqrt(50) == Error(Nil)
}
```

### 代数数据类型

**积类型**（product type）通过组合其他类型的值来构建新类型。像 `#(Int, Int)` 这样的元组类型就是积类型：它的每个值都同时包含一个整数和另一个整数。**和类型**（sum type）则通过在若干备选项中择一来构建新类型。`Result` 就是和类型：它的每个值要么是 `Ok`，要么是 `Error`。由这两种方式构造出来的类型称为**代数数据类型**（algebraic data type）。

[用户定义类型](/3ed/gleam-lists-and-data#custom-types)通过 `type` 语句创建，其中列出一个或多个变体。每个变体都有一个首字母大写的名称，以及（可选的）若干字段；每个字段都有类型，还可以带一个可选的名称。Gleam 中的**字段**与 Python 中的**实例属性**很相似。变体的名称同时也是它的构造函数：一个接收各字段作为参数并返回该类型值的函数。用户定义类型的每个值都称为一条[记录](/3ed/gleam-lists-and-data#records)（record）。

举个例子，假设系统的用户需要提供邮箱地址或电话号码（或者两者都提供）。下面的 `User` 类型描述了一个包含姓名、邮箱地址和电话号码的用户。标准库中的 [`Option` 类型](https://hexdocs.pm/gleam_stdlib/gleam/option.html)是一个有两个变体的和类型：有值时为 `Some(value)`，无值时为 `None`。

```gleam
import gleam/option.{type Option}

pub type User {
  User(name: String, email: Option(String), phone: Option(Int))
}
```

不过，这个类型并没有强制执行「用户必须有邮箱或电话（或两者都有）」这一约束。表达式 `User("Oski", None, None)` 仍然可以创建一个两者皆无的用户。

将积类型与和类型结合起来使用，就能把「既无邮箱又无电话的用户」变成一类类型检查错误（type checking violation）——也就是在程序运行前就会被捕获的错误。下面，`Contact` 是一个包含三个变体的和类型，每个变体本身则是其字段的积；`User` 组合了姓名与 `Contact`，而每个 `Contact` 必定包含邮箱地址、电话号码，或两者兼具。

```gleam
pub type Contact {
  EmailOnly(email: String)
  PhoneOnly(phone: Int)
  Both(email: String, phone: Int)
}

pub type User {
  User(name: String, contact: Contact)
}
```

只有一个变体的类型，其字段可以通过[点表达式](/3ed/gleam-lists-and-data#record-accessors)直接访问。例如，对名为 `user` 的 `User` 记录，`user.contact` 就是它的 `Contact` 字段。`case` 模式则会为每个变体的字段（类似于 Python 的属性）[赋予局部名称](/3ed/gleam-lists-and-data#record-pattern-matching)。在下面的 `contact` 函数中，[备选模式](/3ed/gleam-functions-and-control#alternative-patterns) `EmailOnly(e) | Both(e, _)` 会把 `EmailOnly` 或 `Both` 中的邮箱地址命名为 `e`。

```gleam
import gleam/int

/// 返回可用于联系用户的链接。
pub fn contact(user: User) -> String {
  case user.contact {
    EmailOnly(e) | Both(e, _) -> "mailto:" <> e
    PhoneOnly(n) -> "tel:" <> int.to_string(n)
  }
}

pub fn contact_example() {
  let oski = User("Oski", EmailOnly("oski@berkeley.edu"))
  assert contact(oski) == "mailto:oski@berkeley.edu"
}
```

多变体类型的字段同样可以通过点表达式访问。如果某个字段存在于所有变体中，就可以在该类型的任意记录上直接访问它；但如果某个字段只存在于部分变体中（例如本例中的 `email: String`），那么点表达式必须位于已经匹配到对应变体的 `case` 分支内。模式 `EmailOnly(..)` 无需给字段命名就能匹配任意 `EmailOnly` 值，而 [`as c`](/3ed/gleam-lists-and-data#pattern-aliases) 则会把匹配到的整个值命名为 `c`。在 `EmailOnly` 和 `Both` 分支内，`c.email` 是邮箱地址；在 `PhoneOnly` 分支内，`c.phone` 是电话号码，但访问 `c.email` 会触发类型检查错误。

```gleam
pub fn contact(user: User) -> String {
  case user.contact {
    EmailOnly(..) as c -> "mailto:" <> c.email
    Both(..) as c -> "mailto:" <> c.email
    PhoneOnly(..) as c -> "tel:" <> int.to_string(c.phone)
  }
}
```

**类型变量**。`type` 定义中可以使用小写单词（通常只是一个字母）作为类型变量，它代表任意类型，用来表明同一个类型会出现在多个位置。例如，一棵树由一个标签和一个分支列表组成，而叶节点就是分支列表为空的树；所有标签的类型必须一致，但可以是任意类型。这一定义可以通过如下的 `Tree` 类型表达：

```gleam
pub type Tree(a) {
  Tree(label: a, branches: List(Tree(a)))
}
```

为了方便起见，我们可以引入一个 `leaf` 函数来返回没有分支的 `Tree`。这里同样使用类型变量，以表明输入标签的类型决定了所得树标签的类型。

```gleam
pub fn leaf(label: a) -> Tree(a) {
  Tree(label, [])
}
```

于是，下图所示结构的 `Tree` 可以构造为 `Tree(1, [Tree(2, [leaf(3), leaf(4)]), Tree(5, [leaf(6)])])`。

![树 Tree(1, [Tree(2, [Tree(3, []), Tree(4, [])]), Tree(5, [Tree(6, [])])]) 的结构图](/3ed/img/ca7bc152fc7c9276bdfd987bc75dda86.svg)

`sum_labels` 函数返回一棵整数树中所有标签之和。

```gleam
import gleam/int
import gleam/list

/// 返回整数树中所有标签之和。
pub fn sum_labels(t: Tree(Int)) -> Int {
  t.label + int.sum(list.map(t.branches, sum_labels))
}
```

如果树有多个节点，`remove_leaf` 函数会返回移除最左侧叶节点后的 `Tree`。

```gleam
/// 返回移除最左侧叶节点后的新树；如果本身就是叶节点，则保持不变。
pub fn remove_leaf(tree: Tree(a)) -> Tree(a) {
  case tree {
    Tree(label, [Tree(_, []), ..rest]) -> Tree(label, rest)
    Tree(label, [first, ..rest]) -> Tree(label, [remove_leaf(first), ..rest])
    Tree(_, []) -> tree
  }
}
```

模式 `[Tree(_, []), ..rest]` 在列表模式里嵌套了一个记录模式：它匹配首个元素为叶节点的分支列表，并将之后的分支命名为 `rest`。`case` 的各个匹配项会按顺序尝试匹配，因此只有当树的第一条分支不是叶节点时，才会进入第二个匹配项，此时 `remove_leaf` 会转而移除第一条分支的最左侧叶节点。没有分支的树不会匹配前两个匹配项，因此会原样返回。

对上面那棵树应用 `remove_leaf` 会移除标签为 3 的叶节点，得到 `Tree(1, [Tree(2, [leaf(4)]), Tree(5, [leaf(6)])])`。

![树 Tree(1, [Tree(2, [Tree(4, [])]), Tree(5, [Tree(6, [])])]) 的结构图](/3ed/img/20a6f14f7c8b7cf6fd99eb4efbaf98d5.svg)

[^pipe]: 如果想把左侧的值插入到第一个参数以外的位置，可以在右侧使用下划线作为[占位符](https://tour.gleam.run/functions/function-captures/)。例如，`2 |> int.subtract(10, _)` 会求值为 `int.subtract(10, 2)`，结果是 8；而 `2 |> int.subtract(10)` 会求值为 `int.subtract(2, 10)`，结果是 -8。
