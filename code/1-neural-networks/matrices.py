"""Matrices: a grid of numbers that is a function.

Run:  python matrices.py

No key needed, nothing is sent anywhere. Needs only the Python standard library: the lesson's NumPy step is done here
with plain lists, so that both can be compared.

All numbers are invented. No model runs.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 to 9 in Go deeper:
  1. apply a matrix to a vector
  2. recover the matrix behind a function
  3. multiply two matrices
  4. a layer with a bias, for four words at once
  5. a square matrix the wrong way round
  6. four layers that are one
  7. where the brackets go, and what it costs
  8. a lookup as a product
  9. recover a layer that has a bias
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from mat_ops import B, STRETCH, TURN, W, WORDS, X, apply, matmul, new_rng, random_matrix, relu, shape, transpose


def matrix_of(f, n):
    """The matrix behind f, which takes n numbers."""
    return transpose([f([1 if i == j else 0 for i in range(n)]) for j in range(n)])


def layer_of(f, n):
    """The matrix and the bias behind a layer: n + 1 calls."""
    bias = f([0] * n)
    return matrix_of(lambda v: [y - b for y, b in zip(f(v), bias, strict=True)], n), bias


def layer(rows, weight, bias):
    """X @ W.T + b, with plain lists."""
    return [[y + b for y, b in zip(row, bias, strict=True)] for row in matmul(rows, transpose(weight))]


def cost(left, right):
    """Multiplications for a product of these two shapes, and the shape of the result."""
    (n, k), (k2, m) = left, right
    assert k == k2, f"{left} @ {right}: the inner sizes differ"
    return n * k * m, (n, m)


def one_hot(i, n):
    return [1 if j == i else 0 for j in range(n)]


def main():
    print("1. stretch [3, 1]:", apply(STRETCH, [3, 1]), "  turn [3, 1]:", apply(TURN, [3, 1]))
    assert apply(STRETCH, [3, 1]) == [6, 1] and apply(TURN, [3, 1]) == [-1, 3]
    assert apply([[1, 2], [3, 4]], [1, 1]) == [3, 7] and apply(W, [2, 1, 0]) == [5, 1]

    def both(p):
        stretched = [2 * p[0], p[1]]
        return [-stretched[1], stretched[0]]

    print("2. the matrix behind stretch-then-turn:", matrix_of(both, 2))
    assert matrix_of(both, 2) == [[0, -1], [2, 0]]

    print("3. as a product:", matmul(TURN, STRETCH), "  other order:", matmul(STRETCH, TURN))
    assert matmul(TURN, STRETCH) == [[0, -1], [2, 0]]
    assert apply(matmul(TURN, STRETCH), [3, 1]) == apply(TURN, apply(STRETCH, [3, 1])) == [-1, 6]
    assert apply(matmul(STRETCH, TURN), [3, 1]) == [-2, 3]

    print("4. a layer of shape", shape(W), "on four words")
    out = layer(X, W, B)
    for word, row in zip(WORDS, out):
        print(f"   {word:6} {row}")
    assert out == [[0, 10], [-2, 12], [5, 11], [1, 11]]

    print("5. turn, the wrong way round:", matmul([[3, 1]], TURN))
    assert matmul([[3, 1]], TURN) == [[1, -3]] and matmul([[3, 1]], transpose(TURN)) == [[-1, 3]]

    rng = new_rng()
    layers = [random_matrix(3, 3, rng) for _ in range(4)]
    result, one = apply(layers[0], [1, 2, -1]), layers[0]
    for L in layers[1:]:
        result, one = apply(L, result), matmul(L, one)
    print("6. four layers:", result, "  one matrix:", apply(one, [1, 2, -1]))
    assert result == apply(one, [1, 2, -1]) == [-228, 285, -59]
    up, down = [[1], [-1]], [[1, 1]]
    for x in (3, -3, 0, 7):
        assert apply(down, apply(up, [x])) == [0]
        assert apply(down, relu(apply(up, [x]))) == [abs(x)]

    big, v = (1000, 1000), (1000, 1)
    first, ab = cost(big, big)
    left = first + cost(ab, v)[0]
    first, bv = cost(big, v)
    right = first + cost(big, bv)[0]
    print(f"7. (A B) v: {left:,}   A (B v): {right:,}")
    assert (left, right) == (1_001_000_000, 2_000_000)
    assert 768 * 768 == 589_824 and 2 * 768 * 8 == 12_288 and round(100 * 12_288 / 589_824, 1) == 2.1
    assert (768 * 2304, 768 * 3072, 768 * 50304) == (1_769_472, 2_359_296, 38_633_472)

    print("8. row 2 by a product:", matmul([one_hot(2, 4)], X)[0], "  by reading:", X[2])
    assert all(matmul([one_hot(i, 4)], X)[0] == X[i] for i in range(4))

    found = layer_of(lambda v: layer([v], W, B)[0], 3)
    print("9. the layer, recovered in 4 calls:", found)
    assert found == (W, B)

    table = matmul(X, transpose(X))
    assert shape(table) == (4, 4) and table == transpose(table)
    quarter = TURN
    for _ in range(3):
        quarter = matmul(TURN, quarter)
    assert quarter == [[1, 0], [0, 1]]


if __name__ == "__main__":
    main()
