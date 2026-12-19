---
source: https://composingprograms.com/3ed/higher-order-functions
sourceTitle: 1.6 Higher-Order Functions
---

# 1.6 高阶函数

> 视频：[Higher-Order Functions](https://www.youtube.com/watch?v=UlXvz-34Me0)

我们已经看到，函数描述的是不依赖具体参数值的复合运算。也就是说，在 `square` 中：

```python
>>> def square(x):
        return x * x
```

我们谈论的并不是某个特定数的平方，而是求任意一个数平方的方法。当然，我们也可以根本不定义这个函数，每次都直接写这样的表达式：

```python
>>> 3 * 3
9
>>> 5 * 5
25
```

自始至终都不显式提到 `square`。对于像 `square` 这样简单的计算，这么做还勉强应付得来；但换作 `abs` 或 `fib` 这类更复杂的例子，就会变得非常繁琐。总的来说，缺少函数定义会迫使我们始终停留在语言自带的基本运算（在这里就是乘法）这一层面上工作，而无法使用函数抽象。我们的程序虽然能算出平方值，但语言本身却无法表达「平方」这个概念。

一门强大的编程语言应当具备这样一种能力：给常见的模式赋予名称，借此构建抽象，然后直接通过这些名称来工作。函数就提供了这种能力。正如接下来的例子所示，有些常见的编程模式会在代码中反复出现，只不过每次搭配的是不同的函数。我们同样可以通过给这些模式命名，把它们抽象出来。

为了将某些通用模式表达成具名概念，我们需要构造能够接收其他函数作为参数，或者将函数作为值返回的函数。操作函数的函数称为**高阶函数**（higher-order function）。本节将展示高阶函数如何充当强大的抽象机制，极大增强语言的表达能力。

## 函数作为参数

先来看下面三个函数，它们都用来计算求和。第一个函数 `sum_naturals` 计算从 1 到 `n` 的自然数之和：

```python
>>> def sum_naturals(n):
        total, k = 0, 1
        while k <= n:
            total = total + k
            k = k + 1
        return total

>>> sum_naturals(100)
5050
```

第二个函数 `sum_cubes` 计算从 1 到 `n` 的自然数立方之和：

```python
>>> def sum_cubes(n):
        total, k = 0, 1
        while k <= n:
            total = total + k * k * k
            k = k + 1
        return total

>>> sum_cubes(100)
25502500
```

第三个函数 `pi_sum` 计算下面这个级数各项之和：

$$
\frac{8}{1 \cdot 3} + \frac{8}{5 \cdot 7} + \frac{8}{9 \cdot 11} + \dots
$$

它会（非常缓慢地）收敛到 $\pi$。

```python
>>> def pi_sum(n):
        total, k = 0, 1
        while k <= n:
            total = total + 8 / ((4*k-3) * (4*k-1))
            k = k + 1
        return total

>>> pi_sum(100)
3.1365926848388144
```

这三个函数显然共享同一个底层模式。它们绝大部分内容都一模一样，唯一不同的地方在于函数名，以及那个用来计算待累加项、包含 `k` 的表达式。我们其实可以把同一个模板里的空位填上，从而生成这三个函数：

```text
def <name>(n):
    total, k = 0, 1
    while k <= n:
        total = total + <term>(k)
        k = k + 1
    return total
```

出现如此明显的公共模式，说明背后正隐藏着一个值得提炼出来的有用抽象。这些函数本质上都是对一系列项求和。作为程序设计者，我们希望语言足够强大，能让我们直接写出一个表达「求和」本身概念的函数，而不是只能编写一个个计算特定总和的函数。在 Python 中，我们很容易做到这一点：把上面这个公共模板里的「空位」变成形式参数。

在下面的例子中，`summation` 接收两个参数：上界 `n`，以及用来计算第 k 项的函数 `term`。我们可以像调用任何其他函数一样使用 `summation`，它非常简洁地表达了求和这一概念。请花点时间单步执行下面的示例，留意把 `cube` 绑定到局部名称 `term` 后，程序是如何正确算出 `1*1*1 + 2*2*2 + 3*3*3 = 36` 的。为了节省空间，这个示例中不再需要的帧会被移除。

```py tutor step=3 cumulative=false
def summation(n, term):
    total, k = 0, 1
    while k <= n:
        total = total + term(k)
        k = k + 1
    return total

def cube(x):
    return x*x*x

def sum_cubes(n):
    return summation(n, cube)

result = sum_cubes(3)
```

借助一个直接返回其参数的 `identity` 函数，我们同样可以用这个 `summation` 函数来计算自然数之和。

```python
>>> def summation(n, term):
        total, k = 0, 1
        while k <= n:
            total = total + term(k)
            k = k + 1
        return total

>>> def identity(x):
        return x

>>> def sum_naturals(n):
        return summation(n, identity)

>>> sum_naturals(10)
55
```

`summation` 函数也可以直接调用，不必为某个特定数列再专门定义一个新函数。

```python
>>> summation(10, square)
385
```

我们还可以用 `summation` 抽象来重新定义 `pi_sum`，只需先定义一个计算每一项的函数 `pi_term`。传入参数 `1e6`（即 $1 \times 10^6 = 1000000$ 的简写），就能得到相当接近 $\pi$ 的近似值。

```python
>>> def pi_term(x):
        return 8 / ((4*x-3) * (4*x-1))

>>> def pi_sum(n):
        return summation(n, pi_term)

>>> pi_sum(1e6)
3.141592153589902
```

## 函数作为通用方法

前面我们引入用户定义函数，是为了把数值运算的模式抽象出来，使它们不依赖于所涉及的具体数字。借助高阶函数，我们开始见到一种更强大的抽象：有些函数能够表达通用的计算方法，而不依赖于它们所调用的具体函数。

尽管函数含义在概念上有了这样的扩展，但我们用于描述调用表达式求值过程的环境模型无需任何修改，就能自然地推广到高阶函数的情形。将用户定义函数施加于某些参数时，会在一个新的局部帧中把形式参数绑定到这些参数的值（这些值本身可以是函数）。

来看下面这个例子，它实现了一个通用的迭代改进（iterative improvement）方法，并用它计算[黄金分割比](https://www.geom.uiuc.edu/~demo5337/s97b/art.htm)。黄金分割比常称作「phi」或 $\phi$，它是一个接近 1.6 的数，频繁出现在自然界、艺术和建筑中。它恰好等于自己的倒数加 1：$\phi = 1 + \frac{1}{\phi}$。

迭代改进算法从方程解的一个猜测值 `guess` 出发，反复施加 `update` 函数来改进这个猜测，同时调用 `close` 比较函数来判断当前 `guess` 是否已经「足够接近」，可以视作正确答案。

```python
>>> def improve(update, close, guess=1):
        while not close(guess):
            guess = update(guess)
        return guess
```

`improve` 函数是重复改进过程的通用表达。它并没有指明正在解决什么问题：这些细节全部交给了作为参数传入的 `update` 和 `close` 函数。

黄金分割比有两条广为人知的性质：反复取任意正数的倒数并加 1 可以收敛到它；而且它的平方比它本身大 1。我们可以把这两条性质写成函数，交给 `improve` 使用。

```python
>>> def golden_update(guess):
        return 1/guess + 1

>>> def square_close_to_successor(guess):
        return approx_eq(guess * guess, guess + 1)
```

上面我们调用了 `approx_eq`，它应当在两个参数近似相等时返回 `True`。要实现 `approx_eq`，只需将两数之差的绝对值与一个很小的容差（tolerance）值比较即可。

```python
>>> def approx_eq(x, y, tolerance=1e-15):
        return abs(x - y) < tolerance
```

用 `golden_update` 和 `square_close_to_successor` 作为参数调用 `improve`，就能算出黄金分割比的一个有限近似值。

```python
>>> improve(golden_update, square_close_to_successor)
1.6180339887498951
```

逐步跟踪求值过程，就能看清这个结果是如何算出来的。首先，系统会为 `improve` 创建一个局部帧，并在其中建立 `update`、`close` 和 `guess` 的绑定。在 `improve` 的函数体内，名称 `close` 绑定到了 `square_close_to_successor`，随后它会以 `guess` 的初始值为参数被调用。继续跟踪剩下的步骤，看看计算黄金分割比的过程是如何展开的。

```py tutor step=6 cumulative=false
def improve(update, close, guess=1):
    while not close(guess):
        guess = update(guess)
    return guess

def golden_update(guess):
    return 1/guess + 1

def square_close_to_successor(guess):
    return approx_eq(guess * guess,
                     guess + 1)

def approx_eq(x, y, tolerance=1e-3):
    return abs(x - y) < tolerance

phi = improve(golden_update,
              square_close_to_successor)
```

这个例子体现了计算机科学中两个紧密相关的重要思想。第一，命名和函数让我们能够把大量复杂性抽象掉。尽管这里的每个函数定义都十分简单，但求值过程启动的计算过程却相当精巧。第二，正因为 Python 语言拥有一套极其通用的求值规则，我们才能把小组件组合成复杂的计算过程。理解程序的解释过程，能让我们检查并验证自己构建出来的过程。

和往常一样，我们这个新的通用方法 `improve` 也需要一个测试来验证正确性。黄金分割比恰好能充当这样的测试，因为它有精确的闭式解，我们可以拿它与迭代结果进行比对。

```python
>>> from math import sqrt
>>> phi = 1/2 + sqrt(5)/2
>>> def improve_test():
        approx_phi = improve(golden_update, square_close_to_successor)
        assert approx_eq(phi, approx_phi), 'phi differs from its approximation'

>>> improve_test()
```

对于这个测试来说，没有消息就是好消息：`assert` 语句顺利执行后，`improve_test` 返回 `None`。

## 定义函数（三）：嵌套定义

上面的例子展示了将函数作为参数传递能如何显著增强编程语言的表达能力。每个通用概念或方程都能对应到一个独立的短函数。不过，这种做法也有一个副作用：全局帧里会堆满各种小函数的名称，而且这些名称必须互不相同。另一个问题是，我们会受到函数签名的限制：作为参数传给 `improve` 的 `update` 函数必须只接收一个参数。嵌套函数定义可以同时解决这两个问题，不过它也要求我们进一步充实环境模型。

来看一个新问题：计算一个数的平方根。在编程语言中，「square root」通常缩写为 `sqrt`。反复施加下面这个更新步骤，就会收敛到 `a` 的平方根：

```python
>>> def average(x, y):
        return (x + y)/2

>>> def sqrt_update(x, a):
        return average(x, a/x)
```

这个接收两个参数的更新函数与 `improve` 并不兼容（它接收两个参数，而不是一个），而且它只做单次更新，而我们真正想要的是通过反复更新求出平方根。同时解决这两个问题的办法，就是把函数定义放进另一个函数定义的函数体内。

```python
>>> def sqrt(a):
        def sqrt_update(x):
            return average(x, a/x)
        def sqrt_close(x):
            return approx_eq(x * x, a)
        return improve(sqrt_update, sqrt_close)
```

与局部赋值一样，局部 `def` 语句只影响当前的局部帧。这些函数只在 `sqrt` 求值期间处于作用域内。按照我们的求值规则，在 `sqrt` 被调用之前，这些局部 `def` 语句甚至不会被执行。

### 词法作用域

局部定义的函数也可以访问定义它时所在作用域中的名称绑定。在这个例子中，`sqrt_update` 引用了名称 `a`，而 `a` 正是外层函数 `sqrt` 的形式参数。这种在嵌套定义之间共享名称的规则称为**词法作用域**（lexical scoping）。关键在于：内部函数能够访问的是**定义**它时所处环境中的名称（而非**调用**它时的环境）。

为了支持词法作用域，我们需要对环境模型做两条扩展。

1. 每个用户定义函数都有一个父环境（parent environment）：即定义该函数时所处的环境。
2. 当用户定义函数被调用时，为它创建的局部帧以这个父环境作为父级。

在 `sqrt` 之前，所有函数都是在全局环境中定义的，所以它们的父环境都是同一个：全局环境。相比之下，当 Python 执行 `sqrt` 中的前两条 `def` 语句时，创建的函数会关联到一个局部环境。在下面这个调用中：

```python
>>> sqrt(256)
16.0
```

环境会先添加一个 `sqrt` 的局部帧，然后执行 `sqrt_update` 和 `sqrt_close` 的 `def` 语句。

```py tutor step=7 cumulative=false
def average(x, y):
    return (x + y)/2

def improve(update, close, guess=1):
    while not close(guess):
        guess = update(guess)
    return guess

def approx_eq(x, y, tolerance=1e-3):
    return abs(x - y) < tolerance

def sqrt(a):
    def sqrt_update(x):
        return average(x, a/x)
    def sqrt_close(x):
        return approx_eq(x * x, a)
    return improve(sqrt_update, sqrt_close)

result = sqrt(256)
```

从现在开始，我们在环境图中会为每个函数值加上一个新标注：**父帧**（parent）。函数值的父帧，就是定义该函数时所在环境中的第一个帧；没有标注父帧的函数，都是在全局环境中定义的。调用用户定义函数时，新创建的帧会沿用该函数的父帧。

接着，名称 `sqrt_update` 会解析为这个新定义的函数，并作为参数传给 `improve`。在 `improve` 的函数体内，我们必须把 `update` 函数（它绑定到了 `sqrt_update`）施加于初始猜测值 `x = 1`。这次调用会为 `sqrt_update` 创建一个环境：它以一个仅包含 `x` 的局部帧开头，但其父帧 `sqrt` 中仍然保存着 `a` 的绑定。

```py tutor step=14 cumulative=false
def average(x, y):
    return (x + y)/2

def improve(update, close, guess=1):
    while not close(guess):
        guess = update(guess)
    return guess

def approx_eq(x, y, tolerance=1e-3):
    return abs(x - y) < tolerance

def sqrt(a):
    def sqrt_update(x):
        return average(x, a/x)
    def sqrt_close(x):
        return approx_eq(x * x, a)
    return improve(sqrt_update, sqrt_close)

result = sqrt(256)
```

这个求值过程中最关键的一步，就是把 `sqrt_update` 自身的父帧传递给调用 `sqrt_update` 时创建的帧。这个帧同样被标注为 `[parent=f1]`。

**扩展环境**。一个环境可以由任意长度的帧链构成，并且总是以全局帧结尾。在 `sqrt` 这个例子之前，环境最多只有两个帧：一个局部帧和全局帧。通过嵌套 `def` 语句调用定义在其他函数内部的函数，就能形成更长的帧链。这次调用 `sqrt_update` 的环境就由三个帧组成：局部的 `sqrt_update` 帧、定义 `sqrt_update` 时的 `sqrt` 帧（标为 `f1`），以及全局帧。

`sqrt_update` 函数体中的返回表达式就是沿着这条帧链找到 `a` 的值的。查找一个名称时，会返回当前环境中绑定到该名称的第一个值。Python 先在 `sqrt_update` 帧中查找，没有找到 `a`；接着去父帧 `f1` 中查找，于是找到了绑定到 256 的 `a`。

由此，我们获得了 Python 中词法作用域的两个主要优点：

- 局部函数的名称不会干扰定义它的函数外部的名称，因为局部函数名绑定在定义它时的当前局部环境中，而不是全局环境中。
- 局部函数可以访问外层函数的环境，因为执行局部函数的函数体时，所处的环境正是在定义该函数时的环境基础上扩展出来的。

`sqrt_update` 函数随身携带了一份数据：它在定义环境中引用的 `a` 的值。正因为它们用这种方式「封闭」了环境信息，局部定义的函数通常被称为**闭包**（closure）。

## 函数作为返回值

> 视频：[Functions as Return Values](https://www.youtube.com/watch?v=Q9ztlG4ezVs)

如果创建的函数本身就能返回函数作为结果，程序的表达能力还会更上一层楼。支持词法作用域的编程语言有一个重要特性：局部定义的函数在被返回时，依然保留着它的父环境。下面这个例子说明了这个特性有多实用。

一旦定义了很多简单函数，函数**复合**（composition）就是一种很自然地应该纳入编程语言的组合方法。也就是说，给定两个函数 `f(x)` 和 `g(x)`，我们可能想定义 `h(x) = f(g(x))`。利用现有工具就能定义函数复合：

```python
>>> def compose1(f, g):
        def h(x):
            return f(g(x))
        return h
```

下面这个例子的环境图展示了，即使存在重名冲突，名称 `f` 和 `g` 依然能被正确解析。

```py tutor
def square(x):
    return x * x

def successor(x):
    return x + 1

def compose1(f, g):
    def h(x):
        return f(g(x))
    return h

def f(x):
    """不会被调用。"""
    return -x

square_successor = compose1(square, successor)
result = square_successor(12)
```

`compose1` 里的 `1` 表示被复合的函数都只接收一个参数。这种命名约定并不是由解释器强制要求的，`1` 只是函数名的一部分。

到了这里，我们开始体会到先前费心精确定义计算的环境模型所带来的回报：要解释以这种方式返回函数的能力，环境模型根本不需要做任何修改。

## 示例：牛顿法

> 视频：[Newton's Method](https://www.youtube.com/watch?v=zJlcbEOw1VU)

下面这个较长的示例将展示函数返回值与局部定义如何相互配合，简洁地表达通用思想。我们要实现一个广泛应用于机器学习、科学计算、硬件设计和最优化领域的算法。

牛顿法是一种经典的迭代方法，用来寻找数学函数中使返回值为 0 的参数。这些值称为函数的**零点**（zero）。求一个函数的零点，往往等价于解决另一个我们关心的问题，比如计算平方根。

开始之前先说一句动机：我们很容易把「会算平方根」当成理所当然的事。不光是 Python，你的手机、浏览器、袖珍计算器都能帮你算出来。但学习计算机科学的一部分内容，正是理解这些量究竟是如何算出来的；而且这里介绍的通用方法适用范围很广，可以用来求解大量 Python 没有内置的方程。

牛顿法是一种迭代改进算法：对于任何**可微**（differentiable）函数——也就是在任意一点都能用一条直线来近似的函数——它都能不断改进对零点的猜测。牛顿法就是沿着这些线性近似来寻找函数零点的。

想象一条经过点 $(x, f(x))$、且与函数 $f(x)$ 的曲线在该点具有相同斜率的直线。这样的直线称为**切线**（tangent），它的斜率称为 $f$ 在 $x$ 处的**导数**（derivative）。

这条直线的斜率等于函数值变化量与参数变化量之比。因此，将 $x$ 减去 $f(x)$ 除以斜率所得的量，就能得到这条切线与横轴（$y = 0$）相交时的参数值。

![](/3ed/img/newton-c5c0c192a3d3e38dcb70cfc9336974ee.png)

对于函数 `f` 和它的导数 `df`，`newton_update` 表达了沿着这条切线走到横轴交点（函数值为 0 处）的计算过程。

```python
>>> def newton_update(f, df):
        def update(x):
            return x - f(x) / df(x)
        return update
```

最后，我们可以借助 `newton_update`、`improve` 算法，以及一个判断 $f(x)$ 是否接近 0 的比较函数，来定义 `find_zero` 函数。

```python
>>> def find_zero(f, df):
        def near_zero(x):
            return approx_eq(f(x), 0)
        return improve(newton_update(f, df), near_zero)
```

### 计算方根

借助牛顿法，我们可以计算任意 $n$ 次方根。$a$ 的 $n$ 次方根指的是这样的数 $x$：将 $n$ 个 $x$ 连乘等于 $a$，即 $x \cdot x \cdot \dots \cdot x = a$。例如：

- 64 的平方根（二次方根）是 8，因为 $8 \cdot 8 = 64$。
- 64 的立方根（三次方根）是 4，因为 $4 \cdot 4 \cdot 4 = 64$。
- 64 的六次方根是 2，因为 $2 \cdot 2 \cdot 2 \cdot 2 \cdot 2 \cdot 2 = 64$。

结合下面两条观察，就能用牛顿法求方根：

- 64 的平方根（写作 $\sqrt{64}$）是满足 $x^2 - 64 = 0$ 的值 $x$
- 更一般地，$a$ 的 $n$ 次方根（写作 $\sqrt[n]{a}$）是满足 $x^n - a = 0$ 的值 $x$

只要能找到函数 $x^n - a$ 的零点（即求得后一个方程的解），我们就能算出 $n$ 次方根。画出 $a$ 为 64、$n$ 分别取 2、3 和 6 时的曲线，就能直观地看到这种关系。

![](/3ed/img/curves-ba850b8116c401136155fa92a30a3379.png)

> 视频：[Iterative Improvement](https://www.youtube.com/watch?v=71Vp90zsSds)

> 视频：[Implementing Newton's Method](https://www.youtube.com/watch?v=OtNBPOKpB30)

我们先通过定义 `f` 和它的导数 `df` 来实现 `square_root_newton`。这里用到微积分里的一个结论：$f(x) = x^2 - a$ 的导数是线性函数 $df(x) = 2x$。

```python
>>> def square_root_newton(a):
        def f(x):
            return x * x - a
        def df(x):
            return 2 * x
        return find_zero(f, df)

>>> square_root_newton(64)
8.0
```

推广到任意 $n$ 次方根，我们计算 $f(x) = x^n - a$ 及其导数 $df(x) = n \cdot x^{n-1}$。

```python
>>> def power(x, n):
        """返回 n 个 x 相乘的结果 x * x * x * ... * x。"""
        product, k = 1, 0
        while k < n:
            product, k = product * x, k + 1
        return product

>>> def nth_root_of_a(n, a):
        def f(x):
            return power(x, n) - a
        def df(x):
            return n * power(x, n-1)
        return find_zero(f, df)

>>> nth_root_of_a(2, 64)
8.0
>>> nth_root_of_a(3, 64)
4.0
>>> nth_root_of_a(6, 64)
2.0
```

以上所有计算的近似误差，都可以通过把 `approx_eq` 中的 `tolerance` 调小来进一步降低。

在自己尝试牛顿法时需要注意，它并不总是收敛的。`improve` 的初始猜测值必须离零点足够近，而且函数本身也必须满足若干条件。尽管有这个局限，牛顿法依然是求解可微方程的一种极其强大的通用计算方法。现代计算机中用于计算对数和大整数除法的超快算法，就采用了它的各种变体。

## 柯里化

> 视频：[Currying](https://www.youtube.com/watch?v=6HMa5hfhRVc)

我们可以用高阶函数把一个接收多个参数的函数，转换成一串各自只接收单个参数的函数。更具体地说，给定一个函数 `f(x, y)`，我们可以定义一个函数 `g`，使得 `g(x)(y)` 等价于 `f(x, y)`。这里的 `g` 是一个高阶函数，它接收单个参数 `x`，返回另一个接收单个参数 `y` 的函数。这种变换称为**柯里化**（currying）。

举个例子，我们可以定义 `pow` 函数的柯里化版本：

```python
>>> def curried_pow(x):
        def h(y):
            return pow(x, y)
        return h

>>> curried_pow(2)(3)
8
```

像 Haskell 这样的编程语言只允许函数接收单个参数，因此程序员必须把所有多参数过程都柯里化。而在 Python 这样更通用的语言中，当我们需要一个只接收单个参数的函数时，柯里化同样非常有用。比如，**映射**（map）模式会把一个单参数函数施加于一组序列值上。后面的章节会看到更通用的映射模式示例，现在我们先用一个函数来实现它：

```python
>>> def map_to_range(start, end, f):
        while start < end:
            print(f(start))
            start = start + 1
```

我们可以配合使用 `map_to_range` 和 `curried_pow` 来计算 2 的前十个幂（从 $2^0$ 到 $2^9$），而不必为此专门写一个函数：

```python
>>> map_to_range(0, 10, curried_pow(2))
1
2
4
8
16
32
64
128
256
512
```

同样，我们也能用这两个函数去计算其他底数的幂。柯里化让我们不必为每一个想算幂的数都单独写一个函数。

上面的例子里，是我们手动对 `pow` 做了柯里化变换才得到 `curried_pow`。其实我们也可以定义函数来自动完成柯里化，以及它的逆变换——**反柯里化**（uncurrying）：

```python
>>> def curry2(f):
        """返回给定双参数函数的柯里化版本。"""
        def g(x):
            def h(y):
                return f(x, y)
            return h
        return g

>>> def uncurry2(g):
        """返回给定柯里化函数的双参数版本。"""
        def f(x, y):
            return g(x)(y)
        return f

>>> pow_curried = curry2(pow)
>>> pow_curried(2)(5)
32
>>> map_to_range(0, 10, pow_curried(2))
1
2
4
8
16
32
64
128
256
512
```

`curry2` 函数接收双参数函数 `f`，返回单参数函数 `g`。将 `g` 施加于参数 `x` 时，它会返回单参数函数 `h`；再将 `h` 施加于 `y` 时，就会调用 `f(x, y)`。因此，`curry2(f)(x)(y)` 等价于 `f(x, y)`。`uncurry2` 函数则是柯里化的逆变换，因此 `uncurry2(curry2(f))` 等价于 `f`。

```python
>>> uncurry2(pow_curried)(2, 5)
32
```

## Lambda 表达式

> 视频：[Lambda Expressions](https://www.youtube.com/watch?v=vCeNq_P3akI)

到目前为止，每次想定义一个新函数，我们都必须给它起个名称。但对于其他类型的表达式，我们并不需要把中间值关联到某个名称上。也就是说，我们可以直接计算 `a*b + c*d`，而不必给子表达式 `a*b`、`c*d` 或整个表达式命名。在 Python 中，我们可以使用 `lambda` 表达式随时随地创建函数值，它会求值为一个没有名称的函数。lambda 表达式求值得到的函数，函数体只能包含单个返回表达式，不允许出现赋值语句和控制语句。

```python
>>> def compose1(f, g):
        return lambda x: f(g(x))
```

我们可以把 `lambda` 表达式的结构对照成一句自然语言来理解：

```text
lambda            x            :          f(g(x))
"接收 x 并返回 f(g(x)) 的函数"
```

lambda 表达式求值的结果称为 lambda 函数。它本身没有固有的名称（因此 Python 会把它的名称打印成 `<lambda>`），除此之外，它的行为与任何其他函数完全一样。

```python
>>> s = lambda x: x * x
>>> s
<function <lambda> at 0xf3f490>
>>> s(12)
144
```

在环境图中，lambda 表达式的结果同样是一个函数，用希腊字母 λ（lambda）来标识。借助 lambda 表达式，我们之前的复合函数示例可以写得相当紧凑。

```py tutor
def compose1(f, g):
    return lambda x: f(g(x))

f = compose1(lambda x: x * x,
             lambda y: y + 1)
result = f(12)
```

有些程序员觉得使用 lambda 表达式创建的匿名函数更简短、更直接。然而，复合的 `lambda` 表达式尽管短小，可读性却出了名地差。下面这个定义虽然正确，但许多程序员很难一眼看懂。

```python
>>> compose1 = lambda f,g: lambda x: f(g(x))
```

一般来说，Python 风格更推荐显式的 `def` 语句而非 `lambda` 表达式，但在需要把简单函数作为参数或返回值传递时，也允许使用它们。

这类风格规则只是建议，你可以按自己喜欢的方式编程。不过，写程序时不妨想想以后可能会读你代码的人。能把程序写得更容易理解，也是在帮他们一个忙。

**lambda** 这个术语来自一段历史意外——源于手写数学记号与早期排版系统限制之间的不兼容。

> > 用 lambda 来引入过程或函数看起来可能有点古怪。这个记号要追溯到 Alonzo Church，他在 1930 年代最初使用的是「帽号」，把平方函数写作「ŷ . y × y」。但无奈的排版工人把帽号挪到了形参左边，还把它改成了大写希腊字母 lambda：「Λy . y × y」；后来大写的 lambda 又变成了小写，于是我们如今在数学书里看到的是「λy . y × y」，在 Lisp 里看到的是 `(lambda (y) (* y y))`。
>
> Peter Norvig（[norvig.com/lispy2.html](http://norvig.com/lispy2.html)）

尽管词源有些奇特，`lambda` 表达式以及与之对应的函数应用形式语言——**λ 演算**（lambda calculus）——却是计算机科学中最基本的概念之一，其影响远不止于 Python 编程社区。我们在第 3 章学习解释器设计时，还会再次回到这个话题。

## 抽象与一等函数

> 视频：[Abstraction](https://www.youtube.com/watch?v=bi_2gAetCiI)

本节一开始我们就指出，用户定义函数是一项至关重要的抽象机制，因为它允许我们把通用的计算方法作为编程语言中的显式元素来表达。现在我们又看到，高阶函数还能让我们进一步操纵这些通用方法，从而构建出更高层次的抽象。

作为程序员，我们应当敏锐地发现程序中潜在的抽象机会，在它们的基础上继续构建和推广，创造出更强大的抽象。这并不是说我们总是应该把程序写得尽可能抽象——经验丰富的程序员知道如何为当前任务选择合适的抽象层次。但能够用这些抽象来思考非常重要，这样我们就能随时把它们应用到新的情境中。高阶函数的意义就在于，它让我们能够将这些抽象显式地表示为编程语言中的元素，像对待其他计算元素一样去处理它们。

一般来说，编程语言会对计算元素的操作方式施加各种限制。受限制最少的元素被称为拥有**一等**（first-class）地位。一等元素通常享有以下几项「权利与特权」：

1. 可以绑定到名称。
2. 可以作为参数传递给函数。
3. 可以作为函数的结果返回。
4. 可以放入数据结构中。

Python 赋予了函数完整的一等地位，由此带来的表达能力提升是巨大的。

## 函数装饰器

> 视频：[Decorators](https://www.youtube.com/watch?v=th_SlHfhlBo)

Python 提供了一种特殊语法，可以在执行 `def` 语句的同时顺带应用高阶函数，这种机制称为**装饰器**（decorator）。最常见的例子大概要数跟踪（trace）函数了。

```python
>>> def trace(fn):
        def wrapped(x):
            print('-> ', fn, '(', x, ')')
            return fn(x)
        return wrapped

>>> @trace
    def triple(x):
        return 3 * x

>>> triple(12)
->  <function triple at 0x102a39848> ( 12 )
36
```

这个例子定义了一个高阶函数 `trace`，它返回的新函数会在调用参数函数之前先用 `print` 打印出函数和参数。`triple` 的 `def` 语句上方带有一个标注 `@trace`，它会改变 `def` 语句的执行规则。像往常一样，函数 `triple` 仍会被创建出来；不过，名称 `triple` 并不会绑定到这个函数上，而是会绑定到「以新定义的 `triple` 函数为参数调用 `trace`」所返回的函数值上。用代码表示，这个装饰器等价于：

```python
>>> def triple(x):
        return 3 * x

>>> triple = trace(triple)
```

在配合本书的项目中，装饰器既用来做调用跟踪，也用来指定从命令行运行程序时应当调用哪些函数。

**进阶知识**。装饰器符号 `@` 后面也可以跟一个调用表达式。求值时，会先对 `@` 后面的表达式求值（就像上面对名称 `trace` 求值一样），然后执行 `def` 语句，最后把装饰器表达式的求值结果施加于新定义的函数，并将结果绑定到 `def` 语句中的名称上。
