---
source: https://composingprograms.com/3ed/lazy-evaluation
sourceTitle: 2.8 Lazy Evaluation
---

# 2.8 惰性求值

Python 不会在创建函数时就执行函数体，而是会等到函数被调用时才执行。定义一个函数，只是为任意输入准备好计算结果的潜力，而真正的计算会被推迟到有请求时才进行。

这种「先准备好潜在计算、只在被请求时才真正执行」的模式，并不局限于函数，还可以推广到其他类型的对象。在本节中，我们将把这一模式推广到序列，构造出这样的对象：它们能够按顺序计算出序列中的元素，但在被请求之前不会真的去计算。

**惰性求值**。广义而言，**惰性求值**（lazy evaluation）是指先做好计算的准备，然后把计算推迟到真正需要的时候再执行；与之相对的是**及早求值**（eager evaluation），即在描述计算的同时就立即执行它。下面给出的 `lazy_fib` 和 `eager_fib` 函数就是这两种方式的简单示例，它们都用来返回斐波那契数。（列表中索引 `-2` 表示倒数第二个元素，`-1` 表示最后一个元素。）

```python
>>> eager_cache = [0, 1]
>>> for _ in range(2, 100):
        eager_cache.append(eager_cache[-2] + eager_cache[-1])
>>> def eager_fib(n):
        assert n < 100
        return eager_cache[n]

>>> lazy_cache = [0, 1]
>>> def lazy_fib(n):
        while len(lazy_cache) < n + 1:
            lazy_cache.append(lazy_cache[-2] + lazy_cache[-1])
        return lazy_cache[n]

>>> eager_fib(15), lazy_fib(15)
(610, 610)
>>> eager_fib(10), lazy_fib(10)
(55, 55)
>>> eager_fib(20), lazy_fib(20)
(6765, 6765)
```

惰性求值在效率和交互性两方面都很有帮助。如果创建了一个很长的列表，但计算最终结果时只用到了其中几个元素，那么提前计算其余元素就会造成浪费。此外，在交互式使用软件时，用户通常会连续发起一系列请求，软件应当做好响应每一个请求的准备，但在每个请求真正到来之前并不提前计算。惰性求值也往往更灵活——就像上面的例子里，`eager_fib` 受限于 `n` 必须小于 100，而 `lazy_fib` 只受计算机内存的限制。

**隐式序列**。序列可以不必把每个元素都显式地存放在计算机内存里。也就是说，我们可以构建一个对象，它能够提供对某个顺序数据集中所有元素的访问，而无需事先计算出每个元素的值，而是在需要时按需计算。

在「2.2 节」引入的 `range` 容器类型就是这一思想的例子。`range` 表示一段连续、有界的整数序列，但它并没有把序列里的每个整数都显式保存在内存中。相反，每当向 `range` 请求某个元素时，该元素才会被计算出来。因此，我们可以表示非常大的整数范围，而不需要占用大块内存；`range` 对象本身只存储了范围的端点。

```python
>>> r = range(10000, 1000000000)
>>> r[45006230]
45016230
```

在这个例子里，构建 `range` 实例时并没有把这 999,990,000 个整数全都存起来。相反，`range` 对象直接把起始值 10,000 加上索引 45,006,230，从而得到元素 45,016,230。按需计算值，而不是从已有表示中读取值，是惰性求值的又一个例子。

## 迭代器

Python 和许多其他编程语言都提供了一种按顺序处理容器元素值的统一方式，称为**迭代器**（iterator）。迭代器是一个能够逐个提供对值的顺序访问的对象。

迭代器抽象是一种用于获取被处理序列中下一个元素的机制，获取的同时会推进迭代器的位置。在 Python 中，对任意容器（如列表或范围）调用内置函数 `iter`，都可以得到一个迭代器；而调用内置函数 `next`，则可以访问迭代器中的内容。

```python
>>> primes = [2, 3, 5, 7]
>>> type(primes)
<class 'list'>
>>> iterator = iter(primes)
>>> type(iterator)
<class 'list_iterator'>
>>> next(iterator)
2
>>> next(iterator)
3
>>> next(iterator)
5
```

在 Python 中，如果一个迭代器已经推进到它所表示序列的最后一个元素之后，再对它调用 `next` 就会报错。

```python
>>> next(iterator)
7
>>> next(iterator)
Traceback (most recent call last):
  File "<stdin>", line 1, in <module>
StopIteration
```

