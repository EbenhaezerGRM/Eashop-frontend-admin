const baseUrl = import.meta.env.VITE_API_URL || "https://eashop.onrender.com";

if (baseUrl !== "https://eashop.onrender.com")
  throw Error("Periksa VITE_API_URL Render");

export async function api(path: string, body?: unknown, token?: string) {
  const res = await fetch(baseUrl + path, {
    redirect: "error",
    method: body ? "POST" : "GET",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(95000),
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success)
    throw Object.assign(
      new Error(
        json?.errors?.join(" ") ||
          json?.message ||
          "Tidak dapat menghubungi API Eashop.",
      ),
      { status: res.status },
    );

  return json.data;
}
