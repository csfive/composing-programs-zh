---
source: https://composingprograms.com/3ed/object-oriented-programming
sourceTitle: 2.5 Object-Oriented Programming
---

# 2.5 面向对象编程

面向对象编程（object-oriented programming，OOP）是一种组织程序的方法，它把本章介绍过的许多思想融为一体：对象有决定其行为的类型（2.1 节），对象可以包含其他对象（2.2 节），`class` 语句可以引入将数据和行为打包在一起的新类型（2.3 节），而且对象拥有局部可变状态（2.4 节）。在此基础上，OOP 还有最后两个关键组成部分：自定义对象行为，以及在相关类型之间共享行为。这些思想结合起来，让我们可以围绕对象和类型的创建与操作来组织程序。Python 提供了便捷的语法来支持这些技术，其中很多语法在其他面向对象编程语言中也同样常见。

对象语法的价值远不止于写起来方便。它为程序设计提供了一种新的隐喻：在计算机内部，若干彼此独立的组件相互交互。对象将局部状态与行为打包在一起，从而抽象掉了计算机硬件或语言解释器如何存储和操作数据的细节。对象彼此通信，有意义的结果就在它们的交互中计算出来。对象还可以与同类型的其他对象共享行为，并从相关类型那里继承行为。

## 对象与类

类（class）充当所有以该类为类型的对象的模板。每个对象都是某个类的实例（instance）。用户定义的类可以自定义其实例行为的诸多细节。`@dataclass` 装饰器（decorator）为类提供了一套合理的默认行为，但从现在开始，我们将改为亲手定义类的方方面面。类定义规定了该类对象所共享的属性（attribute）和方法（method）。我们可以重温银行账户的例子，借此学习类定义的细节。

介绍局部状态时，我们看到银行账户很自然可以建模为带有 `balance`（余额）的可变值。银行账户对象应当有一个 `withdraw` 方法：如果余额充足，就更新账户余额并返回所请求的金额[^withdraw-return]。为了使这个抽象更加完整，银行账户还应当能够返回当前的 `balance`（余额）、账户 `holder`（持有人）的名称，以及用于存入金额的 `deposit` 方法。

通过 `Account` 类，我们可以创建多个银行账户实例。创建新对象实例的行为称为**实例化**（instantiating）这个类。在 Python 中，实例化类的语法与调用函数的语法完全相同。下面我们用参数 `'Kirk'`（账户持有人的名称）调用 `Account`。

```python
>>> a = Account('Kirk')
```

对象的**属性**是与该对象关联的名称-值对，可以通过点记法访问。仅属于某个特定对象、而不是属于该类所有对象的属性，称为**实例属性**（instance attribute）。每个 `Account` 都有各自的余额和账户持有人名称，它们就是实例属性的例子。在更广泛的编程社区里，实例属性有时也称为**字段**（field）、**成员变量**（member variable）或**实例变量**（instance variable）。

```python
>>> a.holder
'Kirk'
>>> a.balance
0
```

用于操作对象或执行对象专属计算的函数称为方法。方法的返回值和副作用（side effect）可以依赖于并修改该对象的其他属性。例如，`deposit` 是 `Account` 对象 `a` 的一个方法。它接收一个参数，即要存入的金额，修改对象的 `balance` 属性，然后返回更新后的余额。

```python
>>> a.deposit(15)
15
```

我们说方法是在某个特定对象上**调用**（invoked）的。调用 `withdraw` 方法时，要么取款获批并扣除相应金额，要么请求被拒绝并返回一条错误消息。

```python
>>> a.withdraw(10)  # withdraw 方法返回取款后的余额
5
>>> a.balance       # balance 属性已发生改变
5
>>> a.withdraw(10)
'Insufficient funds'
```

正如上面所示，方法的行为可以依赖于对象不断变化的属性。用相同的参数两次调用 `withdraw`，会返回不同的结果。

## 定义类

用户定义的类通过 `class` 语句创建。该语句先定义类名，再包含一个语句块（suite），用来定义类的属性和方法：

```text
class <name>:
    <suite>
```

