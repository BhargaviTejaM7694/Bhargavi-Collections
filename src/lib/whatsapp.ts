const AISENSY_API_URL = "https://backend.aisensy.com/campaign/t1/api/v2";

function getApiKey(): string | null {
  return process.env.AISENSY_API_KEY || null;
}

function formatIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length === 12) return digits;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

async function sendAiSensyCampaign(
  campaignName: string,
  destination: string,
  userName: string,
  templateParams: string[],
  mediaUrl?: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const apiKey = getApiKey();
  if (!apiKey) return { success: false, error: "AiSensy API key not configured" };

  const body: Record<string, unknown> = {
    apiKey,
    campaignName,
    destination: formatIndianPhone(destination),
    userName,
    templateParams,
  };

  if (mediaUrl) {
    body.media = { url: mediaUrl, filename: "payment_screenshot.jpg" };
  }

  try {
    const res = await fetch(AISENSY_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok) {
      const errMsg = data?.message || data?.errorMessage || `HTTP ${res.status}`;
      console.error("AiSensy API error:", errMsg, data);
      return { success: false, error: errMsg };
    }

    return { success: true, messageId: data?.submitted_message_id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("WhatsApp send failed:", msg);
    return { success: false, error: msg };
  }
}

export async function sendOrderConfirmation({
  customerPhone,
  customerName,
  orderId,
  totalAmount,
  itemCount,
}: {
  customerPhone: string;
  customerName: string;
  orderId: string;
  totalAmount: string;
  itemCount: number;
  items?: { name: string; quantity: number; image?: string }[];
}) {
  return sendAiSensyCampaign(
    "order_confirmation",
    customerPhone,
    customerName,
    [customerName, orderId, `${itemCount}`, `Rs.${Number(totalAmount).toLocaleString("en-IN")}`]
  );
}

export async function sendOrderProcessing({
  customerPhone,
  customerName,
  orderId,
}: {
  customerPhone: string;
  customerName: string;
  orderId: string;
}) {
  return sendAiSensyCampaign(
    "order_processing",
    customerPhone,
    customerName,
    [customerName, orderId]
  );
}

export async function sendOrderShipped({
  customerPhone,
  customerName,
  orderId,
}: {
  customerPhone: string;
  customerName: string;
  orderId: string;
}) {
  return sendAiSensyCampaign(
    "order_shipped",
    customerPhone,
    customerName,
    [customerName, orderId]
  );
}

export async function sendNewOrderNotification({
  ownerPhone,
  customerName,
  customerPhone,
  orderId,
  items,
  totalAmount,
  paymentScreenshotUrl,
}: {
  ownerPhone: string;
  customerName: string;
  customerPhone: string;
  orderId: string;
  items: string;
  totalAmount: string;
  paymentScreenshotUrl?: string;
}) {
  return sendAiSensyCampaign(
    "new_order_notification",
    ownerPhone,
    "Bhargaviteja Collections",
    [customerName, customerPhone, orderId, items, `Rs.${Number(totalAmount).toLocaleString("en-IN")}`],
    paymentScreenshotUrl
  );
}

export function isWhatsAppConfigured(): boolean {
  return getApiKey() !== null;
}
