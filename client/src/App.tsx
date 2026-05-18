import {
  CircleUserRound,
  ChevronDown,
  LogIn,
  Menu,
  MoonStar,
  SunMedium
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { api, setToken } from "./api";
import { BackgroundScene } from "./components/BackgroundScene";
import { SupportChat } from "./components/SupportChat";
import type {
  AdminDashboard,
  Order,
  PaymentMethod,
  RateInfo,
  SafeUser,
  SavedPaymentDetail,
  SiteSettings,
  SupportMessage,
  SupportTicket,
  UserRole,
  ThemeMode
} from "./types";

const initialSettings: SiteSettings = {
  siteName: "Obmen",
  supportButtonTextRu: "Поддержка",
  supportButtonTextEn: "Support",
  supportOnline: true,
  rapiraPair: "USDT/RUB",
  rateAdjustmentPercent: 0,
  defaultTheme: "dark"
};

type MethodSelectProps = {
  value: string;
  options: PaymentMethod[];
  placeholder: string;
  language: string;
  onChange: (value: string) => void;
};

type MethodFilter = "all" | "cash" | "crypto" | "stable";
type SupportStatusFilter = "all" | "OPEN" | "IN_PROGRESS" | "CLOSED";

type MethodToken = "btc" | "eth" | "usdt" | "fiat";

function getMethodCategory(option: PaymentMethod) {
  const hay = `${option.code} ${option.titleRu} ${option.titleEn}`.toLowerCase();
  const cashHints = ["cash", "нал", "офис", "rubl", "rub", "usd", "eur", "gbp", "uah", "kzt"];
  const stableHints = ["usdt", "usdc"];
  const cryptoHints = ["btc", "eth", "trx", "trc", "erc", "ton", "sol", "bnb", "xrp", "ltc"];

  if (stableHints.some((token) => hay.includes(token))) {
    return "stable";
  }

  if (cryptoHints.some((token) => hay.includes(token))) {
    return "crypto";
  }

  if (cashHints.some((token) => hay.includes(token))) {
    return "cash";
  }

  return "cash";
}

function getMethodToken(option: PaymentMethod): MethodToken {
  const hay = `${option.code} ${option.titleRu} ${option.titleEn}`.toLowerCase();
  if (hay.includes("btc")) return "btc";
  if (hay.includes("eth")) return "eth";
  if (hay.includes("usdt") || hay.includes("usdc")) return "usdt";
  return "fiat";
}

function BitcoinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#F7931A" />
      <path
        d="M10.4 6.6h1.2v1.1h.9c1.8.2 2.9 1.1 2.9 2.4 0 .9-.5 1.6-1.3 2.1 1 .4 1.7 1.1 1.7 2.3 0 1.6-1.3 2.6-3.3 2.8h-.9v1.1h-1.2v-1.1h-1.2v1.1H8.2v-1.1H7.1v-1.3h1.1c.3 0 .5-.2.5-.5V8.4c0-.3-.2-.5-.5-.5H7.1V6.6h1.1V5.5h1.2v1.1h1.2V5.5Zm.2 1.9v2.4h1.3c1 0 1.6-.4 1.6-1.2 0-.8-.6-1.2-1.6-1.2h-1.3Zm0 3.8v2.6h1.6c1.1 0 1.8-.4 1.8-1.3 0-.9-.7-1.3-1.8-1.3h-1.6Z"
        fill="#0F0F0F"
      />
    </svg>
  );
}

function EthereumIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#627EEA" />
      <path d="M12 4.2 7.6 12l4.4-1.8L16.4 12 12 4.2Z" fill="#ffffff" />
      <path d="M12 19.8 7.6 13.6 12 15.6l4.4-2-4.4 6.2Z" fill="#E5E7FF" />
    </svg>
  );
}

function UsdtIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#26A17B" />
      <path
        d="M6.6 7.1h10.8v2.1H13v1c2 .1 3.3.5 3.3 1.2 0 .8-2.1 1.3-4.3 1.3-2.2 0-4.3-.5-4.3-1.3 0-.7 1.3-1.1 3.3-1.2v-1H6.6V7.1Zm5.4 7.8c1.7 0 3-.3 3-.7 0-.4-1.3-.7-3-.7s-3 .3-3 .7c0 .4 1.3.7 3 .7Zm-1.2.9V18h2.4v-2.2c2.7-.2 4.6-.8 4.6-1.6 0-.9-2.2-1.6-5.8-1.6s-5.8.7-5.8 1.6c0 .8 1.9 1.4 4.6 1.6Z"
        fill="#ffffff"
      />
    </svg>
  );
}

function FiatIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#4E7AD6" />
      <path d="M7.5 8.2h9v2.2h-3.2v5.6H11V10.4H7.5V8.2Z" fill="#ffffff" />
    </svg>
  );
}

function CardIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.2" fill="#2F7CF6" />
      <rect x="2.5" y="8.3" width="19" height="2.4" fill="#1B4FB8" />
      <rect x="5.3" y="13.2" width="6.2" height="2.2" rx="1.1" fill="#CFE0FF" />
    </svg>
  );
}

function SbpIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#111827" />
      <path d="M7 8h10v2H7V8Zm0 3h7v2H7v-2Zm0 3h10v2H7v-2Z" fill="#FFB703" />
    </svg>
  );
}

function CashOfficeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="9" width="16" height="10" rx="2" fill="#5B6B88" />
      <rect x="6.5" y="5" width="11" height="5" rx="1.5" fill="#2E3647" />
      <rect x="7.5" y="12" width="4" height="5" rx="1" fill="#9BB3D6" />
      <rect x="12.5" y="12" width="4" height="5" rx="1" fill="#9BB3D6" />
    </svg>
  );
}

function UsdcIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#2775CA" />
      <path
        d="M12 6.6a5.4 5.4 0 1 0 0 10.8 5.4 5.4 0 0 0 0-10.8Zm.7 1.7c1.4.2 2.6 1.3 2.7 2.8h-1.5c-.1-.8-.6-1.4-1.4-1.6v3.2c1.8.2 2.8.9 2.8 2.2 0 1.2-1 2-2.6 2.1v1h-1.2v-1c-1.6-.2-2.7-1.3-2.9-2.9h1.6c.1.8.6 1.5 1.4 1.7v-3.3c-1.8-.2-2.8-.9-2.8-2.1 0-1.1 1-2 2.6-2.1v-1h1.2v1Z"
        fill="#ffffff"
      />
    </svg>
  );
}

function SolIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#14F195" />
      <path d="M7 8.2h10v2H7v-2Zm0 3.8h10v2H7v-2Zm0 3.8h10v2H7v-2Z" fill="#0B0B0B" />
    </svg>
  );
}

function BnbIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#F3BA2F" />
      <path d="M12 6.2 15.8 10 12 13.8 8.2 10 12 6.2Zm-5 5.8 2.3-2.3 2.7 2.7-2.7 2.7L7 12Zm10 0 2.3-2.3L22 12l-2.7 2.7-2.3-2.7Zm-5 5.8-2.7-2.7 2.7-2.7 2.7 2.7-2.7 2.7Z" fill="#0B0B0B" />
    </svg>
  );
}

function TonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#0098EA" />
      <path d="M12 6 7.2 8.3 12 19l4.8-10.7L12 6Zm0 2.3 2.7 1.2L12 15 9.3 9.5 12 8.3Z" fill="#fff" />
    </svg>
  );
}

function XrpIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#0A0A0A" />
      <path d="M7.2 8.2h1.9l2.2 2.2c.8.8 2.1.8 2.9 0l2.3-2.2h1.9l-3 3c-1.6 1.6-4.3 1.6-5.9 0l-2.3-2.3Zm9.6 7.6h-1.9l-2.2-2.2c-.8-.8-2.1-.8-2.9 0l-2.3 2.2H5.6l3-3c1.6-1.6 4.3-1.6 5.9 0l2.3 2.3Z" fill="#fff" />
    </svg>
  );
}

function LtcIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#BEBEBE" />
      <path d="M10.3 6.6h3L11.8 11h2.7l-.5 1.7h-2.7l-1.2 4.7h5.3l-.5 1.7H7.5l1.5-6H7.2l.5-1.7H9l1.3-4.8Z" fill="#1B1B1B" />
    </svg>
  );
}

function getMethodIconElement(option: PaymentMethod) {
  const hay = `${option.code} ${option.titleRu} ${option.titleEn}`.toLowerCase();
  if (option.icon === "card" || hay.includes("card") || hay.includes("карта")) return <CardIcon />;
  if (option.icon === "zap" || hay.includes("sbp") || hay.includes("сбп")) return <SbpIcon />;
  if (option.icon === "building" || hay.includes("office") || hay.includes("наличные") || hay.includes("cash")) return <CashOfficeIcon />;
  if (option.icon === "sol" || hay.includes("sol")) return <SolIcon />;
  if (option.icon === "bnb" || hay.includes("bnb")) return <BnbIcon />;
  if (option.icon === "ton" || hay.includes("ton")) return <TonIcon />;
  if (option.icon === "xrp" || hay.includes("xrp")) return <XrpIcon />;
  if (option.icon === "ltc" || hay.includes("ltc")) return <LtcIcon />;
  if (hay.includes("btc")) return <BitcoinIcon />;
  if (hay.includes("eth")) return <EthereumIcon />;
  if (hay.includes("usdc")) return <UsdcIcon />;
  if (hay.includes("usdt")) return <UsdtIcon />;
  return <FiatIcon />;
}

function SectionIconCash() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 7h18v10H3V7Zm3 2v6h12V9H6Zm2.2 2.2h2.6v1.6H8.2v-1.6Zm5 0h2.6v1.6h-2.6v-1.6Z" fill="currentColor" />
    </svg>
  );
}

function SectionIconCrypto() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3 4 7.5V16.5L12 21l8-4.5V7.5L12 3Zm0 2.3 6 3.3-6 3.2-6-3.2 6-3.3Zm0 13.4-6-3.3V10.1l6 3.2v5.4Zm1.5-5.4 6-3.2v5.3l-6 3.3v-5.4Z" fill="currentColor" />
    </svg>
  );
}

