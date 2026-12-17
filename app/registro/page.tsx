import { redirect } from "next/navigation";

/** Alias mexicano → ruta real `/register`. */
export default function RegistroAliasPage({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const qs = new URLSearchParams();
  if (searchParams) {
    for (const [key, value] of Object.entries(searchParams)) {
      if (typeof value === "string") qs.set(key, value);
      else if (Array.isArray(value) && value[0]) qs.set(key, value[0]);
    }
  }
  const suffix = qs.toString();
  redirect(suffix ? `/register?${suffix}` : "/register");
}
