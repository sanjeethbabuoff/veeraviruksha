import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization,apikey,content-type",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
};

const supabaseUrl =
  Deno.env.get("SUPABASE_URL") ?? Deno.env.get("CRM_SUPABASE_URL") ?? "";
const anonKey =
  Deno.env.get("SUPABASE_ANON_KEY") ??
  Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
  Deno.env.get("CRM_SUPABASE_ANON_KEY") ??
  "";
const serviceRoleKey =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  Deno.env.get("SUPABASE_SECRET_KEY") ??
  Deno.env.get("CRM_SUPABASE_SERVICE_ROLE_KEY") ??
  "";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function error(status: number, code: string, message: string) {
  return json({ error: { code, message } }, status);
}

function routeFromRequest(url: URL) {
  const parts = url.pathname.split("/").filter(Boolean);
  const functionIndex = parts.lastIndexOf("crm-api");
  if (functionIndex >= 0) return "/" + parts.slice(functionIndex + 1).join("/");
  return "/" + (parts.at(-1) ?? "");
}

async function authenticate(req: Request) {
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    throw new Error("Missing Supabase Edge environment credentials");
  }

  const authorization = req.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return null;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error: authError } = await userClient.auth.getUser(token);
  if (authError || !data.user) return null;

  const admin = createClient(supabaseUrl, serviceRoleKey);
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id,full_name,phone,role,active")
    .eq("id", data.user.id)
    .single();
  if (profileError || !profile || !profile.active) return null;

  return { user: data.user, profile, admin, userClient };
}

function pageParams(url: URL) {
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 25)));
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
  const from = (page - 1) * limit;
  return { limit, page, from, to: from + limit - 1 };
}

async function paged(admin: any, url: URL, table: string, select = "*") {
  const { limit, page, from, to } = pageParams(url);
  const { data, error: queryError, count } = await admin
    .from(table)
    .select(select, { count: "exact" })
    .range(from, to);
  if (queryError) throw queryError;
  return json({ data: data ?? [], meta: { page, limit, total: count ?? 0 } });
}