迭代器会维护一个局部状态，用来表示它在序列中的当前位置。每次调用 `next`，该位置都会向前推进。两个独立的迭代器可以分别跟踪同一序列中的不同位置；不过，指向同一迭代器的两个名称会共享同一个位置，因为它们引用的是同一个迭代器对象。

```python
>>> r = range(3, 13)
>>> s = iter(r)  # r 的第 1 个迭代器
>>> next(s)
3
>>> next(s)
4
>>> t = iter(r)  # r 的第 2 个迭代器
>>> next(t)
3
>>> next(t)
4
>>> u = t        # 第 2 个迭代器的另一个名称
>>> next(u)
5
>>> next(u)
6
```

推进第二个迭代器不会影响第一个迭代器。由于第一个迭代器上一次返回的值是 4，它下次会返回 5；而第二个迭代器下次会返回 7。

```python
>>> next(s)
5
>>> next(t)
7
```

对一个迭代器调用 `iter` 会直接返回它本身，而不是返回一个副本。Python 这样设计，是为了让程序员可以对某个值直接调用 `iter` 来获取迭代器，而不必关心它原本是迭代器还是容器。

```python
>>> v = iter(t)  # 第 2 个迭代器的又一个名称
>>> next(v)
8
>>> next(u)
9
>>> next(t)
10
```

迭代器的实用价值，源于它背后的底层数据序列未必显式保存在内存中。迭代器提供了一种依次检视一系列值的机制，但不需要把所有元素同时存储起来。相反，当向迭代器请求下一个元素时，这个元素可以是按需计算出来的，而不是从内存中取出——这同样是惰性求值的体现。

范围之所以能够惰性地计算序列元素，是因为它表示的序列非常规整，根据起止边界就能轻松算出任意一个元素。迭代器则能惰性地生成种类广泛得多的顺序数据集，因为它不必支持访问底层序列中的任意元素，而只需在每次被请求时，按顺序计算出序列的下一个元素即可。虽然这种**顺序访问**（sequential access）不如访问序列任意元素那样灵活（后者称为**随机访问**，random access），但对于数据处理应用来说通常已经足够。

## 可迭代对象

任何能够产生迭代器的值都称为**可迭代对象**（iterable）。在 Python 中，只要一个值可以传递给内置函数 `iter`，它就是可迭代对象。可迭代对象包括字符串和元组等序列值，也包括集合和字典等其他容器。

```python
>>> d = {'one': 1, 'two': 2, 'three': 3}
>>> d
{'one': 1, 'two': 2, 'three': 3}
>>> k = iter(d)
>>> next(k)
'one'
>>> next(k)
'two'
>>> v = iter(d.values())
>>> next(v)
1
>>> next(v)
2
```

迭代器本身也是可迭代对象，因为它可以传给 `iter` 函数。

## 内置迭代器

有几个内置函数接受可迭代对象作为参数并返回迭代器，它们在惰性序列处理中应用非常广泛。

`map` 函数是惰性的：调用它并不会立刻计算结果中的元素，而是创建一个迭代器对象，只有在用 `next` 查询时才会按需计算并返回结果。在下面的例子中，我们可以观察到这一点——直到从 `doubled` 迭代器中请求对应元素时，`print` 调用才真正发生。

```python
>>> def double_and_print(x):
        print('***', x, '=>', 2*x, '***')
        return 2*x
>>> s = range(3, 7)
>>> doubled = map(double_and_print, s)  # double_and_print 尚未被调用
>>> next(doubled)                       # double_and_print 被调用 1 次
*** 3 => 6 ***
6
>>> next(doubled)                       # double_and_print 再次被调用
*** 4 => 8 ***
8
>>> list(doubled)                       # double_and_print 又被调用 2 次
*** 5 => 10 ***
*** 6 => 12 ***
[10, 12]
```

`filter`、`zip` 和 `reversed` 函数同样会返回迭代器。

## for 语句

Python 的 `for` 语句正是基于迭代器工作的。任何可迭代对象都可以作为 `for` 语句头部 `<expression>` 的值：

```text
for <name> in <expression>:
    <suite>
```

执行 `for` 语句时，Python 会先求值头部的 `<expression>`，其结果必须是一个可迭代对象；接着对该值调用 `iter`。然后，在抛出 `StopIteration` 异常之前，Python 会反复对该迭代器调用 `next`，把返回值绑定到 `for` 语句中的 `<name>`，并执行 `<suite>`。

```python
>>> counts = [1, 2, 3]
>>> for item in counts:
        print(item)
1
2
3
```

