import { useEffect, useRef } from 'react';
import { demoQuestions } from '../../helpers/landing/demoReplies';

export type DemoMessage = { from: 'you' | 'assistant'; text: string };

// The assistant inside the landing demo: a chat panel that the tour types into. It is a preview, labelled as one.
export default function DemoAssistant({ open, messages, thinking, draft }: {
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
        <img src="/images/favicon-32.png" alt="" width="18" height="18" />
        <strong>Ask StockSavvy</strong>
        <em>Preview</em>
        <b aria-hidden="true">&times;</b>
      </header>
      <div className="demo-chat-log" ref={log} role="log" aria-live="polite">
        <p data-from="assistant">Ask about today’s plan: what to prepare, what could sell out, what a game does.</p>
        {messages.length === 0 && (
          <div className="demo-chat-suggestions">
            {demoQuestions.map(text => <span key={text}>{text}</span>)}
          </div>
        )}
        {messages.map((message, index) => <p key={index} data-from={message.from}>{message.text}</p>)}
        {thinking && <p data-from="assistant" className="demo-chat-typing" role="status"><span className="sr-only">Assistant is typing</span><i /><i /><i /></p>}
      </div>
      <div className="demo-chat-form">
        <span data-tour="chat-input" data-empty={!draft}>{draft || 'Ask about today’s plan'}</span>
        <i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></i>
      </div>
    </aside>
  );
}
