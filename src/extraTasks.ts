import type { LabTask } from "./labTasks";

export const windowXaml = `<Window x:Class="Counter.MainWindow"
 xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
 xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
 Title="Bộ đếm" Width="320" Height="200">
 <Button x:Name="CountButton" Margin="32" Content="0" Click="Increase"/>
</Window>`;

export const counterProject = {
  "Counter.csproj": `<Project Sdk="Microsoft.NET.Sdk">
 <PropertyGroup>
  <OutputType>WinExe</OutputType>
  <TargetFramework>net10.0-windows</TargetFramework>
  <UseWPF>true</UseWPF>
 </PropertyGroup>
</Project>`,
  "App.xaml": `<Application x:Class="Counter.App"
 xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
 xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
 StartupUri="MainWindow.xaml"/>`,
  "App.xaml.cs":
    "namespace Counter; public partial class App : System.Windows.Application {}",
  "MainWindow.xaml": windowXaml,
  "MainWindow.xaml.cs": `namespace Counter;
public partial class MainWindow : System.Windows.Window
{
    int count = 0;
    public MainWindow() => InitializeComponent();
    void Increase(object sender, System.Windows.RoutedEventArgs e)
    {
        count++;
        CountButton.Content = count.ToString();
    }
}`,
};

export const words = [
  ["network", "mạng"],
  ["memory", "bộ nhớ"],
  ["keyboard", "bàn phím"],
  ["screen", "màn hình"],
] as const;

const web = "Chạy trên web";
const tasks: Record<string, LabTask> = {
  it005: {
    id: "ipv4",
    title: "Tìm địa chỉ mạng",
    prompt: "Nhập địa chỉ mạng IPv4 của máy đã cho, không kèm độ dài tiền tố.",
    filename: "ipv4.txt",
    starter: "IPv4/CIDR = 192.168.1.130/26\nĐịa chỉ mạng = ",
    expected: "192.168.1.128",
    input: "192.168.1.130/26",
    mode: web,
    explanation:
      "Mặt nạ /26 chia octet cuối thành các khối 64 địa chỉ. 130 thuộc khối 128–191.",
  },
  it006: {
    id: "byte",
    title: "Thanh ghi 8 bit",
    prompt: "Biểu diễn số âm bằng mã bù hai. Nhập đủ 8 bit liên tiếp.",
    filename: "byte.txt",
    starter: "Số nguyên = -13\nBù hai = ",
    input: "-13",
    expected: "11110011",
    mode: "Mô phỏng",
    explanation: "13 là 00001101. Đảo các bit rồi cộng 1 được 11110011.",
  },
  wpf: {
    id: "counter",
    title: "Sự kiện Click trong WPF",
    prompt: "Chạy dự án mẫu và nhập số hiện trên nút sau ba lần nhấn.",
    filename: "MainWindow.xaml",
    starter: windowXaml,
    input: "0 → nhấn 3 lần",
    expected: "3",
    mode: "Cần phần mềm ngoài",
    explanation:
      "Mỗi sự kiện Click gọi Increase một lần. count tăng 1 rồi cập nhật Content.",
  },
  math: {
    id: "quadratic",
    title: "Nghiệm của phương trình",
    prompt:
      "Nhập hai nghiệm theo thứ tự tăng dần, cách nhau bằng một dấu cách.",
    filename: "ham-so.tex",
    starter: "$x^{2}-2x-3=0$",
    input: "x² − 2x − 3 = 0",
    expected: "-1 3",
    mode: web,
    explanation:
      "Phân tích thành (x + 1)(x − 3) = 0. Hai nghiệm cũng là hoành độ giao điểm với trục Ox.",
  },
  language: {
    id: "dictation",
    title: "Nghe và viết từ tiếng Anh",
    prompt:
      "Nghe từng từ theo thứ tự rồi nhập cả bốn từ, viết thường và cách nhau bằng dấu cách.",
    filename: "dictation.txt",
    starter: "1. ____\n2. ____\n3. ____\n4. ____",
    input: "Từ 1 đến từ 4",
    expected: words.map(([w]) => w).join(" "),
    mode: web,
    explanation:
      "Đối chiếu từng từ với bảng từ vựng rồi nghe lại những từ còn nhầm.",
  },
  theory: {
    id: "compare",
    title: "So sánh hai phương pháp học",
    prompt:
      "Viết một đoạn văn chọn cách ôn bài trước kỳ thi một tuần. So sánh hai phương pháp và đưa ví dụ.",
    filename: "so-sanh.txt",
    starter: "Lựa chọn của tôi\n\nCăn cứ so sánh\n\nVí dụ\n",
    input: "Đọc lại và tự kiểm tra",
    expected: "",
    mode: web,
    explanation:
      "Tự đánh giá xem bài có luận điểm, tiêu chí so sánh chung và một ví dụ cụ thể hỗ trợ kết luận hay chưa.",
  },
  custom: {
    id: "independent",
    title: "Bài thực hành tự chọn",
    prompt:
      "Chọn một bài trong tài liệu môn học. Ghi đề, cách làm và kết quả để đối chiếu khi ôn tập.",
    filename: "thuc-hanh.txt",
    starter:
      "Nguồn và đề bài\n\nDữ liệu\n\nCách làm\n\nKết quả\n\nTiêu chí đánh giá\n",
    input: "Dữ liệu do bạn chọn",
    expected: "",
    mode: web,
    explanation:
      "Đối chiếu kết quả với tiêu chí đã đặt. Ghi rõ điều cần thử lại.",
  },
};

export function extraTasks(kind: string): LabTask[] {
  return Object.hasOwn(tasks, kind) ? [{ ...tasks[kind] }] : [];
}

export function subnet(cidr: string) {
  const match =
    /^((?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3})\/(0|[1-9]\d?)$/.exec(
      cidr.trim(),
    );
  if (!match) return;
  const bytes = match[1].split(".").map(Number),
    prefix = Number(match[2]);
  if (prefix > 32 || bytes.some((n) => n > 255)) return;
  const size = 2 ** (32 - prefix),
    ip = bytes.reduce((n, b) => n * 256 + b, 0);
  const base = Math.floor(ip / size) * size;
  function dotted(n: number) {
    return [24, 16, 8, 0].map((k) => (n >>> k) & 255).join(".");
  }
  return {
    network: dotted(base),
    last: dotted(base + size - 1),
    mask: dotted(2 ** 32 - size),
    size,
  };
}

export function byteView(value: number) {
  const raw = value & 255;
  return {
    raw,
    signed: raw >= 128 ? raw - 256 : raw,
    bits: raw.toString(2).padStart(8, "0"),
    hex: raw.toString(16).padStart(2, "0").toUpperCase(),
  };
}

// A deliberately small grammar for ax^2 + bx + c without executing expressions.
export function polynomial(source: string) {
  const m = /^([+-]?\d{0,2})x\^(?:2|\{2\})([+-]\d{0,2}x)?([+-]\d{1,2})?$/.exec(
    source.replace(/\s/g, "").replaceAll("−", "-"),
  );
  if (!m) return;
  function coefficient(s: string) {
    return Number(s === "-" ? "-1" : s === "+" || !s ? "1" : s);
  }
  const a = coefficient(m[1]),
    b = m[2] ? coefficient(m[2].slice(0, -1)) : 0,
    c = Number(m[3] || 0);
  if (!a) return;
  return (x: number) => a * x * x + b * x + c;
}
