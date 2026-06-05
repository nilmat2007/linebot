import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-line-signature",
};

interface LineEvent {
  type: string;
  replyToken?: string;
  source: {
    type: string;
    userId?: string;
    groupId?: string;
    roomId?: string;
  };
  message?: {
    type: string;
    text?: string;
    id?: string;
  };
  postback?: {
    data: string;
  };
}

interface AutoReply {
  id: string;
  bot_id: string;
  trigger_type: string;
  trigger_keywords: string[];
  match_type: string;
  response_type: string;
  response_content: any;
  is_active: boolean;
  priority: number;
}

interface LineProfile {
  displayName: string;
  userId: string;
  pictureUrl?: string;
  statusMessage?: string;
}

interface QuickReplyItem {
  id: string;
  type: 'message' | 'postback' | 'uri';
  label: string;
  text?: string;
  data?: string;
  uri?: string;
  imageUrl?: string;
}

interface WelcomeTemplate {
  id: string;
  bot_id: string;
  is_active: boolean;
  header_text: string;
  header_bg_color: string;
  header_text_color: string;
  shop_logo_url: string | null;
  body_text: string;
  promo_badges: any[];
  footer_text: string | null;
  products: any[];
  button_text: string;
  button_action_type: 'message' | 'uri' | 'postback';
  button_action_text: string;
  button_action_url: string | null;
  button_postback_data: string | null;
  button_color: string;
  footer_bg_color: string;
  quick_replies: QuickReplyItem[];
  linked_auto_reply_ids: string[];
  linked_template_ids: string[];
}

interface SavedTemplate {
  id: string;
  name: string;
  content: string;
  type: string;
  alt_text?: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json();
    console.log("=== WEBHOOK RECEIVED ===");
    console.log("Full payload:", JSON.stringify(body, null, 2));

    const events: LineEvent[] = body.events || [];
    const destination = body.destination; // Bot's LINE User ID that received the webhook
    
    console.log("Webhook destination (bot LINE ID):", destination);
    console.log("Number of events:", events.length);
    
    // Get all active bots
    const { data: bots, error: botsError } = await supabase
      .from("bots")
      .select("id, channel_token, channel_secret, name, destination_id")
      .eq("status", "ACTIVE");

