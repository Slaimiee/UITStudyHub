import type { LabTask } from "./labTasks";

const lessons = [
  [
    "it003",
    "sort",
    "Sắp xếp nổi bọt",
    "Nhập dãy tăng dần sau khi sắp xếp.",
    "5 2 4 1 3",
    "1 2 3 4 5",
    "Mỗi lượt đưa phần tử lớn nhất chưa cố định về cuối.",
  ],
  [
    "it003",
    "tree",
    "Cây tìm kiếm nhị phân",
    "Chèn các khóa theo thứ tự đã cho. Nhập kết quả duyệt tiền tự.",
    "5 3 8 1 4 7",
    "5 3 1 4 8 7",
    "Duyệt gốc rồi đến cây con trái và cây con phải.",
  ],
  [
    "it003",
    "graph",
    "Duyệt đồ thị BFS",
    "Nhập thứ tự BFS trên đồ thị vô hướng từ đỉnh đầu tiên. Xét cạnh theo thứ tự nhập.",
    "1-2 1-3 2-4 3-5 4-5",
    "1 2 3 4 5",
    "Đánh dấu đỉnh khi đưa vào hàng đợi để tránh lặp.",
  ],
  [
    "it007",
    "fcfs",
    "Lập lịch CPU · FCFS",
    "Mỗi cặp là thời điểm đến và thời lượng CPU. Nhập thời gian chờ theo thứ tự P1, P2, P3.",
    "0:4 1:3 2:1",
    "0 3 5",
    "CPU bắt đầu từng tiến trình ở 0, 4 và 7. Trừ thời điểm đến để tính thời gian chờ.",
  ],
  [
    "it007",
    "memory",
    "Bộ nhớ · FIFO",
    "Nhập tổng số lỗi trang với ba khung trống ban đầu.",
    "1 2 3 1 4 2 5",
    "5",
    "Truy cập lại 1 và 2 khi còn trong bộ nhớ không gây lỗi trang.",
  ],
  [
    "it007",
    "deadlock",
    "Phát hiện deadlock",
    "Mỗi cạnh a-b nghĩa là Pa chờ Pb. Nhập số tiến trình trong chu trình chờ, mỗi tài nguyên chỉ có một bản.",
    "1-2 2-3 3-1 4-2",
    "3",
    "P1, P2 và P3 chờ nhau. P4 bị chặn nhưng nằm ngoài chu trình.",
  ],
] as const;

export function simTasks(kind: string): LabTask[] {
  return lessons
    .filter(([course]) => course === kind)
    .map(([course, mode, title, prompt, input, expected, explanation]) => ({
      id: course + "-" + mode,
      mode,
      title,
      prompt,
      input,
      expected,
      explanation,
      filename: course + "-" + mode + ".txt",
      starter: [title, prompt, input, "", "Kết quả dự đoán", ""].join("\n"),
    }));
}

type Edge = [number, number];
export type Frame = {
  note: string;
  cells: number[];
  focus?: number[];
  edges?: Edge[];
  positions?: Map<number, Edge>;
  timeline?: { id: number; start: number; end: number }[];
};
export const hints: Record<string, string> = {
  sort: "Nhập 1–12 số nguyên từ 0 đến 99, cách nhau bằng dấu cách.",
  tree: "Nhập 1–12 khóa khác nhau từ 0 đến 99, cách nhau bằng dấu cách.",
  graph:
    "Nhập tối đa 12 cạnh vô hướng a-b (đỉnh 1–99). BFS bắt đầu từ đỉnh đầu tiên.",
  fcfs: "Nhập tối đa 12 cặp đến:thời_lượng (0–99, thời lượng > 0). Cùng lúc đến thì ưu tiên thứ tự nhập.",
  memory: "Nhập 1–12 số trang từ 0 đến 99. Ba khung trang thay theo FIFO.",
  deadlock:
    "Nhập tối đa 12 cạnh a-b (Pa chờ Pb, 1–99). Mỗi tài nguyên có một bản, mỗi tiến trình chờ tối đa một tiến trình khác.",
};

