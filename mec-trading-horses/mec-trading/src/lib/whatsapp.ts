const CONTACT_EMAIL = "contact.mechorses@gmail.com";

export function whatsappLink(message?: string) {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "33618313530";
  const text = message || "Hello, I would like more information about your horses.";
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function emailLink(subject: string, message: string) {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}
