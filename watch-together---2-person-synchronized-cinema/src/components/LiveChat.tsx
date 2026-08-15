import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, Smile } from 'lucide-react';
import { ChatMessage } from '../types';

interface LiveChatProps {
  messages: ChatMessage[];
  currentUserId: string;
  onSendMessage: (text: string, reactionEmoji?: string) => void;
  onSendReaction: (emoji: string) => void;
}

const QUICK_REACTIONS = ['❤️', '🔥', '😂', '🍿', '😱', '👏', '🎬'];

export const LiveChat: React.FC<LiveChatProps> = ({
  messages,
  currentUserId,
  onSendMessage,
  onSendReaction,
}) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleQuickReaction = (emoji: string) => {
    onSendReaction(emoji);
    onSendMessage(emoji, emoji);
  };

  return (
    <div id="live-chat-panel" className="flex flex-col h-96 sm:h-[420px] bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
      {/* Chat Header */}
      <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
        <div className="flex items-center space-x-2">
          <MessageSquare className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-bold text-white uppercase tracking-widest">Live Chat</h3>
        </div>
        <span className="text-[10px] text-white/40 font-medium">Real-time sync</span>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-white/40 space-y-2">
            <MessageSquare className="w-8 h-8 opacity-30" />
            <p className="text-xs font-light">No messages yet. Send a message or react!</p>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.isSystem) {
              return (
                <div key={msg.id} className="flex items-center justify-center my-2">
                  <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] text-white/60 font-light flex items-center space-x-1.5 shadow-sm">
                    <span>{msg.userAvatar}</span>
                    <span>{msg.text}</span>
                  </div>
                </div>
              );
            }

            const isMe = msg.userId === currentUserId;

            return (
              <div
                key={msg.id}
                className={`flex items-start space-x-2 ${isMe ? 'flex-row-reverse space-x-reverse' : 'flex-row'}`}
              >
                <div className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-sm shrink-0">
                  {msg.userAvatar || '🍿'}
                </div>

                <div className={`flex flex-col max-w-[78%] ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className={`flex items-center space-x-1.5 text-[10px] text-white/40 ${isMe ? 'justify-end' : ''}`}>
                    <span className="font-medium text-white/70">{msg.userName}</span>
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div
                    className={`px-3.5 py-2 rounded-2xl text-xs font-normal leading-relaxed break-words shadow-sm ${
                      isMe
                        ? 'bg-indigo-600 text-white rounded-tr-none'
                        : 'bg-white/5 text-white/90 rounded-tl-none border border-white/10'
                    }`}
                  >
                    {msg.reactionEmoji && msg.text === msg.reactionEmoji ? (
                      <span className="text-2xl">{msg.reactionEmoji}</span>
                    ) : (
                      msg.text
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Reaction Bar */}
      <div className="px-3.5 py-2 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-1 overflow-x-auto">
        <span className="text-[10px] uppercase font-semibold text-white/40 shrink-0 mr-1 flex items-center gap-1">
          <Smile className="w-3 h-3 text-indigo-400" /> React:
        </span>
        <div className="flex items-center space-x-1">
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => handleQuickReaction(emoji)}
              className="p-1 rounded-lg hover:bg-white/10 hover:scale-125 active:scale-95 transition text-base"
              title={`React with ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} className="p-3 border-t border-white/10 bg-white/[0.02] flex items-center space-x-2">
        <input
          id="chat-input"
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type a message..."
          maxLength={200}
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-white/30 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 outline-none transition"
        />
        <button
          id="chat-send-btn"
          type="submit"
          disabled={!inputText.trim()}
          className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition disabled:opacity-30 disabled:hover:bg-indigo-600 shadow-md shadow-indigo-500/20"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
