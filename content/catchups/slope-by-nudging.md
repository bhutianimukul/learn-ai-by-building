---
id: slope-by-nudging
title: A slope, measured by nudging
lesson: 1-neural-networks/derivatives-by-nudging~the-idea
check: f(2.001) is 4.004 and f(1.999) is 3.996. What is the slope of f at 2, by nudging?
answer: 4|4.0
---
A slope answers one question: if this input moves a little, how fast does the output move? A slope of 4 means that the output moves 4 times as far as the input. A negative slope means that it moves the other way.

You can measure it on any function, without a formula. Run the function a little above the input and a little below, and divide the change in the output by the change in the input.

```python
def slope(f, x, h=0.001):
    return (f(x + h) - f(x - h)) / (2 * h)

print(round(slope(lambda x: x * x, 3.0), 4))     # 6.0
```

"Derivative" is the maths word for the exact slope. Nudging measures it very closely, and two runs of the function per input is its price.
