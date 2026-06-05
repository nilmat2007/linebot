import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { botId, recipients, messages, sendingMethod = 'auto' } = await req.json()

    // Create Supabase client
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Get bot details
    const { data: bot, error: botError } = await supabase
      .from('bots')
      .select('*')
      .eq('id', botId)
      .single()

    if (botError || !bot) {
      throw new Error('Bot not found')
    }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${bot.channel_token}`
    }

    // Handle different sending methods based on user selection
    if (sendingMethod === 'push' || (sendingMethod === 'auto' && recipients.length === 1)) {
      // Single recipient - use push message (works for both users and groups)
      const lineApiUrl = 'https://api.line.me/v2/bot/message/push'
      const body = {
        to: recipients[0],
        messages: messages
      }

      const response = await fetch(lineApiUrl, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body)
      })

      const responseText = await response.text()
      
      if (!response.ok) {
        console.error(`LINE API Error: ${response.status} - ${responseText}`)
        
        let errorMessage = `LINE API Error: ${response.status}`
        
        if (response.status === 400) {
          errorMessage += " - Bad Request. ตรวจสอบข้อมูลบอท, รูปแบบข้อความ, หรือ ID ผู้รับ"
        } else if (response.status === 401) {
          errorMessage += " - Unauthorized. Channel Token ไม่ถูกต้อง"
        } else if (response.status === 403) {
          errorMessage += " - Forbidden. บอทไม่มีสิทธิ์เข้าถึงกลุ่มหรือผู้ใช้"
        } else if (response.status === 429) {
          errorMessage += " - Rate Limited. ส่งข้อความเร็วเกินไป"
        } else {
          errorMessage += ` - ${responseText}`
        }
        
        throw new Error(errorMessage)
      }
    } else if (sendingMethod === 'multicast' || (sendingMethod === 'auto' && recipients.length > 1)) {
      // Multiple recipients - use multicast for users and push for groups
      // Filter out group IDs (start with 'C') and only send to user IDs (start with 'U')
      const userIds = recipients.filter((id: string) => id.startsWith('U'))
      const groupIds = recipients.filter((id: string) => id.startsWith('C'))
      
      // Send to users via multicast
      if (userIds.length > 0) {
        const multicastUrl = 'https://api.line.me/v2/bot/message/multicast'
        const multicastBody = {
          to: userIds,
          messages: messages
        }

        const multicastResponse = await fetch(multicastUrl, {
          method: 'POST',
          headers: headers,
          body: JSON.stringify(multicastBody)
        })

        if (!multicastResponse.ok) {
          const responseText = await multicastResponse.text()
          console.error(`LINE API Multicast Error: ${multicastResponse.status} - ${responseText}`)
          throw new Error(`Multicast Error: ${multicastResponse.status} - ${responseText}`)
        }
      }
      
      // Send to groups individually via push messages
      for (const groupId of groupIds) {
        const pushUrl = 'https://api.line.me/v2/bot/message/push'
        const pushBody = {
          to: groupId,
          messages: messages
        }

        const pushResponse = await fetch(pushUrl, {
          method: 'POST',
          headers: headers,
          body: JSON.stringify(pushBody)
        })

        if (!pushResponse.ok) {
          const responseText = await pushResponse.text()
          console.error(`LINE API Push Error for group ${groupId}: ${pushResponse.status} - ${responseText}`)
          throw new Error(`Push Error for group ${groupId}: ${pushResponse.status} - ${responseText}`)
        }
      }
    } else {
      // Force push for all recipients (when sendingMethod is specifically 'push')
      for (const recipientId of recipients) {
        const pushUrl = 'https://api.line.me/v2/bot/message/push'
        const pushBody = {
          to: recipientId,
          messages: messages
        }

        const pushResponse = await fetch(pushUrl, {
          method: 'POST',
          headers: headers,
          body: JSON.stringify(pushBody)
        })

        if (!pushResponse.ok) {
          const responseText = await pushResponse.text()
          console.error(`LINE API Push Error for ${recipientId}: ${pushResponse.status} - ${responseText}`)
          throw new Error(`Push Error for ${recipientId}: ${pushResponse.status} - ${responseText}`)
        }
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Message sent successfully' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    console.error('Error:', error)
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})