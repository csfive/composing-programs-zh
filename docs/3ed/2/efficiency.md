---
source: https://composingprograms.com/3ed/efficiency
sourceTitle: 2.9 Efficiency
---

# 2.9 效率

在决定如何表示和处理数据时，不同方案之间的效率往往是重要考量。效率（efficiency）指的是某种表示或计算过程所消耗的计算资源，例如计算一个函数的结果或表示一个对象需要多少时间和内存。具体消耗多少资源，会随实现细节的不同而有很大差异。

## 衡量效率

精确测量一个程序需要运行多久、消耗多少内存并不容易，因为结果取决于计算机配置等诸多细节。更可靠地刻画程序效率的方式，是统计某个事件发生了多少次，例如函数调用的次数。

让我们回到第一个树递归函数——用来计算斐波那契数列的 `fib` 函数。

```python
>>> def fib(n):
        if n == 0:
            return 0
        if n == 1:
            return 1
        return fib(n-2) + fib(n-1)

>>> fib(5)
5
```

观察下面这张图所描绘的求值 `fib(5)` 时的计算模式。为了计算 `fib(5)`，我们需要计算 `fib(3)` 和 `fib(4)`；为了计算 `fib(3)`，又需要计算 `fib(1)` 和 `fib(2)`。整体上看，展开出来的过程就像一棵树。遍历这棵树时，每个蓝点表示完成了一次斐波那契数的计算。

![fib(5) 的递归调用树](/3ed/img/fib-184e7c507147bf3c7ab7a7c40d284e11.webp)

作为典型的树递归示例，这个函数很有教学意义；但它计算斐波那契数的效率低得可怕，因为它做了大量重复计算：`fib(3)` 的整个计算过程被重复了一遍，而 `fib(2)` 则被分别计算了三次。

我们可以量化这种低效。下面的高阶函数 `count` 会返回一个与其参数等价的函数，同时维护一个 `call_count` 属性，这样我们就能查看 `fib` 到底被调用了多少次。

```python
>>> def count(f):
        def counted(*args):
            counted.call_count += 1
            return f(*args)
        counted.call_count = 0
        return counted
```

统计 `fib` 的调用次数后可以看到，所需的调用次数增长得比斐波那契数本身还快。调用次数如此急剧地膨胀，正是树递归函数的典型特征。

```python
>>> fib = count(fib)
>>> fib(19)
4181
>>> fib.call_count
13529
```

**空间**。要理解一个函数的空间需求，我们需要一般性地说明在计算的环境模型中，内存是如何被使用、保留和回收的。对表达式求值时，解释器会保留所有**活跃**（active）环境，以及这些环境所引用的全部值和帧。只要还有正在求值的表达式以某个环境作为求值上下文，该环境就是活跃的；当创建该环境第一个帧的那次函数调用最终返回时，这个环境就不再活跃。

例如，在调用 `fib` 时，解释器会按前面展示的顺序依次计算各个值，逐步遍历整棵树。为此，它在计算的任何时刻都只需要跟踪树中位于当前节点上方的那些节点；其余分支在求值时所占用的内存都可以回收，因为它们不会影响后续计算。一般而言，树递归函数所需的空间与树的最大深度成正比。

下图展示了求值 `fib(2)` 时创建的环境。在求值初始那次 `fib` 调用的返回表达式时，表达式 `fib(n-2)` 先被求值，得到 0。一旦算完这个值，对应的环境帧（图中灰显）就不再需要了：它已经不再是任何活跃环境的一部分。因此，设计良好的解释器可以回收存储该帧所用的内存。另一方面，如果解释器当前正在求值 `fib(n-1)`，那么这一次调用（其中 `n` 为 1）所创建的环境是活跃的；相应地，最初将 `fib` 施加于 2 时所创建的环境也依然活跃，因为它的返回值尚未算完。

```py tutor step=8
def fib(n):
    if n == 0:
        return 0
    if n == 1:
        return 1
    return fib(n-2) + fib(n-1)

result = fib(2)
```

高阶函数 `count_frames` 负责跟踪 `open_count`，也就是对函数 `f` 的调用中尚未返回的次数。`max_count` 属性记录 `open_count` 曾经达到过的最大值，它对应的就是计算过程中同时处于活跃状态的帧的最大数量。