在上面的例子中，列表 `counts` 提供了一个列表迭代器。随后 `for` 语句反复对该迭代器调用 `next`，每次都把返回值赋给 `item`。这一过程一直持续到迭代器抛出 `StopIteration` 异常为止，此时 `for` 语句执行结束。

## 生成器与 yield 语句

**生成器**（generator）是由一类特殊函数——**生成器函数**（generator function）——所返回的迭代器。生成器函数与普通函数的区别在于，它使用 `yield` 语句来生成序列中的元素。

生成器控制着对应生成器函数的执行：每次对生成器调用 `next`，生成器函数就会运行到下一条 `yield` 语句执行完毕为止。

```python
>>> def letters_generator():
        current = 'a'
        while current <= 'd':
            yield current
            current = chr(ord(current)+1)

>>> for letter in letters_generator():
        print(letter)
a
b
c
d
```

`yield` 语句表明我们正在定义一个生成器函数。调用生成器函数时，它并不会直接返回某个产出的值，而是返回一个生成器（它是一种迭代器），用于产出这些值。对生成器调用 `next`，会让生成器函数从上次暂停的地方继续执行，直到遇到下一条 `yield` 语句。

第一次调用 `next` 时，程序会执行 `letters_generator` 函数体中的语句，直到遇到 `yield` 语句；此时它会暂停执行，并返回 `current` 的值。`yield` 语句不会退出生成器函数，也不会销毁它的环境。相反，当再次调用 `next` 时，生成器函数体就会紧接着上次停下的位置继续执行。`current` 以及 `letters_generator` 作用域中其他任何已绑定名称的值，都会在后续的 `next` 调用之间保留下来。

我们可以手动调用 `next`，一步步走过这个生成器：

```python
>>> letters = letters_generator()
>>> type(letters)
<class 'generator'>
>>> next(letters)
'a'
>>> next(letters)
'b'
>>> next(letters)
'c'
>>> next(letters)
'd'
>>> next(letters)
Traceback (most recent call last):
  File "<stdin>", line 1, in <module>
StopIteration
```

在第一次对生成器调用 `next` 之前，生成器函数体内的任何语句都不会开始执行。每当生成器函数返回时，对应的生成器就会抛出 `StopIteration` 异常。

生成器函数支持对任意序列进行惰性求值。我们可以用生成器函数定义任意值序列，但在对它的生成器调用 `next` 请求之前，序列中的任何值都不会被计算。

**从可迭代对象中产出**。`yield from` 语句会产出某个可迭代对象中的所有元素，等价于遍历该可迭代对象并逐个 `yield` 其中的元素。下面两种 `range_twice` 的实现是等价的。

```python
>>> def range_twice(a, b):
        yield from range(a, b)
        yield from range(a, b)
>>> list(range_twice(2, 6))
[2, 3, 4, 5, 2, 3, 4, 5]
>>> def range_twice(a, b):
        for x in range(a, b):
            yield x
        for x in range(a, b):
            yield x
>>> list(range_twice(2, 6))
[2, 3, 4, 5, 2, 3, 4, 5]
```

**多个生成器**。多次调用同一个生成器函数会创建多个生成器，每个生成器都各自维护自己的环境以及在函数体中的执行位置。下面的例子展示了三个生成器，以及分别对它们多次调用 `next` 的结果。

```python
>>> def squares_and_cubes(n):
        while n < 5:
            yield n * n
            yield n * n * n
            n = n + 1
>>> a = squares_and_cubes(3)  # 9, 27, 16, 64
>>> next(a)
9
>>> b = squares_and_cubes(3)  # 9, 27, 16, 64
>>> next(a)
27
>>> next(b)  # b 不受 next(a) 调用的影响
9
>>> next(a)
16
>>> c = squares_and_cubes(2)  # 4, 8, 9, 27, 16, 64
>>> next(c)
4
>>> for v in b:
        print('the next item in b is', v)
the next item in b is 27
the next item in b is 16
the next item in b is 64
>>> list(c)
[8, 9, 27, 16, 64]
>>> list(c)  # c 中已没有剩余元素
[]
>>> list(a)
[64]
```

**无限生成器**。由于生成器函数的函数体是惰性执行的，只要我们仅通过 `next` 或 `for` 取出其中有限的前若干项，它理论上就能产出无穷多个值，而不会导致程序无限运行下去。

例如，下面这个生成器函数可以从 `n` 开始依次产出连续整数的平方（传入 `1` 时即所有正整数的平方）。

