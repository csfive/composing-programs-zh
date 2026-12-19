---
source: https://composingprograms.com/3ed/mutable-data
sourceTitle: 2.4 Mutable Data
---

# 2.4 可变数据

我们已经看到，抽象对于应对大型系统的复杂性至关重要。有效的编程同样需要组织原则，指导我们完成程序的整体设计。具体来说，我们需要一些策略，帮助我们把大型系统组织成模块化的结构，也就是说，让系统能够自然地划分成若干条理清晰的部分，便于分别开发和维护。

构建模块化程序的一项强大技术，是引入状态会随时间变化的数据。这样一来，单个数据对象就能表示某种独立于程序其余部分不断演化的事物。就像现实世界中的实体一样，变化中的对象，其行为可能会受到自身历史的影响。为数据添加状态，正是面向对象编程这一范式的核心要素。

## 可变容器

诸如数字之类的基本内置值，其实例是**不可变**（immutable）的：在程序执行过程中，这些值本身不会发生变化。与之相对，列表和字典是**可变**（mutable）的。

可变对象可以用来表示随时间变化的值。一个人从今天到明天，即便变老了、理了发，或者在其他方面有了变化，依然还是同一个人。类似地，对象也可能因为**变更**（mutation）操作而改变自身的性质。例如，我们可以改变列表中的内容，而大多数修改都是通过调用列表对象的方法来完成的。

下面我们借一个高度简化的扑克牌演变史示例，介绍列表的多种修改操作。示例中的注释说明了每次方法调用的效果。

扑克牌发明于中国，时间大约在公元 9 世纪。早期的一副牌有三种花色，对应不同的货币面值。

```python
>>> chinese = ['coin', 'string', 'myriad']  # 列表字面值
>>> suits = chinese                         # 两个名称指向同一个列表
```

当纸牌传到欧洲（或许经由埃及）时，西班牙牌组中只保留了铜钱这一种花色（oro）。

```python
>>> suits.pop()             # 移除并返回最后一个元素
'myriad'
>>> suits.remove('string')  # 移除第一个等于参数的元素
```

后来又新增了另外三种花色（它们的名称和图案随时间不断演变），

```python
>>> suits.append('cup')              # 在末尾添加一个元素
>>> suits.extend(['sword', 'club'])  # 在末尾添加序列中的所有元素
```

意大利语把宝剑（sword）称作 `spade`（英语中「黑桃」一词即源于此），

```python
>>> suits[2] = 'spade'  # 替换一个元素
```

这就构成了传统意大利纸牌的四种花色。

```python
>>> suits
['coin', 'cup', 'spade', 'club']
```

如今美国通行的法式变体，又改写了前两种花色：

```python
>>> suits[0:2] = ['heart', 'diamond']  # 替换一个切片
>>> suits
['heart', 'diamond', 'spade', 'club']
```

列表还提供了插入、排序和反转等方法。所有这些变更操作都会直接改变该列表的值，而不会创建新的列表对象。

**共享与同一性**。因为我们一直在修改同一个列表，而不是创建新列表，所以绑定到名称 `chinese` 的对象也跟着变了——它与绑定到 `suits` 的本就是同一个列表对象！

```python
>>> chinese  # 该名称与 suits 共同指向同一个不断变化的列表
['heart', 'diamond', 'spade', 'club']
```

这是一种全新的行为。此前，如果某个名称没有出现在某条语句中，它的值就不会受到该语句的影响。但有了可变数据之后，在某个名称上调用的方法，可能会同时影响到另一个名称。

下面这个示例的环境图，展示了只涉及 `suits` 的语句是如何改变绑定到 `chinese` 的值的。请逐行单步执行以下示例，观察这些变化。

```py tutor step=3 cumulative=false
chinese = ['coin', 'string', 'myriad']
suits = chinese
suits.pop()
suits.remove('string')
suits.append('cup')
suits.extend(['sword', 'club'])
suits[2] = 'spade'
suits[0:2] = ['heart', 'diamond']
```