执行 `class` 语句时，Python 会创建一个新类，并将其绑定到当前环境第一帧中的 `<name>`，然后执行语句块。在 `class` 语句的 `<suite>` 中，任何通过 `def` 或赋值语句绑定的名称，都会创建或修改该类的属性。

类通常围绕操作实例属性来组织，也就是与该类的每个实例相关联的名称-值对。类通过定义一个用于初始化新对象的方法，来规定其实例的实例属性。例如，初始化 `Account` 类的对象时，有一项工作就是给它赋予初始余额 0。

`class` 语句的 `<suite>` 中包含 `def` 语句，用来为该类的对象定义新方法。在 Python 中，用于初始化对象的方法有一个特殊名称 `__init__`（单词 `init` 的两侧各有两条下划线），它被称为类的**构造函数**（constructor）。

```python
>>> class Account:
        def __init__(self, account_holder):
            self.balance = 0
            self.holder = account_holder
```

`Account` 的 `__init__` 方法有两个形式参数。第一个形参 `self` 绑定到新创建的 `Account` 对象；第二个形参 `account_holder` 绑定到实例化调用该类时传入的参数。

构造函数将实例属性名 `balance` 绑定到 0，同时将属性名 `holder` 绑定到形参 `account_holder` 的值。形式参数 `account_holder` 是 `__init__` 方法内的局部名称；另一方面，通过最后一条赋值语句绑定的名称 `holder` 会一直保留下来，因为它借助点记法作为 `self` 的属性存储了起来。

定义好 `Account` 类之后，我们就可以对它进行实例化了。

```python
>>> a = Account('Kirk')
```

这次对 `Account` 类的「调用」会创建一个作为 `Account` 实例的新对象，然后用两个参数调用构造函数 `__init__`：新创建的对象和字符串 `'Kirk'`。按照惯例，我们将构造函数的第一个形参命名为 `self`，因为它始终绑定到正在被实例化的对象。几乎所有 Python 代码都遵循这一惯例。

现在，我们可以用点记法访问该对象的 `balance` 和 `holder`。

```python
>>> a.balance
0
>>> a.holder
'Kirk'
```

与用 `@dataclass` 装饰的类不同，标准的 `class` 语句并没有固定的实例属性列表。相反，由 `__init__` 负责给新构造的对象添加实例属性，因此同一个类的不同实例完全可以拥有不同的实例属性——尽管在最常见的情况下，`__init__` 会给该类的每个实例添加相同的属性。

**标识**。每个新的账户实例都有自己的余额属性，其值与该类的其他对象相互独立。

```python
>>> b = Account('Spock')
>>> b.balance = 200
>>> [acc.balance for acc in (a, b)]
[0, 200]
```

为了保证这种独立性，每个作为用户定义类实例的对象都有唯一的标识（identity）。对象标识通过 `is` 和 `is not` 运算符进行比较。

```python
>>> a is a
True
>>> a is not b
True
```

通过赋值把对象绑定到一个新名称，并不会创建新对象，而只是在当前环境中给已有对象多起了一个名称。

```python
>>> c = a
>>> c is a
True
```

如果想再创建一个 `Account` 实例，就必须调用 `Account`。

**方法**。对象方法同样由 `class` 语句块中的 `def` 语句定义。下面，`deposit` 和 `withdraw` 都被定义为 `Account` 类对象的方法。

```python
>>> class Account:
        def __init__(self, account_holder):
            self.balance = 0
            self.holder = account_holder
        def deposit(self, amount):
            self.balance = self.balance + amount
            return self.balance
        def withdraw(self, amount):
            if amount > self.balance:
                return 'Insufficient funds'
            self.balance = self.balance - amount
            return self.balance
```

方法定义的写法与普通函数定义并无不同，但因为它们出现在 `class` 语句内部，所以成为了这个类的方法。之后就可以使用点记法在该类的实例上调用这些方法。

每个方法定义同样包含一个特殊的第一个形参 `self`，它绑定到调用该方法的对象。例如，假设我们在某个特定的 `Account` 对象上调用 `deposit`，并传入一个 `int` 参数表示存入的金额。那么对象本身会绑定到 `self`，参数会绑定到 `amount`。所有被调用的方法都可以通过形参 `self` 访问对象，从而读取和修改对象的状态。

