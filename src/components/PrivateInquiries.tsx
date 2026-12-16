import { useEffect, useRef, useState, type FormEvent } from "react";
import { listPrivateInquiries, readInquiry, submitInquiry, type Inquiry, type InquirySummary } from "../lib/notice";

const marker = "cpbv-guest-inquiry:";

function savedHere(number: number) {
  try { return Boolean(localStorage.getItem(marker + number)); } catch { return false; }
}

function InquiryReader({ number, guest }: { number: number; guest: boolean }) {
  const [password, setPassword] = useState("");
  const [detail, setDetail] = useState<Inquiry>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (guest) return;
    let active = true;
    readInquiry(number, null).then(item => { if (active) setDetail(item); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [guest, number]);

  async function open(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      setDetail(await readInquiry(number, guest ? password : null));
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "문의를 열지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  if (detail) return <article className="notice-inquiry-form">
    <h3>문의 #{number}</h3>
    <p className="inquiry-text">{detail.message}</p>
    <strong>{detail.answer ? "운영자 답변" : "답변 대기 중"}</strong>
    {detail.answer && <p className="inquiry-text">{detail.answer}</p>}
    {detail.answered_at && <small>{new Date(detail.answered_at).toLocaleString("ko-KR")}</small>}
  </article>;
  if (!guest && !error) return <p role="status">문의를 불러오는 중입니다.</p>;
  return <form className="notice-inquiry-form" onSubmit={open}>
    {guest && <label>#{number} 문의 비밀번호<input type="password" autoComplete="off" required
      maxLength={64} value={password} onChange={e => setPassword(e.target.value)} /></label>}
    {error && <p role="alert">{error}</p>}
    <button className="primary-btn" disabled={busy}>{busy ? "확인 중…" : "본문과 답변 보기"}</button>
  </form>;
}

function InquiryList({ mine, before, next, previous }: {
  mine: boolean; before: number | null; next: (cursor: number) => void; previous?: () => void;
}) {
  const [rows, setRows] = useState<InquirySummary[]>();
  const [selected, setSelected] = useState<number | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    listPrivateInquiries(mine, before).then(items => { if (active) setRows(items); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [mine, before]);
  return <>
    {error && <p role="alert">{error}</p>}
    {!rows && !error && <p role="status">목록을 불러오는 중입니다.</p>}
    {rows?.length === 0 && <p>접수된 문의가 없습니다.</p>}
    {rows?.slice(0, 20).map(row => <div key={row.inquiry_no} className="notice-inquiry-form">
      <button className="ghost-btn" aria-expanded={selected === row.inquiry_no}
        onClick={() => setSelected(selected === row.inquiry_no ? null : row.inquiry_no)}>
        #{row.inquiry_no} · {new Date(row.created_at).toLocaleString("ko-KR")} · {row.answered ? "답변 완료" : "답변 대기"}
        {!mine && savedHere(row.inquiry_no) && " · 이 기기에서 작성"}
      </button>
      {selected === row.inquiry_no && <InquiryReader number={row.inquiry_no} guest={!mine} />}
    </div>)}
    <div className="admin-actions">
      {previous && <button className="ghost-btn" onClick={previous}>이전</button>}
      {rows && rows.length > 20 && <button className="ghost-btn" onClick={() => next(rows[19].inquiry_no)}>다음</button>}
    </div>
  </>;
}

export default function PrivateInquiries({ signedIn }: { signedIn: boolean }) {
  const [mine, setMine] = useState(signedIn);
  const [cursors, setCursors] = useState<number[]>([]);
  const [revision, setRevision] = useState(0);
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [received, setReceived] = useState<number>();
  const [error, setError] = useState("");
  const request = useRef("");
  const before = cursors.at(-1) ?? null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!message.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      request.current ||= crypto.randomUUID();
      const number = await submitInquiry(request.current, message.trim(), signedIn ? null : password);
      if (!signedIn) {
        try { localStorage.setItem(marker + number, "1"); } catch { /* The public receipt number still works. */ }
      }
      setReceived(number);
      setPassword("");
      setMessage("");
      request.current = "";
      setMine(signedIn);
      setCursors([]);
      setRevision(n => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "문의 접수에 실패했습니다.");
    } finally {
      setSending(false);
    }
  }
  return <section className="info-page-card notice-inquiry-form">
    <h2>비공개 문의하기</h2>
    <form className="notice-inquiry-form" onSubmit={submit}>
      <label>문의 내용<textarea required rows={5} maxLength={2000} disabled={sending} value={message}
        onChange={e => { request.current = ""; setReceived(undefined); setMessage(e.target.value); }} /></label>
      {!signedIn && <label>문의 비밀번호 (6~64자)<input type="password" required minLength={6} maxLength={64}
        autoComplete="new-password" disabled={sending} value={password}
        onChange={e => { request.current = ""; setPassword(e.target.value); }} /></label>}
      <p>{signedIn ? "접수 후 내 문의에서 답변을 확인하세요."
        : "접수번호를 기억해 주세요. 다른 기기에서도 비회원 문의 목록에서 번호를 선택하고 비밀번호를 입력하면 답변을 볼 수 있습니다."}</p>
      {error && <p role="alert">{error}</p>}
      <button className="primary-btn" disabled={sending || !message.trim()}>{sending ? "접수 중…" : "문의 접수"}</button>
    </form>
    {received && <p role="status">문의 #{received}번이 접수되었습니다.</p>}
    <h2>{mine ? "내 문의" : "비회원 문의 목록"}</h2>
    <div className="admin-actions">
      {signedIn && <button className="ghost-btn" onClick={() => { setMine(!mine); setCursors([]); }}>
        {mine ? "비회원 문의 보기" : "내 문의 보기"}
      </button>}
      <button className="ghost-btn" onClick={() => { setCursors([]); setRevision(n => n + 1); }}>목록 새로고침</button>
    </div>
    <InquiryList key={[mine, before, revision].join("-")} mine={mine} before={before}
      next={cursor => setCursors([...cursors, cursor])}
      previous={cursors.length ? () => setCursors(cursors.slice(0, -1)) : undefined} />
  </section>;
}