```python
>>> def squares(n):
        while True:
            yield n * n
            n = n + 1
>>> all_squares = squares(1)
>>> [next(all_squares), next(all_squares), next(all_squares)]
[1, 4, 9]
```

然而，如果调用 `list(squares(1))`，就会引发一场永无止境的计算，最终耗尽所有可用内存并报错。

## 递归生成器

生成器函数也可以调用自身。由于每次调用生成器函数都会返回一个生成器，所以需要进一步处理递归调用的返回结果，最常见的做法是使用 `for` 语句。

「2.3 节」中定义的 `partitions` 函数，返回的是用不超过 `m` 的部分划分 `n` 的所有方案组成的列表。这个函数会及早计算出所有划分。下面这个版本则以惰性的方式计算相同的划分。

```python
>>> def partitions_gen(n: int, m: int):
        """产出用不超过 m 的部分划分 n 的所有方案。
        每个划分都表示为一个链表。
        """
        if n == 0:
            yield () # 空划分
        elif n > 0 and m > 0:
            for p in partitions_gen(n-m, m):
                yield Link(m, p)
            yield from partitions_gen(n, m-1)
```

`partitions_gen` 函数既更短小，又更高效。即使需要全部划分方案，这个生成器函数依然更高效，因为它不需要像 `partitions` 那样通过表达式 `with_m + without_m` 把较短列表的内容复制进较长列表中。不过，它最主要的效率优势体现在只需要其中一部分划分的时候——`partitions_gen` 不会生成所有可能的划分，而是只创建真正需要的那一部分。

**效率对比**。在普通笔记本电脑上，仅仅打印 `partitions(55, 20)` 的前 10 项就需要约 5 秒钟，因为它会先构造包含全部 385,528 种划分的列表，并对 `partitions` 进行 5,475,736 次递归调用。

```python
>>> for p in partitions(55, 20)[:10]:
        print(p)
(20 20 15)
(20 20 14 1)
(20 20 13 2)
(20 20 13 1 1)
(20 20 12 3)
(20 20 12 2 1)
(20 20 12 1 1 1)
(20 20 11 4)
(20 20 11 3 1)
(20 20 11 2 2)
```

而对 `partitions_gen` 返回的生成器调用 10 次 `next`，也能打印出完全相同的 10 种划分，耗时却只需要约 20 微秒——快了 20 万倍以上。它只创建了所请求的 10 个关于 55 的划分，总共只构造了 45 个划分（包括较小数字的划分），只进行了 135 次递归调用。

```python
>>> parts = partitions_gen(55, 20)
>>> for _ in range(10):
        print(next(parts))
(20 20 15)
(20 20 14 1)
(20 20 13 2)
(20 20 13 1 1)
(20 20 12 3)
(20 20 12 2 1)
(20 20 12 1 1 1)
(20 20 11 4)
(20 20 11 3 1)
(20 20 11 2 2)
```

下表汇总了打印「用不超过 20 的部分划分 55 的前 10 种方案」所需的工作量。创建的划分数包括途中构造的较小数字的划分，按所构造的 `Link` 实例数量统计。

|              | **`partitions`**  | **`partitions_gen`** |
| ------------ | ----------------- | -------------------- |
| 耗时         | 约 5,000,000 微秒 | 约 20 微秒           |
| 创建的划分数 | 5,901,019         | 45                   |
| 递归调用次数 | 5,475,736         | 135                  |

随着 `n` 和 `m` 的增大，这种加速效果会更加显著：只要通过 `next` 只请求少量划分，那些会让 `partitions` 耗尽内存、算上数十亿年的输入，用 `partitions_gen` 也能瞬间得到结果。

```python
>>> parts = partitions_gen(1000, 300)
>>> for _ in range(10):
        print(next(parts))
(300 300 300 100)
(300 300 300 99 1)
(300 300 300 98 2)
(300 300 300 98 1 1)
(300 300 300 97 3)
(300 300 300 97 2 1)
(300 300 300 97 1 1 1)
(300 300 300 96 4)
(300 300 300 96 3 1)
(300 300 300 96 2 2)
```

相比之下，`partitions(1000, 300)` 会试图构造一个包含全部 $2.4 \times 10^{31}$ 种划分方案（用不超过 300 的部分划分 1000）的列表，总共要创建约 $2.3 \times 10^{33}$ 个划分，并触发约 $1.2 \times 10^{33}$ 次递归调用。哪怕内存无限大，按照上面测得的每次递归调用约 1 微秒的速度，这项计算也需要约 $4 \times 10^{19}$ 年，比宇宙的年龄长出数十亿倍。