export function simulate(mode: string, input: string): Frame[] {
  const tokens = input.trim().split(/\s+/);
  const invalid = () => {
    throw new Error(hints[mode]);
  };
  if (tokens.length > 12) invalid();
  const frames: Frame[] = [];
  if (mode === "fcfs") {
    const jobs = tokens
      .map((pair, i) => {
        if (!/^\d{1,2}:[1-9]\d?$/.test(pair)) invalid();
        const [arrival, duration] = pair.split(":").map(Number);
        return { arrival, duration, id: i + 1 };
      })
      .sort((a, b) => a.arrival - b.arrival);
    const timeline: NonNullable<Frame["timeline"]> = [];
    const waits: number[] = [];
    let clock = 0;
    for (const { arrival, duration, id } of jobs) {
      const start = Math.max(clock, arrival);
      if (clock < start) timeline.push({ id: 0, start: clock, end: start });
      clock = start + duration;
      timeline.push({ id, start, end: clock });
      waits[id - 1] = start - arrival;
      frames.push({
        cells: [],
        timeline: [...timeline],
        note:
          "Thời gian chờ · " +
          waits.flatMap((w, i) => "P" + (i + 1) + " = " + w).join(", "),
      });
    }
    return frames;
  }
  if (mode === "graph" || mode === "deadlock") {
    const edges = tokens.map((pair) => {
      if (!/^[1-9]\d?-[1-9]\d?$/.test(pair)) invalid();
      return pair.split("-").map(Number) as Edge;
    });
    const cells = [...new Set(edges.flat())];
    if (cells.length > 12) throw new Error("Chỉ hỗ trợ tối đa 12 đỉnh.");
    if (mode === "deadlock") {
      const waiting = new Map<number, number>();
      for (const [a, b] of edges) {
        if (waiting.has(a)) invalid();
        waiting.set(a, b);
        const cycle = new Set<number>();
        for (const start of waiting.keys()) {
          const path: number[] = [];
          let node: number | undefined = start;
          while (node !== undefined) {
            const index = path.indexOf(node);
            if (index >= 0) {
              path.slice(index).forEach((v) => cycle.add(v));
              break;
            }
            path.push(node);
            node = waiting.get(node);
          }
        }
        frames.push({
          cells,
          edges: [...waiting],
          focus: [...cycle],
          note:
            "P" +
            a +
            " chờ P" +
            b +
            ". " +
            (cycle.size
              ? "Deadlock · " + cycle.size + " tiến trình trong chu trình chờ."
              : "Chưa có chu trình chờ."),
        });
      }
      return frames;
    }
    const adj = new Map(cells.map((id) => [id, [] as number[]]));
    for (const [a, b] of edges) {
      adj.get(a)!.push(b);
      adj.get(b)!.push(a);
    }
    const queue = [cells[0]],
      seen = new Set(queue);
    const order: number[] = [];
    for (const id of queue) {
      order.push(id);
      for (const next of adj.get(id)!)
        if (!seen.has(next)) {
          queue.push(next);
          seen.add(next);
        }
      frames.push({
        cells,
        edges,
        focus: [id],
        note:
          "Đã duyệt · " +
          order.join(" → ") +
          " · Hàng đợi · " +
          (queue.slice(order.length).join(" ") || "trống"),
      });
    }
    return frames;
  }
  if (!tokens.every((t) => /^\d{1,2}$/.test(t))) invalid();
  const values = tokens.map(Number);
  if (mode === "memory") {
    const pages: number[] = [];
    let faults = 0;
    for (const page of values) {
      const hit = pages.includes(page);
      if (!hit) {
        faults++;
        if (pages.length === 3) pages.shift();
        pages.push(page);
      }
      frames.push({
        cells: [...pages],
        focus: [pages.indexOf(page)],
        note:
          "Trang " +
          page +
          (hit ? " đã có." : " gây lỗi trang.") +
          " Tổng lỗi · " +
          faults +
          ". Khung cũ nhất ở bên trái.",
      });
    }
  } else if (mode === "tree") {
    if (new Set(values).size !== values.length) invalid();
    const children = new Map<number, [number?, number?]>();
    const edges: Edge[] = [];
    values.forEach((v, i) => {
      if (i) {
        let p = values[0];
        while (true) {
          const side = v < p ? 0 : 1;
          const pair = children.get(p)!;
          const next = pair[side];
          if (next === undefined) {
            pair[side] = v;
            edges.push([p, v]);
            break;
          }
          p = next;
        }
      }
      children.set(v, []);
      const positions = new Map<number, Edge>(),
        order: number[] = [];
      function visit(node: number | undefined, depth: number) {
        if (node === undefined) return;
        order.push(node);
        const [left, right] = children.get(node)!;
        visit(left, depth + 1);
        positions.set(node, [positions.size, depth]);
        visit(right, depth + 1);
      }
      visit(values[0], 0);
      frames.push({
        cells: order,
        positions,
        edges: [...edges],
        focus: [v],
        note: "Chèn " + v + " · Tiền tự · " + order.join(" → "),
      });
    });
  } else if (mode === "sort") {
    let count = 0;
    frames.push({ cells: [...values], note: "Dãy ban đầu" });
    for (let end = values.length - 1; end > 0; end--) {
      let swapped = false;
      for (let i = 0; i < end; i++) {
        const a = values[i],
          b = values[i + 1];
        if (a > b) {
          values[i] = b;
          values[i + 1] = a;
          swapped = true;
        }
        count++;
        frames.push({
          cells: [...values],
          focus: [i, i + 1],
          note:
            "So sánh lần " +
            count +
            " · " +
            a +
            (a > b ? " > " : " ≤ ") +
            b +
            (a > b ? " · Đổi chỗ" : " · Giữ nguyên"),
        });
      }
      if (!swapped) break;
    }
  }
  return frames;
}
