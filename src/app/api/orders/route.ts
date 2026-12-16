import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { sendEmail } from "@/lib/composio-email";
import { sendOrderConfirmation, sendNewOrderNotification } from "@/lib/whatsapp";
import { verifyCustomerSession } from "@/lib/verify-session";
import { escapeHtml } from "@/lib/html-escape";
import { compressImage } from "@/lib/compress-image";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("customer_session")?.value;
  if (!token || !(await verifyCustomerSession(token))) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const formData = await request.formData();

    const customerName = (formData.get("customerName") as string || "").slice(0, 200);
    const customerEmail = (formData.get("customerEmail") as string || "").slice(0, 254);
    const customerPhone = (formData.get("customerPhone") as string || "").replace(/\D/g, "").slice(0, 15);
    const addressLine1 = (formData.get("addressLine1") as string || "").slice(0, 500);
    const addressLine2 = (formData.get("addressLine2") as string || "").slice(0, 500);
    const city = (formData.get("city") as string || "").slice(0, 100);
    const state = (formData.get("state") as string || "").slice(0, 100);
    const pincode = (formData.get("pincode") as string || "").replace(/\D/g, "").slice(0, 10);

    if (!customerName || !customerPhone || !addressLine1 || !city || !state || !pincode) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (customerPhone.length < 10) {
      return NextResponse.json({ error: "Invalid phone number" }, { status: 400 });
    }

    let items: { id: string; name: string; price: number; quantity: number; image?: string }[];
    try {
      items = JSON.parse(formData.get("items") as string || "[]");
    } catch {
      return NextResponse.json({ error: "Invalid items data" }, { status: 400 });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "At least one item is required" }, { status: 400 });
    }

    for (const item of items) {
      if (!item.name || typeof item.price !== "number" || item.price < 0) {
        return NextResponse.json({ error: "Invalid item data" }, { status: 400 });
      }
    }

    const totalAmount = (formData.get("totalAmount") as string || "");
    if (!totalAmount || isNaN(Number(totalAmount)) || Number(totalAmount) < 0) {
      return NextResponse.json({ error: "Invalid total amount" }, { status: 400 });
    }

    const siteUrl = (formData.get("siteUrl") as string || "").slice(0, 500);
    const paymentScreenshot = formData.get("paymentScreenshot") as File | null;

    const emailConfigured = !!(process.env.COMPOSIO_API_KEY && process.env.COMPOSIO_USER_ID);
    const recipientEmail = process.env.ORDER_RECIPIENT_EMAIL || "bhargavitejacollections@gmail.com";

    let screenshotUrl = "";
    if (paymentScreenshot) {
      const contentType = paymentScreenshot.type || "image/jpeg";
      const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      if (!allowedMimes.includes(contentType)) {
        return NextResponse.json({ error: "Only image files are allowed" }, { status: 400 });
      }

      const arrayBuffer = await paymentScreenshot.arrayBuffer();
      const rawBuffer = Buffer.from(arrayBuffer);
      const compressed = await compressImage(rawBuffer, contentType);
      const buffer = compressed.buffer;

      const rawExt = (paymentScreenshot.name?.split(".").pop() || "jpg").replace(/[^a-zA-Z0-9]/g, "").slice(0, 5);
      const ext = ["jpg", "jpeg", "png", "webp", "gif"].includes(rawExt.toLowerCase()) ? rawExt : "jpg";
      const fileName = `payments/payment-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

      const { error: uploadError } = await supabaseAdmin.storage
        .from("products")
        .upload(fileName, buffer, {
          contentType: compressed.contentType,
          upsert: true,
        });

      if (!uploadError) {
        const { data: urlData } = supabaseAdmin.storage
          .from("products")
          .getPublicUrl(fileName);
        screenshotUrl = urlData.publicUrl;
      }
    }

    const safeName = escapeHtml(customerName);
    const safeEmail = escapeHtml(customerEmail);
    const safePhone = escapeHtml(customerPhone);
    const safeAddr1 = escapeHtml(addressLine1);
    const safeAddr2 = escapeHtml(addressLine2 || "");
    const safeCity = escapeHtml(city);
    const safeState = escapeHtml(state);
    const safePincode = escapeHtml(pincode);

    const totalQuantity = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const itemRows = items
      .map(
        (item) => {
          const qty = item.quantity || 1;
          const subtotal = item.price * qty;
          const safItemName = escapeHtml(item.name);
          const imgTag = item.image
            ? `<a href="${escapeHtml(siteUrl)}/products/${escapeHtml(item.id)}"><img src="${escapeHtml(item.image)}" alt="${safItemName}" style="width:50px;height:50px;object-fit:cover;border-radius:4px;vertical-align:middle;margin-right:8px;" /></a>`
            : "";
          return `<tr>
            <td style="padding:8px 12px;border:1px solid #e5e7eb;">
              <div style="display:flex;align-items:center;gap:8px;">
                ${imgTag}
                <a href="${escapeHtml(siteUrl)}/products/${escapeHtml(item.id)}" style="color:#1a3a2a;font-weight:600;text-decoration:none;">${safItemName}</a>
              </div>
            </td>
            <td style="padding:8px 12px;border:1px solid #e5e7eb;text-align:center;">${qty}</td>
            <td style="padding:8px 12px;border:1px solid #e5e7eb;text-align:right;">₹${item.price.toLocaleString("en-IN")}</td>
            <td style="padding:8px 12px;border:1px solid #e5e7eb;text-align:right;">₹${subtotal.toLocaleString("en-IN")}</td>
          </tr>`;
        }
      )
      .join("");

    const safeScreenshotUrl = escapeHtml(screenshotUrl);
    const paymentSection = screenshotUrl
      ? `<h2 style="color:#1a3a2a;border-bottom:2px solid #D4A843;padding-bottom:8px;">Payment Screenshot</h2>
         <p style="margin:8px 0;">
           <a href="${safeScreenshotUrl}" style="display:inline-block;background:#1a3a2a;color:#D4A843;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600;">View Payment Screenshot</a>
         </p>
         <p style="margin:4px 0;">
           <a href="${safeScreenshotUrl}" style="color:#B8860B;font-size:13px;word-break:break-all;">${safeScreenshotUrl}</a>
         </p>`
      : `<h2 style="color:#1a3a2a;border-bottom:2px solid #D4A843;padding-bottom:8px;">Payment Screenshot</h2>
         <p style="color:#666;">No payment screenshot was uploaded.</p>`;

    const htmlBody = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;">
        <div style="background:#1a3a2a;padding:20px;text-align:center;">
          <h1 style="color:#D4A843;margin:0;font-size:24px;">New Order Received</h1>
          <p style="color:#f0f5f1;margin:8px 0 0;">BhargaviTeja Collections</p>
        </div>

        <div style="padding:24px;">
          <h2 style="color:#1a3a2a;border-bottom:2px solid #D4A843;padding-bottom:8px;">Customer Details</h2>
          <table style="width:100%;margin-bottom:20px;">
            <tr><td style="padding:4px 0;color:#666;width:130px;">Name:</td><td style="padding:4px 0;font-weight:600;">${safeName}</td></tr>
            <tr><td style="padding:4px 0;color:#666;">Email:</td><td style="padding:4px 0;">${safeEmail}</td></tr>
            <tr><td style="padding:4px 0;color:#666;">Phone:</td><td style="padding:4px 0;">+91 ${safePhone}</td></tr>
            <tr><td style="padding:4px 0;color:#666;">Order Status:</td><td style="padding:4px 0;"><span style="background:#EAB308;color:#fff;padding:3px 10px;border-radius:12px;font-size:13px;font-weight:600;">Ordered</span></td></tr>
          </table>

          <h2 style="color:#1a3a2a;border-bottom:2px solid #D4A843;padding-bottom:8px;">Delivery Address</h2>
          <p style="margin:8px 0;">
            ${safeAddr1}<br/>
            ${safeAddr2 ? safeAddr2 + "<br/>" : ""}
            ${safeCity}, ${safeState} - ${safePincode}
          </p>

          <h2 style="color:#1a3a2a;border-bottom:2px solid #D4A843;padding-bottom:8px;">Order Items</h2>
          <table style="width:100%;border-collapse:collapse;margin-bottom:12px;">
            <thead>
              <tr style="background:#f0f5f1;">
                <th style="padding:8px 12px;border:1px solid #e5e7eb;text-align:left;">Item</th>
                <th style="padding:8px 12px;border:1px solid #e5e7eb;text-align:center;">Qty</th>
                <th style="padding:8px 12px;border:1px solid #e5e7eb;text-align:right;">Price</th>
                <th style="padding:8px 12px;border:1px solid #e5e7eb;text-align:right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows}
            </tbody>
            <tfoot>
              <tr style="background:#1a3a2a;">
                <td colspan="3" style="padding:10px 12px;color:#fff;font-weight:700;">Total (${totalQuantity} item${totalQuantity > 1 ? "s" : ""})</td>
                <td style="padding:10px 12px;color:#D4A843;font-weight:700;text-align:right;">₹${Number(totalAmount).toLocaleString("en-IN")}</td>
              </tr>
            </tfoot>
          </table>

          ${paymentSection}
        </div>

        <div style="background:#f0f5f1;padding:16px;text-align:center;color:#666;font-size:12px;">
          <p style="margin:0;">This is an automated order notification from BhargaviTeja Collections</p>
        </div>
      </div>
    `;

    if (emailConfigured) {
      try {
        await sendEmail({
          to: recipientEmail,
          subject: `New Order from ${safeName} — ₹${Number(totalAmount).toLocaleString("en-IN")} | Status: Ordered`,
          htmlBody,
        });
      } catch (emailErr) {
        console.error("Admin order notification email failed:", emailErr);
      }
    }

    if (emailConfigured && customerEmail && customerEmail.trim()) {
      try {
        const customerHtml = `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;">
            <div style="background:#1a3a2a;padding:20px;text-align:center;">
              <h1 style="color:#D4A843;margin:0;font-size:22px;">BhargaviTeja Collections</h1>
            </div>
            <div style="padding:24px;">
              <div style="text-align:center;margin-bottom:24px;">
                <div style="display:inline-block;background:#EAB308;color:#fff;padding:8px 20px;border-radius:20px;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">
                  Order Confirmed
                </div>
              </div>
              <p style="font-size:16px;color:#333;">Dear ${safeName},</p>
              <p style="font-size:15px;color:#555;line-height:1.6;">Thank you for your order! We have received it and will begin processing shortly. You will receive updates as your order progresses.</p>
              <h3 style="color:#1a3a2a;border-bottom:2px solid #D4A843;padding-bottom:8px;font-size:15px;">Order Items</h3>
              <table style="width:100%;border-collapse:collapse;margin-bottom:12px;">
                <thead>
                  <tr style="background:#f0f5f1;">
                    <th style="padding:8px 12px;border:1px solid #e5e7eb;text-align:left;font-size:13px;">Item</th>
                    <th style="padding:8px 12px;border:1px solid #e5e7eb;text-align:center;font-size:13px;">Qty</th>
                    <th style="padding:8px 12px;border:1px solid #e5e7eb;text-align:right;font-size:13px;">Price</th>
                  </tr>
                </thead>
                <tbody>${items.map((item: { name: string; price: number; quantity: number }) => `<tr><td style="padding:8px 12px;border:1px solid #e5e7eb;">${escapeHtml(item.name)}</td><td style="padding:8px 12px;border:1px solid #e5e7eb;text-align:center;">${item.quantity || 1}</td><td style="padding:8px 12px;border:1px solid #e5e7eb;text-align:right;">₹${item.price.toLocaleString("en-IN")}</td></tr>`).join("")}</tbody>
                <tfoot>
                  <tr style="background:#1a3a2a;">
                    <td colspan="2" style="padding:10px 12px;color:#fff;font-weight:700;font-size:14px;">Total</td>
                    <td style="padding:10px 12px;color:#D4A843;font-weight:700;text-align:right;font-size:14px;">₹${Number(totalAmount).toLocaleString("en-IN")}</td>
                  </tr>
                </tfoot>
              </table>
              <div style="background:#f9fafb;border-radius:8px;padding:16px;margin:20px 0;">
                <p style="margin:0 0 4px;font-size:13px;color:#888;">Delivery Address</p>
                <p style="margin:0;font-size:14px;color:#333;">${safeAddr1}${safeAddr2 ? ", " + safeAddr2 : ""}, ${safeCity}, ${safeState} - ${safePincode}</p>
              </div>
              <p style="font-size:14px;color:#888;margin-top:20px;">If you have any questions, feel free to call us at <strong>+91 91003 69789</strong>.</p>
            </div>
            <div style="background:#f0f5f1;padding:16px;text-align:center;color:#666;font-size:12px;">
              <p style="margin:0;">Thank you for shopping with BhargaviTeja Collections</p>
            </div>
          </div>
        `;

        await sendEmail({
          to: customerEmail,
          subject: `Order Confirmed — BhargaviTeja Collections`,
          htmlBody: customerHtml,
        });
      } catch (emailErr) {
        console.error("Customer confirmation email failed:", emailErr);
      }
    }

    // Save order to database
    const now = new Date();
    const dateStr = now.toISOString().slice(2, 10).replace(/-/g, "");
    const rand = crypto.randomUUID().slice(0, 4).toUpperCase();
    const orderId = `BC${dateStr}${rand}`;

    const { error: orderError } = await supabaseAdmin.from("orders").insert({
      id: orderId,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      address_line1: addressLine1,
      address_line2: addressLine2 || "",
      city,
      state,
      pincode,
      items,
      total_amount: Number(totalAmount),
      payment_screenshot_url: screenshotUrl || "",
      status: "ordered",
      created_at: now.toISOString(),
    });

    if (orderError) {
      console.error("Order save error:", orderError);
      return NextResponse.json({ error: "Failed to submit order" }, { status: 500 });
    }

    // Send WhatsApp order confirmation to customer
    try {
      const waResult = await sendOrderConfirmation({
        customerPhone,
        customerName,
        orderId,
        totalAmount,
        itemCount: totalQuantity,
        items: items.map((item) => ({
          name: item.name,
          quantity: item.quantity || 1,
          image: item.image,
        })),
      });
      console.log("WhatsApp order confirmation result:", JSON.stringify(waResult));
    } catch (waErr) {
      console.error("WhatsApp order confirmation failed:", waErr);
    }

    // Notify business owner about new order via WhatsApp
    const ownerPhone = process.env.OWNER_WHATSAPP_PHONE;
    if (ownerPhone) {
      try {
        const itemsSummary = items
          .map((item) => `${item.name} x${item.quantity || 1}`)
          .join(", ");
        const ownerResult = await sendNewOrderNotification({
          ownerPhone,
          customerName,
          customerPhone,
          orderId,
          items: itemsSummary,
          totalAmount,
          paymentScreenshotUrl: screenshotUrl || undefined,
        });
        console.log("WhatsApp owner notification result:", JSON.stringify(ownerResult));
      } catch (ownerErr) {
        console.error("Owner WhatsApp notification failed:", ownerErr);
      }
    }

    return NextResponse.json({ success: true, orderId, screenshotUrl: screenshotUrl || null });
  } catch (err) {
    console.error("Order submission error:", err);
    return NextResponse.json(
      { error: "Failed to submit order" },
      { status: 500 }
    );
  }
}