```python
>>> def count_frames(f):
        def counted(*args):
            counted.open_count += 1
            counted.max_count = max(counted.max_count, counted.open_count)
            result = f(*args)
            counted.open_count -= 1
            return result
        counted.open_count = 0
        counted.max_count = 0
        return counted

>>> fib = count_frames(fib)
>>> fib(19)
4181
>>> fib.open_count
0
>>> fib.max_count
19
>>> fib(24)
46368
>>> fib.max_count
24
```

总结来说，用活跃帧来衡量，`fib` 函数的空间需求等于输入大小，往往很小；而用总递归调用次数来衡量，它的时间需求比输出值还要大，即便输入不大也会变得极其庞大。

## 记忆化

树递归计算过程往往可以借助**记忆化**（memoization）变得高效得多。这是一种强大的技术，专门用来提升存在重复计算的递归函数的效率。经过记忆化的函数会保存先前接收过的任意参数对应的返回值：第二次调用 `fib(25)` 时，它不会再递归地重新计算返回值，而是直接返回先前已经算好的结果。

记忆化可以自然地表达成一个高阶函数，而且也可以用作装饰器。下面的定义会创建一个**缓存**（cache）来保存先前算出的结果，并以对应的参数作为键来索引。由于这里使用了字典，被记忆化函数的参数必须是不可变的。

```python
>>> def memo(f):
        cache = {}
        def memoized(n):
            if n not in cache:
                cache[n] = f(n)
            return cache[n]
        return memoized
```

如果我们把 `memo` 施加到斐波那契数的递归计算上，就会产生下面所示的新计算模式。

![使用记忆化后的 fib(5) 计算图](/3ed/img/fib_memo-44c19b46b2615d87758595e370d517d0.webp)

在这一次 `fib(5)` 的计算中，计算右分支上的 `fib(4)` 时直接复用了 `fib(2)` 和 `fib(3)` 的结果。这样一来，原本的树递归计算中有很大一部分都根本不必再做。

借助 `count` 可以看到，对于每个不同的输入，`fib` 实际上只被调用了一次。

```python
>>> counted_fib = count(fib)
>>> fib = memo(counted_fib)
>>> fib(19)
4181
>>> counted_fib.call_count
20
>>> fib(34)
5702887
>>> counted_fib.call_count
35
```

标准库中的 `functools.cache` 装饰器的行为与 `memo` 相同[^cache-note]。

## 比较效率

正如前面的例子所示，不同计算过程消耗时间和空间这两种计算资源的速率可能相差悬殊。然而，精确确定调用某个函数究竟会消耗多少时间或空间非常困难，因为这取决于许多因素。分析一个计算过程的实用方法，是针对许多不同的输入规模测量其资源消耗，然后把结果绘制成曲线图。

**递归幂运算**。让我们来看看计算一个数 `b` 的非负整数 `n` 次幂的两种方式。当然，我们完全可以直接调用内置函数 `pow` 或使用 `**` 运算符，但这个例子非常适合用来比较不同实现的效率。第一种实现采用如下递归数学定义：

$$
\begin{aligned}
b^n &= b \cdot b^{n-1} \\
b^0 &= 1
\end{aligned}
$$

它可以直接翻译成如下递归函数：

```python
def exp(b, n):
    if n == 0:
        return 1
    else:
        return b * exp(b, n-1)

exp(2, 10)
```

```text
1024
```

标准库中的 `timeit` 函数会将一个无参函数调用 `number` 次，并返回这些调用总共耗费的秒数。

```python
from timeit import timeit

timeit(lambda: exp(2, 400), number=1)
```

```text
3.587501123547554e-05
```

像这样的单次测量并不能提供太多信息。它的数值取决于运行它的计算机有多快，以及当时计算机还在做些什么，重复运行也会得到不同的时间。更重要的是，它完全没有告诉我们运行时间会如何随 `n` 的变化而变化。