    if (botsError) {
      console.error("Database error fetching bots:", botsError);
      return new Response(JSON.stringify({ error: "Database error", details: botsError }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!bots || bots.length === 0) {
      console.error("No active bots found in database");
      return new Response(JSON.stringify({ error: "No active bots" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Active bots found:", bots.map((b: any) => ({ name: b.name, destination_id: b.destination_id })));

    // Find the correct bot by matching destination_id with webhook destination
    let targetBot = bots.find((bot: any) => bot.destination_id === destination);
    
    console.log("Direct destination_id match result:", targetBot ? `Found: ${targetBot.name}` : "No match");

    // If no bot matched by destination_id, try to auto-populate it
    if (!targetBot && destination) {
      console.log("Attempting to identify bot from destination...");
      
      // For backwards compatibility: if only one bot exists, use it and save the destination_id
      if (bots.length === 1) {
        targetBot = bots[0];
        // Auto-populate the destination_id for this bot
        const { error: updateError } = await supabase
          .from("bots")
          .update({ destination_id: destination })
          .eq("id", targetBot.id);
        
        if (updateError) {
          console.error("Failed to update destination_id:", updateError);
        } else {
          console.log("Auto-populated destination_id for bot:", targetBot.name, "->", destination);
        }
      } else {
        // Multiple bots but none matched - we need to figure out which one
        // Try each bot's channel token to verify which one owns this destination
        console.log("Multiple bots exist, checking each bot's token to find owner...");
        
        for (const bot of bots) {
          if (!bot.destination_id) {
            // Try to get bot info using this bot's token
            try {
              console.log(`Checking bot "${bot.name}" with token...`);
              const botInfoResponse = await fetch("https://api.line.me/v2/bot/info", {
                headers: { Authorization: `Bearer ${bot.channel_token}` }
              });
              
              if (botInfoResponse.ok) {
                const botInfo = await botInfoResponse.json();
                console.log(`Bot "${bot.name}" has LINE userId: ${botInfo.userId}`);
                
                // Save the destination_id for this bot
                const { error: updateError } = await supabase
                  .from("bots")
                  .update({ destination_id: botInfo.userId })
                  .eq("id", bot.id);
                
                if (updateError) {
                  console.error(`Failed to save destination_id for ${bot.name}:`, updateError);
                } else {
                  console.log("Discovered and saved destination_id for bot:", bot.name, "->", botInfo.userId);
                }
                
                // Check if this is our target bot
                if (botInfo.userId === destination) {
                  targetBot = bot;
                  console.log(`MATCH FOUND: Bot "${bot.name}" owns this destination`);
                }
              } else {
                const errorText = await botInfoResponse.text();
                console.error(`Failed to get info for bot "${bot.name}":`, botInfoResponse.status, errorText);
              }
            } catch (e) {
              console.error(`Error fetching bot info for "${bot.name}":`, e);
            }
          }
        }
      }
    }

    // Final fallback: REJECT if still no match (don't use wrong bot!)
    if (!targetBot) {
      console.error("CRITICAL: Could not identify target bot for destination:", destination);
      console.error("Available bots:", bots.map((b: any) => ({ name: b.name, destination_id: b.destination_id })));
      
      // Try to discover the bot by checking all tokens
      for (const bot of bots) {
        try {
          const botInfoResponse = await fetch("https://api.line.me/v2/bot/info", {
            headers: { Authorization: `Bearer ${bot.channel_token}` }
          });
          
          if (botInfoResponse.ok) {
            const botInfo = await botInfoResponse.json();
            
            // Update destination_id
            await supabase
              .from("bots")
              .update({ destination_id: botInfo.userId })
              .eq("id", bot.id);
            
            console.log(`Updated destination_id for "${bot.name}": ${botInfo.userId}`);
            
            if (botInfo.userId === destination) {
              targetBot = bot;
              console.log(`Found target bot after retry: ${bot.name}`);
              break;
            }
          }
        } catch (e) {
          console.error(`Retry error for bot "${bot.name}":`, e);
        }
      }
      
      if (!targetBot) {
        console.error("FATAL: Cannot determine target bot, aborting webhook processing");
        return new Response(JSON.stringify({ 
          error: "Cannot identify target bot",
          destination: destination,
          available_bots: bots.map((b: any) => ({ name: b.name, destination_id: b.destination_id }))
        }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    console.log("=== TARGET BOT IDENTIFIED ===");
    console.log("Bot name:", targetBot.name);
    console.log("Bot ID:", targetBot.id);
    console.log("Bot destination_id:", targetBot.destination_id);

    for (const event of events) {
      console.log("=== PROCESSING EVENT ===");
      console.log("Event type:", event.type);
      console.log("Event source:", JSON.stringify(event.source));

      const userId = event.source.userId || null;
      const groupId = event.source.groupId || null;
      const roomId = event.source.roomId || null;
      const messageText = event.message?.text || null;
      const messageType = event.message?.type || event.type;
      const messageId = event.message?.id || null;

      console.log("Message text:", messageText);
      console.log("Message type:", messageType);

      // Fetch user profile from LINE using the target bot's token
      let userProfile: LineProfile | null = null;
      if (userId && targetBot.channel_token) {
        userProfile = await getLineProfile(targetBot.channel_token, userId, groupId);
        console.log("User profile fetched:", userProfile ? userProfile.displayName : "null");
      }

      // Save or update recipient for future messaging (scoped by bot)
      if (userId) {
        await saveRecipient(supabase, userId, userProfile, groupId, targetBot.id);
      }
      
      // Save group as recipient if in a group chat (scoped by bot)
      if (groupId) {
        await saveGroupRecipient(supabase, groupId, targetBot.channel_token, targetBot.id);
      }

      // Handle follow event - check for welcome template first
      if (event.type === "follow" && event.replyToken && userId) {
        console.log("Processing follow event for welcome template...");
        const welcomeSent = await handleWelcomeTemplate(
          supabase,
          targetBot.id,
          targetBot.channel_token,
          event.replyToken,
          userProfile,
          userId
        );
        
        if (welcomeSent) {
          // Log the welcome message
          await supabase.from("chat_logs").insert({
            bot_id: targetBot.id,
            user_id: userId,
            group_id: groupId,
            room_id: roomId,
            message_type: "follow",
            message_text: null,
            message_id: null,
            reply_content: { type: "welcome_template" },
            event_type: event.type,
          });
          console.log("Welcome template sent for follow event");
          continue; // Skip normal auto-reply processing for this event
        }
        console.log("No welcome template or sending failed, continuing to auto-reply check...");
      }

      // === CREDIT LINE PROCESSING ===
      // Check if this bot has credit line enabled and process credit-related messages
      // Works in both private chats (userId) and group chats (groupId)
      // Handle both message events AND postback events from quick reply buttons
      if ((event.type === "message" || (event.type === "postback" && event.postback?.data?.startsWith("action=credit_"))) && userId) {
        // For postback events, handle confirm/cancel or simulate text
        const postbackData = event.postback?.data || "";
        let creditEvent: LineEvent;
        if (event.type === "postback") {
          if (postbackData.startsWith("action=credit_confirm_charge") || postbackData.startsWith("action=credit_cancel_charge")) {
            creditEvent = event; // Pass directly to handler
          } else {
            creditEvent = {
              ...event,
              type: "message" as const,
              message: { type: "text", text: postbackData.includes("check_balance") 
                ? "เช็คยอด" : postbackData.includes("credit_pay") 
                ? "ชำระเงิน" : postbackData.includes("credit_add") 
                ? "เพิ่มยอด" : "" }
            } as LineEvent;
          }
        } else {
          creditEvent = event;
        }
        
        const creditHandled = await handleCreditLineMessage(supabase, targetBot, creditEvent, userId, groupId);
        if (creditHandled) {
          // Log the credit line interaction
          await supabase.from("chat_logs").insert({
            bot_id: targetBot.id,
            user_id: userId,
            group_id: groupId,
            room_id: roomId,
            message_type: messageType,
            message_text: messageText || event.postback?.data,
            message_id: messageId,
            reply_content: { type: "credit_line" },
            event_type: "credit_line",
          });
          continue; // Skip normal auto-reply
        }
      }

      // Find matching auto-reply for the target bot
      console.log(`Searching auto-replies for bot_id: ${targetBot.id}, event type: ${event.type}`);
      const matchingReply = await findMatchingAutoReply(supabase, targetBot.id, event);
      console.log("Matching reply found:", matchingReply ? `ID: ${matchingReply.id}, Name: ${matchingReply.name}` : "None");

      // Show loading animation if there's a matching reply and userId exists
      if (matchingReply && userId) {
        console.log("Showing loading animation...");
        await showLoadingAnimation(targetBot.channel_token, userId, 10);
      }

      // ALWAYS log the incoming chat for training purposes (regardless of whether there's a matching reply)
      // IMPORTANT: Only mark reply_content when the reply is actually sent successfully.
      let chatLogId: string | null = null;
      try {
        const { data: insertedLog, error: insertError } = await supabase
          .from("chat_logs")
          .insert({
            bot_id: targetBot.id,
            user_id: userId,
            group_id: groupId,
            room_id: roomId,
            message_type: messageType,
            message_text: messageText,
            message_id: messageId,
            reply_content: null,
            event_type: event.type,
          })
          .select("id")
          .single();

        if (insertError) {
          throw insertError;
        }

        chatLogId = insertedLog?.id ?? null;
        console.log("Chat logged successfully for bot:", targetBot.name, "- logId:", chatLogId);
      } catch (logError) {
        console.error("Error logging chat:", logError);
      }

      // Send reply if there's a matching auto-reply
      if (matchingReply) {
        console.log("=== SENDING REPLY ===");
        console.log("Auto-reply ID:", matchingReply.id);
        console.log("Auto-reply name:", matchingReply.name);
        console.log("Reply token:", event.replyToken || "NONE (standby mode)");
        console.log("Channel token length:", targetBot.channel_token?.length || 0);

        try {
          // If replyToken is available, use reply API; otherwise use push API
          if (event.replyToken) {
            console.log("Using REPLY API...");
            await sendReply(targetBot.channel_token, event.replyToken, matchingReply);
          } else if (userId) {
            // Standby mode - use Push Message instead
            console.log("No replyToken (standby mode), using PUSH API to userId:", userId);
            await sendPushMessage(targetBot.channel_token, userId, matchingReply);
          } else {
            throw new Error("No replyToken and no userId available for sending message");
          }
          
          console.log("Reply sent successfully!");

          // Only after successful send: persist reply_content to the same chat log row
          if (chatLogId) {
            const { error: updateError } = await supabase
              .from("chat_logs")
              .update({ reply_content: matchingReply.response_content })
              .eq("id", chatLogId);

            if (updateError) {
              console.error("Failed to update chat_log.reply_content after send:", updateError);
            }
          }

          // Also write an explicit status event for troubleshooting (won't affect matching logic)
          await supabase.from("chat_logs").insert({
            bot_id: targetBot.id,
            user_id: userId,
            group_id: groupId,
            room_id: roomId,
            message_type: "reply_status",
            message_text: event.replyToken ? "sent_reply" : "sent_push",
            message_id: messageId,
            reply_content: null,
            event_type: "reply_sent",
          });
        } catch (replyError) {
          console.error("REPLY FAILED:", replyError);

          // Store failure status for later audit (keeps the original incoming message log intact)
          try {
            await supabase.from("chat_logs").insert({
              bot_id: targetBot.id,
              user_id: userId,
              group_id: groupId,
              room_id: roomId,
              message_type: "reply_status",
              message_text: String((replyError as any)?.message ?? replyError),
              message_id: messageId,
              reply_content: null,
              event_type: "reply_failed",
            });
          } catch (statusLogError) {
            console.error("Failed to log reply_failed status:", statusLogError);
          }
        }
      } else {
        console.log("No matching auto-reply found for this message");
      }
    }

    console.log("=== WEBHOOK PROCESSING COMPLETE ===");
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("=== WEBHOOK ERROR ===");
    console.error("Error:", error);
    console.error("Stack:", error.stack);
    return new Response(JSON.stringify({ error: error.message, stack: error.stack }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function getLineProfile(
  channelToken: string,
  userId: string,
  groupId?: string | null
): Promise<LineProfile | null> {
  try {
    // If in a group, use group member profile endpoint
    const url = groupId
      ? `https://api.line.me/v2/bot/group/${groupId}/member/${userId}`
      : `https://api.line.me/v2/bot/profile/${userId}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${channelToken}`,
      },
    });

    if (response.ok) {
      const profile = await response.json();
      console.log("Fetched LINE profile:", profile.displayName);
      return profile as LineProfile;
    } else {
      console.error("Failed to fetch profile:", response.status);
      return null;
    }
  } catch (error) {
    console.error("Error fetching LINE profile:", error);
    return null;
  }
}

async function saveRecipient(
  supabase: any,
  lineId: string,
  profile: LineProfile | null,
  groupId: string | null,
  botId: string
): Promise<void> {
  try {
    const { data: existing } = await supabase
      .from("recipients")
      .select("id")
      .eq("line_id", lineId)
      .eq("bot_id", botId)
      .maybeSingle();

    if (!existing) {
      await supabase.from("recipients").insert({
        line_id: lineId,
        bot_id: botId,
        name: profile?.displayName || `User_${lineId.substring(0, 8)}`,
        type: groupId ? "group_member" : "user",
        picture_url: profile?.pictureUrl || null,
      });
      console.log("New recipient saved:", profile?.displayName || lineId);
    } else if (profile) {
      await supabase
        .from("recipients")
        .update({
          name: profile.displayName,
          picture_url: profile.pictureUrl || null,
        })
        .eq("id", existing.id);
    }
  } catch (error) {
    console.error("Error saving recipient:", error);
  }
}

async function saveGroupRecipient(
  supabase: any,
  groupId: string,
  channelToken: string,
  botId: string
): Promise<void> {
  try {
    const { data: existing } = await supabase
      .from("recipients")
      .select("id, name")
      .eq("line_id", groupId)
      .eq("bot_id", botId)
      .eq("type", "group")
      .maybeSingle();

    let groupName = `Group_${groupId.substring(0, 8)}`;
    let pictureUrl: string | null = null;
    try {
      const response = await fetch(`https://api.line.me/v2/bot/group/${groupId}/summary`, {
        headers: { Authorization: `Bearer ${channelToken}` },
      });
      if (response.ok) {
        const summary = await response.json();
        groupName = summary.groupName || groupName;
        pictureUrl = summary.pictureUrl || null;
      }
    } catch (e) {
      console.error("Error fetching group summary:", e);
    }

    if (!existing) {
      await supabase.from("recipients").insert({
        line_id: groupId,
        bot_id: botId,
        name: groupName,
        type: "group",
        picture_url: pictureUrl,
      });
    } else {
      await supabase
        .from("recipients")
        .update({ name: groupName, picture_url: pictureUrl })
        .eq("id", existing.id);
    }
  } catch (error) {
    console.error("Error saving group recipient:", error);
  }
}

async function handleWelcomeTemplate(
  supabase: any,
  botId: string,
  channelToken: string,
  replyToken: string,
  userProfile: LineProfile | null,
  userId: string
): Promise<boolean> {
  try {
    // Fetch welcome template for this bot
    const { data: template, error } = await supabase
      .from("welcome_templates")
      .select("*")
      .eq("bot_id", botId)
      .eq("is_active", true)
      .single();

    if (error || !template) {
      console.log("No active welcome template found for bot:", botId);
      return false;
    }

    console.log("Found welcome template:", template.name);

    // Build the Flex Message with user profile data
    const flexMessage = buildWelcomeFlexMessage(template, userProfile);
    
    // Build quick replies (will be attached to the LAST message)
    const quickReplies = buildQuickReplies(template.quick_replies || []);

    // Prepare all messages to send
    const allMessages: any[] = [flexMessage];

    // Get linked templates and add their messages
    const linkedTemplateIds: string[] = template.linked_template_ids || [];
    if (linkedTemplateIds.length > 0) {
      const { data: linkedTemplates } = await supabase
        .from("templates")
        .select("*")
        .in("id", linkedTemplateIds);

      if (linkedTemplates && linkedTemplates.length > 0) {
        // Sort by the order in linked_template_ids
        const sortedTemplates = linkedTemplateIds
          .map(id => linkedTemplates.find((t: SavedTemplate) => t.id === id))
          .filter(Boolean) as SavedTemplate[];

        for (const tpl of sortedTemplates) {
          if (tpl.type === 'text') {
            allMessages.push({ type: 'text', text: tpl.content });
          } else if (tpl.type === 'image') {
            allMessages.push({ 
              type: 'image', 
              originalContentUrl: tpl.content, 
              previewImageUrl: tpl.content 
            });
          } else if (tpl.type === 'flex') {
            try {
              const flexContent = JSON.parse(tpl.content);
              allMessages.push({
                type: 'flex',
                altText: tpl.alt_text || tpl.name,
                contents: flexContent
              });
            } catch (e) {
              console.error("Failed to parse flex template:", e);
            }
          } else if (tpl.type === 'imagemap') {
            try {
              const imagemapContent = JSON.parse(tpl.content);
              // ensure type is imagemap and altText present
              allMessages.push({
                ...imagemapContent,
                type: 'imagemap',
                altText: imagemapContent.altText || tpl.alt_text || tpl.name,
              });
            } catch (e) {
              console.error("Failed to parse imagemap template:", e);
            }
          }
        }
      }
    }

    // Get linked auto-replies and add their messages
    const linkedReplyIds: string[] = template.linked_auto_reply_ids || [];
    if (linkedReplyIds.length > 0) {
      const { data: linkedReplies } = await supabase
        .from("auto_replies")
        .select("*")
        .in("id", linkedReplyIds)
        .eq("is_active", true);

      if (linkedReplies && linkedReplies.length > 0) {
        // Sort by the order in linked_auto_reply_ids
        const sortedReplies = linkedReplyIds
          .map(id => linkedReplies.find((r: AutoReply) => r.id === id))
          .filter(Boolean) as AutoReply[];

        for (const linkedReply of sortedReplies) {
          const content = linkedReply.response_content;
          if (content.messages && Array.isArray(content.messages)) {
            allMessages.push(...content.messages);
          } else {
            allMessages.push(content);
          }
        }
      }
    }

    // Attach quick replies to the LAST message (LINE only shows quick replies on the last message)
    if (quickReplies && allMessages.length > 0) {
      allMessages[allMessages.length - 1].quickReply = quickReplies;
    }

    // Send the welcome message(s) - LINE allows max 5 messages per reply
    const messagesToSend = allMessages.slice(0, 5);
    console.log(`Sending ${messagesToSend.length} welcome messages, quick replies on last message`);

    const response = await fetch("https://api.line.me/v2/bot/message/reply", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${channelToken}`,
      },
      body: JSON.stringify({
        replyToken,
        messages: messagesToSend,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("LINE API welcome reply error:", response.status, errorText);
      return false;
    }

    // If there are more messages, send via push
    if (allMessages.length > 5 && userId) {
      const remainingMessages = allMessages.slice(5, 10); // Max 5 more via push
      if (remainingMessages.length > 0) {
        await fetch("https://api.line.me/v2/bot/message/push", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${channelToken}`,
          },
          body: JSON.stringify({
            to: userId,
            messages: remainingMessages,
          }),
        });
        console.log(`Pushed ${remainingMessages.length} additional messages`);
      }
    }

    console.log("Welcome template sent successfully");
    return true;
  } catch (error) {
    console.error("Error handling welcome template:", error);
    return false;
  }
}

function buildQuickReplies(quickReplyItems: QuickReplyItem[]): any | null {
  if (!Array.isArray(quickReplyItems) || quickReplyItems.length === 0) {
    return null;
  }

  // LINE จะ reject ทั้งข้อความ หากมี quickReply item ที่ invalid เพียง 1 ตัว
  // ดังนั้นเรากรอง item ที่ไม่มี label/ข้อมูลสำคัญออกก่อน
  const validItems = quickReplyItems
    .filter((item) => {
      const label = item?.label?.trim();
      if (!label) return false;

      if (item.type === "uri") return !!item.uri;
      if (item.type === "postback") return !!(item.data || item.text || label);
      // message
      return true;
    })
    .slice(0, 13);

  if (validItems.length === 0) {
    return null;
  }

  const items = validItems.map((item) => {
    const label = item.label.trim();

    let action: any;
    switch (item.type) {
      case "uri":
        action = {
          type: "uri",
          label,
          uri: item.uri,
        };
        break;
      case "postback":
        action = {
          type: "postback",
          label,
          data: item.data || "action=quick",
          displayText: item.text || label,
        };
        break;
      default:
        action = {
          type: "message",
          label,
          text: item.text || label,
        };
    }

    const quickReplyItem: any = {
      type: "action",
      action,
    };

    if (item.imageUrl) {
      quickReplyItem.imageUrl = item.imageUrl;
    }

    return quickReplyItem;
  });

  return { items };
}

function buildWelcomeFlexMessage(template: WelcomeTemplate, userProfile: LineProfile | null): any {
  const displayName = userProfile?.displayName || "ลูกค้า";
  const pictureUrl = userProfile?.pictureUrl || "https://via.placeholder.com/300";

  // Build product boxes
  const productBoxes = (template.products || []).map((product: any) => ({
    type: "box",
    layout: "vertical",
    contents: [
      {
        type: "box",
        layout: "horizontal",
        contents: [
          {
            type: "box",
            layout: "vertical",
            contents: [{ type: "text", text: product.emoji || "🎁", size: "xxl", align: "center" }],
            width: "40px"
          },
          {
            type: "box",
            layout: "vertical",
            contents: [{ type: "text", text: product.name || "", color: "#2D3748", wrap: true, weight: "regular" }],
            flex: 5
          },
          {
            type: "box",
            layout: "vertical",
            contents: [{ type: "text", text: `${product.price || "0"} ฿`, color: "#FFFFFF", align: "center", weight: "bold" }],
            backgroundColor: product.priceColor || "#4299E1",
            cornerRadius: "15px",
            width: "60px",
            paddingAll: "5px"
          }
        ],
        alignItems: "center"
      }
    ],
    backgroundColor: product.bgColor || "#EBF8FF",
    cornerRadius: "12px",
    paddingAll: "12px"
  }));

  // Build badge boxes
  const badgeBoxes = (template.promo_badges || []).map((badge: any) => ({
    type: "box",
    layout: "vertical",
    contents: [{
      type: "text",
      text: badge.text || "",
      color: badge.textColor || "#E53E3E",
      weight: "bold",
      align: "center",
      size: "md"
    }],
    backgroundColor: badge.bgColor || "#FFF5F5",
    cornerRadius: "8px",
    paddingAll: "8px",
    margin: "lg"
  }));

  // Build body contents
  const bodyContents: any[] = [
    { type: "text", text: template.body_text, wrap: true, color: "#4A5568", size: "sm", align: "center", margin: "md" },
    ...badgeBoxes,
  ];

  if (template.footer_text) {
    bodyContents.push({ type: "text", text: template.footer_text, wrap: true, color: "#4A5568", size: "sm", align: "center", margin: "md" });
  }

  // Build footer contents
  const footerContents: any[] = [...productBoxes];
  
  // Build button with dynamic action type
  if (template.button_text) {
    let buttonAction: any;
    
    switch (template.button_action_type) {
      case 'uri':
        buttonAction = {
          type: "uri",
          label: template.button_text,
          uri: template.button_action_url || "https://example.com",
        };
        break;
      case 'postback':
        buttonAction = {
          type: "postback",
          label: template.button_text,
          data: template.button_postback_data || "action=welcome",
          displayText: template.button_action_text || template.button_text,
        };
        break;
      default:
        buttonAction = {
          type: "message",
          label: template.button_text,
          text: template.button_action_text || template.button_text,
        };
    }

    footerContents.push({
      type: "box",
      layout: "vertical",
      contents: [{
        type: "button",
        action: buttonAction,
        style: "primary",
        color: template.button_color || "#3182CE",
        height: "sm"
      }],
      paddingTop: "15px"
    });
  }

  // Build hero section
  let heroSection: any;
  if (template.shop_logo_url) {
    heroSection = {
      type: "box",
      layout: "vertical",
      contents: [
        { type: "image", url: pictureUrl, size: "full", aspectRatio: "1:1", aspectMode: "cover" },
        {
          type: "box",
          layout: "vertical",
          contents: [{ type: "image", url: template.shop_logo_url, aspectMode: "cover", size: "xl", align: "center" }],
          borderWidth: "3px",
          borderColor: "#FFFFFF",
          cornerRadius: "100px",
          width: "80px",
          height: "80px",
          position: "absolute",
          offsetBottom: "0px",
          offsetStart: "0px"
        }
      ],
      paddingAll: "0px"
    };
  } else {
    heroSection = {
      type: "image",
      url: pictureUrl,
      size: "full",
      aspectRatio: "1:1",
      aspectMode: "cover"
    };
  }

  const flexBubble: any = {
    type: "bubble",
    size: "giga",
    header: {
      type: "box",
      layout: "vertical",
      contents: [
        { type: "text", text: template.header_text, weight: "bold", size: "lg", color: template.header_text_color, align: "center" },
        { type: "text", text: `คุณ ${displayName}`, weight: "bold", size: "lg", color: template.header_text_color, align: "center", wrap: true }
      ],
      paddingBottom: "12px",
      backgroundColor: template.header_bg_color
    },
    hero: heroSection,
    body: {
      type: "box",
      layout: "vertical",
      contents: bodyContents
    },
    styles: {
      header: { backgroundColor: template.header_bg_color },
      body: { backgroundColor: "#FFFFFF" },
      footer: { backgroundColor: template.footer_bg_color }
    }
  };

  // Only add footer if there are contents
  if (footerContents.length > 0) {
    flexBubble.footer = {
      type: "box",
      layout: "vertical",
      spacing: "sm",
      contents: footerContents,
      backgroundColor: template.footer_bg_color,
      paddingAll: "15px"
    };
  }

  return {
    type: "flex",
    altText: `ยินดีต้อนรับ ${displayName}`,
    contents: flexBubble
  };
}

async function findMatchingAutoReply(
  supabase: any,
  botId: string,
  event: LineEvent
): Promise<AutoReply | null> {
  let triggerType: string;
  let searchText: string | null = null;

  switch (event.type) {
    case "message":
      if (event.message?.type === "text") {
        triggerType = "keyword";
        searchText = event.message.text?.toLowerCase() || "";
      } else {
        return null;
      }
      break;
    case "postback":
      triggerType = "postback";
      searchText = event.postback?.data || "";
      break;
    case "follow":
      triggerType = "follow";
      break;
    case "unfollow":
      triggerType = "unfollow";
      break;
    default:
      return null;
  }

  const { data: replies, error } = await supabase
    .from("auto_replies")
    .select("*")
    .eq("bot_id", botId)
    .eq("trigger_type", triggerType)
    .eq("is_active", true)
    .order("priority", { ascending: false });

  if (error || !replies) {
    console.error("Error fetching auto-replies:", error);
    return null;
  }

  if (triggerType === "follow" || triggerType === "unfollow") {
    return replies[0] || null;
  }

  for (const reply of replies as AutoReply[]) {
    const keywords = reply.trigger_keywords || [];
    
    for (const keyword of keywords) {
      const keywordLower = keyword.toLowerCase();
      let matched = false;

      switch (reply.match_type) {
        case "exact":
          matched = searchText === keywordLower;
          break;
        case "contains":
          matched = searchText?.includes(keywordLower) || false;
          break;
        case "starts_with":
          matched = searchText?.startsWith(keywordLower) || false;
          break;
      }

      if (matched) {
        return reply;
      }
    }
  }

  return null;
}

async function showLoadingAnimation(
  channelToken: string,
  userId: string,
  seconds: number
): Promise<void> {
  const loadingSeconds = Math.min(Math.max(seconds, 5), 60);
  
  try {
    const response = await fetch("https://api.line.me/v2/bot/chat/loading/start", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${channelToken}`,
      },
      body: JSON.stringify({
        chatId: userId,
        loadingSeconds: loadingSeconds,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Loading animation error:", response.status, errorText);
    } else {
      console.log("Loading animation started for", loadingSeconds, "seconds");
    }
  } catch (error) {
    console.error("Error in showLoadingAnimation:", error);
  }
}

async function sendReply(
  channelToken: string,
  replyToken: string,
  autoReply: AutoReply
): Promise<void> {
  console.log("=== sendReply START ===");
  console.log("Channel token provided:", !!channelToken);
  console.log("Channel token length:", channelToken?.length || 0);
  console.log("Reply token:", replyToken);
  console.log("Auto-reply ID:", autoReply.id);
  
  const content = autoReply.response_content;
  console.log("Response content:", JSON.stringify(content, null, 2));
  
  let allMessages: any[] = [];
  
  if (content.messages && Array.isArray(content.messages)) {
    allMessages = content.messages;
    console.log("Using messages array from content");
  } else {
    allMessages = [content];
    console.log("Wrapping content in array");
  }

  console.log(`Total messages to send: ${allMessages.length}`);

  // Validate messages
  for (let i = 0; i < allMessages.length; i++) {
    const msg = allMessages[i];
    console.log(`Message ${i + 1}:`, JSON.stringify(msg));
    
    if (!msg.type) {
      console.error(`Message ${i + 1} missing 'type' field!`);
    }
    if (msg.type === 'text' && !msg.text) {
      console.error(`Text message ${i + 1} missing 'text' field!`);
    }
  }

  const replyMessages = allMessages.slice(0, 5);
  const pushMessages = allMessages.slice(5);

  console.log("Messages being sent:", JSON.stringify(replyMessages, null, 2));

  const requestBody = {
    replyToken,
    messages: replyMessages,
  };
  console.log("Request body:", JSON.stringify(requestBody, null, 2));

  try {
    const replyResponse = await fetch("https://api.line.me/v2/bot/message/reply", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${channelToken}`,
      },
      body: JSON.stringify(requestBody),
    });

    console.log("LINE API response status:", replyResponse.status);
    
    const responseText = await replyResponse.text();
    console.log("LINE API response body:", responseText);

    if (!replyResponse.ok) {
      console.error("=== LINE API ERROR ===");
      console.error("Status:", replyResponse.status);
      console.error("Response:", responseText);
      throw new Error(`LINE API error: ${replyResponse.status} - ${responseText}`);
    }

    console.log("=== REPLY SENT SUCCESSFULLY ===");

    if (pushMessages.length > 0) {
      console.log(`Warning: ${pushMessages.length} additional messages could not be sent (requires push API with userId)`);
    }
  } catch (fetchError) {
    console.error("=== FETCH ERROR ===");
    console.error("Error:", fetchError);
    throw fetchError;
  }
}

// Push message function for standby mode (when no replyToken is available)
async function sendPushMessage(
  channelToken: string,
  userId: string,
  autoReply: AutoReply
): Promise<void> {
  console.log("=== sendPushMessage START ===");
  console.log("Channel token provided:", !!channelToken);
  console.log("UserId:", userId);
  console.log("Auto-reply ID:", autoReply.id);
  
  const content = autoReply.response_content;
  console.log("Response content:", JSON.stringify(content, null, 2));
  
  let allMessages: any[] = [];
  
  if (content.messages && Array.isArray(content.messages)) {
    allMessages = content.messages;
    console.log("Using messages array from content");
  } else {
    allMessages = [content];
    console.log("Wrapping content in array");
  }

  console.log(`Total messages to send via push: ${allMessages.length}`);

  // Validate messages
  for (let i = 0; i < allMessages.length; i++) {
    const msg = allMessages[i];
    console.log(`Message ${i + 1}:`, JSON.stringify(msg));
    
    if (!msg.type) {
      console.error(`Message ${i + 1} missing 'type' field!`);
    }
    if (msg.type === 'text' && !msg.text) {
      console.error(`Text message ${i + 1} missing 'text' field!`);
    }
  }

  // Push API also has limit of 5 messages
  const pushMessages = allMessages.slice(0, 5);

  console.log("Push messages being sent:", JSON.stringify(pushMessages, null, 2));

  const requestBody = {
    to: userId,
    messages: pushMessages,
  };
  console.log("Push request body:", JSON.stringify(requestBody, null, 2));

  try {
    const pushResponse = await fetch("https://api.line.me/v2/bot/message/push", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${channelToken}`,
      },
      body: JSON.stringify(requestBody),
    });

    console.log("LINE Push API response status:", pushResponse.status);
    
    const responseText = await pushResponse.text();
    console.log("LINE Push API response body:", responseText);

    if (!pushResponse.ok) {
      console.error("=== LINE PUSH API ERROR ===");
      console.error("Status:", pushResponse.status);
      console.error("Response:", responseText);
      throw new Error(`LINE Push API error: ${pushResponse.status} - ${responseText}`);
    }

    console.log("=== PUSH MESSAGE SENT SUCCESSFULLY ===");

    if (allMessages.length > 5) {
      console.log(`Warning: ${allMessages.length - 5} additional messages were not sent (max 5 per push)`);
    }
  } catch (fetchError) {
    console.error("=== PUSH FETCH ERROR ===");
    console.error("Error:", fetchError);
    throw fetchError;
  }
}

// === CREDIT LINE HANDLER ===
// Build quick reply items for credit line commands
function buildCreditQuickReplies(settings: any): any {
  const items: any[] = [];

  // Check balance
  if (settings.check_balance_keywords?.length > 0) {
    items.push({
      type: "action",
      action: {
        type: "postback",
        label: "📊 เช็คยอด",
        data: "action=credit_check_balance",
        displayText: settings.check_balance_keywords[0],
      },
    });
  }

  // Add credit
  if (settings.add_credit_keywords?.length > 0) {
    items.push({
      type: "action",
      action: {
        type: "postback",
        label: "➕ เพิ่มยอด",
        data: "action=credit_add_prompt",
        displayText: settings.add_credit_keywords[0],
      },
    });
  }

  // Pay
  if (settings.pay_keywords?.length > 0) {
    items.push({
      type: "action",
      action: {
        type: "postback",
        label: "💳 ชำระเงิน",
        data: "action=credit_pay",
        displayText: settings.pay_keywords[0],
      },
    });
  }

  return items.length > 0 ? { items } : undefined;
}

// Supports both private chats (userId) and group chats (groupId)
// In groups: uses groupId as account identifier so anyone in the group can send receipts
async function handleCreditLineMessage(
  supabase: any,
  bot: any,
  event: LineEvent,
  userId: string,
  groupId?: string | null
): Promise<boolean> {
  try {
    // Check if credit line is enabled for this bot
    const { data: settings } = await supabase
      .from("credit_settings")
      .select("*")
      .eq("bot_id", bot.id)
      .eq("is_enabled", true)
      .single();

    if (!settings) return false;

    const messageText = event.message?.text?.toLowerCase()?.trim() || "";
    const messageType = event.message?.type || "";
    const checkKeywords: string[] = settings.check_balance_keywords || [];
    const addKeywords: string[] = settings.add_credit_keywords || [];
    const payKeywords: string[] = settings.pay_keywords || [];

    // In group chats, use groupId as the account identifier
    // In private chats, use userId
    const accountKey = groupId || userId;
    const isGroup = !!groupId;

    // === Handle confirm/cancel charge postback ===
    if (event.type === "postback" && event.postback?.data) {
      const pbData = event.postback.data;
      
      if (pbData.startsWith("action=credit_confirm_charge")) {
        // Parse amount and description from postback data
        const params = new URLSearchParams(pbData);
        const amount = Number(params.get("amount") || 0);
        const description = params.get("desc") || "จากใบเสร็จ";
        
        if (amount > 0) {
          await showLoadingAnimation(bot.channel_token, userId, 5);
          const profile = await getLineProfile(bot.channel_token, userId, groupId);
          const accountDisplayName = isGroup ? (profile?.displayName || "กลุ่ม") : profile?.displayName;
          
          const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
          const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
          
          const chargeResponse = await fetch(`${supabaseUrl}/functions/v1/credit-line`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${supabaseKey}` },
            body: JSON.stringify({
              action: "add_charge",
              botId: bot.id,
              userId: accountKey,
              amount,
              description,
              displayName: accountDisplayName,
              pictureUrl: profile?.pictureUrl,
              senderUserId: userId,
            }),
          });

          if (chargeResponse.ok) {
            const chargeData = await chargeResponse.json();
            const senderName = profile?.displayName || "สมาชิก";
            const senderLabel = isGroup ? `\n👤 บันทึกโดย: ${senderName}` : "";
            const quickReply = buildCreditQuickReplies(settings);
            const replyMsg: any = {
              type: "text",
              text: `✅ ยืนยันบันทึกยอดเงินเชื่อแล้วค่ะ\n\n📝 ${description}\n💵 จำนวน: ฿${amount.toLocaleString()}\n💰 ยอดค้างรวม: ฿${Number(chargeData.newBalance).toLocaleString()}${senderLabel}`
            };
            if (quickReply) replyMsg.quickReply = quickReply;
            await fetch("https://api.line.me/v2/bot/message/reply", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${bot.channel_token}` },
              body: JSON.stringify({ replyToken: event.replyToken, messages: [replyMsg] }),
            });
            return true;
          }
        }
        return true;
      }
      
      if (pbData.startsWith("action=credit_cancel_charge")) {
        const quickReply = buildCreditQuickReplies(settings);
        const replyMsg: any = { type: "text", text: "❌ ยกเลิกการบันทึกยอดแล้วค่ะ" };
        if (quickReply) replyMsg.quickReply = quickReply;
        await fetch("https://api.line.me/v2/bot/message/reply", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${bot.channel_token}` },
          body: JSON.stringify({ replyToken: event.replyToken, messages: [replyMsg] }),
        });
        return true;
      }
    }

