import { useStoreProfile } from '../../helpers/settings/storeProfile';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Arrow from '../shared/Arrow';
import '../../css/chat.css';

// The assistant is a later-phase feature (PRODUCT.md), so this is the interface only: it is labeled
// Preview and says so when asked. Upgrade path: replace `reply` with a call to the assistant endpoint.
const suggestions = [
  'Why is the almond croissant low today?',
  'What sells out first on game days?',
  'How should rain change my prep?',
];
const reply = 'I can’t answer questions yet. The assistant arrives in a later phase. For now, tap Why? on any item to see what is driving its quantity.';

type Message = { from: 'you' | 'assistant'; text: string };

export default function ChatAssistant() {
  const business = useStoreProfile().name.trim();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panel.current?.contains(target) || launcher.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' });
  }, [messages, thinking]);

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }

  function ask(text: string) {
    const question = text.trim();
    if (!question || thinking) return;
    setMessages(previous => [...previous, { from: 'you', text: question }]);
    setDraft('');
    setThinking(true);
    window.setTimeout(() => {
      setMessages(previous => [...previous, { from: 'assistant', text: reply }]);
      setThinking(false);
    }, 700);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    ask(draft);
  }

  return (
    <>
      <section id="assistant" ref={panel} className="chat" data-open={open} role="dialog" aria-labelledby="assistant-title" inert={!open}
        onKeyDown={event => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            close();
          }
        }}>
        <header className="chat-head">
          <img src="/images/stocksavvy-glass.png" alt="" width="30" height="30" />
          <h2 id="assistant-title" ref={heading} tabIndex={-1}>{business ? `Ask about ${business}` : 'Assistant'}</h2>
          <button type="button" className="chat-close" aria-label="Close assistant" onClick={close}>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </header>

        <div className="chat-log" ref={log} role="log" aria-live="polite">
          <p className="chat-bubble" data-from="assistant">Ask about today’s plan: what to prepare, what could sell out, what could be left over. This is a preview, so I can’t answer yet.</p>
          {messages.length === 0 && <div className="chat-suggestions">
            {suggestions.map(text => <button key={text} onClick={() => ask(text)}>{text}</button>)}
          </div>}
          {messages.map((message, index) => <p key={index} className="chat-bubble" data-from={message.from}>{message.text}</p>)}
          {thinking && <p className="chat-bubble chat-typing" data-from="assistant" role="status"><span className="sr-only">Assistant is typing</span><i /><i /><i /></p>}
        </div>

        <form className="chat-form" onSubmit={submit}>
          <input value={draft} onChange={event => setDraft(event.target.value)} aria-label="Message" placeholder="Ask about today’s plan" />
          <button className="chat-send" aria-label="Send message" disabled={!draft.trim() || thinking}><Arrow /></button>
        </form>
      </section>

      <button ref={launcher} className="btn btn--primary chat-launcher" aria-expanded={open} aria-controls="assistant"
        aria-label={open ? 'Close assistant' : 'Open assistant'} onClick={() => (open ? close() : setOpen(true))}>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V15a2.5 2.5 0 0 1-2-2.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
      </button>
    </>
  );
}
