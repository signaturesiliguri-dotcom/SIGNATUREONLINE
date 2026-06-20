import { buildWhatsAppLink } from "@/lib/whatsapp";

/**
 * Opens WhatsApp (app or web) in a new tab with a pre-filled message.
 * `phone` is the full international number, digits only.
 */
export default function WhatsAppButton({
  phone,
  message,
  label = "WhatsApp",
  small = false,
}: {
  phone: string;
  message: string;
  label?: string;
  small?: boolean;
}) {
  const disabled = !phone || phone.replace(/\D/g, "").length < 7;
  const href = buildWhatsAppLink(phone, message);

  if (disabled) {
    return (
      <button className={`btn whatsapp ${small ? "small" : ""}`} disabled title="No phone number on file">
        <span aria-hidden>💬</span> {label}
      </button>
    );
  }

  return (
    <a
      className={`btn whatsapp ${small ? "small" : ""}`}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span aria-hidden>💬</span> {label}
    </a>
  );
}
