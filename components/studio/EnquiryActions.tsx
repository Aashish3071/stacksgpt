import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import { whatsappNumber } from "@/lib/sites/live";

const digits = (s: string) => s.replace(/[^\d+]/g, "");

type T = { reply: string; whatsapp: string; call: string; whatsappHello: string };

/**
 * One-tap replies to an enquiry: email for an address; for a phone number,
 * WhatsApp with the first line already written, and a call.
 */
export function EnquiryActions({ contact, name, business, businessPhone, t }: { contact: string; name: string; business: string; businessPhone?: string | null; t: T }) {
  if (/@/.test(contact)) {
    return (
      <a className="st-btn st-btn-sm" href={`mailto:${contact}?subject=${encodeURIComponent(business)}`}>
        <Icon name="mail" size={15} /> {t.reply}
      </a>
    );
  }
  const wa = whatsappNumber(contact, businessPhone ?? undefined);
  return (
    <>
      {wa && (
        <a
          className="st-btn st-btn-sm enq-whatsapp"
          href={`https://wa.me/${wa}?text=${encodeURIComponent(t.whatsappHello.replace("{name}", name).replace("{business}", business))}`}
          target="_blank"
          rel="noreferrer"
        >
          <WhatsAppIcon size={15} /> {t.whatsapp}
        </a>
      )}
      <a className="st-btn st-btn-sm st-btn-ghost" href={`tel:${digits(contact)}`}>
        <Icon name="call" size={15} /> {t.call}
      </a>
    </>
  );
}
