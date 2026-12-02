---
source: https://composingprograms.com/3ed/functions
sourceTitle: Functions Reference
---

# Functions Reference

The first chapter discusses expressions, names, assignment, control, and functions. This reference section contains the chapter’s most important definitions, along with a list of built-in functions and some mathematical background material that appears in examples.

## Expressions

An _expression_ is code that can be _evaluated_ and therefore has a _value_.

Learning Python involves learning its different forms of expressions and how they are evaluated. Important kinds of expressions include:

- Numbers, which evaluate to themselves: `3.14` evaluates to the number `3.14`
- Names, which evaluate to their values in the current environment
- Call expressions, which call a function on some arguments

### Names

Programs can have different behavior (such as displaying messages, sending email, etc.), but mostly exist to manipulate values. A _value_ is a general term for some piece of data, which could be a single number or a whole document. This course starts by focusing on only a few types of values: numbers, boolean values (`True` and `False`), the `None` value, strings, and functions.

Code includes names, which refer to values. All expressions are evaluated in some _environment_, which is the part of the Python interpreter that tracks which names refer to which values. When a name and value are _bound_ together in the environment, the name will evaluate to the value in that environment.

It means the same thing to say that a name is _bound_ to a value or to say that a value is _assigned_ to a name.

### Call Expressions

Here are two example call expressions and their values:

```python
pow(2, 10)
```

```text
1024
```

```python
pow(1 + 1, min(3, abs(-4)))
```

```text
8
```

A call expression has an expression before its parentheses, which in this course we call the _operator_ expression [^operator]. The operator is almost always a name, and it evaluates to the function being called.

A call expression also has expressions within its parentheses separated by commas, which in this course we call _operand_ expressions. These evaluate to the arguments of the function.

Python evaluates a call expression by evaluating the operator, then evaluating the operands, then calling the function (the value of the operator) on its arguments (the values of the operands). Calling a function on some arguments returns a value, and the value of the call expression is the value returned by the function called.

For example, in `pow(1 + 1, min(3, abs(-4)))`:

- the operator is the name `pow`, and its value is the built-in `pow` function.
- the operands are `1 + 1` and `min(3, abs(-4))`, and their values are 2 and 3.
- calling the `pow` function on 2 and 3 returns 8, which is the value of the whole expression.

### Built-in Functions

Python starts running all programs in the global environment. Initially, a lot of names are bound to built-in functions. For example, the name `max` is initially bound to the built-in max function. The built-in functions used in the first unit of the course are:

- `pow` always takes two numbers. `pow(x, y)` returns `x` raised to the power of `y`. `pow(2, 3)` returns 8.
- `abs` takes a single number and returns its absolute value. `abs(-5)` returns 5.
- `bool` takes a single argument and returns `True` if the argument is a true value (sometimes called a _truthy_ value), otherwise it returns `False`. Some false values: `0`, `False`, `''`, `None`. All other numbers and strings are true values, as are all functions.
- `str` returns a string for any value. `str(123)` returns `'123'`.
- `round` takes a number and optionally the number of decimal places to round to, and returns the rounded number. `round(3.14159, 2)` returns 3.14, `round(3.5)` returns 4.
- `max` takes two or more arguments and returns the largest one. `max(1, 5, 3)` returns 5.
- `min` takes two or more arguments and returns the smallest one. `min(1, 5, 3)` returns 1.
- `len` takes one argument that has a length, such as a string. It returns the length of the string. It cannot be called on a number.

In Chapter 2 we’ll learn about other ways to call `max` and `min`. We’ll also learn about many other built-in functions, such as `sum`. A common pitfall: in Python, `sum(2, 3)` does not return 5. Use `add(2, 3)` or `2 + 3`.

Some functions need to be imported. The ones used in the first unit include:

- `add` always takes two arguments, which could both be numbers or both be strings. `add(2, 3)` returns 5 and `add('two', 'three')` returns `twothree`. For any two expressions `x` and `y`, `add(x, y)` has the same value and behavior as `x + y`
- `sub(x, y)` is the same as `x - y`
- `mul(x, y)` is the same as `x * y`
- `floordiv(x, y)` is the same as `x // y`
- `truediv(x, y)` is the same as `x / y`

## Numbers

Many examples in this course involve concepts related to numbers, such as multiples and factors.

The definitions that appear on assignments and exams aim to be short, general, and precise rather than intuitive and conversational. For example, when defining the term _multiple_, you won’t see: “The multiples of 10 are 20, 30, 40, 50, and so on. They are what you get by repeatedly adding the same number.” That definition is problematic because “and so on” isn’t precise, and it leaves open a lot of questions, such as whether 0, 10, or -20 are multiples of 10. Instead, you’ll see: “`n` is a multiple of integer `m` if `n` equals `m * b` for some integer `b`.” This definition is shorter and clarifies that 0, 10, and -20 are all multiples of 10, just like 20, 30, 40, and 50.

Here are some useful concepts related to numbers:

A function `f` is _increasing_ if `f(y) > f(x)` whenever `y > x`. Some properties of an increasing function `f` include:

- For any `x` and any positive `a`, `f(x + a) > f(x)`.
- `f(max(x, y)) = max(f(x), f(y))`

A closely related concept is _non-decreasing_: A function `f` is _non-decreasing_ if `f(y) >= f(x)` whenever `y > x`. The properties are similar for a non-decreasing function `f`:

- For any `x` and any positive `a`, `f(x + a) >= f(x)`.
- `f(max(x, y)) = max(f(x), f(y))`

A positive integer `k` is a _factor_ of a positive integer `n` if `n/k` is an integer. When `n/k` is an integer, we say that `k` _evenly divides_ `n`. Some properties:

- `k` is a factor of `n` if `n` is a multiple of `k`.
- For any `n`, there are at least two factors: 1 and `n`. If these are the only two factors, then `n` is prime.

The remainder when dividing integer `n` by integer `k` is the smallest `r` such that `k*d + r` equals `n` for some integer `d`. The remainder when dividing `n`...

- by 10 is the last digit of `n`
- by 100 is the last two digits of `n`
- by `pow(10, p)` is the last `p` digits of `n` for positive integer `p`.

[^operator]: The operator expression has different names in different documentation. For example, in the [Python Docs](https://docs.python.org/3/reference/expressions.html#calls) it is called the _primary_.
