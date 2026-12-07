import { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { demoQuestions } from '../../helpers/landing/demoReplies';
import Arrow from '../shared/Arrow';

export type DemoMessage = { from: 'you' | 'assistant'; text: string };

// The assistant inside the landing demo: a chat panel matching ChatAssistant's layout, header actions, and Markdown replies.
export default function DemoAssistant({ business, open, messages, thinking, draft }: {
  business: string;
  open: boolean;
  messages: DemoMessage[];
  thinking: boolean;
  draft: string;
}) {
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' }); }, [messages, thinking]);
  return (
    <aside id="demo-assistant" className="demo-chat" data-open={open} aria-label="Assistant preview" inert={!open}>
      <header>
        <img src="/images/stocksavvy-glass.png" alt="" width="22" height="22" />
        <strong>Ask about {business}</strong>
        <span className="demo-chat-actions" aria-hidden="true">
          <span className="demo-chat-icon-btn" data-disabled={messages.length === 0 && !draft && !thinking}>
            <svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </span>
          <span className="demo-chat-icon-btn">
            <svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </span>
        </span>
      </header>
      <div className="demo-chat-log" ref={log} role="log" aria-live="polite">
        <p data-from="assistant">Ask about prep, weather, or nearby events. Check quantities in your plan.</p>
        {messages.length === 0 && (
          <div className="demo-chat-suggestions">
            {demoQuestions.map((text, index) => (
              <button type="button" key={text} data-tour={`chat-suggestion-${index}`}>
                {text}
              </button>
            ))}
          </div>
        )}
        {messages.map((message, index) => (
          <div key={index} className="demo-chat-bubble" data-from={message.from}>
            {message.from === 'assistant' ? <ReactMarkdown>{message.text}</ReactMarkdown> : message.text}
          </div>
        ))}
        {thinking && <p data-from="assistant" className="demo-chat-typing" role="status"><span className="sr-only">Assistant is typing</span><i /><i /><i /></p>}
      </div>
      <div className="demo-chat-form">
        <span data-tour="chat-input" data-empty={!draft}>{draft || 'Ask about today’s plan'}</span>
        <button type="button" className="demo-chat-send" data-tour="chat-send" data-ready={Boolean(draft.trim())} aria-label="Send message">
          <Arrow />
        </button>
      </div>
    </aside>
  );
}
