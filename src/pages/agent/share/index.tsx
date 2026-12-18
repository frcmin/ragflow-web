import React, { useCallback, useEffect, useRef, useState } from 'react';

type WebMessage = {
  id: number;
  direction: 'in' | 'out';
  text: string;
  at?: string;
};

const STORAGE_PREFIX = 'qiuwei-web-visitor-';

function newVisitor() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => String(b % 10)).join('');
}

function readToken() {
  return new URLSearchParams(window.location.search).get('token')?.trim() || '';
}

function visitorKey(token: string) {
  return STORAGE_PREFIX + token;
}

function readVisitor(token: string) {
  const fromURL = new URLSearchParams(window.location.search).get('visitor')?.trim() || '';
  if (/^[0-9A-Za-z]{16,64}$/.test(fromURL)) {
    localStorage.setItem(visitorKey(token), fromURL);
    return fromURL;
  }
  const saved = localStorage.getItem(visitorKey(token)) || '';
  if (/^[0-9A-Za-z]{16,64}$/.test(saved)) return saved;
  const created = newVisitor();
  localStorage.setItem(visitorKey(token), created);
  const url = new URL(window.location.href);
  url.searchParams.set('visitor', created);
  window.history.replaceState(null, '', url.toString());
  return created;
}

async function chatBase() {
  try {
    const res = await fetch('/conf.json');
    const data = await res.json();
    const base = String(data?.webChatBase || '').trim().replace(/\/$/, '');
    if (base) return base;
  } catch {
    // conf.json is copied beside the page; a missing file falls through.
  }
  return 'http://43.142.171.149:18084';
}

const pageStyle: React.CSSProperties = {
  height: '100%',
  minHeight: '100vh',
  display: 'flex',
  flexDirection: 'column',
  background: '#f5f6f8',
  color: '#1f2329',
};

const SharePage = () => {
  const token = readToken();
  const [visitor, setVisitor] = useState('');
  const [title, setTitle] = useState('网页咨询');
  const [messages, setMessages] = useState<WebMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const baseRef = useRef('');
  const afterRef = useRef(0);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const remember = useCallback((rows: WebMessage[]) => {
    if (rows.length === 0) return;
    setMessages((prev) => {
      const seen = new Set(prev.map((item) => item.id));
      const next = [...prev];
      rows.forEach((item) => {
        if (!seen.has(item.id)) next.push(item);
      });
      next.sort((a, b) => a.id - b.id);
      afterRef.current = next[next.length - 1]?.id || afterRef.current;
      return next;
    });
  }, []);

  useEffect(() => {
    if (!token) return;
    const id = readVisitor(token);
    setVisitor(id);
    let stop = false;
    let timer = 0;
    const run = async () => {
      const base = await chatBase();
      if (stop) return;
      baseRef.current = base;
      const info = await fetch(`${base}/codes/${encodeURIComponent(token)}`);
      if (info.ok) {
        const data = await info.json();
        if (data?.name) setTitle(String(data.name));
      } else {
        setError('这个链接已经失效');
        return;
      }
      const opened = await fetch(`${base}/open/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitor_id: id }),
      });
      if (!opened.ok) {
        setError('暂时打不开会话');
        return;
      }
      const data = await opened.json();
      remember(data.messages || []);
      timer = window.setInterval(async () => {
        const res = await fetch(
          `${base}/messages/${encodeURIComponent(token)}?visitor=${encodeURIComponent(id)}&after=${afterRef.current}`,
        );
        if (!res.ok) return;
        const body = await res.json();
        remember(body.messages || []);
      }, 2000);
    };
    run().catch(() => setError('连接失败'));
    return () => {
      stop = true;
      if (timer) window.clearInterval(timer);
    };
  }, [token, remember]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  const send = async () => {
    const value = text.trim();
    if (!value || sending || !visitor || !baseRef.current) return;
    setSending(true);
    setText('');
    try {
      const res = await fetch(`${baseRef.current}/messages/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitor_id: visitor, text: value }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.message || '发送失败');
        setText(value);
        return;
      }
      const rows: WebMessage[] = [];
      if (data.inbound_id) rows.push({ id: Number(data.inbound_id), direction: 'in', text: value });
      if (data.answer && data.answer_id) {
        rows.push({ id: Number(data.answer_id), direction: 'out', text: String(data.answer) });
      }
      remember(rows);
    } catch {
      setError('发送失败');
      setText(value);
    } finally {
      setSending(false);
    }
  };

  if (!token) {
    return <div style={pageStyle}><p style={{ margin: 24 }}>链接不完整</p></div>;
  }

  return (
    <div style={pageStyle}>
      <header style={{ padding: '14px 16px', background: '#fff', borderBottom: '1px solid #e6e8eb' }}>
        <strong>{title}</strong>
        <div style={{ marginTop: 4, color: '#8a9099', fontSize: 12 }}>账户 {visitor}</div>
      </header>
      <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
        {messages.map((item) => (
          <div
            key={item.id}
            style={{
              display: 'flex',
              justifyContent: item.direction === 'in' ? 'flex-end' : 'flex-start',
              marginBottom: 10,
            }}
          >
            <div
              style={{
                maxWidth: '78%',
                padding: '8px 12px',
                borderRadius: 8,
                whiteSpace: 'pre-wrap',
                background: item.direction === 'in' ? '#1677ff' : '#fff',
                color: item.direction === 'in' ? '#fff' : '#1f2329',
              }}
            >
              {item.text}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      {error ? <div style={{ padding: '0 16px 8px', color: '#cf1322', fontSize: 13 }}>{error}</div> : null}
      <form
        style={{ display: 'flex', gap: 8, padding: 12, background: '#fff', borderTop: '1px solid #e6e8eb' }}
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="输入文字"
          style={{ flex: 1, border: '1px solid #d9d9d9', borderRadius: 6, padding: '8px 10px' }}
        />
        <button type="submit" disabled={sending || !text.trim()} style={{ padding: '0 16px' }}>
          发送
        </button>
      </form>
    </div>
  );
};

export default SharePage;
