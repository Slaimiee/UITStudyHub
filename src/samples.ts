import { uid, type Library, type Course, type Lesson } from "./study";
const samples: [
  string,
  string,
  string,
  [string, string, [string, string][]][],
][] = [
  [
    "IT004",
    "Cơ sở dữ liệu",
    "Truy vấn SQL",
    [
      [
        "WHERE và HAVING",
        "Cần tìm khách hàng có ít nhất ba đơn đã giao. Ta lọc hai lần, mỗi lần trên một loại dữ liệu khác nhau.\n\n> **WHERE** lọc từng dòng trước khi nhóm. **HAVING** lọc nhóm sau khi tổng hợp.\n\n## Đếm số đơn theo khách hàng\n\n~~~sql\nSELECT ma_kh, COUNT(*)\nFROM don_hang\nWHERE trang_thai = 'Da giao'\nGROUP BY ma_kh\nHAVING COUNT(*) >= 3;\n~~~\n\nNếu khách có bốn đơn nhưng hai đơn bị hủy, chỉ hai dòng đi vào nhóm. Khách này bị loại ở bước cuối.",
        [
          [
            "Dùng mệnh đề nào để chỉ giữ các đơn đã giao trước khi nhóm?",
            "WHERE lọc từng dòng theo trạng thái đơn.",
          ],
          [
            "Muốn lọc khách có ít nhất 3 đơn sau khi nhóm thì viết gì?",
            "HAVING COUNT(*) >= 3",
          ],
        ],
      ],
      [
        "Gom nhóm",
        "Dùng **GROUP BY** để gom các dòng có cùng giá trị ở cột được chọn. Mỗi nhóm tạo ra một dòng tổng hợp.",
        [
          ["Đếm số đơn theo khách thì nhóm theo cột nào?", "Mã khách hàng."],
          [
            "GROUP BY khác ORDER BY thế nào?",
            "GROUP BY gom nhóm, ORDER BY sắp xếp kết quả.",
          ],
        ],
      ],
      [
        "Giá trị NULL",
        "NULL biểu thị giá trị chưa biết hoặc thiếu. Để kiểm tra, dùng `IS NULL`.",
        [
          [
            "COUNT(cot) có đếm NULL không?",
            "Không. COUNT(*) đếm dòng, còn COUNT(cot) bỏ qua NULL.",
          ],
        ],
      ],
    ],
  ],
  [
    "IT007",
    "Hệ điều hành",
    "Quản lý tiến trình",
    [
      [
        "Tiến trình và chương trình",
        "**Chương trình** là tập lệnh lưu trong tệp. Khi hệ điều hành chạy chương trình, nó tạo tiến trình để theo dõi lần thực thi đó.\n\n> Một chương trình có thể tạo ra nhiều tiến trình.",
        [
          [
            "Tiến trình khác tệp chương trình ở điểm nào?",
            "Tiến trình có trạng thái thực thi và tài nguyên riêng.",
          ],
          [
            "Hai tiến trình cùng chương trình có dùng chung toàn bộ trạng thái?",
            "Không, mỗi tiến trình có trạng thái thực thi riêng.",
          ],
        ],
      ],
      [
        "Hàng đợi sẵn sàng",
        "Tiến trình ở trạng thái **Ready** chỉ còn chờ CPU. Tiến trình **Waiting** chờ sự kiện khác.",
        [
          [
            "A chờ đọc đĩa, B chờ CPU. Ai có thể chạy ngay khi CPU rảnh?",
            "B đang ở trạng thái Ready.",
          ],
          [
            "Sau khi hoàn tất I/O, tiến trình đang chờ thường chuyển sang đâu?",
            "Hàng đợi sẵn sàng.",
          ],
        ],
      ],
      [
        "Vai trò của hệ điều hành",
        "Hệ điều hành điều phối việc truy cập phần cứng và chia sẻ tài nguyên giữa các tiến trình.",
        [["Ai điều phối quyền truy cập thiết bị?", "Hệ điều hành."]],
      ],
    ],
  ],
];
export function withSamples(data: Library): Library {
  const courses: Course[] = [],
    notes: Lesson[] = [];
  for (const [code, name, chapter, lessons] of samples) {
    const id = uid();
    courses.push({
      id: uid(),
      code,
      name,
      term: "2026–2027 · HK1",
      archived: false,
      chapters: [{ id, name: chapter }],
    });
    for (const [title, body, cards] of lessons)
      notes.push({
        id: uid(),
        title,
        body,
        chapter: id,
        position: 0,
        cards: cards.map(([prompt, answer]) => ({
          id: uid(),
          prompt,
          answer,
          attempts: [],
        })),
      });
  }
  return {
    ...data,
    courses: [...data.courses, ...courses],
    notes: [...data.notes, ...notes],
    current: notes[0].id,
  };
}