function SectionIconStable() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3 5 6.5v11L12 21l7-3.5v-11L12 3Zm0 2.3 4.7 2.4-4.7 2.3-4.7-2.3L12 5.3Zm0 12.6-4.7-2.4v-4.7L12 13v4.9Zm1.3-4.9 4.7-2.2v4.7l-4.7 2.4V13Z" fill="currentColor" />
    </svg>
  );
}

function MethodSelect({ value, options, placeholder, language, onChange }: MethodSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<MethodFilter>("all");
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const selected = options.find((option) => option.id === value);
  const rawLabel = selected ? (language === "ru" ? selected.titleRu : selected.titleEn) : placeholder;
  const label = rawLabel.length > 18 ? `${rawLabel.slice(0, 18)}…` : rawLabel;
  const filtered = options.filter((option) => {
    const term = search.trim().toLowerCase();
    const category = getMethodCategory(option);
    if (filter !== "all" && category !== filter) {
      return false;
    }
    if (!term) {
      return true;
    }
    const hay = `${option.code} ${option.titleRu} ${option.titleEn}`.toLowerCase();
    return hay.includes(term);
  });

  return (
    <div ref={rootRef} className={`method-select ${open ? "open" : ""}`}>
      <button type="button" className="method-select__trigger" onClick={() => setOpen((current) => !current)}>
        <span className="method-select__trigger-content">
          {selected ? <span className="method-select__trigger-icon">{getMethodIconElement(selected)}</span> : null}
          <span>{label}</span>
        </span>
        <ChevronDown size={16} />
      </button>

      {open ? (
        <div className="method-select__menu">
          <div className="method-select__tabs">
            <button type="button" className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>
              {language === "ru" ? "Все" : "All"}
            </button>
            <button type="button" className={filter === "cash" ? "active" : ""} onClick={() => setFilter("cash")}>
              {language === "ru" ? "Наличные" : "Cash"}
            </button>
            <button type="button" className={filter === "crypto" ? "active" : ""} onClick={() => setFilter("crypto")}>
              {language === "ru" ? "Криптовалюта" : "Crypto"}
            </button>
            <button type="button" className={filter === "stable" ? "active" : ""} onClick={() => setFilter("stable")}>
              {language === "ru" ? "Стейблы" : "Stable"}
            </button>
          </div>
          <div className="method-select__search">
            <input
              placeholder={language === "ru" ? "Поиск валюты" : "Search currency"}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="method-select__list">
            {(["cash", "crypto", "stable"] as MethodFilter[]).map((section) => {
              const items = filtered.filter((option) => getMethodCategory(option) === section);
              if (items.length === 0) {
                return null;
              }
              return (
                <div key={section} className="method-select__section">
                  <div className="method-select__section-title">
                    <span className="method-select__section-icon">
                      {section === "cash" ? <SectionIconCash /> : section === "crypto" ? <SectionIconCrypto /> : <SectionIconStable />}
                    </span>
                    <span>
                      {language === "ru"
                        ? section === "cash"
                          ? "Наличные"
                          : section === "crypto"
                            ? "Криптовалюта"
                            : "Стейблы"
                        : section === "cash"
                          ? "Cash"
                          : section === "crypto"
                            ? "Crypto"
                            : "Stable"}
                    </span>
                  </div>
                  {items.map((option) => {
                    const optionLabel = language === "ru" ? option.titleRu : option.titleEn;
                    const active = option.id === value;
                    const token = getMethodToken(option);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        className={`method-select__option ${active ? "active" : ""}`}
                        onClick={() => {
                          onChange(option.id);
                          setOpen(false);
                        }}
                      >
                        <span className={`method-select__icon method-select__icon--${token}`}>
                          {getMethodIconElement(option)}
                        </span>
                        <span>{optionLabel}</span>
                        <small>{option.code.toUpperCase()}</small>
                      </button>
                    );
                  })}
                </div>
              );
            })}
            {filtered.length === 0 ? (
              <div className="method-select__empty">
                {language === "ru" ? "Ничего не найдено" : "Nothing found"}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M20.7 4.3 3.9 10.8c-1.1.4-1.1 2 .1 2.4l4.3 1.4 1.7 5.1c.3 1 1.6 1.2 2.2.3l2.5-3.3 4.9 3.6c.8.6 2 .1 2.2-.9l2.7-13.4c.2-1.3-1-2.3-2.2-1.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M20.52 3.48A11.86 11.86 0 0 0 12.02 0C5.4 0 .02 5.38.02 12c0 2.11.55 4.18 1.6 6.01L0 24l6.16-1.61a11.9 11.9 0 0 0 5.86 1.5h.01c6.62 0 12-5.38 12-12a11.86 11.86 0 0 0-3.51-8.41Zm-8.5 18.2h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.22-3.66.96.98-3.57-.24-.37A9.84 9.84 0 1 1 21.86 12c0 5.46-4.44 9.9-9.9 9.9Zm5.42-7.4c-.3-.15-1.77-.87-2.05-.97-.27-.1-.46-.15-.66.15-.2.3-.76.97-.93 1.17-.17.2-.34.22-.64.07-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.8-1.68-2.1-.18-.3-.02-.47.13-.62.13-.13.3-.34.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.66-1.58-.9-2.17-.24-.58-.48-.5-.66-.5h-.56c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.1 3.2 5.08 4.48.7.3 1.25.48 1.68.62.7.22 1.34.19 1.85.11.56-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.19-.56-.34Z"
        fill="currentColor"
      />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2.2A2.8 2.8 0 0 0 4.2 7v10A2.8 2.8 0 0 0 7 19.8h10a2.8 2.8 0 0 0 2.8-2.8V7A2.8 2.8 0 0 0 17 4.2H7Zm10.2 1.7a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z"
        fill="currentColor"
      />
    </svg>
  );
}

function DiscordIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M20.317 4.369a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.211.375-.444.865-.608 1.249a18.364 18.364 0 0 0-5.487 0 12.36 12.36 0 0 0-.617-1.249.077.077 0 0 0-.079-.037 19.736 19.736 0 0 0-4.885 1.515.069.069 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.036.077.077 0 0 0 .084-.027c.462-.625.874-1.288 1.226-1.994a.076.076 0 0 0-.041-.106 12.298 12.298 0 0 1-1.753-.83.077.077 0 0 1-.008-.128c.117-.088.233-.176.346-.264a.074.074 0 0 1 .077-.01c3.676 1.679 7.648 1.679 11.27 0a.074.074 0 0 1 .078.01c.113.088.229.176.346.264a.077.077 0 0 1-.006.128 11.95 11.95 0 0 1-1.755.83.076.076 0 0 0-.04.106c.36.705.772 1.368 1.225 1.994a.076.076 0 0 0 .084.027 19.9 19.9 0 0 0 6.002-3.036.077.077 0 0 0 .032-.057c.5-5.177-.838-9.673-3.548-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.418 2.157-2.418 1.204 0 2.166 1.094 2.157 2.418 0 1.334-.955 2.419-2.157 2.419Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.418 2.157-2.418 1.204 0 2.166 1.094 2.157 2.418 0 1.334-.955 2.419-2.157 2.419Z"
        fill="currentColor"
      />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 455 512.098" aria-hidden="true">
      <path
        d="M321.331.011h-81.882v347.887c0 45.59-32.751 74.918-72.582 74.918-39.832 0-75.238-29.327-75.238-74.918 0-52.673 41.165-80.485 96.044-74.727v-88.153c-7.966-1.333-15.932-1.77-22.576-1.77C75.249 183.248 0 255.393 0 344.794c0 94.722 74.353 167.304 165.534 167.304 80.112 0 165.097-58.868 165.097-169.96V161.109c35.406 35.406 78.341 46.476 124.369 46.476V126.14C398.35 122.151 335.494 84.975 321.331 0v.011z"
        fill="currentColor"
        fillRule="nonzero"
      />
    </svg>
  );
}


export default function App() {
  const { t, i18n } = useTranslation();
  const cryptoNetworks = [
    { value: "BTC", label: "BTC" },
    { value: "ETH", label: "ETH" },
    { value: "LTC", label: "LTC" },
    { value: "USDT-TRC20", label: "USDT TRC20" }
  ];
  const isAdminRoute = typeof window !== "undefined" && window.location.pathname.startsWith("/admin");
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [rate, setRate] = useState<RateInfo | null>(null);
  const [user, setUser] = useState<SafeUser | null>(null);
  const [savedDetails, setSavedDetails] = useState<SavedPaymentDetail[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [admin, setAdmin] = useState<AdminDashboard | null>(null);
  const [adminTab, setAdminTab] = useState<"methods" | "moderation" | "settings" | "support" | "users">("methods");
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [activeSupportTicketId, setActiveSupportTicketId] = useState("");
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>([]);
  const [supportReply, setSupportReply] = useState("");
  const [supportSearch, setSupportSearch] = useState("");
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const [supportStatusFilter, setSupportStatusFilter] = useState<SupportStatusFilter>("all");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [accountModal, setAccountModal] = useState<null | "login" | "register" | "cabinet">(null);
  const [accountModalPhase, setAccountModalPhase] = useState<"opening" | "open" | "closing">("open");
  const [cabinetView, setCabinetView] = useState<"details" | "history">("details");
  const [authError, setAuthError] = useState("");
  const [methodError, setMethodError] = useState("");
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [isSwapMode, setIsSwapMode] = useState(false);
  const [authForm, setAuthForm] = useState({ email: "", password: "", name: "", phone: "", telegram: "" });
  const [detailForm, setDetailForm] = useState({ label: "", valueMasked: "", paymentMethodId: "" });
  const [orderSubmitState, setOrderSubmitState] = useState<"idle" | "success" | "error">("idle");
  const [orderSubmitMessage, setOrderSubmitMessage] = useState("");
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [widgetTilt, setWidgetTilt] = useState({ x: 0, y: 0 });
  const [cryptoPayment, setCryptoPayment] = useState<{ order: Order; status: string } | null>(null);
  const [methodForm, setMethodForm] = useState({
    code: "",
    titleRu: "",
    titleEn: "",
    type: "send",
    descriptionRu: "",
    descriptionEn: "",
    icon: "",
    isCrypto: false,
    network: "",
    address: "",
    enabled: true,
    sortOrder: 10
  });
  const [orderForm, setOrderForm] = useState({
    sourceMethodId: "",
    destinationMethodId: "",
    sourceAmount: "1000",
    destinationAmount: "0",
    sourceDetails: "",
    destinationDetails: "",
    contact: "",
    note: ""
  });
  const canOpenAdmin = user?.role === "ADMIN" || user?.role === "MODERATOR" || user?.role === "FINANCE";
  const canManageFinance = user?.role === "ADMIN" || user?.role === "FINANCE";
  const canManageSupport = user?.role === "ADMIN" || user?.role === "MODERATOR";
  const canManageUsers = user?.role === "ADMIN";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!accountModal) {
      return;
    }

    setAccountModalPhase("opening");
    const frame = window.requestAnimationFrame(() => setAccountModalPhase("open"));
    return () => window.cancelAnimationFrame(frame);
  }, [accountModal]);

  useEffect(() => {
    api.bootstrap().then((data) => {
      setMethods(data.methods);
      setSettings(data.settings ?? initialSettings);
      setRecentOrders(data.recentOrders ?? []);
      setTheme((data.settings?.defaultTheme as ThemeMode) ?? "dark");
    });
    api.rate().then(setRate).catch(() => setRate(null));
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("obmen_token")) {
      return;
    }

    api
      .me()
      .then(async (me) => {
        setUser(me.user);
        setSavedDetails(me.paymentDetails);
        setOrders(await api.myOrders().catch(() => []));

        if (me.user.role !== "USER") {
          const dashboard = await api.adminDashboard();
          setAdmin(dashboard);
          setSettings(dashboard.settings ?? initialSettings);
        }
      })
      .catch(() => {
        setToken(null);
        setUser(null);
        setAdmin(null);
      });
  }, []);

  useEffect(() => {
    if (!canManageSupport) {
      return;
    }

    let cancelled = false;

    async function loadSupportTickets() {
      const tickets = await api.adminSupportTickets().catch(() => []);
      if (cancelled) {
        return;
      }

      setSupportTickets(tickets);
      if (!activeSupportTicketId && tickets[0]?.id) {
        setActiveSupportTicketId(tickets[0].id);
      }
    }

    void loadSupportTickets();
    const interval = window.setInterval(loadSupportTickets, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [canManageSupport, activeSupportTicketId]);

  useEffect(() => {
    if (!activeSupportTicketId || !canManageSupport) {
      return;
    }

    let cancelled = false;

    async function loadSupportMessages() {
      const messages = await api.adminSupportMessages(activeSupportTicketId).catch(() => []);
      if (!cancelled) {
        setSupportMessages(messages);
      }
    }

    void loadSupportMessages();
    const interval = window.setInterval(loadSupportMessages, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [activeSupportTicketId, canManageSupport]);

  useEffect(() => {
    if (!canOpenAdmin) {
      return;
    }

    const interval = window.setInterval(() => {
      void reloadAdmin();
    }, 5000);

    return () => window.clearInterval(interval);
  }, [canOpenAdmin]);

  useEffect(() => {
    if (!cryptoPayment?.order?.publicId || !cryptoPayment.order?.paymentAddress) {
      return;
    }

    const activeCryptoOrder = cryptoPayment.order;
    let cancelled = false;

    async function pollPayment() {
      const result: { status: string; order?: Order; reason?: string } = await api
        .orderPaymentStatus(activeCryptoOrder.publicId)
        .catch(() => ({ status: "pending" }));
      if (cancelled) {
        return;
      }
      if (result.status === "paid" && result.order) {
        setCryptoPayment({ order: result.order, status: "paid" });
        return;
      }
      setCryptoPayment((current) => (current?.order?.publicId ? { ...current, status: result.status } : current));
    }

    void pollPayment();
    const interval = window.setInterval(pollPayment, 10000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [cryptoPayment?.order?.publicId, cryptoPayment?.order?.paymentAddress]);

  useEffect(() => {
    if (user?.role === "MODERATOR") {
      setAdminTab("support");
    } else if (user?.role === "FINANCE") {
      setAdminTab("moderation");
    }
  }, [user?.role]);

  useEffect(() => {
    const amount = Number(orderForm.sourceAmount || 0);
    if (!rate) {
      return;
    }

    const nextValue =
      amount > 0
        ? isSwapMode
          ? (amount * rate.adjusted).toFixed(4)
          : (amount / rate.adjusted).toFixed(4)
        : "0";

    setOrderForm((current) => ({
      ...current,
      destinationAmount: nextValue
    }));
  }, [orderForm.sourceAmount, rate, isSwapMode]);

  const sendMethods = useMemo(() => methods.filter((item) => item.type === "send"), [methods]);
  const receiveMethods = useMemo(() => methods.filter((item) => item.type === "receive"), [methods]);
  const activeSupportTicket = useMemo(
    () => supportTickets.find((ticket) => ticket.id === activeSupportTicketId) ?? null,
    [supportTickets, activeSupportTicketId]
  );
  const filteredSupportTickets = useMemo(() => {
    const term = supportSearch.trim().toLowerCase();
    return supportTickets.filter((ticket) => {
      if (supportStatusFilter !== "all" && ticket.status !== supportStatusFilter) {
        return false;
      }
      if (!term) {
        return true;
      }
      const hay = `${ticket.publicId} ${ticket.title} ${ticket.user?.name ?? ""} ${ticket.user?.email ?? ""}`.toLowerCase();
      return hay.includes(term);
    });
  }, [supportTickets, supportSearch, supportStatusFilter]);
  const savedDetailsByMethod = useMemo(() => {
    const groups = new Map<
      string,
      {
        methodId: string;
        methodName: string;
        items: SavedPaymentDetail[];
      }
    >();

    for (const detail of savedDetails) {
      const method = methods.find((item) => item.id === detail.paymentMethodId);
      const key = detail.paymentMethodId;
      const existing = groups.get(key);

      if (existing) {
        existing.items.push(detail);
        continue;
      }

      groups.set(key, {
        methodId: key,
        methodName: method ? (i18n.language === "ru" ? method.titleRu : method.titleEn) : (i18n.language === "ru" ? "Метод" : "Method"),
        items: [detail]
      });
    }

    return Array.from(groups.values());
  }, [savedDetails, methods, i18n.language]);
  const exchangeFeed = useMemo(() => (user ? orders : recentOrders), [user, orders, recentOrders]);
  const suggestedPaymentDetails = useMemo(() => {
    if (!user) {
      return [];
    }

    const preferred = orderForm.sourceMethodId
      ? savedDetails.filter((detail) => detail.paymentMethodId === orderForm.sourceMethodId)
      : savedDetails;

    return preferred.slice(0, 4);
  }, [user, savedDetails, orderForm.sourceMethodId]);

  useEffect(() => {
    if (!user) {
      return;
    }

    setOrderForm((current) => {
      if (current.contact.trim()) {
        return current;
      }

      const defaultContact = user.telegram?.trim() || user.email;
      if (!defaultContact) {
        return current;
      }

      return {
        ...current,
        contact: defaultContact
      };
    });
  }, [user]);

  useEffect(() => {
    if (!user || !savedDetails.length) {
      return;
    }

    setOrderForm((current) => {
      if (current.sourceDetails.trim()) {
        return current;
      }

      const matched =
        savedDetails.find((detail) => detail.paymentMethodId === current.sourceMethodId) ??
        savedDetails[0];

      if (!matched) {
        return current;
      }

      return {
        ...current,
        sourceDetails: matched.valueMasked
      };
    });
  }, [user, savedDetails, orderForm.sourceMethodId]);

  async function submitAuth() {
    setAuthError("");
    try {
      const payload =
        authMode === "register"
          ? await api.register(authForm)
          : await api.login({ email: authForm.email, password: authForm.password });

      setToken(payload.token);
      setUser(payload.user);
      const me = await api.me();
      setSavedDetails(me.paymentDetails);
      setOrders(await api.myOrders().catch(() => []));

      if (payload.user.role !== "USER") {
        const dashboard = await api.adminDashboard();
        setAdmin(dashboard);
        setSettings(dashboard.settings ?? initialSettings);
        if (isAdminRoute) {
          return;
        }
      } else if (isAdminRoute) {
        window.location.href = "/";
      }

      setAccountModal(payload.user.role === "USER" ? "cabinet" : null);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : i18n.language === "ru" ? "Не удалось войти" : "Login failed");
    }
  }

  async function submitOrder() {
    if (orderSubmitting) {
      return;
    }

    const sourceAmount = Number(orderForm.sourceAmount);
    const destinationAmount = Number(orderForm.destinationAmount);

    if (!orderForm.sourceMethodId || !orderForm.destinationMethodId) {
      setOrderSubmitState("error");
      setOrderSubmitMessage(i18n.language === "ru" ? "Выбери способы отправки и получения" : "Select send and receive methods");
      return;
    }

    if (!sourceAmount || sourceAmount <= 0 || !destinationAmount || destinationAmount <= 0) {
      setOrderSubmitState("error");
      setOrderSubmitMessage(i18n.language === "ru" ? "Укажи корректную сумму заявки" : "Enter a valid order amount");
      return;
    }

    if (!orderForm.sourceDetails.trim()) {
      setOrderSubmitState("error");
      setOrderSubmitMessage(i18n.language === "ru" ? "Заполни реквизиты" : "Fill in payment details");
      return;
    }

    setOrderSubmitting(true);
    setOrderSubmitState("idle");
    setOrderSubmitMessage("");

    try {
      const createdOrder = await api.createOrder({
        ...orderForm,
        sourceAmount,
        destinationAmount,
        destinationDetails: orderForm.sourceDetails
      });

      if (user) {
        setOrders(await api.myOrders());
      }

      setOrderSubmitState("success");
      setOrderSubmitMessage(
        i18n.language === "ru"
          ? `Заявка ${createdOrder.publicId} создана`
          : `Order ${createdOrder.publicId} created`
      );
      if (createdOrder.paymentAddress) {
        setCryptoPayment({ order: createdOrder, status: "pending" });
      } else {
        setCryptoPayment(null);
      }
      setOrderForm((current) => ({
        ...current,
        sourceDetails: "",
        contact: "",
        note: ""
      }));
      await reloadAdmin();
    } catch (error) {
      setOrderSubmitState("error");
      setOrderSubmitMessage(error instanceof Error ? error.message : i18n.language === "ru" ? "Не удалось создать заявку" : "Failed to create order");
    } finally {
      setOrderSubmitting(false);
    }
  }

  function swapOrderDirection() {
    setIsSwapMode((current) => !current);
    setOrderForm((current) => ({
      ...current,
      sourceMethodId: current.destinationMethodId,
      destinationMethodId: current.sourceMethodId,
      sourceAmount: current.destinationAmount,
      destinationAmount: current.sourceAmount,
      sourceDetails: current.destinationDetails,
      destinationDetails: current.sourceDetails
    }));
  }

  async function savePaymentDetail() {
    const record = await api.savePaymentDetail(detailForm);
    setSavedDetails((current) => [record, ...current]);
    setDetailForm((current) => ({ ...current, label: "", valueMasked: "" }));
  }

  function openAccountModal(mode: "login" | "register" | "cabinet") {
    setAuthError("");
    setAccountModal(mode);
  }

  function closeAccountModal() {
    setAccountModalPhase("closing");
    window.setTimeout(() => setAccountModal(null), 220);
  }

  function openHistory() {
    if (!user) {
      setAuthMode("login");
      openAccountModal("login");
      return;
    }

    setCabinetView("history");
    openAccountModal("cabinet");
  }

  async function reloadAdmin() {
    if (canOpenAdmin) {
      const dashboard = await api.adminDashboard();
      setAdmin(dashboard);
      setSettings(dashboard.settings ?? initialSettings);
    }
  }

  async function addMethod() {
    setMethodError("");
    if (
      methodForm.code.trim().length < 2 ||
      methodForm.titleRu.trim().length < 2 ||
      methodForm.titleEn.trim().length < 2
    ) {
      setMethodError(i18n.language === "ru" ? "Заполни код и названия" : "Fill in code and titles");
      return;
    }

    if (methodForm.isCrypto && methodForm.network.trim().length < 2) {
      setMethodError(i18n.language === "ru" ? "Укажи сеть" : "Specify network");
      return;
    }

    if (methodForm.isCrypto && methodForm.address.trim().length < 6) {
      setMethodError(i18n.language === "ru" ? "Укажи адрес" : "Specify address");
      return;
    }

    if (editingMethodId) {
      await api.updateMethod(editingMethodId, methodForm);
    } else {
      await api.createMethod(methodForm);
    }
    const data = await api.bootstrap();
    setMethods(data.methods);
    await reloadAdmin();
    setMethodForm((current) => ({
      ...current,
      code: "",
      titleRu: "",
      titleEn: "",
      descriptionRu: "",
      descriptionEn: "",
      icon: "",
      isCrypto: false,
      network: "",
      address: ""
    }));
    setEditingMethodId(null);
  }

  function editMethod(method: PaymentMethod) {
    setMethodError("");
    setEditingMethodId(method.id);
    setMethodForm({
      code: method.code,
      titleRu: method.titleRu,
      titleEn: method.titleEn,
      type: method.type,
      descriptionRu: "",
      descriptionEn: "",
      icon: method.icon ?? "",
      isCrypto: Boolean(method.isCrypto),
      network: method.network ?? "",
      address: method.address ?? "",
      enabled: method.enabled,
      sortOrder: method.sortOrder
    });
    setAdminTab("methods");
  }

  function resetMethodForm() {
    setMethodError("");
    setEditingMethodId(null);
    setMethodForm({
      code: "",
      titleRu: "",
      titleEn: "",
      type: "send",
      descriptionRu: "",
      descriptionEn: "",
      icon: "",
      isCrypto: false,
      network: "",
      address: "",
      enabled: true,
      sortOrder: 10
    });
  }

  async function seedMethods() {
    await api.adminSeedMethods();
    const data = await api.bootstrap();
    setMethods(data.methods);
    await reloadAdmin();
  }

  async function saveSettings() {
    const payload = {
      ...settings,
      siteName: settings.siteName ?? "Obmen",
      supportButtonTextRu: settings.supportButtonTextRu ?? "Поддержка",
      supportButtonTextEn: settings.supportButtonTextEn ?? "Support",
      supportOnline: Boolean(settings.supportOnline),
      rapiraPair: settings.rapiraPair ?? "USDT/RUB",
      rateAdjustmentPercent: Number(settings.rateAdjustmentPercent ?? 0),
      defaultTheme: settings.defaultTheme ?? "dark",
      telegramUrl: settings.telegramUrl ?? "",
      whatsappUrl: settings.whatsappUrl ?? "",
      instagramUrl: settings.instagramUrl ?? "",
      discordUrl: settings.discordUrl ?? "",
      tiktokUrl: settings.tiktokUrl ?? ""
    };

    await api.updateSettings(payload);
    setRate(await api.rate().catch(() => null));
    await reloadAdmin();
  }

  function adjustRatePercent(delta: number) {
    setSettings((current) => {
      const base = Number(current.rateAdjustmentPercent ?? 0);
      return {
        ...current,
        rateAdjustmentPercent: Number((base + delta).toFixed(2))
      };
    });
  }

  async function sendSupportReply() {
    if (!activeSupportTicketId || !supportReply.trim()) {
      return;
    }

    const message = await api.adminReplySupport(activeSupportTicketId, { content: supportReply });
    setSupportMessages((current) => [...current, message]);
    setSupportReply("");
    setSupportTickets(await api.adminSupportTickets().catch(() => supportTickets));
  }

  async function updateSupportTicketStatus(status: "OPEN" | "IN_PROGRESS" | "CLOSED") {
    if (!activeSupportTicketId) {
      return;
    }

    await api.adminUpdateSupportTicket(activeSupportTicketId, { status });
    setSupportTickets(await api.adminSupportTickets().catch(() => supportTickets));
  }

  function supportStatusLabel(status: SupportTicket["status"]) {
    if (i18n.language === "ru") {
      if (status === "OPEN") return "Открыт";
      if (status === "IN_PROGRESS") return "В работе";
      if (status === "CLOSED") return "Закрыт";
      return status;
    }

    if (status === "OPEN") return "Open";
    if (status === "IN_PROGRESS") return "In progress";
    if (status === "CLOSED") return "Closed";
    return status;
  }

  function orderStatusLabel(status: string) {
    if (i18n.language === "ru") {
      if (status === "PENDING") return "Ожидает";
      if (status === "IN_REVIEW") return "На проверке";
      if (status === "COMPLETED") return "Завершен";
      if (status === "CANCELED") return "Отменен";
      return status;
    }

    if (status === "PENDING") return "Pending";
    if (status === "IN_REVIEW") return "In review";
    if (status === "COMPLETED") return "Completed";
    if (status === "CANCELED") return "Canceled";
    return status;
  }

  function normalizeUrl(value: string) {
    const trimmed = value.trim();
    if (!trimmed) {
      return trimmed;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    return `https://${trimmed.replace(/^\/+/, "")}`;
  }

  async function moderateOrder(orderId: string, status: string) {
    await api.moderateOrder(orderId, { status });
    await reloadAdmin();
  }

  async function updateUserRole(userId: string, role: UserRole) {
    await api.updateUserRole(userId, role);
    await reloadAdmin();
  }

  function roleLabel(role: UserRole) {
    if (i18n.language === "ru") {
      if (role === "ADMIN") return "Админ";
      if (role === "MODERATOR") return "Модерация";
      if (role === "FINANCE") return "Финансы";
      return "Пользователь";
    }

    if (role === "ADMIN") return "Admin";
    if (role === "MODERATOR") return "Moderation";
    if (role === "FINANCE") return "Finance";
    return "User";
  }

  const socialLinks = [
    settings.telegramUrl ? { href: normalizeUrl(settings.telegramUrl), icon: <TelegramIcon />, label: "Telegram" } : null,
    settings.whatsappUrl ? { href: normalizeUrl(settings.whatsappUrl), icon: <WhatsAppIcon />, label: "WhatsApp" } : null,
    settings.instagramUrl ? { href: normalizeUrl(settings.instagramUrl), icon: <InstagramIcon />, label: "Instagram" } : null,
    settings.discordUrl ? { href: normalizeUrl(settings.discordUrl), icon: <DiscordIcon />, label: "Discord" } : null,
    settings.tiktokUrl ? { href: normalizeUrl(settings.tiktokUrl), icon: <TikTokIcon />, label: "TikTok" } : null
  ].filter(Boolean) as Array<{ href: string; icon: ReactNode; label: string }>;

  return (
    <div className="page-shell">
      <BackgroundScene />

      <div className={`app-frame ${isAdminRoute ? "app-frame--admin" : ""}`}>
        {!isAdminRoute ? (
        <header className="topbar">
          <button
            type="button"
            className={`mobile-nav-toggle ${mobileNavOpen ? "open" : ""}`}
            onClick={() => setMobileNavOpen((current) => !current)}
            aria-label={i18n.language === "ru" ? "Меню" : "Menu"}
          >
            <Menu size={18} />
          </button>

          <nav className="nav">
            {isAdminRoute ? (
              <>
                <a href="/">{i18n.language === "ru" ? "Витрина" : "Showcase"}</a>
                <a href="/admin">{t("admin")}</a>
              </>
            ) : (
              <>
                <a href="#home">{i18n.language === "ru" ? "Главная" : "Home"}</a>
                <a
                  href="#orders"
                  onClick={(event) => {
                    event.preventDefault();
                    openHistory();
                  }}
                >
                  {t("history")}
                </a>
              </>
            )}
          </nav>

          <div className="topbar__actions">
            {!user && !isAdminRoute ? (
                <button
                  type="button"
                  className="ghost-button ghost-button--compact"
                  onClick={() => {
                    setAuthMode("login");
                    openAccountModal("login");
                  }}
                  aria-label={i18n.language === "ru" ? "Вход" : "Login"}
                >
                  <LogIn size={15} />
                </button>
            ) : null}
            {user && !isAdminRoute ? (
              <button
                type="button"
                className="ghost-button"
                onClick={() => {
                  setCabinetView("details");
                  openAccountModal("cabinet");
                }}
                aria-label={i18n.language === "ru" ? "Кабинет" : "Cabinet"}
              >
                <CircleUserRound size={15} />
                {i18n.language === "ru" ? "Кабинет" : "Cabinet"}
              </button>
            ) : null}
            <button type="button" className="ghost-button ghost-button--compact" onClick={() => i18n.changeLanguage(i18n.language === "ru" ? "en" : "ru")}>
              {i18n.language.toUpperCase()}
            </button>
            <button type="button" className="ghost-button ghost-button--compact" onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}>
              {theme === "dark" ? <SunMedium size={15} /> : <MoonStar size={15} />}
            </button>
            {user ? (
              <button
                type="button"
                className="ghost-button"
                onClick={() => {
                  setToken(null);
                  setUser(null);
                  setAdmin(null);
                  setSavedDetails([]);
                  setOrders([]);
                  if (isAdminRoute) {
                    window.location.href = "/";
                  }
                }}
              >
                {t("logout")}
              </button>
            ) : null}
          </div>
        </header>
        ) : null}

        <main className={`layout ${isAdminRoute ? "layout--admin" : ""}`}>
          {!isAdminRoute ? (
            <>
              <section id="home" className="hero">
            <div className="hero__glow hero__glow--left" />
            <div className="hero__glow hero__glow--right" />
            <div className="hero__grid">
              <div className="hero__content">
                <h1 className="hero__title">
                  {i18n.language === "ru" ? (
                    <>
                      Быстрый
                      <br />
                      обмен
                    </>
                  ) : (
                    <>
                      Fast
                      <br />
                      exchange
                    </>
                  )}
                </h1>

                <p className="hero__subtitle hero__subtitle--wide">
                  {i18n.language === "ru"
                    ? "Обмен валют с живым курсом, ручной модерацией и поддержкой 24/7. Оформляй заявку за пару шагов и отслеживай статус в личном кабинете."
                    : "Currency exchange with live rates, manual moderation, and 24/7 support. Create an order in a few steps and track its status in your account."}
                </p>

                <div className="hero__board">
                  <article className="hero-board__lead">
                    <span>{i18n.language === "ru" ? "Текущий курс" : "Current rate"}</span>
                    <strong>{rate ? rate.adjusted.toFixed(4) : "--.--"}</strong>
                    <p>{settings.rapiraPair}</p>
                  </article>
                  <article className="hero-board__cell">
                    <span>{i18n.language === "ru" ? "Поддержка" : "Support"}</span>
                    <strong>24/7</strong>
                  </article>
                  <article className="hero-board__cell">
                    <span>{i18n.language === "ru" ? "Методы" : "Methods"}</span>
                    <strong>{methods.length}</strong>
                  </article>
                  <article className="hero-board__cell">
                    <span>{i18n.language === "ru" ? "Статус" : "Status"}</span>
                    <strong>{i18n.language === "ru" ? "Онлайн" : "Online"}</strong>
                  </article>
                </div>

                {socialLinks.length > 0 ? (
                  <div className="social-strip social-strip--desktop">
                    {socialLinks.map((item) => (
                      <a key={item.label} className="social-link" href={item.href} target="_blank" rel="noreferrer">
                        {item.icon}
                        <span>{item.label}</span>
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>

              <div
                className="hero__widget"
                onMouseMove={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const relX = (event.clientX - rect.left) / rect.width - 0.5;
                  const relY = (event.clientY - rect.top) / rect.height - 0.5;
                  const clamp = (value: number) => Math.max(-1, Math.min(1, value));
                  const clampedX = clamp(relX);
                  const clampedY = clamp(relY);
                  const maxAngle = 6;
                  setWidgetTilt({
                    x: clampedX * maxAngle,
                    y: clampedY * maxAngle,
                  });
                }}
                onMouseLeave={() => setWidgetTilt({ x: 0, y: 0 })}
              >
                <div
                  className="widget-card"
                  style={
                    {
                      "--tilt-rotate-x": `${-widgetTilt.y}deg`,
                      "--tilt-rotate-y": `${widgetTilt.x}deg`,
                    } as CSSProperties
                  }
                >
                  <div className="widget-card__section">
                    <span className="widget-label">{isSwapMode ? t("receive") : t("send")}</span>
                    <div className="widget-row">
                      <input
                        className="widget-amount"
                        value={orderForm.sourceAmount}
                        onChange={(event) => setOrderForm((current) => ({ ...current, sourceAmount: event.target.value }))}
                      />
                      <MethodSelect
                        value={orderForm.sourceMethodId}
                        options={isSwapMode ? receiveMethods : sendMethods}
                        placeholder="Select"
                        language={i18n.language}
                        onChange={(nextValue) => setOrderForm((current) => ({ ...current, sourceMethodId: nextValue }))}
                      />
                    </div>
                  </div>

                  <button type="button" className="widget-swap" onClick={swapOrderDirection} aria-label="Swap order direction">
                    ⇅
                  </button>

                  <div className="widget-card__section widget-card__section--accent">
                    <span className="widget-label">{isSwapMode ? t("send") : t("receive")}</span>
                    <div className="widget-row">
                      <div className="widget-amount widget-amount--readonly">{orderForm.destinationAmount}</div>
                      <MethodSelect
                        value={orderForm.destinationMethodId}
                        options={isSwapMode ? sendMethods : receiveMethods}
                        placeholder="Select"
                        language={i18n.language}
                        onChange={(nextValue) => setOrderForm((current) => ({ ...current, destinationMethodId: nextValue }))}
                      />
                    </div>
                  </div>

                  <div className="widget-rate">
                    <span>
                      {i18n.language === "ru"
                        ? `Курс: ${settings.rapiraPair.split("/")[0] ?? "1"} = ${rate ? rate.adjusted.toFixed(4) : "--.--"} ${settings.rapiraPair.split("/")[1] ?? ""}`
                        : `Rate: ${settings.rapiraPair.split("/")[0] ?? "1"} = ${rate ? rate.adjusted.toFixed(4) : "--.--"} ${settings.rapiraPair.split("/")[1] ?? ""}`}
                    </span>
                    {settings.rateAdjustmentPercent > 0 ? <span>-{settings.rateAdjustmentPercent}%</span> : null}
                  </div>

                  <div className="widget-form-grid">
                    <input
                      placeholder={i18n.language === "ru" ? "Реквизиты" : "Payment details"}
                      value={orderForm.sourceDetails}
                      onChange={(event) => {
                        setOrderSubmitState("idle");
                        setOrderSubmitMessage("");
                        setOrderForm((current) => ({ ...current, sourceDetails: event.target.value }));
                      }}
                    />
                    <input
                      placeholder={i18n.language === "ru" ? "Почта/Telegram (опц.)" : "Email or Telegram (optional)"}
                      value={orderForm.contact}
                      onChange={(event) => {
                        setOrderSubmitState("idle");
                        setOrderSubmitMessage("");
                        setOrderForm((current) => ({ ...current, contact: event.target.value }));
                      }}
                    />
                    <input
                      placeholder={i18n.language === "ru" ? "Комментарий" : "Comment (optional)"}
                      value={orderForm.note}
                      onChange={(event) => {
                        setOrderSubmitState("idle");
                        setOrderSubmitMessage("");
                        setOrderForm((current) => ({ ...current, note: event.target.value }));
                      }}
                    />
                  </div>

                  {suggestedPaymentDetails.length > 0 ? (
                    <div className="widget-saved-details">
                      <span className="widget-saved-details__title">
                        {i18n.language === "ru" ? "Последние реквизиты" : "Recent details"}
                      </span>
                      <div className="widget-saved-details__list">
                        {suggestedPaymentDetails.map((detail) => (
                          <button
                            key={detail.id}
                            type="button"
                            className="widget-saved-details__item"
                            onClick={() =>
                              setOrderForm((current) => ({
                                ...current,
                                sourceDetails: detail.valueMasked,
                                sourceMethodId: current.sourceMethodId || detail.paymentMethodId
                              }))
                            }
                          >
                            <strong>{detail.label}</strong>
                            <span>{detail.valueMasked}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {orderSubmitMessage ? (
                    <div className={`widget-feedback widget-feedback--${orderSubmitState}`}>
                      {orderSubmitMessage}
                    </div>
                  ) : null}

                  {cryptoPayment?.order?.paymentAddress ? (
                    <div className="crypto-payment">
                      <div className="crypto-payment__header">
                        <strong>
                          {i18n.language === "ru" ? "Оплата криптовалютой" : "Crypto payment"}
                        </strong>
                        <span>
                          {cryptoPayment.order.paymentNetwork ?? ""}
                        </span>
                      </div>
                      <div className="crypto-payment__body">
                        <img
                          className="crypto-payment__qr"
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                            cryptoPayment.order.paymentAddress
                          )}`}
                          alt="QR"
                        />
                        <div className="crypto-payment__details">
                          <span>{i18n.language === "ru" ? "Адрес" : "Address"}</span>
                          <div className="crypto-payment__address">{cryptoPayment.order.paymentAddress}</div>
                          <div className={`crypto-payment__status crypto-payment__status--${cryptoPayment.status}`}>
                            {cryptoPayment.status === "paid"
                              ? i18n.language === "ru"
                                ? "Платеж найден, заявка на проверке"
                                : "Payment detected, order in review"
                              : i18n.language === "ru"
                                ? "Ожидаем поступление"
                                : "Waiting for payment"}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <button type="button" className="primary-button widget-button" onClick={submitOrder} disabled={orderSubmitting}>
                    {orderSubmitting
                      ? i18n.language === "ru"
                        ? "Отправка..."
                        : "Sending..."
                      : t("createOrder")}
                  </button>
                </div>
              </div>

            </div>
            {user || exchangeFeed.length > 0 ? (
              <section className="recent-exchanges">
                <h2>
                  {user
                    ? i18n.language === "ru"
                      ? "Ваши последние обмены"
                      : "Your recent exchanges"
                    : i18n.language === "ru"
                      ? "Последние обмены"
                      : "Recent exchanges"}
                </h2>
                {exchangeFeed.length > 0 ? (
                  <div className="recent-exchanges__list">
                    {exchangeFeed.slice(0, 6).map((order) => (
                      <article key={order.id} className="recent-exchange">
                        <div className="recent-exchange__amount">
                          <span>{Number(order.sourceAmount).toFixed(2)}</span>
                          <strong>{settings.rapiraPair.split("/")[0]}</strong>
                        </div>
                        <span className="recent-exchange__arrow">→</span>
                        <div className="recent-exchange__amount">
                          <span>{Number(order.destinationAmount).toFixed(4)}</span>
                          <strong>{settings.rapiraPair.split("/")[1]}</strong>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state empty-state--compact">
                    <strong>{i18n.language === "ru" ? "Обменов пока нет" : "No exchanges yet"}</strong>
                  </div>
                )}
              </section>
            ) : null}
              </section>
            </>
          ) : (
            <section id="admin" className="admin-shell" data-admin-tab={adminTab}>
              {canOpenAdmin ? (
                admin ? (
                  <>
                    <div className="admin-topbar">
                      <div className="admin-topbar__actions">
                        <button type="button" className="ghost-button" onClick={() => i18n.changeLanguage(i18n.language === "ru" ? "en" : "ru")}>
                          {i18n.language.toUpperCase()}
                        </button>
                        <button type="button" className="ghost-button" onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}>
                          {theme === "dark" ? <SunMedium size={15} /> : <MoonStar size={15} />}
                        </button>
                        <a className="secondary-button" href="/">
                          {i18n.language === "ru" ? "На сайт" : "To site"}
                        </a>
                        <button
                          type="button"
                          className="ghost-button"
                          onClick={() => {
                            setToken(null);
                            setUser(null);
                            setAdmin(null);
                            setSavedDetails([]);
                            setOrders([]);
                            window.location.href = "/";
                          }}
                        >
                          {t("logout")}
                        </button>
                      </div>
                    </div>

                    {canManageFinance ? (
                    <div className="admin-metrics admin-metrics--wide">
                      <article className="stat-card">
                        <strong>{Number(admin.stats.turnoverDay).toFixed(2)}</strong>
                        <span>{i18n.language === "ru" ? "1 день" : "1 day"}</span>
                      </article>
                      <article className="stat-card">
                        <strong>{Number(admin.stats.turnoverWeek).toFixed(2)}</strong>
                        <span>{i18n.language === "ru" ? "7 дней" : "7 days"}</span>
                      </article>
                      <article className="stat-card">
                        <strong>{Number(admin.stats.turnoverMonth).toFixed(2)}</strong>
                        <span>{i18n.language === "ru" ? "30 дней" : "30 days"}</span>
                      </article>
                      <article className="stat-card">
                        <strong>{admin.stats.users}</strong>
                        <span>{i18n.language === "ru" ? "Пользователи" : "Users"}</span>
                      </article>
                    </div>
                    ) : null}

                    <div className="admin-tabs">
                      {canManageFinance ? <button type="button" className={adminTab === "methods" ? "active" : ""} onClick={() => setAdminTab("methods")}>{i18n.language === "ru" ? "Методы" : "Methods"}</button> : null}
                      {canManageFinance ? <button type="button" className={adminTab === "moderation" ? "active" : ""} onClick={() => setAdminTab("moderation")}>{i18n.language === "ru" ? "Заявки" : "Orders"}</button> : null}
                      {canManageFinance ? <button type="button" className={adminTab === "settings" ? "active" : ""} onClick={() => setAdminTab("settings")}>{i18n.language === "ru" ? "Финансы" : "Finance"}</button> : null}
                      {canManageSupport ? <button type="button" className={adminTab === "support" ? "active" : ""} onClick={() => setAdminTab("support")}>{i18n.language === "ru" ? "Тикеты" : "Tickets"}</button> : null}
                      {canManageUsers ? <button type="button" className={adminTab === "users" ? "active" : ""} onClick={() => setAdminTab("users")}>{i18n.language === "ru" ? "Роли" : "Roles"}</button> : null}
                    </div>
                    <div className="admin-workspace">
                      <div className="admin-main">
                        <div className="panel-card panel-card--methods">
                        <div className="panel-card__head">
                          <h3>{editingMethodId ? (i18n.language === "ru" ? "Редактирование метода" : "Edit method") : i18n.language === "ru" ? "Методы" : t("methods")}</h3>
                        </div>
                        <div className="field-grid">
                          {methodError ? <div className="form-error field-grid__wide">{methodError}</div> : null}
                          <input placeholder={i18n.language === "ru" ? "код" : "code"} value={methodForm.code} onChange={(event) => setMethodForm((current) => ({ ...current, code: event.target.value }))} />
                          <input
                            placeholder={i18n.language === "ru" ? "название ru" : "title ru"}
                            value={methodForm.titleRu}
                            onChange={(event) => setMethodForm((current) => ({ ...current, titleRu: event.target.value }))}
                          />
                          <input
                            placeholder={i18n.language === "ru" ? "название en" : "title en"}
                            value={methodForm.titleEn}
                            onChange={(event) => setMethodForm((current) => ({ ...current, titleEn: event.target.value }))}
                          />
                          <select value={methodForm.type} onChange={(event) => setMethodForm((current) => ({ ...current, type: event.target.value }))}>
                            <option value="send">{i18n.language === "ru" ? "отправка" : "send"}</option>
                            <option value="receive">{i18n.language === "ru" ? "получение" : "receive"}</option>
                          </select>
                          <label className="field-grid__wide field-toggle">
                            <input
                              type="checkbox"
                              checked={methodForm.isCrypto}
                              onChange={(event) => setMethodForm((current) => ({ ...current, isCrypto: event.target.checked }))}
                            />
                            <span>{i18n.language === "ru" ? "Крипто метод" : "Crypto method"}</span>
                          </label>
                          {methodForm.isCrypto ? (
                            <>
                              <select
                                value={methodForm.network}
                                onChange={(event) => setMethodForm((current) => ({ ...current, network: event.target.value }))}
                              >
                                <option value="">{i18n.language === "ru" ? "выбери сеть" : "select network"}</option>
                                {cryptoNetworks.map((network) => (
                                  <option key={network.value} value={network.value}>
                                    {network.label}
                                  </option>
                                ))}
                              </select>
                              <input
                                className="field-grid__wide"
                                placeholder={i18n.language === "ru" ? "адрес кошелька" : "wallet address"}
                                value={methodForm.address}
                                onChange={(event) => setMethodForm((current) => ({ ...current, address: event.target.value }))}
                              />
                            </>
                          ) : null}
                        </div>
                        <button type="button" className="primary-button field-grid__wide" onClick={addMethod}>
                          {editingMethodId
                            ? i18n.language === "ru"
                              ? "Сохранить изменения"
                              : "Save changes"
                            : i18n.language === "ru"
                              ? "Добавить метод"
                              : t("addMethod")}
                        </button>
                        {editingMethodId ? (
                          <button type="button" className="secondary-button field-grid__wide" onClick={resetMethodForm}>
                            {i18n.language === "ru" ? "Отмена" : "Cancel"}
                          </button>
                        ) : null}
                        <button type="button" className="secondary-button field-grid__wide" onClick={seedMethods}>
                          {i18n.language === "ru" ? "Загрузить шаблоны" : "Load templates"}
                        </button>
                        <div className="history-list">
                          {admin.methods.map((method) => (
                            <article key={method.id} className="history-item">
                              <div>
                                <strong>{method.titleRu}</strong>
                                <span>{method.code}</span>
                              </div>
                              <div className="admin-actions">
                                <button type="button" className="ghost-button" onClick={() => editMethod(method)}>
                                  {i18n.language === "ru" ? "Редактировать" : "Edit"}
                                </button>
                                <button type="button" className="danger-button" onClick={() => api.deleteMethod(method.id).then(reloadAdmin)}>
                                  {i18n.language === "ru" ? "Удалить" : "Delete"}
                                </button>
                              </div>
                            </article>
                          ))}
                        </div>
                        </div>

                        <div className="panel-card panel-card--moderation">
                        <div className="panel-card__head">
                          <h3>{i18n.language === "ru" ? "Модерация" : t("moderation")}</h3>
                        </div>
                        <div className="history-list">
                          {admin.orders.map((order) => {
                            const isOpen = openOrderId === order.id;
                            return (
                            <article
                              key={order.id}
                              className={`history-item history-item--stack ${isOpen ? "history-item--open" : ""}`}
                            >
                              <div>
                                <strong>{order.publicId}</strong>
                                <span>
                                  {order.user?.name ?? "Guest"} | {order.user?.id ?? "guest"}
                                </span>
                                <span>
                                  {Number(order.sourceAmount).toFixed(2)} {"->"} {Number(order.destinationAmount).toFixed(4)}
                                </span>
                                {isOpen ? (
                                  <div className="history-item__details">
                                    <div>
                                      <span>{i18n.language === "ru" ? "Реквизиты" : "Payment details"}</span>
                                      <strong>{order.sourceDetails}</strong>
                                    </div>
                                    <div>
                                      <span>{i18n.language === "ru" ? "Почта/Telegram" : "Email/Telegram"}</span>
                                      <strong>{order.contact || "-"}</strong>
                                    </div>
                                    {order.note ? (
                                      <div>
                                        <span>{i18n.language === "ru" ? "Комментарий" : "Note"}</span>
                                        <strong>{order.note}</strong>
                                      </div>
                                    ) : null}
                                  </div>
                                ) : null}
                              </div>
                              <div className="admin-actions">
                                <span className="meta-chip">{orderStatusLabel(order.status)}</span>
                                <button
                                  type="button"
                                  className="ghost-button"
                                  onClick={() => setOpenOrderId(isOpen ? null : order.id)}
                                >
                                  {isOpen ? (i18n.language === "ru" ? "Скрыть" : "Hide") : i18n.language === "ru" ? "Детали" : "Details"}
                                </button>
                                <button type="button" className="ghost-button" onClick={() => moderateOrder(order.id, "IN_REVIEW")}>
                                  {i18n.language === "ru" ? "Проверить" : "Review"}
                                </button>
                                <button type="button" className="primary-button" onClick={() => moderateOrder(order.id, "COMPLETED")}>
                                  {i18n.language === "ru" ? "Завершить" : "Complete"}
                                </button>
                              </div>
                            </article>
                            );
                          })}
                        </div>
                        </div>
                      </div>

                      <div className="admin-side">
                        <div className="panel-card panel-card--settings">
                        <div className="panel-card__head">
                            <h3>{i18n.language === "ru" ? "Настройки" : t("settings")}</h3>
                          </div>
                          <div className="field-grid">
                            <label>
                              <span>{i18n.language === "ru" ? "Пара Rapira" : "Rapira pair"}</span>
                              <input value={settings.rapiraPair} onChange={(event) => setSettings((current) => ({ ...current, rapiraPair: event.target.value }))} />
                            </label>
                            <label>
                              <span>{i18n.language === "ru" ? "Коррекция %" : "Adjustment %"}</span>
                              <div className="number-field">
                                <input
                                  type="number"
                                  value={settings.rateAdjustmentPercent}
                                  onChange={(event) =>
                                    setSettings((current) => ({ ...current, rateAdjustmentPercent: Number(event.target.value) }))
                                  }
                                />
                                <div className="number-stepper">
                                  <button type="button" onClick={() => adjustRatePercent(1)} aria-label="Increase">
                                    ↑
                                  </button>
                                  <button type="button" onClick={() => adjustRatePercent(-1)} aria-label="Decrease">
                                    ↓
                                  </button>
                                </div>
                              </div>
                            </label>
                            <label>
                              <span>Telegram</span>
                              <input value={settings.telegramUrl ?? ""} onChange={(event) => setSettings((current) => ({ ...current, telegramUrl: event.target.value }))} />
                            </label>
                            <label>
                              <span>Discord</span>
                              <input value={settings.discordUrl ?? ""} onChange={(event) => setSettings((current) => ({ ...current, discordUrl: event.target.value }))} />
                            </label>
                            <label>
                              <span>WhatsApp</span>
                              <input value={settings.whatsappUrl ?? ""} onChange={(event) => setSettings((current) => ({ ...current, whatsappUrl: event.target.value }))} />
                            </label>
                            <label>
                              <span>Instagram</span>
                              <input value={settings.instagramUrl ?? ""} onChange={(event) => setSettings((current) => ({ ...current, instagramUrl: event.target.value }))} />
                            </label>
                            <label>
                              <span>TikTok</span>
                              <input value={settings.tiktokUrl ?? ""} onChange={(event) => setSettings((current) => ({ ...current, tiktokUrl: event.target.value }))} />
                            </label>
                          </div>
                          <button type="button" className="primary-button field-grid__wide" onClick={saveSettings}>
                            {i18n.language === "ru" ? "Сохранить" : "Save"}
                          </button>
                        </div>

                        <div className="panel-card panel-card--users">
                        <div className="panel-card__head">
                          <h3>{i18n.language === "ru" ? "Роли сотрудников" : "Staff roles"}</h3>
                        </div>
                        <div className="history-list">
                          {admin.topUsers.map((item) => (
                            <article key={item.id} className="history-item">
                              <div>
                                <strong>{item.name}</strong>
                                <span>{item.email}</span>
                                <span>ID: {item.id}</span>
                              </div>
                              <div className="history-item__meta history-item__meta--role">
                                <strong>{roleLabel(item.role)}</strong>
                                <select
                                  value={item.role}
                                  onChange={(event) => void updateUserRole(item.id, event.target.value as UserRole)}
                                  disabled={item.id === user?.id}
                                >
                                  {(["USER", "MODERATOR", "FINANCE", "ADMIN"] as UserRole[]).map((role) => (
                                    <option key={role} value={role}>
                                      {roleLabel(role)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </article>
                          ))}
                        </div>
                      </div>

                        <div className="panel-card panel-card--support">
                        <div className="panel-card__head">
                          <h3>{i18n.language === "ru" ? "Поддержка" : "Support"}</h3>
                        </div>
                        <div className="support-admin">
                          <div className="support-admin__sessions">
                            <div className="support-admin__search">
                              <input
                                placeholder={i18n.language === "ru" ? "Поиск тикета" : "Search ticket"}
                                value={supportSearch}
                                onChange={(event) => setSupportSearch(event.target.value)}
                              />
                            </div>
                            <div className="support-admin__filters">
                              <button
                                type="button"
                                className={supportStatusFilter === "all" ? "active" : ""}
                                onClick={() => setSupportStatusFilter("all")}
                              >
                                {i18n.language === "ru" ? "Все" : "All"}
                              </button>
                              <button
                                type="button"
                                className={supportStatusFilter === "OPEN" ? "active" : ""}
                                onClick={() => setSupportStatusFilter("OPEN")}
                              >
                                {i18n.language === "ru" ? "Открыт" : "Open"}
                              </button>
                              <button
                                type="button"
                                className={supportStatusFilter === "IN_PROGRESS" ? "active" : ""}
                                onClick={() => setSupportStatusFilter("IN_PROGRESS")}
                              >
                                {i18n.language === "ru" ? "В работе" : "In progress"}
                              </button>
                              <button
                                type="button"
                                className={supportStatusFilter === "CLOSED" ? "active" : ""}
                                onClick={() => setSupportStatusFilter("CLOSED")}
                              >
                                {i18n.language === "ru" ? "Закрыт" : "Closed"}
                              </button>
                            </div>
                            {filteredSupportTickets.length > 0 ? (
                              filteredSupportTickets.map((ticket) => (
                                <button
                                  key={ticket.id}
                                  type="button"
                                  className={`support-admin__session ${activeSupportTicketId === ticket.id ? "active" : ""}`}
                                  onClick={() => setActiveSupportTicketId(ticket.id)}
                                >
                                  <div className="support-admin__session-row">
                                    <strong>{ticket.publicId}</strong>
                                    <span className="meta-chip">{supportStatusLabel(ticket.status)}</span>
                                  </div>
                                  <span>{ticket.user?.name ?? ticket.user?.email ?? "Guest"}</span>
                                  <span className="support-admin__session-title">{ticket.title}</span>
                                  <div className="support-admin__session-meta">
                                    <span>{new Date(ticket.updatedAt).toLocaleString()}</span>
                                    <span>{ticket.messageCount}</span>
                                  </div>
                                </button>
                              ))
                            ) : (
                              <div className="empty-state empty-state--compact">
                                <strong>{i18n.language === "ru" ? "Тикетов пока нет" : "No tickets yet"}</strong>
                              </div>
                            )}
                          </div>

                          <div className="support-admin__thread">
                            {activeSupportTicketId ? (
                              <>
                                {activeSupportTicket ? (
                                  <div className="support-admin__thread-head">
                                    <div>
                                      <strong>{activeSupportTicket.publicId}</strong>
                                      <span>
                                        {activeSupportTicket.user?.name ?? activeSupportTicket.user?.email ?? "Guest"}
                                      </span>
                                    </div>
                                    <div className="support-admin__thread-actions">
                                      <span className="meta-chip">{supportStatusLabel(activeSupportTicket.status)}</span>
                                      {activeSupportTicket.status === "CLOSED" ? (
                                        <button
                                          type="button"
                                          className="ghost-button"
                                          onClick={() => void updateSupportTicketStatus("OPEN")}
                                        >
                                          {i18n.language === "ru" ? "Открыть" : "Reopen"}
                                        </button>
                                      ) : (
                                        <>
                                          <button
                                            type="button"
                                            className="ghost-button"
                                            onClick={() => void updateSupportTicketStatus("IN_PROGRESS")}
                                          >
                                            {i18n.language === "ru" ? "В работу" : "In progress"}
                                          </button>
                                          <button
                                            type="button"
                                            className="primary-button"
                                            onClick={() => void updateSupportTicketStatus("CLOSED")}
                                          >
                                            {i18n.language === "ru" ? "Закрыть" : "Close"}
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                ) : null}
                                <div className="support-admin__messages">
                                  {supportMessages.length > 0 ? (
                                    supportMessages.map((message) => (
                                      <article
                                        key={message.id}
                                        className={`support-admin__message ${
                                          message.authorType === "SUPPORT" ? "support-admin__message--support" : "support-admin__message--user"
                                        }`}
                                      >
                                        <strong>
                                          {message.authorType === "SUPPORT"
                                            ? i18n.language === "ru"
                                              ? "Поддержка"
                                              : "Support"
                                            : message.user?.name ?? (i18n.language === "ru" ? "Клиент" : "Client")}
                                        </strong>
                                        <p>{message.content}</p>
                                      </article>
                                    ))
                                  ) : (
                                    <div className="empty-state empty-state--compact">
                                      <strong>{i18n.language === "ru" ? "Сообщений пока нет" : "No messages yet"}</strong>
                                    </div>
                                  )}
                                </div>
                                <div className="support-admin__reply">
                                  <textarea
                                    placeholder={i18n.language === "ru" ? "Ответ клиенту" : "Reply to customer"}
                                    value={supportReply}
                                    onChange={(event) => setSupportReply(event.target.value)}
                                  />
                                  <button type="button" className="primary-button" onClick={() => void sendSupportReply()}>
                                    {i18n.language === "ru" ? "Отправить" : "Send"}
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div className="empty-state empty-state--compact">
                                <strong>{i18n.language === "ru" ? "Выбери тикет" : "Select a ticket"}</strong>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="empty-state">
                    <strong>{i18n.language === "ru" ? "Загрузка админки..." : "Loading admin panel..."}</strong>
                  </div>
                )
              ) : (
                <div className="admin-login">
                  <div className="panel-card admin-login__card">
                    <div className="panel-card__head">
                      <h3>{i18n.language === "ru" ? "Вход в админку" : "Admin login"}</h3>
                    </div>
                    <div className="field-grid">
                      {authError ? <div className="form-error">{authError}</div> : null}
                      <label>
                        <span>{i18n.language === "ru" ? "Логин" : "Login"}</span>
                        <input value={authForm.email} onChange={(event) => setAuthForm((current) => ({ ...current, email: event.target.value }))} />
                      </label>
                      <label>
                        <span>{i18n.language === "ru" ? "Пароль" : "Password"}</span>
                        <input
                          type="password"
                          value={authForm.password}
                          onChange={(event) => setAuthForm((current) => ({ ...current, password: event.target.value }))}
                        />
                      </label>
                      <button
                        type="button"
                        className="primary-button field-grid__wide"
                        onClick={() => {
                          setAuthMode("login");
                          void submitAuth();
                        }}
                      >
                        {t("login")}
                      </button>
                      <a className="secondary-button field-grid__wide admin-login__back" href="/">
                        {i18n.language === "ru" ? "Вернуться на сайт" : "Back to site"}
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      {!isAdminRoute && accountModal ? (
        <div className={`account-modal account-modal--${accountModalPhase}`} onClick={closeAccountModal}>
          <div className={`account-modal__dialog account-modal__dialog--${accountModalPhase}`} onClick={(event) => event.stopPropagation()}>
            <div className="account-modal__header">
              <div>
                <strong>
                  {accountModal === "cabinet"
                    ? i18n.language === "ru"
                      ? "Кабинет"
                      : "Cabinet"
                    : authMode === "register"
                      ? t("register")
                      : t("login")}
                </strong>
                <span>
                  {accountModal === "cabinet"
                    ? i18n.language === "ru"
                      ? "История заявок и сохраненные реквизиты"
                      : "Order history and saved details"
                    : i18n.language === "ru"
                      ? "Вход и регистрация без перегруза главной страницы"
                      : "Login and registration outside the main page"}
                </span>
              </div>
              {!user ? (
                <div className="segmented">
                  <button type="button" className={authMode === "register" ? "active" : ""} onClick={() => setAuthMode("register")}>
                    {t("register")}
                  </button>
                  <button type="button" className={authMode === "login" ? "active" : ""} onClick={() => setAuthMode("login")}>
                    {t("login")}
                  </button>
                </div>
              ) : null}
            </div>

            {!user ? (
              <div className="account-modal__body">
                {authError ? <div className="form-error">{authError}</div> : null}
                <div className="field-grid">
                  {authMode === "register" ? (
                    <label>
                      <span>{i18n.language === "ru" ? "Имя" : "Name"}</span>
                      <input value={authForm.name} onChange={(event) => setAuthForm((current) => ({ ...current, name: event.target.value }))} />
                    </label>
                  ) : null}
                  <label>
                    <span>{i18n.language === "ru" ? "Почта" : "Email"}</span>
                    <input value={authForm.email} onChange={(event) => setAuthForm((current) => ({ ...current, email: event.target.value }))} />
                  </label>
                  <label>
                    <span>{i18n.language === "ru" ? "Пароль" : "Password"}</span>
                    <input
                      type="password"
                      value={authForm.password}
                      onChange={(event) => setAuthForm((current) => ({ ...current, password: event.target.value }))}
                    />
                  </label>
                  {authMode === "register" ? (
                    <>
                      <label>
                        <span>{i18n.language === "ru" ? "Телефон" : "Phone"}</span>
                        <input value={authForm.phone} onChange={(event) => setAuthForm((current) => ({ ...current, phone: event.target.value }))} />
                      </label>
                      <label>
                        <span>{i18n.language === "ru" ? "Telegram (необязательно)" : "Telegram (optional)"}</span>
                        <input
                          value={authForm.telegram}
                          onChange={(event) => setAuthForm((current) => ({ ...current, telegram: event.target.value }))}
                        />
                      </label>
                    </>
                  ) : null}
                  <button type="button" className="primary-button field-grid__wide" onClick={submitAuth}>
                    {authMode === "register" ? t("register") : t("login")}
                  </button>
                </div>
              </div>
            ) : (
              <div className="account-modal__body account-modal__body--cabinet">
                <div className="segmented account-modal__tabs">
                  <button type="button" className={cabinetView === "details" ? "active" : ""} onClick={() => setCabinetView("details")}>
                    {i18n.language === "ru" ? "Реквизиты" : "Details"}
                  </button>
                  <button type="button" className={cabinetView === "history" ? "active" : ""} onClick={() => setCabinetView("history")}>
                    {t("orderHistory")}
                  </button>
                </div>

                {cabinetView === "details" ? (
                <div className="panel-card account-panel">
                  <div className="panel-card__head">
                    <h3>{i18n.language === "ru" ? "Личный кабинет" : "Profile"}</h3>
                  </div>
                  <div className="account-stack">
                    <div className="identity-box">
                      <div>
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                      </div>
                      <div>
                        <strong>{Number(user.turnoverUsd).toFixed(2)}</strong>
                        <span>{i18n.language === "ru" ? "Оборот" : "Turnover"}</span>
                      </div>
                    </div>

                    <div className="field-grid">
                      <div className="field-grid__wide account-panel__hint">
                        {i18n.language === "ru"
                          ? "Можно добавить несколько реквизитов для разных методов."
                          : "You can add multiple payment details for different methods."}
                      </div>
                      <input
                        placeholder={i18n.language === "ru" ? "Название реквизита" : "Detail name"}
                        value={detailForm.label}
                        onChange={(event) => setDetailForm((current) => ({ ...current, label: event.target.value }))}
                      />
                      <select
                        value={detailForm.paymentMethodId}
                        onChange={(event) => setDetailForm((current) => ({ ...current, paymentMethodId: event.target.value }))}
                      >
                        <option value="">{i18n.language === "ru" ? "Метод" : "Method"}</option>
                        {methods.map((method) => (
                          <option key={method.id} value={method.id}>
                            {i18n.language === "ru" ? method.titleRu : method.titleEn}
                          </option>
                        ))}
                      </select>
                      <input
                        className="field-grid__wide"
                        placeholder="2200 **** 4432"
                        value={detailForm.valueMasked}
                        onChange={(event) => setDetailForm((current) => ({ ...current, valueMasked: event.target.value }))}
                      />
                      <button type="button" className="secondary-button field-grid__wide" onClick={savePaymentDetail}>
                        {i18n.language === "ru" ? "Добавить реквизит" : "Add detail"}
                      </button>
                    </div>

                    <div className="saved-list">
                      {savedDetailsByMethod.map((group) => (
                        <section key={group.methodId} className="saved-group">
                          <div className="saved-group__head">
                            <strong>{group.methodName}</strong>
                            <span className="meta-chip">
                              {group.items.length} {i18n.language === "ru" ? "шт." : "items"}
                            </span>
                          </div>
                          <div className="saved-group__list">
                            {group.items.map((detail) => (
                              <article key={detail.id} className="saved-item">
                                <strong>{detail.label}</strong>
                                <span>{detail.valueMasked}</span>
                              </article>
                            ))}
                          </div>
                        </section>
                      ))}
                    </div>
                  </div>
                </div>
                ) : null}

                {cabinetView === "history" ? (
                <div className="panel-card account-panel">
                  <div className="panel-card__head">
                    <h3>{t("orderHistory")}</h3>
                    <span className="meta-chip">{i18n.language === "ru" ? "Личный" : "Private"}</span>
                  </div>
                  {orders.length > 0 ? (
                    <div className="history-list">
                      {orders.map((order) => (
                        <article key={order.id} className="history-item">
                          <div>
                            <strong>{order.publicId}</strong>
                            <span>{new Date(order.createdAt).toLocaleString()}</span>
                          </div>
                          <div className="history-item__meta">
                            <strong>{order.status}</strong>
                            <span>
                              {order.sourceAmount} / {order.destinationAmount}
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">
                      <strong>{t("noOrders")}</strong>
                      <span>{i18n.language === "ru" ? "После авторизации здесь появятся заявки и статусы." : "Orders and statuses will appear here after login."}</span>
                    </div>
                  )}
                </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {!isAdminRoute ? (
        <div className={`mobile-drawer ${mobileNavOpen ? "open" : ""}`}>
          <button type="button" className="mobile-drawer__overlay" onClick={() => setMobileNavOpen(false)} aria-label="Close menu" />
          <div className="mobile-drawer__panel">
            {!user && !isAdminRoute ? (
              <button
                type="button"
                className="ghost-button"
                onClick={() => {
                  setAuthMode("login");
                  openAccountModal("login");
                  setMobileNavOpen(false);
                }}
              >
                <LogIn size={16} />
                {i18n.language === "ru" ? "Вход" : "Login"}
              </button>
            ) : null}
            {user && !isAdminRoute ? (
              <button
                type="button"
                className="ghost-button"
                onClick={() => {
                  setCabinetView("details");
                  openAccountModal("cabinet");
                  setMobileNavOpen(false);
                }}
              >
                <CircleUserRound size={16} />
                {i18n.language === "ru" ? "Кабинет" : "Cabinet"}
              </button>
            ) : null}
            <button
              type="button"
              className="ghost-button"
              onClick={() => {
                i18n.changeLanguage(i18n.language === "ru" ? "en" : "ru");
                setMobileNavOpen(false);
              }}
            >
              {i18n.language.toUpperCase()}
            </button>
            <button
              type="button"
              className="ghost-button"
              onClick={() => {
                setTheme((current) => (current === "dark" ? "light" : "dark"));
                setMobileNavOpen(false);
              }}
            >
              {theme === "dark" ? <SunMedium size={16} /> : <MoonStar size={16} />}
              {i18n.language === "ru" ? "Тема" : "Theme"}
            </button>
            {user ? (
              <button
                type="button"
                className="danger-button"
                onClick={() => {
                  setToken(null);
                  setUser(null);
                  setAdmin(null);
                  setSavedDetails([]);
                  setOrders([]);
                  if (isAdminRoute) {
                    window.location.href = "/";
                  }
                  setMobileNavOpen(false);
                }}
              >
                {t("logout")}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {!isAdminRoute && socialLinks.length > 0 ? (
        <div className="social-strip social-strip--mobile">
          {socialLinks.map((item) => (
            <a key={item.label} className="social-link" href={item.href} target="_blank" rel="noreferrer">
              {item.icon}
              <span>{item.label}</span>
            </a>
          ))}
        </div>
      ) : null}

      {!isAdminRoute ? <SupportChat user={user} /> : null}

    </div>
  );
}