要调用这些方法，我们同样使用点记法，如下所示。

```python
>>> spock_account = Account('Spock')
>>> spock_account.deposit(100)
100
>>> spock_account.withdraw(90)
10
>>> spock_account.withdraw(90)
'Insufficient funds'
>>> spock_account.holder
'Spock'
```

通过点记法调用方法时，对象本身（本例中是绑定到 `spock_account` 的对象）扮演着双重角色。第一，它决定了名称 `withdraw` 的含义——`withdraw` 并不是环境中的名称，而是 `Account` 类局部的名称；第二，在调用 `withdraw` 方法时，它被绑定到第一个形参 `self`。

## 消息传递与点表达式

定义在类中的方法，以及通常在构造函数中初始化的实例属性，是面向对象编程的基本要素。一个很有用的隐喻是：调用方法就是向对象发送消息，而返回值就是对象的响应。类定义了它的实例能够接收哪些消息（也就是有哪些可用的方法）。在消息传递（message passing）这一隐喻中，核心思想是对象应当通过响应与其所表示的抽象类型相关的消息来展现行为。

**点表达式**。代码片段 `spock_account.deposit` 称为**点表达式**（dot expression）。点表达式由一个表达式、一个点号和一个名称组成：

```text
<expression> . <name>
```

`<expression>` 可以是任意合法的 Python 表达式，但 `<name>` 必须是一个简单的名称（不能是求值后得到名称的表达式）。点表达式会求值为 `<expression>` 所产生对象的指定 `<name>` 属性的值。

内置函数 `getattr` 也可以按名称返回对象的属性，它是点记法的函数版本。借助 `getattr`，我们可以用字符串来查找属性。

```python
>>> getattr(spock_account, 'balance')
10
```

我们还可以用 `hasattr` 检测对象是否拥有某个具名属性。

```python
>>> hasattr(spock_account, 'deposit')
True
```

一个对象的属性包括它的全部实例属性，以及在其类中定义的所有属性（包括方法）。方法是需要特殊处理的类属性。

**方法与函数**。在对象上调用方法时，该对象会被隐式地作为第一个参数传入方法。也就是说，点号左侧 `<expression>` 求值得到的对象，会自动作为第一个参数传给点表达式右侧命名的方法，从而将该对象绑定到形参 `self`。

为了实现 `self` 的自动绑定，Python 区分了**函数**（function，我们从本书开头一直在创建）和**绑定方法**（bound method，将函数与要调用该方法的对象耦合在一起）。绑定方法的值已经与它的第一个参数——也就是调用它的那个实例——关联好了；调用该方法时，这个实例会被命名为 `self`。

我们可以在交互式解释器中对点表达式的返回值调用 `type`，直观地看到这一区别。作为类的属性时，方法只是一个普通函数；但作为实例的属性时，它是一个绑定方法：

```python
>>> type(Account.deposit)
<class 'function'>
>>> type(spock_account.deposit)
<class 'method'>
```

这两个结果的唯一区别在于：前者是一个标准的双参数函数，形参为 `self` 和 `amount`；后者是一个单参数方法，调用时名称 `self` 会自动绑定到 `spock_account` 所指代的对象，而形参 `amount` 会绑定到调用方法时传入的参数。无论函数值还是绑定方法值，它们关联的都是同一个 `deposit` 函数体。

因此，我们有两种方式调用 `deposit`：作为函数调用，或者作为绑定方法调用。前者需要显式地为形参 `self` 提供参数，后者则会自动绑定形参 `self`。

```python
>>> Account.deposit(spock_account, 1001)  # deposit 函数接收 2 个参数
1011
>>> spock_account.deposit(1000)           # deposit 方法接收 1 个参数
2011
```

函数 `getattr` 的行为与点记法完全一致：如果它的第一个参数是对象，而名称指向类中定义的方法，那么 `getattr` 返回绑定方法值；另一方面，如果第一个参数是类，那么 `getattr` 直接返回属性值，也就是一个普通函数。

