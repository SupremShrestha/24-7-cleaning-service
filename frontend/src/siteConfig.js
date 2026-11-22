// Fill in your real business details here.
// Anything left empty is simply not shown on the site.
export const SITE = {
  name: "24/7 All in One Cleaning Service Nepal",

  phone: "", // local format, e.g. "9841234567" or "014123456"
  whatsapp: "", // mobile number registered on WhatsApp, e.g. "9841234567"
  email: "",
  addressEn: "",
  addressNe: "",
  hoursEn: "", // e.g. "Sunday to Friday, 8am to 6pm"
  hoursNe: "",
  // Google Maps > Share > Embed a map. Paste only the src="..." value.
  mapEmbedUrl: "",

  social: {
    facebook: "", // full URLs, e.g. "https://www.facebook.com/yourpage"
    instagram: "",
    tiktok: "",
  },
};

// "9841234567", "01-4123456" or "+977 9841234567"  ->  "9779841234567" / "97714123456"
export function phoneDigits(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("977") && digits.length > 10) return digits;
  if (digits.startsWith("0")) digits = digits.slice(1);
  return `977${digits}`;
}