import { Wallet } from "lucide-react";

/**
 * Texto único sobre la entrega de boletos digitales.
 * Se usa en la página del evento, boletos, checkout, pago exitoso,
 * /como-funciona y /faq para que el mensaje sea siempre el mismo.
 */
export const DIGITAL_TICKETS_COPY =
  "Tus boletos digitales llegan a tu Wallet, tanto Android (Google Wallet) como iPhone (Apple Wallet), y de cualquier forma siempre te llega el QR por correo.";

interface DigitalTicketsNoteProps {
  className?: string;
  /** "dark" para fondos oscuros; "light" para superficies claras (recibo). */
  tone?: "dark" | "light";
}

export function DigitalTicketsNote({
  className = "",
  tone = "dark",
}: DigitalTicketsNoteProps) {
  const styles =
    tone === "light"
      ? "border-[#161616]/15 bg-[#161616]/5 text-[#161616]/80"
      : "border-[#C9A96E]/30 bg-[#C9A96E]/[0.06] text-white/80";
  const iconColor = tone === "light" ? "text-[#161616]/70" : "text-[#C9A96E]";

  return (
    <p
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left text-xs sm:text-sm leading-relaxed ${styles} ${className}`}
    >
      <Wallet className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <span>{DIGITAL_TICKETS_COPY}</span>
    </p>
  );
}
