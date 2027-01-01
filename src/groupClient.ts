type Role = "owner" | "editor" | "viewer";
export type Group = {
  id: string;
  title: string;
  role: Role;
  hidden: boolean;
  expires: string | null;
};
export type SharedLesson = Group & {
  body: string;
  revision: number;
  edits?: { id: string; author: string; base: number; body: string }[];
  reasons?: string[];
  passes?: { id: string; role: Role; expires: string; member: string | null }[];
};
type Reply = {
  list: Group[];
  read: SharedLesson;
  publish: { id: string };
  join: { id: string };
  invite: { code: string };
  propose: unknown;
  approve: unknown;
  reject: unknown;
  report: unknown;
  restore: unknown;
  remove: unknown;
  revoke: unknown;
};
export async function groupsRpc<A extends keyof Reply>(
  token: string,
  action: A,
  params: object = {},
): Promise<Reply[A]> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (
    !token ||
    !key?.startsWith("sb_publishable_") ||
    !/^https:\/\/[a-z0-9.-]+$/i.test(url)
  )
    throw Error("Không thể kết nối nhóm.");
  const res = await fetch(url + "/rest/v1/rpc/studyhub_groups", {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      apikey: key,
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({ action, params }),
  });
  if (!res.ok) {
    const message = (await res.json().catch(() => null))?.message;
    if (message === "conflict")
      throw Error("Bản đã thay đổi. Hãy tải lại và so sánh trước khi duyệt.");
    throw Error(
      "Không thể thực hiện. Kiểm tra mã mời, thời hạn, quyền truy cập hoặc phiên đăng nhập.",
    );
  }
  return res.json();
}