可以使用 `list` 构造函数来复制列表。除非两个列表共享内部结构，否则修改其中一个不会影响另一个。

```python
>>> nest = list(suits)  # 将 nest 绑定到包含相同元素的另一个列表
>>> nest[0] = suits     # 创建一个嵌套列表
```

在这个环境中，修改 `suits` 所指向的列表，会影响到作为 `nest` 第一个元素的嵌套列表，但不会影响 `nest` 的其他元素。

```python
>>> suits.insert(2, 'Joker')  # 在索引 2 处插入一个元素，其余元素后移
>>> nest
[['heart', 'diamond', 'Joker', 'spade', 'club'], 'diamond', 'spade', 'club']
```

同样地，如果在 `nest` 的第一个元素上撤销这一改动，`suits` 也会跟着改变。

```python
>>> nest[0].pop(2)
'Joker'
>>> suits
['heart', 'diamond', 'spade', 'club']
```

逐行单步执行以下示例，可以直观地看到嵌套列表的表示方式。

```py tutor cumulative=false
suits = ['heart', 'diamond', 'spade', 'club']
nest = list(suits)
nest[0] = suits
suits.insert(2, 'Joker')
joke = nest[0].pop(2)
```

由于两个列表可能内容相同，但实际上却是不同的列表，我们需要一种方式来测试两个对象是不是同一个。Python 提供了两个比较运算符 `is` 和 `is not`，用来判断两个表达式的求值结果是否指向同一对象。如果两个对象当前的值相等，并且对其中一个的任何改变都会反映在另一个上，那么它们就是同一对象。同一性是比相等性更强的条件。

```python
>>> suits is nest[0]
True
>>> suits is ['heart', 'diamond', 'spade', 'club']
False
>>> suits == ['heart', 'diamond', 'spade', 'club']
True
```

最后两次比较说明了 `is` 和 `==` 的区别：前者检查同一性，后者检查内容是否相等。

**列表推导式**。列表推导式总是创建一个新列表。例如，`unicodedata` 模块记录了 Unicode 字符集中每个字符的官方名称，我们可以据此查找对应名称的字符，其中就包括扑克牌花色符号。

```python
>>> from unicodedata import lookup
>>> [lookup('WHITE ' + s.upper() + ' SUIT') for s in suits]
['♡', '♢', '♤', '♧']
```

得到的列表不会与 `suits` 共享任何内容，求值这个列表推导式也不会修改 `suits` 列表。

