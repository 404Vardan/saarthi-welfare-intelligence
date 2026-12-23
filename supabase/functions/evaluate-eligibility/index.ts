import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
// Same file the web app runs (copied by `npm run sync:engine`), so both sides always agree
import { EligibilityEngine } from "../_shared/eligibilityEngine.js";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // 1. JWT Caller Authorization Verification
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Missing Authorization header' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';

    // Use the caller's own auth context so RLS applies to citizen data queries
    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await callerClient.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid authentication token' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const { profileId, syntheticCitizenId } = await req.json();

    let profile;
    let householdMembers: any[] = [];
    let documents: any[] = [];

    if (profileId) {
      // Verify the authenticated user can only evaluate their own profile
      if (profileId !== user.id) {
        return new Response(
          JSON.stringify({ error: 'Forbidden: You can only evaluate your own profile' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
        );
      }

      // Use caller's auth context — RLS ensures they can only read their own data
      const { data: pData } = await callerClient.from('profiles').select('*').eq('id', profileId).single();
      const { data: hmData } = await callerClient.from('household_members').select('*').eq('profile_id', profileId);
      const { data: docData } = await callerClient.from('documents').select('name, status, expiry_date').eq('profile_id', profileId);
      profile = pData;
      householdMembers = hmData || [];
      documents = (docData || []).map((d: any) => ({ name: d.name, status: d.status, expiryDate: d.expiry_date }));
    } else if (syntheticCitizenId) {
      // Synthetic citizens are public read — use caller client (RLS allows SELECT for all)
      const { data: sData } = await callerClient.from('synthetic_citizens').select('*').eq('id', syntheticCitizenId).single();
      profile = sData;
      householdMembers = sData?.household_members || [];
    } else {
      return new Response(
        JSON.stringify({ error: 'Missing profileId or syntheticCitizenId' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    if (!profile) {
      return new Response(
        JSON.stringify({ error: 'Profile not found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 404 }
      );
    }

    // Schemes are public read — RLS allows SELECT for all
    const { data: schemes } = await callerClient.from('schemes').select('*');

    const results = EligibilityEngine.evaluateEligibility(profile, householdMembers, schemes || [], documents);

    return new Response(JSON.stringify(results), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
