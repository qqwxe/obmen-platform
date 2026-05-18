import { Headset, Minus, SendHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api";
import type { SafeUser, SupportMessage } from "../types";

function getDeviceId() {
  const existing = localStorage.getItem("support_device_id");
  if (existing) {
    return existing;
  }

  const value = `device-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem("support_device_id", value);
  return value;
}

type SupportChatProps = {
  user: SafeUser | null;
};

export function SupportChat({ user }: SupportChatProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(true);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [content, setContent] = useState("");
  const messagesRef = useRef<HTMLDivElement | null>(null);
  const sessionId = useMemo(() => {
    const deviceId = getDeviceId();
    return user ? `user-${user.id}-${deviceId}` : `guest-${deviceId}`;
  }, [user]);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 15000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadMessages() {
      const data = await api.supportMessages(sessionId).catch(() => []);
      if (!cancelled) {
        setMessages(data);
      }
    }

    void loadMessages();
    const interval = window.setInterval(loadMessages, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [sessionId]);

  useEffect(() => {
    if (!messagesRef.current) {
      return;
    }

    messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
  }, [messages]);

  async function send(nextContent?: string) {
    const finalContent = (nextContent ?? content).trim();
    if (!finalContent) {
      return;
    }

    const message = await api.sendSupportMessage({ sessionId, content: finalContent });
    setMessages((current) => [...current, message]);
    setContent("");
  }

  if (!visible) {
    return null;
  }

  return (
    <aside className={`support-chat ${open ? "open" : "closed"}`}>
      {open ? (
        <>
          <div className="support-chat__header">
            <div>
              <strong>Техническая поддержка</strong>
              <p>{t("supportOnline")}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)}>
              <Minus size={16} />
            </button>
          </div>
          <div ref={messagesRef} className="support-chat__body">
            <div className="support-chat__welcome">
              <strong>{t("supportOnline")}</strong>
              <p>Здравствуйте! Рады приветствовать Вас в чате. Чем я могу помочь?</p>
            </div>
            {messages.map((message) => (
              <div
                key={message.id}
                className={`support-chat__message ${
                  message.authorType === "USER" ? "support-chat__message--user" : message.authorType === "SUPPORT" ? "support-chat__message--support" : ""
                }`}
              >
                {message.content}
              </div>
            ))}
          </div>
          <div className="support-chat__footer">
            <textarea placeholder="Ваше сообщение" value={content} onChange={(event) => setContent(event.target.value)} />
            <div className="support-chat__actions">
              <button type="button" onClick={() => void send()}>
                <SendHorizontal size={16} />
              </button>
            </div>
          </div>
        </>
      ) : (
        <button type="button" className="support-chat__launcher" onClick={() => setOpen(true)} aria-label="Open support chat">
          <span className="support-chat__launcher-ring" />
          <Headset size={28} strokeWidth={2.2} />
        </button>
      )}
    </aside>
  );
}
