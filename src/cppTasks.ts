import type { LabTask } from "./labTasks";

export function traceLoop(n: number) {
  if (!Number.isInteger(n) || n < 0 || n > 20)
    throw new RangeError("0 ≤ n ≤ 20");
  let sum = 0;
  return Array.from({ length: n }, (_, index) => {
    const i = index + 1;
    const before = sum;
    if (i % 2 === 0) sum += i;
    return { i, before, sum };
  });
}

const loop = `    int sum = 0;
    for (int i = 1; i <= n; ++i) {
        // TODO: add i only when even
    }`;

const basics: LabTask[] = [
  {
    id: "it001-even-c",
    title: "C · Tổng các số chẵn",
    prompt:
      "Đọc số nguyên n từ 0 đến 20. Dùng vòng for tính và in tổng các số chẵn từ 1 đến n, kể cả n nếu chẵn.",
    filename: "even.c",
    input: "6",
    expected: "12",
    mode: "C17 · Biên dịch ngoài",
    starter: `#include <stdio.h>
int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 0 || n > 20) return 1;
${loop}
    printf("%d\\n", sum);
    return 0;
}
`,
    explanation:
      "Các lượt 2, 4 và 6 tăng tổng lần lượt lên 2, 6 và 12. Với n = 0, tổng giữ nguyên bằng 0.",
  },
  {
    id: "it001-even-cpp",
    title: "C++ · Tổng tích lũy",
    prompt:
      "Đọc số nguyên n từ 0 đến 20. Sau mỗi lượt từ 1 đến n, in tổng các số chẵn đã gặp trên một dòng. Với n = 0, không in gì.",
    filename: "trace.cpp",
    input: "5",
    expected: "0\n2\n2\n6\n6",
    mode: "C++17 · Biên dịch ngoài",
    starter: `#include <iostream>
int main() {
    int n{};
    if (!(std::cin >> n) || n < 0 || n > 20) return 1;
    int sum = 0;
    for (int i = 1; i <= n; ++i) {
        // TODO: add i only when even
        // TODO: print sum on every iteration
    }
}
`,
    explanation:
      "Đặt lệnh in trong vòng for, sau khối if. Khi i lẻ, vẫn in tổng của lượt trước.",
  },
];

export function areaOf(
  shape: "Square" | "Rectangle",
  width: number,
  height: number,
) {
  return width * (shape === "Square" ? width : height);
}

const shapes: LabTask = {
  id: "it002-area",
  title: "C++ · Diện tích qua lớp cơ sở",
  prompt:
    "Hoàn thành hai phương thức area(). Đọc chiều rộng w và chiều cao h nguyên từ 1 đến 100. In diện tích hình vuông cạnh w rồi hình chữ nhật w × h, mỗi kết quả một dòng.",
  filename: "shapes.cpp",
  input: "4 3",
  expected: "16\n12",
  mode: "C++17 · Biên dịch ngoài",
  starter: `#include <iostream>
struct Shape {
    virtual int area() const = 0;
    virtual ~Shape() = default;
};
class Square final : public Shape {
    int side;
public:
    explicit Square(int w) : side{w} {}
    int area() const override { return 0; } // TODO: square
};
class Rectangle final : public Shape {
    int width, height;
public:
    Rectangle(int w, int h) : width{w}, height{h} {}
    int area() const override { return 0; } // TODO: rectangle
};
void printArea(const Shape& shape) {
    std::cout << shape.area() << '\\n';
}
int main() {
    int w{}, h{};
    if (!(std::cin >> w >> h) || w < 1 || w > 100 || h < 1 || h > 100) return 1;
    printArea(Square{w});
    printArea(Rectangle{w, h});
}
`,
  explanation:
    "printArea nhận tham chiếu Shape. Khi gọi area(), C++ chọn phương thức theo kiểu thực của đối tượng. Square dùng side × side, Rectangle dùng width × height.",
};

export function cppTasks(kind: string): LabTask[] {
  return kind === "it001" ? basics : kind === "it002" ? [shapes] : [];
}
