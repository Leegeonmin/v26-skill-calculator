import { useEffect, useState } from "react";
import { answerInquiry, listInquiries, type AdminInquiry } from "../lib/notice";

function InquiryEntry({ item, session }: { item: AdminInquiry; session: string }) {
  const [answer, setAnswer] = useState(item.answer);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    setSaving(true);
    setError("");
    try {
      await answerInquiry(session, item.id, draft.trim());
      setAnswer(draft.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "답변을 등록하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  }
  return <article className="notice-page-inquiry-card notice-inquiry-form">
    <strong>{item.reply_enabled ? (answer ? "답변 완료" : "답변 대기") : "이전 방식으로 접수된 문의"}</strong>
    <small>#{item.inquiry_no} · {new Date(item.created_at).toLocaleString("ko-KR")}</small>
    <p className="inquiry-text">{item.message}</p>
    {item.contact && <p className="inquiry-text">연락처 · {item.contact}</p>}
    {answer && <div><strong>운영자 답변</strong><p className="inquiry-text">{answer}</p></div>}
    {!item.reply_enabled && <p>사이트 답변 기능 도입 전에 접수된 문의입니다.</p>}
    {item.reply_enabled && !answer && <>
      <label>운영자 답변<textarea rows={4} maxLength={4000} value={draft} disabled={saving}
        onChange={e => setDraft(e.target.value)} /></label>
      {error && <p role="alert">{error}</p>}
      <button className="primary-btn" disabled={saving || !draft.trim()} onClick={save}>
        {saving ? "등록 중…" : "답변 등록"}
      </button>
    </>}
  </article>;
}

function InquiryPage({ session, offset, onPage }: { session: string; offset: number; onPage: (n: number) => void }) {
  const [items, setItems] = useState<AdminInquiry[]>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    listInquiries(session, offset).then(rows => { if (active) setItems(rows); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [session, offset]);
  return <>
    {error && <p role="alert">{error}</p>}
    {!items && !error && <p role="status">문의함을 불러오는 중입니다.</p>}
    {items?.length === 0 && <p>접수된 문의가 없습니다.</p>}
    {items?.slice(0, 20).map(item => <InquiryEntry key={item.id} item={item} session={session} />)}
    <div className="admin-actions">
      {offset > 0 && <button className="ghost-btn" onClick={() => onPage(offset - 20)}>이전</button>}
      {items && items.length > 20 && <button className="ghost-btn" onClick={() => onPage(offset + 20)}>다음</button>}
    </div>
  </>;
}

export default function AdminInquiries({ session }: { session: string }) {
  const [offset, setOffset] = useState(0);
  const [revision, setRevision] = useState(0);
  return <section className="notice-inquiry-form">
    <h2>비공개 문의함</h2>
    <button className="ghost-btn" onClick={() => setRevision(n => n + 1)}>문의함 새로고침</button>
    <InquiryPage key={offset + ":" + revision} session={session} offset={offset} onPage={setOffset} />
  </section>;
}
