import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json();
    const { action } = body;

  switch (action) {
      case "extract_amount_from_image": {
        // Use Gemini to extract amount from receipt image
        const { imageUrl, botId, userId, channelToken } = body;
        return await handleExtractAmount(supabase, imageUrl, botId, userId, channelToken);
      }
      case "extract_amount_from_text": {
        const { text, botId, userId } = body;
        return await handleExtractAmountFromText(supabase, text, botId, userId);
      }
      case "check_balance": {
        const { botId, userId } = body;
        return await handleCheckBalance(supabase, botId, userId);
      }
      case "add_charge": {
        const { botId, userId, amount, description, displayName, pictureUrl, senderUserId } = body;
        return await handleAddCharge(supabase, botId, userId, amount, description, displayName, pictureUrl, senderUserId);
      }
      case "add_payment": {
        const { botId, userId, amount, description, senderUserId } = body;
        return await handleAddPayment(supabase, botId, userId, amount, description, senderUserId);
      }
      case "confirm_transaction": {
        const { transactionId } = body;
        return await handleConfirmTransaction(supabase, transactionId);
      }
      case "reset_balance": {
        const { accountId } = body;
        return await handleResetBalance(supabase, accountId);
      }
      default:
        return new Response(JSON.stringify({ error: "Unknown action" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (error) {
    console.error("Credit line error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function getOrCreateAccount(supabase: any, botId: string, userId: string, displayName?: string, pictureUrl?: string) {
  const { data: existing } = await supabase
    .from("credit_accounts")
    .select("*")
    .eq("bot_id", botId)
    .eq("line_user_id", userId)
    .single();

  if (existing) {
    // Update display name if provided
    if (displayName && displayName !== existing.display_name) {
      await supabase.from("credit_accounts").update({ display_name: displayName, picture_url: pictureUrl || existing.picture_url }).eq("id", existing.id);
      existing.display_name = displayName;
    }
    return existing;
  }

  const { data: newAccount, error } = await supabase
    .from("credit_accounts")
    .insert({
      bot_id: botId,
      line_user_id: userId,
      display_name: displayName || "Unknown",
      picture_url: pictureUrl || null,
      total_balance: 0,
    })
    .select()
    .single();

  if (error) throw new Error("Failed to create credit account: " + error.message);
  return newAccount;
}

async function recalculateBalance(supabase: any, accountId: string) {
  const { data: transactions } = await supabase
    .from("credit_transactions")
    .select("type, amount, is_confirmed")
    .eq("account_id", accountId);

  let balance = 0;
  for (const tx of (transactions || [])) {
    if (tx.type === "charge") {
      balance += Number(tx.amount);
    } else if (tx.type === "payment" && tx.is_confirmed) {
      balance -= Number(tx.amount);
    } else if (tx.type === "adjustment") {
      balance += Number(tx.amount); // can be negative
    }
  }

  await supabase
    .from("credit_accounts")
    .update({ total_balance: Math.max(0, balance) })
    .eq("id", accountId);

  return Math.max(0, balance);
}

async function handleExtractAmount(supabase: any, imageUrl: string, botId: string, userId: string, channelToken: string) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

  // Download image from LINE
  let imageBase64 = "";
  let mimeType = "image/jpeg";
  
  try {
    const imgResponse = await fetch(`https://api-data.line.me/v2/bot/message/${imageUrl}/content`, {
      headers: { Authorization: `Bearer ${channelToken}` },
    });
    
    if (!imgResponse.ok) throw new Error("Failed to download image from LINE");
    
    const imgBuffer = await imgResponse.arrayBuffer();
    const uint8Array = new Uint8Array(imgBuffer);
    let binary = "";
    for (let i = 0; i < uint8Array.length; i++) {
      binary += String.fromCharCode(uint8Array[i]);
    }
    imageBase64 = btoa(binary);
    
    const contentType = imgResponse.headers.get("content-type");
    if (contentType) mimeType = contentType;
  } catch (e) {
    console.error("Failed to download LINE image:", e);
    throw new Error("ไม่สามารถดาวน์โหลดรูปภาพได้");
  }

  // Call Gemini to extract amount
  const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        {
          role: "system",
          content: `คุณเป็น AI ที่เชี่ยวชาญในการอ่านใบเสร็จรับเงินและใบแจ้งหนี้ภาษาไทย 
          หน้าที่ของคุณคือดึงจำนวนเงินรวมจากรูปภาพ
          ตอบเป็น JSON format เท่านั้น: {"amount": number, "description": "string", "confidence": "high"|"medium"|"low"}
          - amount: จำนวนเงินรวม (ตัวเลข ไม่ต้องมีเครื่องหมาย)
          - description: รายละเอียดสั้นๆ เช่น "ค่าสินค้า 3 รายการ"
          - confidence: ระดับความมั่นใจ
          ถ้าอ่านไม่ออกหรือไม่ใช่ใบเสร็จ ตอบ: {"amount": 0, "description": "ไม่สามารถอ่านยอดเงินได้", "confidence": "low"}`
        },
        {
          role: "user",
          content: [
            { type: "text", text: "กรุณาอ่านจำนวนเงินจากใบเสร็จนี้" },
            { type: "image_url", image_url: { url: `data:${mimeType};base64,${imageBase64}` } }
          ]
        }
      ],
    }),
  });

  if (!aiResponse.ok) {
    const errText = await aiResponse.text();
    console.error("AI gateway error:", aiResponse.status, errText);
    if (aiResponse.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    throw new Error("AI processing failed");
  }

  const aiData = await aiResponse.json();
  const aiText = aiData.choices?.[0]?.message?.content || "";
  
  // Parse the JSON response
  let extracted = { amount: 0, description: "ไม่สามารถอ่านได้", confidence: "low" };
  try {
    const jsonMatch = aiText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      extracted = JSON.parse(jsonMatch[0]);
    }
  } catch (e) {
    console.error("Failed to parse AI response:", aiText);
  }

  return new Response(JSON.stringify({ success: true, extracted }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleExtractAmountFromText(supabase: any, text: string, botId: string, userId: string) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

  const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash-lite",
      messages: [
        {
          role: "system",
          content: `คุณเป็น AI ที่ช่วยดึงจำนวนเงินจากข้อความภาษาไทย
          ตอบเป็น JSON: {"amount": number, "description": "string"}
          ตัวอย่าง: "ซื้อของ 350 บาท" -> {"amount": 350, "description": "ซื้อของ"}
          ถ้าไม่มีจำนวนเงิน ตอบ: {"amount": 0, "description": "ไม่พบจำนวนเงิน"}`
        },
        { role: "user", content: text }
      ],
    }),
  });

  if (!aiResponse.ok) {
    if (aiResponse.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    throw new Error("AI processing failed");
  }

  const aiData = await aiResponse.json();
  const aiText = aiData.choices?.[0]?.message?.content || "";

  let extracted = { amount: 0, description: "ไม่สามารถดึงยอดได้" };
  try {
    const jsonMatch = aiText.match(/\{[\s\S]*\}/);
    if (jsonMatch) extracted = JSON.parse(jsonMatch[0]);
  } catch (e) {
    console.error("Failed to parse AI text response:", aiText);
  }

  return new Response(JSON.stringify({ success: true, extracted }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleCheckBalance(supabase: any, botId: string, userId: string) {
  const account = await getOrCreateAccount(supabase, botId, userId);
  const balance = await recalculateBalance(supabase, account.id);

  // Get recent transactions
  const { data: recentTx } = await supabase
    .from("credit_transactions")
    .select("*")
    .eq("account_id", account.id)
    .order("created_at", { ascending: false })
    .limit(5);

  return new Response(JSON.stringify({
    success: true,
    balance,
    account,
    recentTransactions: recentTx || [],
  }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleAddCharge(supabase: any, botId: string, userId: string, amount: number, description: string, displayName?: string, pictureUrl?: string, senderUserId?: string) {
  if (!amount || amount <= 0) throw new Error("Invalid amount");

  const account = await getOrCreateAccount(supabase, botId, userId, displayName, pictureUrl);

  const { data: tx, error } = await supabase
    .from("credit_transactions")
    .insert({
      account_id: account.id,
      bot_id: botId,
      type: "charge",
      amount,
      description: description || "เพิ่มยอดเงินเชื่อ",
      is_confirmed: true,
      confirmed_by: "ai",
      sender_user_id: senderUserId || null,
    })
    .select()
    .single();

  if (error) throw new Error("Failed to add charge: " + error.message);

  const newBalance = await recalculateBalance(supabase, account.id);

  return new Response(JSON.stringify({
    success: true,
    transaction: tx,
    newBalance,
    account,
  }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleAddPayment(supabase: any, botId: string, userId: string, amount: number, description: string, senderUserId?: string) {
  if (!amount || amount <= 0) throw new Error("Invalid amount");

  const account = await getOrCreateAccount(supabase, botId, userId);

  const { data: tx, error } = await supabase
    .from("credit_transactions")
    .insert({
      account_id: account.id,
      bot_id: botId,
      type: "payment",
      amount,
      description: description || "ชำระเงิน",
      is_confirmed: false,
      confirmed_by: "admin",
      sender_user_id: senderUserId || null,
    })
    .select()
    .single();

  if (error) throw new Error("Failed to add payment: " + error.message);

  return new Response(JSON.stringify({
    success: true,
    transaction: tx,
    currentBalance: account.total_balance,
  }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleConfirmTransaction(supabase: any, transactionId: string) {
  const { data: tx, error: txError } = await supabase
    .from("credit_transactions")
    .update({ is_confirmed: true, confirmed_by: "admin" })
    .eq("id", transactionId)
    .select("*, account_id")
    .single();

  if (txError) throw new Error("Failed to confirm: " + txError.message);

  const newBalance = await recalculateBalance(supabase, tx.account_id);

  return new Response(JSON.stringify({
    success: true,
    transaction: tx,
    newBalance,
  }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleResetBalance(supabase: any, accountId: string) {
  // Mark all unconfirmed payments as confirmed
  await supabase
    .from("credit_transactions")
    .update({ is_confirmed: true, confirmed_by: "admin" })
    .eq("account_id", accountId)
    .eq("is_confirmed", false);

  // Add adjustment to zero out the balance
  const { data: account } = await supabase
    .from("credit_accounts")
    .select("total_balance, bot_id")
    .eq("id", accountId)
    .single();

  if (account && Number(account.total_balance) > 0) {
    await supabase.from("credit_transactions").insert({
      account_id: accountId,
      bot_id: account.bot_id,
      type: "adjustment",
      amount: -Number(account.total_balance),
      description: "รีเซ็ตยอดค้างชำระ (ชำระครบแล้ว)",
      is_confirmed: true,
      confirmed_by: "admin",
    });
  }

  await supabase
    .from("credit_accounts")
    .update({ total_balance: 0 })
    .eq("id", accountId);

  return new Response(JSON.stringify({ success: true, newBalance: 0 }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