想了解更多关于表示文本的 Unicode 标准，可以阅读《Dive into Python 3》的 [Unicode 一节](https://diveintopython3.net/strings.html#one-ring-to-rule-them-all)。

**元组**。元组是不可变序列。我们可以基于已有元组创建新元组，但无法修改已有元组的长度，也无法更改其中包含哪些对象（即各元素的同一性）。

不过，虽然不能更换元组里存放的是哪些元素，但我们可以修改元组中某个可变元素自身的值。

```py tutor cumulative=false
nest = (10, 20, [30, 40])
nest[2].pop()
```

多重赋值会隐式地用到元组：把两个值赋给两个名称，实际上会先创建一个双元素元组，然后再将其解包。

**字典**。字典是可变的。无论是添加新的键值对，还是修改已有键对应的值，都可以通过赋值语句来完成。

```python
>>> numerals = {'I': 'one', 'V': 5, 'X': 10}
>>> numerals['I'] = 1
>>> numerals['L'] = 50
>>> numerals
{'I': 1, 'V': 5, 'X': 10, 'L': 50}
>>> numerals.pop('X')
10
>>> numerals
{'I': 1, 'V': 5, 'L': 50}
```

注意在上面的输出中，尽管 `'I'` 的值变了，它仍然保持在原来的位置，而新键 `'L'` 则被添加到末尾。字典会保留插入顺序：打印字典时，键按它们最初被添加的顺序出现，为已有键赋予新值不会改变它的位置。

## 局部状态

列表和字典拥有**局部状态**（local state）：它们是会变化的值，在程序执行的任意时刻都具有某种特定的内容。「状态」一词意味着存在一个不断演化的过程，而状态会在这一过程中发生改变。

函数也可以拥有局部状态，它保存在函数的父帧中。举个例子，我们来定义一个模拟从银行账户取钱的函数 `withdraw`，它接收一个参数，表示要取出的金额。如果账户里的钱足够本次取款，`withdraw` 就返回取款后的余额；否则返回消息 `'Insufficient funds'`。例如，假设账户初始余额为 100 美元，我们希望连续调用 `withdraw` 时得到如下返回值序列：

```python
>>> withdraw(25)
75
>>> withdraw(25)
50
>>> withdraw(60)
'Insufficient funds'
>>> withdraw(15)
35
```

在上面，表达式 `withdraw(25)` 求值了两次，却得到了不同的值。因此，这个用户自定义函数是非纯函数。调用它不仅返回一个值，还会产生副作用——以某种方式改变函数自身，使得下次用同样的参数调用时会返回不同的结果。这种副作用之所以发生，是因为 `withdraw` 修改了一个列表的内容，而该列表由当前帧之外某个帧中的名称所绑定。

为了让 `withdraw` 有意义，创建它时必须给出账户的初始余额。函数 `make_withdraw` 是一个高阶函数，它以初始余额作为参数，返回值则是函数 `withdraw`。

```python
>>> withdraw = make_withdraw(100)
```

下面 `make_withdraw` 的实现使用了一个单元素的可变列表 `state` 来存放 `withdraw` 的状态。调用 `make_withdraw` 时，我们把 `initial_balance` 放进列表 `state` 中；随后定义并返回一个局部函数 `withdraw`，它在被调用时会更新并返回 `state` 中的内容。

```python
>>> def make_withdraw(initial_balance):
        """返回一个起始余额为 initial_balance 且每次调用后余额递减的 withdraw 函数。"""
        state = [initial_balance]
        def withdraw(amount):
            if amount > state[0]:
                return 'Insufficient funds'
            state[0] = state[0] - amount
            return state[0]
        return withdraw
```

下面这组环境图展示了多次调用由 `make_withdraw` 创建的函数时所发生的效果。

```py tutor step=6
def make_withdraw(initial_balance):
    state = [initial_balance]
    def withdraw(amount):
        if amount > state[0]:
            return 'Insufficient funds'
        state[0] = state[0] - amount
        return state[0]
    return withdraw

wd = make_withdraw(20)
wd(5)
wd(3)
```

第一条 `def` 语句的效果与往常一样：它创建一个新的用户自定义函数，并在全局帧中将名称 `make_withdraw` 绑定到该函数。随后对 `make_withdraw` 的调用会创建并返回局部定义的函数 `withdraw`，并在全局帧中将其绑定到名称 `wd`。在 `make_withdraw` 的帧里，名称 `state` 绑定到一个包含初始余额 20 的列表。关键在于，在整个示例的后续过程中，名称 `state` 自始至终只有这一处绑定。

接下来，我们求值一个表达式，以金额 5 调用绑定在名称 `wd` 上的函数。`withdraw` 的函数体会在一个新环境中执行，这个新环境扩展自 `withdraw` 定义时所处的环境。

```py tutor step=9
def make_withdraw(initial_balance):
    state = [initial_balance]
    def withdraw(amount):
        if amount > state[0]:
            return 'Insufficient funds'
        state[0] = state[0] - amount
        return state[0]
    return withdraw

wd = make_withdraw(20)
wd(5)
wd(3)
```

`withdraw` 函数没有直接使用 `initial_balance`，而是使用并更新 `state[0]`。等号左侧为 `state[0]` 的赋值语句并不会绑定名称 `state`，而是在当前环境中查找 `state`，在 `make_withdraw` 帧里找到它，然后修改这个列表的内容。即使该列表的名称并不在局部帧中，而是在当前环境的某个非局部帧或全局帧中，修改列表元素的操作也依然是被允许的。

通过改变 `state` 的内容，我们也改变了 `withdraw` 函数的行为。下一次调用它时，`state[0]` 的求值结果会是 15，而不是 20。因此，第二次调用 `withdraw` 时，可以看到它的返回值是 12 而不是 17。第一次调用对 `state` 的改动影响了第二次调用的结果。

```py tutor
def make_withdraw(initial_balance):
    state = [initial_balance]
    def withdraw(amount):
        if amount > state[0]:
            return 'Insufficient funds'
        state[0] = state[0] - amount
        return state[0]
    return withdraw

wd = make_withdraw(20)
wd(5)
wd(3)
```

第二次调用 `withdraw` 确实照常创建了一个新的局部帧。然而，这两个 `withdraw` 帧的父帧是同一个，也就是说，它们都扩展自 `make_withdraw` 的环境，而这个环境里包含着 `state` 的绑定。因此，它们共享这个列表的内容。调用 `withdraw` 会产生一个副作用，改变未来调用 `withdraw` 时将要扩展的那个环境。在父帧中使用可变值，让 `withdraw` 得以改变自己未来的行为。

**Python 的特殊规定**。在名称查找方面，Python 有一条不寻常的限制：在函数体内部，对同一名称的所有引用都必须指向同一个帧。因此，Python 不能先在非局部帧里查找某个名称的值，再在局部帧里绑定它，否则同一个函数内就要跨两个帧访问同一名称。这条限制让 Python 可以在执行函数体之前，就预先确定每个名称属于哪个帧。一旦违反了这条限制，就会出现一条容易让人困惑的报错信息。作为演示，下面把 `make_withdraw` 示例重写了一遍，去掉了 `state` 列表。

```py tutor step=8
def make_withdraw(initial_balance):
    balance = initial_balance
    def withdraw(amount):
        if amount > balance:
            return 'Insufficient funds'
        balance = balance - amount
        return balance
    return withdraw

wd = make_withdraw(20)
wd(5)
```

这里之所以抛出 `UnboundLocalError`，是因为第 6 行在局部帧中给 `balance` 赋了值，于是 Python 认为所有对 `balance` 的引用都必须指向局部帧。这个错误甚至在第 6 行真正执行之前就已经发生，说明 Python 在执行第 4 行之前，就已经以某种方式考虑过第 6 行了。把余额放进 `state` 列表可以避免这个错误，因为 `withdraw` 从未改变 `state` 所指向的对象，而只是修改该对象内部的内容。

## 变更的好处

编写能够更新自身状态的函数，是迈向全新程序视角的第一步：把复杂的程序看作一组相互独立、各自自治的**对象**（object），它们彼此交互，同时各自管理自己的内部状态。

列表变更让我们得以维护某种对函数而言是局部的、却会在连续调用中不断演化的状态。与某个特定 `withdraw` 函数关联的 `state`，会在该函数的历次调用之间共享，但程序其余部分无法访问它。只有 `wd` 与定义它时的那个 `make_withdraw` 帧相关联。如果再次调用 `make_withdraw`，就会创建一个独立的帧，以及一个独立的 `state` 绑定。

我们可以扩展前面的例子来说明这一点。第二次调用 `make_withdraw` 会返回第二个 `withdraw` 函数，它拥有不同的父帧。我们在全局帧中把第二个函数绑定到名称 `wd2`。

```py tutor step=11
def make_withdraw(initial_balance):
    state = [initial_balance]
    def withdraw(amount):
        if amount > state[0]:
            return 'Insufficient funds'
        state[0] = state[0] - amount
        return state[0]
    return withdraw

wd = make_withdraw(20)
wd2 = make_withdraw(7)
wd2(6)
wd(8)
```

现在可以看到，名称 `state` 实际上在两个不同的帧中各自有一处绑定，而每个 `withdraw` 函数各有各的父帧。名称 `wd` 绑定的函数，其 `state` 列表中是 20；而 `wd2` 绑定的是另一个函数，其 `state` 列表中是 7。

调用 `wd2` 会修改它父帧里的 `state` 列表内容，但不会影响绑定到 `wd` 的函数。因此，调用 `wd` 时使用的 `state` 列表里依然是 20。

```py tutor step=16
def make_withdraw(initial_balance):
    state = [initial_balance]
    def withdraw(amount):
        if amount > state[0]:
            return 'Insufficient funds'
        state[0] = state[0] - amount
        return state[0]
    return withdraw

wd = make_withdraw(20)
wd2 = make_withdraw(7)
wd2(6)
wd(8)
```

这样一来，每个 `withdraw` 实例都维护着自己的状态，而该状态对程序里的其他任何函数都是不可访问的。从更高层次来看，我们为银行账户构建了一个抽象：它自行管理内部细节，行为又贴合现实中的账户——根据自身的取款历史随时间变化。

## 变更的代价

我们的计算环境模型可以干净利落地扩展到变更操作，解释它的各种效果。然而，变更也给我们理解名称和值的方式带来了一些重要的微妙之处。

在此之前，我们的值不会变化，变化的只有名称和绑定。当两个名称 `a` 和 `b` 都绑定到值 4 时，它们绑定的是同一个 4 还是不同的 4 并不重要；就我们所能观察到的而言，只有一个永不改变的对象 4。

但带有状态的函数并非如此。当两个名称 `wd` 和 `wd2` 都绑定到一个 `withdraw` 函数时，它们绑定的是同一个函数，还是该函数的两个不同实例，就确实关系重大了。请看下面这个与刚才分析形成对比的例子。在这里，调用名称 `wd2` 指向的函数确实改变了名称 `wd` 指向的函数的状态，因为这两个名称指向同一个函数。

```py tutor
def make_withdraw(initial_balance):
    state = [initial_balance]
    def withdraw(amount):
        if amount > state[0]:
            return 'Insufficient funds'
        state[0] = state[0] - amount
        return state[0]
    return withdraw

wd = make_withdraw(12)
wd2 = wd
wd2(1)
wd(1)
```

现实世界中，两个名称共同指向同一个值并不罕见，程序里也是如此。但是，当值会随时间变化时，我们必须格外小心，弄清楚一处修改会对其他可能指向同一值的名称产生什么影响。

**相同与变化**。之所以会出现这些微妙问题，是因为我们引入了会修改父帧所引用值的非纯函数，从而改变了表达式的性质。只包含纯函数调用的表达式是**引用透明**（referentially transparent）的：如果把其中的某个子表达式替换成该子表达式的值，整个表达式的值不会改变。

变更操作破坏了引用透明的条件，因为它们不只是返回一个值，还会改变环境。一旦引入变更，我们就会碰到一个棘手的认识论问题：两个值「相同」究竟意味着什么？在我们的计算环境模型中，两个分别定义的函数并不相同，因为对其中一个所做的修改未必会反映到另一个上。

一般而言，只要我们从不修改数据对象，就可以把复合数据对象精确地视为其各个组成部分的整体。例如，一个地理位置完全由它的经度和纬度决定。但一旦存在变化，这种观点就不再成立了：此时复合数据对象拥有一种区别于其组成部分的「同一性」。即使我们通过取款改变了银行账户的余额，它依然是「同一个」银行账户；反过来，两个银行账户即使碰巧余额相同，也依然是两个不同的对象。

尽管变更带来了这些复杂性，它依然是构建模块化程序的强大工具。程序的不同部分——对应不同的环境帧——可以在程序执行期间各自独立地演化。
