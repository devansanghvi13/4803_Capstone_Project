import { useStoreProfile } from '../../helpers/settings/storeProfile';
import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import type { FormEvent } from 'react';
import Arrow from '../shared/Arrow';
import { askAssistant } from '../../helpers/chat/chatAPI';
import '../../css/chat.css';

// The assistant answers from the same forecast, weather and event data as the plan (POST /chat).
const suggestions = [
  'What should I prepare this week?',
  'How should the weather change my prep?',
  'Is anything nearby that could affect this weekend?',
];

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

  async function ask(text: string) {
    const question = text.trim();
    if (!question || thinking) return;
    const conversation: Message[] = [...messages, { from: 'you', text: question }];
    setMessages(conversation);
    setDraft('');
    setThinking(true);
    try {
      const reply = await askAssistant(conversation.map(message => ({ role: message.from === 'you' ? 'user' : 'assistant', content: message.text })));
      setMessages(previous => [...previous, { from: 'assistant', text: reply }]);
    } catch {
      setMessages(previous => [...previous, { from: 'assistant', text: 'I couldn’t reach the assistant just now. Please try again.' }]);
    } finally {
      setThinking(false);
    }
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
          <p className="chat-bubble" data-from="assistant">Ask about your plan: what to prepare, the weather and nearby events. This is a preview, so check important numbers on the plan itself.</p>
          {messages.length === 0 && <div className="chat-suggestions">
            {suggestions.map(text => <button key={text} onClick={() => ask(text)}>{text}</button>)}
          </div>}
          {messages.map((message, index) => <div key={index} className="chat-bubble" data-from={message.from}>{message.from === 'assistant' ? <ReactMarkdown>{message.text}</ReactMarkdown> : message.text}</div>)}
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
