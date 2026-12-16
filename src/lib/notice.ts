import { getSupabaseClient } from "./supabase";

export type Inquiry = {
  message: string;
  created_at: string;
  answer: string | null;
  answered_at: string | null;
};

export type AdminInquiry = Inquiry & {
  inquiry_no: number;
  id: string;
  reply_enabled: boolean;
  contact: string | null;
};

function client() {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("문의 서비스에 연결할 수 없습니다.");
  return supabase;
}

export async function submitInquiry(request: string, message: string, password: string | null): Promise<number> {
  const { data, error } = await client().rpc("create_private_inquiry", {
    p_request: request, p_message: message, p_password: password,
  });
  if (error) throw new Error("접수 여부를 확인하지 못했습니다. 다시 시도해 주세요.");
  return data;
}

export type InquirySummary = { inquiry_no: number; created_at: string; answered: boolean };

export async function listPrivateInquiries(mine: boolean, before: number | null): Promise<InquirySummary[]> {
  const { data, error } = await client().rpc("list_private_inquiries", { p_mine: mine, p_before: before });
  if (error) throw new Error("목록을 불러오지 못했습니다. 다시 시도해 주세요.");
  return data;
}

export async function readInquiry(number: number, password: string | null): Promise<Inquiry> {
  const { data, error } = await client().rpc("read_private_inquiry", { p_number: number, p_password: password });
  if (error) throw new Error("문의를 불러오지 못했습니다. 다시 시도해 주세요.");
  if (!data?.[0]) throw new Error(password === null ? "이 계정의 문의를 찾을 수 없습니다."
    : "열 수 없습니다. 비밀번호를 확인해 주세요. 5회 틀리면 5분 뒤 다시 시도할 수 있습니다.");
  return data[0];
}

function adminError(message: string) {
  return message.includes("ADMIN_SESSION_REQUIRED")
    ? "관리자 세션이 만료됐습니다. 다시 로그인해 주세요."
    : "처리하지 못했습니다. 문의함을 새로고침해 주세요.";
}

export async function listInquiries(session: string, offset: number): Promise<AdminInquiry[]> {
  const { data, error } = await client().rpc("admin_inquiry_page", { p_session_token: session, p_offset: offset });
  if (error) throw new Error(adminError(error.message));
  return data;
}

export async function answerInquiry(session: string, id: string, answer: string): Promise<string> {
  const { data, error } = await client().rpc("admin_answer_inquiry", {
    p_session_token: session, p_id: id, p_answer: answer,
  });
  if (error) throw new Error(adminError(error.message));
  return data;
}