**命名惯例**。按照惯例，类名使用 CapWords 风格书写（也称为驼峰命名法 CamelCase，因为名称中间的大写字母看起来像驼峰）。方法名则遵循函数的常规命名方式：小写单词之间用下划线分隔。

有些时候，某些实例属性和方法只用于维护对象内部的一致性，我们不希望对象的使用者看到或使用它们。它们不属于类所定义的抽象，而是实现细节的一部分。Python 的惯例规定：如果属性名以下划线开头，就只应当在类自身的方法内部访问它，而不应由类的使用者在外部访问。

**属性访问**。在某些编程语言中，直接访问或修改属性值（而非通过调用方法）是不被提倡甚至是被禁止的。Python 也支持这种不直接访问实例属性、而是经由方法访问的编程风格，详见 Python 官方教程中关于[私有变量](https://docs.python.org/3/tutorial/classes.html#tut-private)的小节。不过在现实世界的 Python 程序中，直接访问和更新属性其实非常常见。

## 类属性

有些属性值由一个类的所有实例共享。这类属性与类本身相关联，而不是属于某个单独的实例。例如，假设银行按固定利率为账户余额计息。这个利率可能会调整，但它是所有账户共享的同一个值。

类属性由 `class` 语句块中、位于任何方法定义之外的赋值语句创建。在更广泛的编程社区中，类属性有时也称为类变量（class variable）或静态字段（static field）。下面的 `class` 语句为 `Account` 创建了一个名为 `interest` 的类属性。

```python
>>> class Account:
        interest = 0.02            # 一个类属性
        def __init__(self, account_holder):
            self.balance = 0
            self.holder = account_holder
        # 其他方法将在此处定义
```

这个属性依然可以通过该类的任意实例来访问。

```python
>>> spock_account = Account('Spock')
>>> kirk_account = Account('Kirk')
>>> spock_account.interest
0.02
>>> kirk_account.interest
0.02
```

然而，只要对类属性执行一次赋值语句，该类的所有实例看到的这个属性值都会随之改变。

```python
>>> Account.interest = 0.04
>>> spock_account.interest
0.04
>>> kirk_account.interest
0.04
```

方法也是类属性——它们是由类的所有实例共享的函数。不过，「类属性」一词通常用来指非函数值的属性，而值为函数的类属性则称为方法。

**属性名称**。由于类属性和实例属性很容易同名，我们现在需要明确名称是如何解析到具体属性的。

前面已经看到，点表达式由一个表达式、一个点号和一个名称组成：

```text
<expression> . <name>
```

对点表达式求值的步骤如下：

1. 对点号左侧的 `<expression>` 求值，得到该点表达式的**对象**。
2. 在该对象的实例属性中查找 `<name>`；如果存在同名属性，就返回它的值。
3. 如果实例属性中没有 `<name>`，就在类中查找 `<name>`，得到类属性的值。
4. 如果该值不是函数，就直接返回它；否则，返回一个绑定方法。

在这个求值过程中，实例属性会优先于类属性被找到，正如在环境中局部名称优先于全局名称一样。而在第四步，类中定义的方法会与点表达式的对象组合起来，形成一个绑定方法。

**属性赋值**。凡是左侧包含点表达式的赋值语句，影响的都是该点表达式所求得对象的属性。如果对象是实例，赋值就设置实例属性；如果对象是类，赋值就设置类属性。这条规则意味着：给对象的属性赋值，不可能影响它所属类的属性。下面的例子说明了这一区别。

如果给某个账户实例的 `interest` 属性赋值，我们就会创建一个与现有类属性同名的新实例属性：

```python
>>> kirk_account.interest = 0.08
```

随后通过点表达式访问时，返回的就是这个实例属性的值。

```python
>>> kirk_account.interest
0.08
```

不过，类属性 `interest` 仍然保持原来的值，其他所有账户访问到的仍是它。

```python
>>> spock_account.interest
0.04
```

之后修改类属性 `interest` 会影响 `spock_account`，但 `kirk_account` 上的实例属性不受影响。

```python
>>> Account.interest = 0.05  # 修改类属性
>>> spock_account.interest     # 会影响没有同名实例属性的实例
0.05
>>> kirk_account.interest     # 但已有的实例属性不受影响
0.08
```

## 继承

采用面向对象编程范式（paradigm）时，我们经常会发现不同的类型之间存在关联，应当共享行为。尤其是相似的类之间，可能只是专门化程度不同：两个类属性相近，但其中一个代表了另一个的特例。

例如，下面有一种支票账户（checking account），它与普通账户略有不同：每次取款会额外收取 1 美元手续费，利率也更低。下面展示它期望的行为：

```python
>>> ch = CheckingAccount('Spock')
>>> ch.interest     # 支票账户的利率更低
0.01
>>> ch.deposit(20)  # 存款方式相同
20
>>> ch.withdraw(5)  # 取款时余额会额外扣除手续费
14
```

`CheckingAccount` 是 `Account` 的一种特化。在 OOP 术语中，通用的账户称为 `CheckingAccount` 的基类（base class），而 `CheckingAccount` 则是 `Account` 的子类（subclass）。（基类也常称为**父类**（parent class）和**超类**（superclass），子类也常称为**孩子类**（child class）。）

子类会**继承**（inherit）基类的类属性，但也可以**重写**（override）某些属性（包括某些方法）。借助继承，我们只需写明子类与基类不同的地方；子类中没有重新指定的部分，都会自动按基类的方式运行。

除了作为实用的代码组织手段之外，继承在对象隐喻中也有自己的角色。继承用于表达类之间的**是一种**（is-a）关系，与之相对的是**有一个**（has-a）关系。支票账户**是一种**特定类型的账户，所以让 `CheckingAccount` 继承自 `Account` 是恰当的用法。另一方面，银行**有一个**由它管理的银行账户列表，因此这两者之间不应存在继承关系；相反，将账户对象列表作为银行对象的实例属性来表达才更为自然。

## 使用继承

首先，我们给出 `Account` 类的完整实现，其中包含类和各个方法的文档字符串（docstring）。

```python
>>> class Account:
        """余额非负的银行账户。"""
        interest = 0.02
        def __init__(self, account_holder):
            self.balance = 0
            self.holder = account_holder
        def deposit(self, amount):
            """将账户余额增加 amount 并返回新余额。"""
            self.balance = self.balance + amount
            return self.balance
        def withdraw(self, amount):
            """将账户余额减少 amount 并返回新余额。"""
            if amount > self.balance:
                return 'Insufficient funds'
            self.balance = self.balance - amount
            return self.balance
```

下面是 `CheckingAccount` 的完整实现。要指定继承关系，只需在类名后面的括号中放入一个求值结果为基类的表达式。

```python
>>> class CheckingAccount(Account):
        """取款时收取手续费的银行账户。"""
        withdraw_charge = 1
        interest = 0.01
        def withdraw(self, amount):
            return super().withdraw(amount + self.withdraw_charge)
```

这里，我们引入了一个 `CheckingAccount` 类专属的类属性 `withdraw_charge`，给 `interest` 属性赋了一个更低的值，并且定义了新的 `withdraw` 方法来重写 `Account` 类中的行为。类语句块里没有其他语句，因此其余行为全部继承自基类 `Account`。

```python
>>> checking = CheckingAccount('Sam')
>>> checking.deposit(10)
10
>>> checking.withdraw(5)
4
>>> checking.interest
0.01
```

表达式 `checking.deposit` 求值为一个用于存款的绑定方法，它定义在 `Account` 类中。当 Python 在点表达式中解析某个并非实例属性的名称时，就会在类中查找这个名称。实际上，在类中「查找」名称的过程，会尝试在原始对象所属类的整个继承链上的每一个基类中寻找该名称。我们可以递归地定义这个过程。在类中查找名称的步骤如下：

1. 如果该名称是这个类中的属性，就返回该属性的值。
2. 否则，如果存在基类，就在基类中查找这个名称。

以 `deposit` 为例，Python 会先在实例上查找，再在 `CheckingAccount` 类中查找，最后在定义 `deposit` 的 `Account` 类中找到它。根据点表达式的求值规则，由于 `deposit` 是在 `checking` 实例所属的类中查找到的函数，因此该点表达式求值为一个绑定方法值。用参数 10 调用这个方法时，`deposit` 会以 `self` 绑定到 `checking` 对象、`amount` 绑定到 10 的方式执行。

对象的类在整个生命周期中始终保持不变。尽管 `deposit` 方法是在 `Account` 类中找到的，但调用 `deposit` 时，`self` 绑定的依然是 `CheckingAccount` 的实例，而不是 `Account` 的实例。

**调用祖先类**。已被重写的属性仍然可以通过 `super()` 访问。`super()` 返回 `self` 的一个变体，它会在祖先类中查找类属性，跳过当前定义该方法的类。例如，我们在实现 `CheckingAccount` 的 `withdraw` 方法时调用了 `super().withdraw`，它求值为 `Account.withdraw` 函数对应的绑定方法。由于 `CheckingAccount` 是 `Account` 的子类，在 `CheckingAccount` 的方法内部调用 `super().withdraw(x)` 等价于调用 `Account.withdraw(self, x)`。如今在 Python 中更推荐使用 `super()` 这种写法，因为它不必重复书写基类名，而且在类名或继承结构调整时通常也无需改动。

**可扩展性**。我们在代码里写的是 `self.withdraw_charge`，而不是等价的 `CheckingAccount.withdraw_charge`。前者比后者更胜一筹：如果有某个类继承自 `CheckingAccount` 并重写了取款手续费，我们希望 `withdraw` 的实现能找到那个新值，而不是旧值。一般来说，最好通过 `self` 来查找类属性，这样子类日后只需重写类属性的值，而不必连带重写使用它的方法。

**接口**。在面向对象程序中，不同类型的对象共享相同的属性名是极其常见的现象。**对象接口**（object interface，简称接口，interface）是指一组属性以及对这些属性的约束条件。例如，所有账户都必须有接收数值参数的 `deposit` 和 `withdraw` 方法，以及一个 `balance` 属性。`Account` 类和 `CheckingAccount` 类都实现了这个接口。继承正是促进此类名称共享的有力机制。在 Java 等编程语言中，接口的实现必须显式声明；而在 Python、Ruby 和 Go 等语言中，任何具有相应名称的对象都算实现了该接口。

程序中**使用**对象（而非实现对象）的那部分代码，如果只对属性名作假设，而不对对象类型作假设，那么它面对未来的变化就会最具稳健性。也就是说，它们依赖的是对象抽象，而非对底层实现的任何假定。

举个例子：假设我们举办了一场抽奖，希望向一组账户中的每个账户都存入 5 美元。下面这个实现对这些账户的类型不作任何假设，因此对任何拥有 `deposit` 方法的对象都能同样顺畅地运行：

```python
>>> def deposit_all(winners, amount=5):
        for account in winners:
            account.deposit(amount)
```

上面的 `deposit_all` 函数只假定每个 `account` 都满足账户对象抽象，因此任何其他实现了该接口的账户类都可以与之配合。如果假定账户一定是某个特定类，就会打破账户对象抽象的抽象屏障（abstraction barrier）。例如，下面这个实现就不一定能兼容新类型的账户：

```python
>>> def deposit_all(winners, amount=5):
        for account in winners:
            Account.deposit(account, amount)
```

## 多重继承

Python 支持让一个子类从多个基类继承属性，这种语言特性称为**多重继承**（multiple inheritance）。

假设我们有一个继承自 `Account` 的 `SavingsAccount`（储蓄账户）类，但每次客户存款时它都会收取少量手续费。

```python
>>> class SavingsAccount(Account):
        deposit_charge = 2
        def deposit(self, amount):
            return super().deposit(amount - self.deposit_charge)
```

接着，一位精明的高管构想出了名为 `AsSeenOnTVAccount` 的账户，号称兼顾 `CheckingAccount` 和 `SavingsAccount` 的「双料优势」：取款手续费、存款手续费、还有低利率，支票账户与储蓄账户合二为一！「只要我们推出它，」高管盘算道，「总会有人来开户交全套手续费的。我们甚至可以白送他们 1 美元。」

```python
>>> class AsSeenOnTVAccount(CheckingAccount, SavingsAccount):
        def __init__(self, account_holder):
            self.holder = account_holder
            self.balance = 1           # 白送 1 美元！
```

实际上，这个实现已经完整了。取款和存款都会分别使用 `CheckingAccount` 和 `SavingsAccount` 中的函数定义来收取手续费。

```python
>>> such_a_deal = AsSeenOnTVAccount("John")
>>> such_a_deal.balance
1
>>> such_a_deal.deposit(20)            # 来自 SavingsAccount.deposit 的 2 美元手续费
19
>>> such_a_deal.withdraw(5)            # 来自 CheckingAccount.withdraw 的 1 美元手续费
13
```

没有歧义的引用会如预期般正确解析：

```python
>>> such_a_deal.deposit_charge
2
>>> such_a_deal.withdraw_charge
1
```

但当引用存在歧义时怎么办呢？比如 `withdraw` 方法在 `Account` 和 `CheckingAccount` 中都有定义。下图描绘了 `AsSeenOnTVAccount` 类的**继承图**（inheritance graph），每条箭头都从子类指向基类。

![AsSeenOnTVAccount 类的多重继承关系图](/3ed/img/multiple_inheritance-13465a43989c6b2fdd71e283ca294899.png)

对于像这样简单的「菱形」结构，Python 会先从左到右、再向上解析名称。在这个例子中，Python 会按以下顺序依次在这些类中检查属性名，直到找到同名属性为止：

```text
AsSeenOnTVAccount, CheckingAccount, SavingsAccount, Account, object
```

继承顺序问题并不存在唯一正确的答案，因为在不同情形下，我们可能希望优先考虑不同的父类。不过，任何支持多重继承的编程语言都必须以一致的方式确定某种顺序，以便使用者能够预测程序的行为。

**延伸阅读**。Python 使用一种名为 C3 方法解析顺序（C3 Method Resolution Ordering）的递归算法来解析名称。任意类的方法解析顺序（method resolution order）都可以通过所有类都具备的 `mro` 方法查询。

```python
>>> [c.__name__ for c in AsSeenOnTVAccount.mro()]
['AsSeenOnTVAccount', 'CheckingAccount', 'SavingsAccount', 'Account', 'object']
```

求解方法解析顺序的具体算法不在本书的讨论范围内，但 [Python 的主要作者撰文介绍过它](https://python-history.blogspot.com/2010/06/method-resolution-order.html)，并附有原始论文的参考链接。

## 对象的作用

Python 的对象系统旨在让数据抽象和消息传递既方便又灵活。类、方法、继承和点表达式这些专门的语法，都让我们得以在程序中采用对象隐喻，从而提升组织大型程序的能力。

具体而言，我们希望对象系统能够促进程序不同方面之间的**关注点分离**（separation of concerns）。程序中的每个对象封装并管理着程序状态的一部分，而每条 `class` 语句则定义了实现程序整体逻辑中某一部分的函数。

面向对象编程尤其适合用来模拟由若干相互独立、又彼此交互的组件构成的系统。例如，社交网络中不同用户之间的交互、游戏中不同角色之间的交互、物理模拟中不同形状之间的交互。表示这类系统时，程序中的对象往往能自然地对应到被建模系统中的对象，而类则表示它们的类型与关系。

另一方面，类未必是实现某些抽象的最佳机制。在表达输入与输出之间的关系时，函数抽象往往是更自然的隐喻。我们不应当强迫自己把程序里的每一丁点逻辑都塞进类里——尤其是当定义独立的函数来操作数据显得更加自然的时候。函数同样能够实现关注点分离。

像 Python 这样的多范式语言，允许程序员为恰当的问题匹配合适的组织范式。学会判断为了简化或模块化程序，何时该引入新类、何时该引入新函数，是软件工程中一项值得认真对待的重要设计技能。

[^withdraw-return]: 原文此处写作「返回所请求的金额（returns the requested amount）」，但在下文紧接着的交互示例与 `Account.withdraw` 的实际实现中，取款成功时返回的都是更新后的余额（`self.balance`）。
