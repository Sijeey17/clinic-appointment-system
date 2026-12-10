
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

interface ClientOptions {
    rememberMe?: boolean;
}

export async function createClient(
    options: ClientOptions = {}
) {
    const cookieStore = await cookies();

    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
            cookieOptions: {
                maxAge: options.rememberMe
                    ? 60 * 60 * 24 * 30
                    : undefined,
            },

            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },

                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(
                            ({ name, value, options }) => {
                                cookieStore.set(name, value, options);
                            }
                        );
                    } catch {
                        // Cookie updates are handled by the Proxy
                        // when called from Server Components.
                    }
                },
            },
        }
    );
}
