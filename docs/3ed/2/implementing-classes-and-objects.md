---
source: https://composingprograms.com/3ed/implementing-classes-and-objects
sourceTitle: 2.6 Implementing Classes and Objects
---

# 2.6 实现类和对象

在使用面向对象编程范式（object-oriented programming paradigm）时，我们借助对象隐喻（object metaphor）来指导程序的组织方式。关于如何表示和操作数据的大部分逻辑，都写在类声明中。在本节中，我们将看到，类和对象本身也可以仅用函数和字典来表示。用这种方式实现一个对象系统，是为了说明使用对象隐喻并不需要特殊的编程语言。即使在没有内置对象系统的编程语言中，程序同样可以采用面向对象的方式来编写。

为了实现对象，我们将舍弃点记法（dot notation，这确实需要语言的内置支持），转而创建在行为上与内置类和实例非常相似的字典。模仿 Python 的内置对象系统，我们将在实例、类和基类（base class）之间发送消息。在我们的实现中，消息是字符串而不是属性名，而属性本身则存储在字典中。

我们的实现并不打算复刻 Python 类型系统的每一个细节，而是旨在抓住支持面向对象编程的核心功能。

## 分派字典

我们的实现将围绕**分派字典**（dispatch dictionary）来设计。分派字典是以字符串为键、以函数为值的字典，用于响应消息。下面是一个分派字典的示例。它响应 `"add"` 和 `"subtract"` 两条消息，用来操作保存在一个单元素列表中的计数值。

```python
>>> def counter():
        state = [0]
        def add(k):
            state[0] += k
            return state[0]
        def subtract(k):
            state[0] -= k
            return state[0]
        return {"add": add, "subtract": subtract}
>>> first = counter()
>>> first["add"](3)
3
>>> first["add"](3)
6
>>> first["subtract"](2)
4
>>> second = counter()
>>> second["add"](5)
5
>>> second["add"](5)
10
>>> first["subtract"](2)
2
>>> second["subtract"](3)
7
```

## 实例

我们从实例开始。实例具有命名属性（例如账户余额），这些属性可以被设置和获取。我们用一个分派字典来实现实例，它响应用来「获取」和「设置」属性值的消息。属性本身存储在一个名为 `attributes` 的局部字典中。

为了开始我们的实现，先假设我们已经有了一个类的实现，能够查找不属于实例的任何名称。我们将类作为形参 `cls` 传入 `make_instance`。

```python
>>> def make_instance(cls):
        """返回一个新的对象实例（即分派字典）。"""
        def get_value(name):
            if name in attributes:
                return attributes[name]
            else:
                value = cls['get'](name)
                return bind_method(value, instance)
        def set_value(name, value):
            attributes[name] = value
        attributes = {}
        instance = {'get': get_value, 'set': set_value}
        return instance
```

`instance` 是一个分派字典，响应 `get` 和 `set` 消息。`set` 消息对应 Python 对象系统中的属性赋值：所有赋值的属性都直接存储在对象的局部属性字典中。在 `get` 中，如果 `name` 没有出现在局部的 `attributes` 字典里，就会去类中查找。如果 `cls` 返回的 `value` 是一个函数，它就必须绑定到该实例上。

**绑定方法值**（bound method value）。`make_instance` 中的 `get_value` 函数通过 `get` 在其类中查找命名属性，然后调用 `bind_method`。方法绑定仅适用于函数值，它通过把实例作为第一个参数插入函数调用，从而从函数值创建出一个绑定方法值：

```python
>>> def bind_method(value, instance):
        """如果 value 可调用，则返回绑定方法，否则返回 value。"""
        if callable(value):
            def method(*args):
                return value(instance, *args)
            return method
        else:
            return value
```

`def method(*args)` 语法允许 `method` 接收任意数量的参数，并将名称 `args` 绑定到一个包含所有传入参数的元组。同样，`value(instance, *args)` 语法会用多个参数调用 `value`，其中包括作为第一个参数的 `instance` 以及 `args` 中的每一个元素。内置函数 `callable` 返回其参数是否可调用。

按照这个定义，当一个方法被调用时，第一个形参 `self` 将被绑定到 `instance` 的值。

## 类

无论是在 Python 的对象系统中，还是在我们这里实现的系统中，类本身也是对象。为了简化起见，我们规定类本身不再有类。（在 Python 中，类确实有类；几乎所有类都共享同一个类，称为 `type`。）类可以响应 `get` 和 `set` 消息，也可以响应 `new` 消息：

```python
>>> def make_class(attributes, base_class=None):
        """返回一个新类（即分派字典）。"""
        def get_value(name):
            if name in attributes:
                return attributes[name]
            elif base_class is not None:
                return base_class['get'](name)
        def set_value(name, value):
            attributes[name] = value
        def new(*args):
            return init_instance(cls, *args)
        cls = {'get': get_value, 'set': set_value, 'new': new}
        return cls
```