更有信息量的实验，是对许多不同的 `n` 测量时间并把结果画成图。下面的 `plot_times` 函数使用 `repeat` 来完成这件事——`repeat` 是 `timeit` 的一个变体，它会返回一个由多次独立测量组成的列表，每次测量都是调用 `number` 次的总时间。其中最小的那个测量值受当时计算机其他任务干扰最少，将它除以 `number` 就能得到单次调用的时间。图表使用 Python 数据可视化模块 `matplotlib` 绘制[^matplotlib]。

```python
import matplotlib.pyplot as plt
from timeit import repeat

def plot_times(f, xs):
    """为 xs 中的每个 x 绘制计算 f(x) 的耗时（微秒）。"""
    ys = []
    for x in xs:
        seconds = repeat(lambda: f(x), number=100, repeat=15)
        ys.append(min(seconds) / 100 * 1e6)  # 转换为微秒
    plt.figure(figsize=(6, 4))
    plt.plot(xs, ys)
    plt.xlabel('n')
    plt.ylabel('microseconds')
    plt.ylim(bottom=0)
    plt.show()
```

把 `n` 从 10 到 900 时计算 `exp(2, n)` 的耗时画出来，可以看到时间与 `n` 成正比增长：这些点紧密贴合在一条过原点的直线附近，因此把 `n` 翻倍，耗时也大约翻倍。

```python
plot_times(lambda n: exp(2, n), range(10, 901, 10))
```

![exp(2, n) 耗时随 n 变化的折线图](/3ed/img/exp_time-7e64282a59e2616ac1b5324f53a2ba1b.webp)

出现这种形状并不意外。计算 `exp(b, n)` 总共要调用 `n+1` 次 `exp`，而每次调用完成的工作量大致固定：一次比较、一次减法和一次乘法。（非常大的整数相乘确实比小整数更费工夫，但这里先忽略这一差异。）换一台计算机运行，纵轴上的具体数字会有所不同，但曲线的形状依然相同。

如果改为测量调用次数而不是时间，也会得到同样的线性形状。把本节前面的 `count` 函数施加到 `exp` 上，可以让每次调用 `exp`（包括每一次递归调用）都使 `exp.call_count` 加 1。在每次计算前把 `call_count` 重置为 0，就能得到计算 `exp(2, n)` 本身的调用次数。

```python
exp = count(exp)

def calls(n):
    """计算 exp(2, n) 过程中调用 exp 的次数。"""
    exp.call_count = 0
    exp(2, n)
    return exp.call_count

ns = range(10, 451, 10)
plt.figure(figsize=(6, 4))
plt.plot(ns, [calls(n) for n in ns])
plt.xlabel('n')
plt.ylabel('calls to exp')
plt.ylim(bottom=0)
plt.show()
```

![exp(2, n) 调用次数随 n 变化的直线图](/3ed/img/exp_calls-fd8e9d1b822e9e9c5af79689225dfcae.webp)

与耗时曲线不同，这张图是一条笔直的线，而且在任何计算机上都完全相同。

**快速幂运算**。借助连续平方，我们可以用更少的步骤完成幂运算。例如，与其把 $b^8$ 算作

$$
b \cdot (b \cdot (b \cdot (b \cdot (b \cdot (b \cdot (b \cdot b))))))
$$

不如只做三次乘法：

$$
\begin{aligned}
b^2 &= b \cdot b \\
b^4 &= b^2 \cdot b^2 \\
b^8 &= b^4 \cdot b^4
\end{aligned}
$$

这种方法对于指数是 2 的幂的情况非常好用。而如果改用下面这条递归规则，我们在计算一般的幂运算时同样能利用连续平方：

$$
\begin{aligned}
b^n = \begin{cases} (b^{\frac{1}{2} n})^2 & \text{如果 $n$ 是偶数} \\
b \cdot b^{n-1}     & \text{如果 $n$ 是奇数}
\end{cases}
\end{aligned}
$$

我们也可以把这种方法写成递归函数：

```python
def square(x):
    return x * x

def exp_fast(b, n):
    if n == 0:
        return 1
    elif n % 2 == 0:
        return square(exp_fast(b, n//2))
    else:
        return b * exp_fast(b, n-1)

exp_fast(2, 100)
```

```text
1267650600228229401496703205376
```

