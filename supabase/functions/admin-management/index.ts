import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user: caller }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !caller) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: roleRows } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id)
      .eq("role", "super_admin");

    if (!roleRows?.length) {
      return new Response(JSON.stringify({ error: "Forbidden: Super Admin only" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { action, email, password, full_name, department, user_id } = await req.json();

    if (action === "create_faculty") {
      if (!email || !password || !full_name) {
        return new Response(JSON.stringify({ error: "Missing required fields" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name },
      });

      if (createError) {
        if (createError.message.includes("already been registered")) {
          const { data: listedUsers, error: listUsersError } = await supabaseAdmin.auth.admin.listUsers();
          const existingUser = listedUsers?.users?.find((u: any) => u.email?.toLowerCase() === email.toLowerCase());

          if (listUsersError || !existingUser) {
            return new Response(JSON.stringify({ error: "A user with this email address has already been registered" }), {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }

          const { data: existingRoles, error: rolesError } = await supabaseAdmin
            .from("user_roles")
            .select("role")
            .eq("user_id", existingUser.id);

          if (rolesError) {
            return new Response(JSON.stringify({ error: rolesError.message }), {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }

          const roles = (existingRoles ?? []).map((item: any) => item.role);
          if (roles.includes("super_admin")) {
            return new Response(JSON.stringify({ error: "Super admin account cannot be converted to faculty" }), {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }

          if (!roles.includes("admin_faculty")) {
            const { error: addFacultyRoleError } = await supabaseAdmin
              .from("user_roles")
              .insert({ user_id: existingUser.id, role: "admin_faculty" });

            if (addFacultyRoleError) {
              return new Response(JSON.stringify({ error: addFacultyRoleError.message }), {
                status: 400,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              });
            }
          }

          await supabaseAdmin
            .from("user_roles")
            .delete()
            .eq("user_id", existingUser.id)
            .eq("role", "student");

          await supabaseAdmin
            .from("profiles")
            .update({ department: department || null, full_name })
            .eq("user_id", existingUser.id);

          await supabaseAdmin.auth.admin.updateUserById(existingUser.id, {
            password,
            user_metadata: { ...existingUser.user_metadata, full_name },
          });

          return new Response(JSON.stringify({ success: true, upgraded: true, user: existingUser }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        return new Response(JSON.stringify({ error: createError.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error: roleError } = await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: newUser.user.id, role: "admin_faculty" });

      if (roleError) {
        return new Response(JSON.stringify({ error: roleError.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (department) {
        await supabaseAdmin
          .from("profiles")
          .update({ department, full_name })
          .eq("user_id", newUser.user.id);
      }

      return new Response(JSON.stringify({ success: true, user: newUser.user }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "list_faculty") {
      const { data: facultyRoles } = await supabaseAdmin
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin_faculty");

      if (!facultyRoles?.length) {
        return new Response(JSON.stringify({ faculty: [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const userIds = facultyRoles.map((item: any) => item.user_id);
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("user_id, full_name, email, department")
        .in("user_id", userIds);

      return new Response(JSON.stringify({ faculty: profiles || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete_faculty") {
      if (!user_id) {
        return new Response(JSON.stringify({ error: "Missing faculty user id" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: targetRoles, error: targetRolesError } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", user_id);

      if (targetRolesError) {
        return new Response(JSON.stringify({ error: targetRolesError.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const targetRoleList = (targetRoles ?? []).map((item: any) => item.role);
      if (!targetRoleList.includes("admin_faculty")) {
        return new Response(JSON.stringify({ error: "Faculty account not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (targetRoleList.includes("super_admin")) {
        return new Response(JSON.stringify({ error: "Super admin account cannot be deleted" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error: deleteUserError } = await supabaseAdmin.auth.admin.deleteUser(user_id);
      if (deleteUserError) {
        return new Response(JSON.stringify({ error: deleteUserError.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