    // Check balance keywords
    const isCheckBalance = checkKeywords.some(kw => messageText.includes(kw.toLowerCase()));
    if (isCheckBalance) {
      await showLoadingAnimation(bot.channel_token, userId, 5);
      
      // Get profile of the person asking
      const profile = await getLineProfile(bot.channel_token, userId, groupId);
      const { data: account } = await supabase
        .from("credit_accounts")
        .select("*")
        .eq("bot_id", bot.id)
        .eq("line_user_id", accountKey)
        .single();

      const balance = account ? Number(account.total_balance) : 0;
      const displayName = account?.display_name || profile?.displayName || "ลูกค้า";

      // Get recent transactions
      let recentTxText = "";
      if (account) {
        const { data: recentTx } = await supabase
          .from("credit_transactions")
          .select("*")
          .eq("account_id", account.id)
          .order("created_at", { ascending: false })
          .limit(3);

        if (recentTx && recentTx.length > 0) {
          recentTxText = "\n\n📋 รายการล่าสุด:";
          for (const tx of recentTx) {
            const icon = tx.type === "charge" ? "🔴" : tx.type === "payment" ? "🟢" : "🔵";
            const sign = tx.type === "charge" ? "+" : "-";
            const date = new Date(tx.created_at).toLocaleDateString("th-TH");
            recentTxText += `\n${icon} ${sign}฿${Number(tx.amount).toLocaleString()} - ${tx.description || tx.type} (${date})`;
          }
        }
      }

      const groupLabel = isGroup ? " (กลุ่มนี้)" : "";
      const quickReply = buildCreditQuickReplies(settings);
      const replyMessage: any = {
        type: "text",
        text: `💳 สวัสดีค่ะ คุณ${displayName}${groupLabel}\n\n💰 ยอดค้างชำระ: ฿${balance.toLocaleString()}\n${balance > 0 ? '\n📌 พิมพ์ "ชำระเงิน" เพื่อดูช่องทางชำระค่ะ' : "\n✅ ไม่มียอดค้างชำระค่ะ"}${recentTxText}`
      };
      if (quickReply) replyMessage.quickReply = quickReply;

      await fetch("https://api.line.me/v2/bot/message/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${bot.channel_token}` },
        body: JSON.stringify({ replyToken: event.replyToken, messages: [replyMessage] }),
      });
      return true;
    }

    // Pay keywords - send payment info
    const isPayRequest = payKeywords.some(kw => messageText.includes(kw.toLowerCase()));
    if (isPayRequest) {
      const messages: any[] = [];
      const quickReply = buildCreditQuickReplies(settings);

      if (settings.payment_info) {
        messages.push({ type: "text", text: `💳 ช่องทางชำระเงิน\n\n${settings.payment_info}\n\n📌 หลังโอนเงินแล้ว ส่งสลิปเข้ามาเพื่อยืนยันค่ะ` });
      }

      if (settings.payment_qr_url) {
        messages.push({
          type: "image",
          originalContentUrl: settings.payment_qr_url,
          previewImageUrl: settings.payment_qr_url,
        });
      }

      if (messages.length === 0) {
        messages.push({ type: "text", text: "⚠️ ยังไม่ได้ตั้งค่าช่องทางชำระเงิน กรุณาติดต่อร้านค้าโดยตรงค่ะ" });
      }

      // Add quick reply to the last message
      if (quickReply && messages.length > 0) {
        messages[messages.length - 1].quickReply = quickReply;
      }

      await fetch("https://api.line.me/v2/bot/message/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${bot.channel_token}` },
        body: JSON.stringify({ replyToken: event.replyToken, messages: messages.slice(0, 5) }),
      });
      return true;
    }

    // Image message - try to extract amount from receipt (with duplicate detection)
    if (messageType === "image" && event.message?.id) {
      await showLoadingAnimation(bot.channel_token, userId, 15);

      try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

        // Call credit-line function to extract amount
        const extractResponse = await fetch(`${supabaseUrl}/functions/v1/credit-line`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${supabaseKey}`,
          },
          body: JSON.stringify({
            action: "extract_amount_from_image",
            imageUrl: event.message.id,
            botId: bot.id,
            userId: accountKey,
            channelToken: bot.channel_token,
          }),
        });

        if (extractResponse.ok) {
          const extractData = await extractResponse.json();
          const extracted = extractData.extracted;

          if (extracted && extracted.amount > 0) {
            // === DUPLICATE DETECTION ===
            // Check if there's a recent charge with the same amount within last 30 minutes
            const { data: account } = await supabase
              .from("credit_accounts")
              .select("id")
              .eq("bot_id", bot.id)
              .eq("line_user_id", accountKey)
              .single();

            let isDuplicate = false;
            let duplicateDesc = "";
            if (account) {
              const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
              const { data: recentCharges } = await supabase
                .from("credit_transactions")
                .select("amount, description, created_at")
                .eq("account_id", account.id)
                .eq("type", "charge")
                .eq("amount", extracted.amount)
                .gte("created_at", thirtyMinsAgo)
                .order("created_at", { ascending: false })
                .limit(1);

              if (recentCharges && recentCharges.length > 0) {
                isDuplicate = true;
                const dupTime = new Date(recentCharges[0].created_at).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
                duplicateDesc = `${recentCharges[0].description || "ไม่ระบุ"} (${dupTime})`;
              }
            }

            if (isDuplicate) {
              // Ask for confirmation before adding
              const descShort = (extracted.description || "จากใบเสร็จ").substring(0, 40);
              const confirmData = `action=credit_confirm_charge&amount=${extracted.amount}&desc=${encodeURIComponent(descShort)}`;
              const cancelData = `action=credit_cancel_charge`;

              const replyMsg: any = {
                type: "text",
                text: `⚠️ พบรายการซ้ำค่ะ!\n\n📋 รายการก่อนหน้า: ${duplicateDesc}\n💵 จำนวนเท่ากัน: ฿${extracted.amount.toLocaleString()}\n📝 รายการใหม่: ${extracted.description || "จากใบเสร็จ"}\n\n🔄 ต้องการบันทึกยอดนี้ซ้ำอีกครั้งหรือไม่?`,
                quickReply: {
                  items: [
                    {
                      type: "action",
                      action: {
                        type: "postback",
                        label: "✅ ยืนยัน บันทึกซ้ำ",
                        data: confirmData,
                        displayText: "✅ ยืนยันบันทึกยอดซ้ำ",
                      },
                    },
                    {
                      type: "action",
                      action: {
                        type: "postback",
                        label: "❌ ยกเลิก",
                        data: cancelData,
                        displayText: "❌ ยกเลิกการบันทึก",
                      },
                    },
                  ],
                },
              };

              await fetch("https://api.line.me/v2/bot/message/reply", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${bot.channel_token}` },
                body: JSON.stringify({ replyToken: event.replyToken, messages: [replyMsg] }),
              });
              return true;
            }

            // No duplicate - proceed normally
            const profile = await getLineProfile(bot.channel_token, userId, groupId);
            const accountDisplayName = isGroup ? (profile?.displayName || "กลุ่ม") : profile?.displayName;

            const chargeResponse = await fetch(`${supabaseUrl}/functions/v1/credit-line`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${supabaseKey}`,
              },
              body: JSON.stringify({
                action: "add_charge",
                botId: bot.id,
                userId: accountKey,
                amount: extracted.amount,
                description: extracted.description || "จากใบเสร็จ",
                displayName: accountDisplayName,
                pictureUrl: profile?.pictureUrl,
                senderUserId: userId,
              }),
            });

          if (chargeResponse.ok) {
              const chargeData = await chargeResponse.json();
              const senderName = profile?.displayName || "สมาชิก";
              const senderLabel = isGroup ? `\n👤 บันทึกโดย: ${senderName}` : "";
              const replyText = `✅ บันทึกยอดเงินเชื่อแล้วค่ะ\n\n📝 รายการ: ${extracted.description || "จากใบเสร็จ"}\n💵 จำนวน: ฿${extracted.amount.toLocaleString()}\n💰 ยอดค้างรวม: ฿${Number(chargeData.newBalance).toLocaleString()}${senderLabel}\n🤖 ความมั่นใจ: ${extracted.confidence === "high" ? "สูง ✅" : extracted.confidence === "medium" ? "ปานกลาง ⚠️" : "ต่ำ ❗"}\n\n${extracted.confidence !== "high" ? "⚠️ กรุณาตรวจสอบยอดอีกครั้ง หากไม่ถูกต้อง แจ้งแอดมินเพื่อแก้ไขค่ะ" : ""}`;

              const quickReply = buildCreditQuickReplies(settings);
              const replyMsg: any = { type: "text", text: replyText };
              if (quickReply) replyMsg.quickReply = quickReply;

              await fetch("https://api.line.me/v2/bot/message/reply", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${bot.channel_token}` },
                body: JSON.stringify({ replyToken: event.replyToken, messages: [replyMsg] }),
              });
              return true;
            }
          } else {
            // Could not extract - might not be a receipt, let it fall through to auto-reply
            return false;
          }
        }
      } catch (e) {
        console.error("Credit line image processing error:", e);
        return false;
      }
    }

    // Add credit keywords with text
    const isAddCredit = addKeywords.some(kw => messageText.includes(kw.toLowerCase()));
    if (isAddCredit) {
      await showLoadingAnimation(bot.channel_token, userId, 5);

      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

      const extractResponse = await fetch(`${supabaseUrl}/functions/v1/credit-line`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({
          action: "extract_amount_from_text",
          text: event.message?.text || "",
          botId: bot.id,
          userId: accountKey,
        }),
      });

      if (extractResponse.ok) {
        const extractData = await extractResponse.json();
        const extracted = extractData.extracted;

        if (extracted && extracted.amount > 0) {
          const profile = await getLineProfile(bot.channel_token, userId, groupId);
          const accountDisplayName = isGroup ? (profile?.displayName || "กลุ่ม") : profile?.displayName;

          const chargeResponse = await fetch(`${supabaseUrl}/functions/v1/credit-line`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${supabaseKey}`,
            },
            body: JSON.stringify({
              action: "add_charge",
              botId: bot.id,
              userId: accountKey,
              amount: extracted.amount,
              description: extracted.description || "เพิ่มยอดจากข้อความ",
              displayName: accountDisplayName,
              pictureUrl: profile?.pictureUrl,
              senderUserId: userId,
            }),
          });

          if (chargeResponse.ok) {
            const chargeData = await chargeResponse.json();
            const senderName = profile?.displayName || "สมาชิก";
            const senderLabel = isGroup ? `\n👤 บันทึกโดย: ${senderName}` : "";
            const quickReply = buildCreditQuickReplies(settings);
            const replyMsg: any = {
              type: "text",
              text: `✅ บันทึกยอดเงินเชื่อแล้วค่ะ\n\n📝 ${extracted.description}\n💵 จำนวน: ฿${extracted.amount.toLocaleString()}\n💰 ยอดค้างรวม: ฿${Number(chargeData.newBalance).toLocaleString()}${senderLabel}`
            };
            if (quickReply) replyMsg.quickReply = quickReply;
            await fetch("https://api.line.me/v2/bot/message/reply", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${bot.channel_token}` },
              body: JSON.stringify({
                replyToken: event.replyToken,
                messages: [replyMsg],
              }),
            });
            return true;
          }
        } else {
          const quickReply = buildCreditQuickReplies(settings);
          const errMsg: any = { type: "text", text: "⚠️ ไม่พบจำนวนเงินในข้อความค่ะ กรุณาระบุจำนวนเงินด้วยนะคะ\nตัวอย่าง: \"เพิ่มยอด 500 บาท\"" };
          if (quickReply) errMsg.quickReply = quickReply;
          await fetch("https://api.line.me/v2/bot/message/reply", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${bot.channel_token}` },
            body: JSON.stringify({
              replyToken: event.replyToken,
              messages: [errMsg],
            }),
          });
          return true;
        }
      }
    }

    return false;
  } catch (error) {
    console.error("Credit line handler error:", error);
    return false;
  }
}