function canManage(profile: any) {
  return ["head_office_admin", "sales_manager"].includes(profile.role);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });

  const url = new URL(req.url);
  const route = routeFromRequest(url);

  if (route === "/health") {
    return json({ data: { ok: true, service: "veera-viruksha-crm-api" } });
  }

  try {
    if (route === "/profile-login" && req.method === "POST") {
      if (!supabaseUrl || !anonKey || !serviceRoleKey) {
        throw new Error("Missing Supabase Edge environment credentials");
      }
      const body = await req.json();
      const profileCode = String(body.profile_code ?? "").trim().toUpperCase();
      if (!profileCode || !body.password) {
        return error(400, "VALIDATION_ERROR", "profile_code and password are required");
      }
      const admin = createClient(supabaseUrl, serviceRoleKey);
      const { data: profile, error: profileError } = await admin
        .from("profiles")
        .select("id,profile_code,auth_email,role,active")
        .eq("profile_code", profileCode)
        .eq("active", true)
        .single();
      if (profileError || !profile?.auth_email) {
        return error(401, "INVALID_PROFILE_CREDENTIALS", "Invalid Profile ID or password");
      }
      const userClient = createClient(supabaseUrl, anonKey);
      const signedIn = await userClient.auth.signInWithPassword({
        email: profile.auth_email,
        password: String(body.password),
      });
      if (signedIn.error || !signedIn.data.session) {
        return error(401, "INVALID_PROFILE_CREDENTIALS", "Invalid Profile ID or password");
      }
      return json({ data: { session: signedIn.data.session } });
    }

    const auth = await authenticate(req);
    if (!auth) return error(401, "UNAUTHORIZED", "A valid active user session is required");

    if (route === "/me") return json({ data: auth.profile });

    if (route === "/dashboard-summary" && req.method === "GET") {
      const [shops, products, inventory] = await Promise.all([
        auth.admin.from("shops").select("id", { count: "exact", head: true }),
        auth.admin.from("products").select("id", { count: "exact", head: true }),
        auth.admin.from("inventory").select("quantity"),
      ]);
      if (shops.error || products.error || inventory.error) throw shops.error ?? products.error ?? inventory.error;
      return json({
        data: {
          shopCount: shops.count ?? 0,
          productCount: products.count ?? 0,
          inventoryQuantity: (inventory.data ?? []).reduce(
            (sum: number, row: any) => sum + Number(row.quantity),
            0,
          ),
        },
      });
    }

    if (route === "/routes" && req.method === "GET") {
      return await paged(auth.admin, url, "routes");
    }
    if (route === "/shops" && req.method === "GET") {
      return await paged(auth.admin, url, "shops", "*,routes(code,name)");
    }
    if (route === "/products" && req.method === "GET") {
      return await paged(auth.admin, url, "products");
    }
    if (route === "/profile-stock" && req.method === "GET") {
      return await paged(auth.admin, url, "profile_stock", "*,products(sku,name),profiles(profile_code,full_name)");
    }

    if (route === "/create-user" && req.method === "POST") {
      if (!canManage(auth.profile)) return error(403, "FORBIDDEN", "Insufficient role");
      const body = await req.json();
      const phone = String(body.phone ?? "").trim();
      const profileCode = String(body.profile_code ?? "").trim().toUpperCase();
      const email = String(body.email ?? "").trim().toLowerCase();
      if (!body.password || !body.full_name || !body.role || !phone || !profileCode || !email) {
        return error(400, "VALIDATION_ERROR", "email, password, full_name, role, phone, and profile_code are required");
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return error(400, "VALIDATION_ERROR", "A valid account email is required");
      }
      if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
        return error(400, "VALIDATION_ERROR", "phone must use international format, for example +919876543210");
      }
      const { data: existingProfile, error: profileLookupError } = await auth.admin
        .from("profiles")
        .select("id")
        .eq("profile_code", profileCode)
        .maybeSingle();
      if (profileLookupError) return error(500, "PROFILE_LOOKUP_FAILED", profileLookupError.message);
      if (existingProfile) return error(409, "PROFILE_ID_IN_USE", "That Profile ID is already assigned");

      const created = await auth.admin.auth.admin.createUser({
        email,
        password: body.password,
        email_confirm: true,
        user_metadata: { full_name: body.full_name },
      });
      if (created.error || !created.data.user) {
        return error(400, "CREATE_USER_FAILED", created.error?.message ?? "Unable to create user");
      }
      const { error: profileError } = await auth.admin.from("profiles").insert({
        id: created.data.user.id,
        full_name: body.full_name,
        phone,
        profile_code: profileCode,
        role: body.role,
        active: true,
        auth_email: email,
      });
      if (profileError) return error(500, "PROFILE_CREATE_FAILED", profileError.message);
      return json({ data: { id: created.data.user.id } }, 201);
    }

    const userRoute = route.match(/^\/users\/([0-9a-f-]{36})$/i);
    if (userRoute && req.method === "PATCH") {
      if (!canManage(auth.profile)) return error(403, "FORBIDDEN", "Insufficient role");
      const body = await req.json();
      const email = body.email === undefined ? "" : String(body.email).trim().toLowerCase();
      const phone = body.phone === undefined ? "" : String(body.phone).trim();
      if (!email && !phone) {
        return error(400, "VALIDATION_ERROR", "email or phone is required");
      }
      if (body.email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return error(400, "VALIDATION_ERROR", "A valid email address is required");
      }
      if (body.phone !== undefined && !/^\+[1-9]\d{7,14}$/.test(phone)) {
        return error(400, "VALIDATION_ERROR", "phone must use international format, for example +919876543210");
      }

      if (email) {
        const { error: authUpdateError } = await auth.admin.auth.admin.updateUserById(userRoute[1], {
          email,
          email_confirm: true,
        });
        if (authUpdateError) return error(400, "UPDATE_USER_FAILED", authUpdateError.message);
      }

      const profileUpdates: Record<string, string> = {};
      if (email) profileUpdates.auth_email = email;
      if (phone) profileUpdates.phone = phone;
      const { error: profileUpdateError } = await auth.admin
        .from("profiles")
        .update(profileUpdates)
        .eq("id", userRoute[1])
        .select("id")
        .single();
      if (profileUpdateError) {
        const changedAuthEmail = email ? "The Auth email was updated, but " : "";
        return error(500, "PROFILE_UPDATE_FAILED", `${changedAuthEmail}the profile update failed: ${profileUpdateError.message}`);
      }
      return json({ data: { id: userRoute[1], ...(email ? { email } : {}), ...(phone ? { phone } : {}) } });
    }

    if (route === "/routes" && req.method === "POST") {
      if (!canManage(auth.profile)) return error(403, "FORBIDDEN", "Insufficient role");
      const body = await req.json();
      if (!body.code || !body.name) return error(400, "VALIDATION_ERROR", "code and name are required");
      const { data, error: insertError } = await auth.admin.from("routes").insert(body).select("*").single();
      if (insertError) return error(400, "DATABASE_ERROR", insertError.message);
      return json({ data }, 201);
    }

    if (route === "/shops" && req.method === "POST") {
      const body = await req.json();
      if (!body.route_id || !body.name) return error(400, "VALIDATION_ERROR", "route_id and name are required");
      const { data, error: insertError } = await auth.admin.from("shops").insert(body).select("*").single();
      if (insertError) return error(400, "DATABASE_ERROR", insertError.message);
      return json({ data }, 201);
    }

    if (route === "/products" && req.method === "POST") {
      if (!canManage(auth.profile)) return error(403, "FORBIDDEN", "Insufficient role");
      const body = await req.json();
      if (!body.sku || !body.name) return error(400, "VALIDATION_ERROR", "sku and name are required");
      const { data, error: insertError } = await auth.admin.from("products").insert(body).select("*").single();
      if (insertError) return error(400, "DATABASE_ERROR", insertError.message);
      return json({ data }, 201);
    }

    const rpcRoutes: Record<string, string> = {
      "/issue-stock": "issue_stock",
      "/submit-visit": "submit_visit",
      "/approve-visit": "approve_visit",
      "/reject-visit": "reject_visit",
      "/record-payment": "record_payment",
      "/verify-upi": "verify_upi",
      "/settle-profile-day": "settle_profile_day",
    };
    if (req.method === "POST" && rpcRoutes[route]) {
      const body = await req.json();
      const { data, error: rpcError } = await auth.userClient.rpc(rpcRoutes[route], body);
      if (rpcError) return error(rpcError.code === "42501" ? 403 : 400, "RPC_FAILED", rpcError.message);
      return json({ data });
    }

    return error(404, "NOT_FOUND", "Endpoint not found");
  } catch (caught) {
    console.error(caught);
    return error(500, "INTERNAL_ERROR", caught instanceof Error ? caught.message : "Unexpected server error");
  }
});