与实例不同，类的 `get` 函数在找不到属性时不会查询它自己的类，而是查询它的 `base_class`。类不需要方法绑定。

**初始化**（initialization）。`make_class` 中的 `new` 函数会调用 `init_instance`，后者先创建一个新实例，再调用名为 `__init__` 的方法。

```python
>>> def init_instance(cls, *args):
        """返回一个类型为 cls、用 args 初始化的新对象。"""
        instance = make_instance(cls)
        init = cls['get']('__init__')
        if init:
            init(instance, *args)
        return instance
```

这最后一个函数完成了我们的对象系统。如今我们有了实例：在执行 `set` 时，它会把属性保存在局部属性字典中；在执行 `get` 时，如果局部没有找到，就会回退到所属的类中查找。实例在类中找到某个名称后，会把自身绑定到函数值上以创建方法。最后，类可以创建新实例，并在实例创建后立即调用其 `__init__` 构造函数。

在这个对象系统中，用户唯一应该调用的函数是 `make_class`。其他所有功能都通过消息传递（message passing）来实现。同样，Python 的对象系统通过 `class` 语句启用，其余所有功能则通过点表达式（dot expression）和调用类来实现。

## 使用实现的对象

现在我们回到上一节的银行账户示例。使用我们实现的对象系统，我们将创建一个 `Account` 类、一个 `CheckingAccount` 子类（subclass），以及它们各自的实例。

`Account` 类通过 `make_account_class` 函数创建，它的结构类似于 Python 中的 `class` 语句，但最后以调用 `make_class` 结尾。

```python
>>> def make_account_class():
        """返回具有 deposit 和 withdraw 方法的 Account 类。"""
        interest = 0.02
        def __init__(self, account_holder):
            self['set']('holder', account_holder)
            self['set']('balance', 0)
        def deposit(self, amount):
            """将账户余额增加 amount，并返回新余额。"""
            new_balance = self['get']('balance') + amount
            self['set']('balance', new_balance)
            return self['get']('balance')
        def withdraw(self, amount):
            """将账户余额减少 amount，并返回新余额。"""
            balance = self['get']('balance')
            if amount > balance:
                return 'Insufficient funds'
            self['set']('balance', balance - amount)
            return self['get']('balance')
        return make_class(locals())
```

最后的 `locals` 调用返回一个以字符串为键的字典，其中包含当前局部帧（local frame）中的所有名称-值绑定。

最后通过赋值得到 `Account` 类。

```python
>>> Account = make_account_class()
```

然后，通过 `new` 消息创建一个账户实例，创建时需要传入新账户的持有者名称。

```python
>>> kirk_account = Account['new']('Kirk')
```

接着，向 `kirk_account` 传递 `get` 消息可以获取属性和方法。调用方法可以更新账户余额。

```python
>>> kirk_account['get']('holder')
'Kirk'
>>> kirk_account['get']('interest')
0.02
>>> kirk_account['get']('deposit')(20)
20
>>> kirk_account['get']('withdraw')(5)
15
```

与 Python 的对象系统一样，设置实例的某个属性不会改变其类中对应的属性。

```python
>>> kirk_account['set']('interest', 0.04)
>>> Account['get']('interest')
0.02
```

**继承**（inheritance）。我们可以通过重写一部分类属性来创建子类 `CheckingAccount`。在这里，我们修改 `withdraw` 方法以收取手续费，并降低利率。

```python
>>> def make_checking_account_class():
        """返回收取 1 美元取款手续费的 CheckingAccount 类。"""
        interest = 0.01
        withdraw_fee = 1
        def withdraw(self, amount):
            fee = self['get']('withdraw_fee')
            return Account['get']('withdraw')(self, amount + fee)
        return make_class(locals(), Account)
```

在这个实现中，我们从子类的 `withdraw` 函数内部调用基类 `Account` 的 `withdraw` 函数，就像在 Python 的内置对象系统中那样。我们可以像之前一样创建子类本身以及它的实例。

```python
>>> CheckingAccount = make_checking_account_class()
>>> spock_acct = CheckingAccount['new']('Spock')
```

存款和构造函数的行为都与之前完全一样。取款时会通过子类专门定义的 `withdraw` 方法收取 1 美元手续费，而 `interest` 则取 `CheckingAccount` 中更低的新值。

```python
>>> spock_acct['get']('interest')
0.01
>>> spock_acct['get']('deposit')(20)
20
>>> spock_acct['get']('withdraw')(5)
14
```

我们基于字典构建的对象系统，在实现上与 Python 的内置对象系统非常相似。在 Python 中，任何用户定义类的实例都有一个特殊属性 `__dict__`，它把该对象的局部实例属性存储在一个字典中，就像我们的 `attributes` 字典一样。Python 的不同之处在于，它区分了某些与内置函数交互的特殊方法（special method），以确保这些函数面对许多不同类型的参数时都能正确运行。能够操作不同类型参数的函数，将是下一节的主题。