计算 `exp_fast(2, n)` 的耗时曲线形状截然不同：它在 `n` 较小时上升很快，随后迅速趋于平缓。纵轴的量级也完全不一样——当 `n` 为 900 时，`exp_fast` 比 `exp` 快了许多倍。

```python
plot_times(lambda n: exp_fast(2, n), range(10, 901, 10))
```

![exp_fast(2, n) 耗时随 n 变化的折线图](/3ed/img/exp_fast_time-f36bf10bb576985464bfecd7fcc3d1f7.webp)

`exp_fast` 展开的计算过程，其步数比 `n` 增长得慢得多，因为递归调用常常是把问题规模减半，而不是减 1。曲线之所以呈锯齿状，是因为乘法次数不仅取决于 `n` 的大小：途中每遇到一个奇数指数就会多做一次乘法，因此计算 `exp_fast(b, 512)` 只需 10 次乘法，而计算 `exp_fast(b, 511)` 则需要 17 次。不过锯齿并不是重点，整体形状才重要：它说明非常大的输入也只需要很少的时间。这个实现比前一个高效得多。

改为测量调用次数而非时间，也能看到类似的形状。

```python
exp_fast = count(exp_fast)

def fast_calls(n):
    """计算 exp_fast(2, n) 过程中调用 exp_fast 的次数。"""
    exp_fast.call_count = 0
    exp_fast(2, n)
    return exp_fast.call_count

ns = range(10, 901, 10)
plt.figure(figsize=(6, 4))
plt.plot(ns, [fast_calls(n) for n in ns])
plt.xlabel('n')
plt.ylabel('calls to exp_fast')
plt.ylim(bottom=0)
plt.show()
```

![exp_fast(2, n) 调用次数随 n 变化的折线图](/3ed/img/exp_fast_calls-1d6e76143b1f4505fd2bbacef9c6cf96.webp)

`exp_fast` 的每次调用最多执行一次乘法，因此这张图统计的也是乘法次数（再加上最后一次 `n` 为 0 的调用）。它呈锯齿状的原因与耗时曲线相同，而且在任何计算机上都完全一致。

**嵌套过程**。当外层过程的每一步都要重复执行一个内层计算过程时，整个过程所需的时间与外层和内层步骤数的乘积成正比。例如，下面的函数 `overlap` 用于统计列表 `a` 中的元素与列表 `b` 中的元素相等的配对数量。

```python
def overlap(a, b):
    count = 0
    for item in a:
        for other in b:
            if item == other:
                count += 1
    return count

overlap([3, 5, 7, 6], [4, 5, 6, 5])
```

```text
3
```

如果 `a` 和 `b` 的长度都是 `n`，那么内层 `for` 语句会针对 `a` 中的每个元素执行一次，总共执行 `n` 次；每次执行又会比较 `n` 对元素。因此表达式 `item == other` 总共会被求值 $n \cdot n = n^2$ 次。把在两个长度为 `n` 的列表上调用 `overlap` 的耗时画成图，可以看到耗时增长得比 `n` 更快：曲线向上弯曲。

```python
plot_times(lambda n: overlap(list(range(n)), list(range(n))), range(10, 201, 10))
```

![overlap 耗时随列表长度 n 变化的曲线图](/3ed/img/overlap_time-a6907a36d85c099822cd1d49d30d0cf8.webp)

将耗时或递归调用次数等衡量指标作为输入规模的函数画出来，观察所得曲线的形状，是计算机科学家描述函数实现效率最常见的方式。如果读者对涉及上界与下界的具体术语感兴趣，请参阅[附录：增长阶](/3ed/orders-of-growth)。

[^cache-note]: 英文原文此处误写作 `functools.cache(None)`；在 Python 标准库中，无上限缓存装饰器的正确写法为 `functools.cache`（不带参数）或 `functools.lru_cache(None)`。

[^matplotlib]: 与 `timeit` 不同，`matplotlib` 不是 Python 标准库的一部分，因此必须先安装才能导入。要安装它，请打开终端（例如你在 VS Code 中用来启动交互会话的终端，见[第 1.1 节](/3ed/getting-started)），然后输入 `py -m pip install matplotlib`（Windows）或 `python3 -m pip install matplotlib`（Mac/Linux）。
